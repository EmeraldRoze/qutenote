import { Router, Response } from 'express'
import { prisma } from '../lib/prisma'
import { requireAdmin, requireAuth, AuthRequest } from '../middleware/auth'
import { harvestPlace, reviewPrint, refreshPlaceStatus, placeSlug, tidyCity } from '../lib/archives/harvest'
import { hideDemoArtistsFor, cityKey } from '../lib/demoArtists'
import { allArchivalSettings, setSetting, getNumberSetting } from '../lib/archives/settings'
import { queuePlace, isQueued } from '../lib/archives/auto'
import { planStereoCut } from '../lib/archives/stereo'
import { buildPrintFile } from '../lib/archives/build'

// "From the Archives" — geolocated public-domain prints (Emerald, Dec 4 2026).
//
// Two audiences in one file: the public side (what places exist, what prints
// are in them, and asking for a town that is missing), and the admin side
// (her swipe deck). The admin half is mounted separately under /admin so the
// whole of it sits behind requireAdmin.

export const archivesRouter = Router()
export const archivesAdminRouter = Router()
archivesAdminRouter.use(requireAdmin)

// Shape the app sees. The master file URL and the raw rights text are
// deliberately NOT public: the credit line is the part that belongs on a card.
const publicPrint = {
  id: true,
  title: true,
  year: true,
  dateText: true,
  collection: true,
  creditLine: true,
  previewUrl: true,
  cropBox: true,
  width: true,
  height: true,
}

// build-prints.mjs stores the bare upload id, while artist cards happen to
// store a whole URL. Rather than make the app know which is which, the
// finished print's picture address is assembled here, exactly the way
// /uploads does it.
function printImageUrl(uploadId: string | null): string | null {
  if (!uploadId) return null
  if (uploadId.startsWith('http')) return uploadId
  const base = process.env.WEB_URL ?? 'https://qutenote.com'
  return `${base}/api/uploads/${uploadId}`
}

// ─── Public ──────────────────────────────────────────────────────────────────

// GET /archives/places — the pins on her map. Live places only.
archivesRouter.get('/places', async (_req, res: Response) => {
  try {
  const places = await prisma.archivalPlace.findMany({
    where: { status: 'LIVE' },
    select: {
      id: true, slug: true, city: true, state: true, lat: true, lon: true,
      _count: { select: { prints: { where: { status: 'APPROVED', uploadId: { not: null } } } } },
    },
    orderBy: { city: 'asc' },
  })
  return res.json({
    data: places.map((p) => ({
      id: p.id, slug: p.slug, city: p.city, state: p.state,
      lat: p.lat, lon: p.lon, printCount: p._count.prints,
    })),
  })
  } catch {
    // Before the tables exist this would otherwise hang until the gateway
    // gives up and shows a 503. An empty map is the honest answer.
    return res.json({ data: [] })
  }
})

// GET /archives/places/:slug — one town's prints, ready to put on a card.
archivesRouter.get('/places/:slug', async (req, res: Response) => {
  let place = null
  try {
    place = await prisma.archivalPlace.findUnique({ where: { slug: String(req.params.slug) } })
  } catch {
    return res.status(503).json({ error: 'The archive is not switched on yet.' })
  }
  if (!place) return res.status(404).json({ error: 'No such place.' })

  const prints = await prisma.archivalPrint.findMany({
    where: { placeId: place.id, status: 'APPROVED', uploadId: { not: null } },
    select: { ...publicPrint, uploadId: true },
    orderBy: [{ year: 'asc' }, { title: 'asc' }],
  })

  return res.json({
    data: {
      place: { id: place.id, slug: place.slug, city: place.city, state: place.state, lat: place.lat, lon: place.lon, status: place.status, working: isQueued(place.id) },
      prints: prints.map((p) => ({ ...p, imageUrl: printImageUrl(p.uploadId) })),
    },
  })
})

// GET /archives/map — one call for the whole map section on Send a card.
// Her answer 13 was "build the map with BOTH", so artists and archives are
// merged here by city rather than leaving the app to stitch two lists
// together. Only LIVE archive places and APPROVED artists are counted, so a
// town she has not finished curating never shows a pin.
archivesRouter.get('/map', requireAuth, async (req: AuthRequest, res: Response) => {
  type Row = { city: string; state: string | null; slug: string | null; lat: number | null; lon: number | null; artists: number; prints: number }
  const byKey = new Map<string, Row>()

  // Artists type their own city, so one wrote "Santa Fe, NM" while the
  // archive place is plain "Santa Fe". Keyed literally, those became two
  // chips on the map for the same town. The state suffix is stripped, in
  // either spelling, before anything is matched.
  const key = cityKey

  // Archives first: these are the only rows that carry coordinates.
  try {
    const places = await prisma.archivalPlace.findMany({
      where: { status: 'LIVE' },
      select: {
        slug: true, city: true, state: true, lat: true, lon: true,
        _count: { select: { prints: { where: { status: 'APPROVED', uploadId: { not: null } } } } },
      },
    })
    for (const p of places) {
      byKey.set(key(p.city), {
        city: p.city, state: p.state, slug: p.slug, lat: p.lat, lon: p.lon,
        artists: 0, prints: p._count.prints,
      })
    }
  } catch {
    // archive tables not in place yet: the artists half still works
  }

  try {
    const cities = await prisma.artistProfile.groupBy({
      by: ['city'],
      where: { status: 'APPROVED', ...(await hideDemoArtistsFor(req.userId)) },
      _count: { city: true },
    })
    for (const c of cities) {
      const k = key(c.city)
      const existing = byKey.get(k)
      // An archive place already here keeps ITS spelling of the town name:
      // it is the curated one, and the artist's is whatever they typed.
      if (existing) existing.artists += c._count.city
      else byKey.set(k, { city: c.city, state: null, slug: null, lat: null, lon: null, artists: c._count.city, prints: 0 })
    }
  } catch {
    // no artist tables: the archive half still works
  }

  const data = [...byKey.values()]
    .filter((r) => r.artists > 0 || r.prints > 0)
    .sort((a, b) => b.artists + b.prints - (a.artists + a.prints) || a.city.localeCompare(b.city))
  return res.json({ data })
})

// POST /archives/request — "no prints from Boise yet, want us to dig?"
// Her answer to the empty-town question: turn a dead end into a demand signal.
archivesRouter.post('/request', requireAuth, async (req: AuthRequest, res: Response) => {
  const cityText = String(req.body?.city ?? '').trim().slice(0, 120)
  if (!cityText) return res.status(400).json({ error: 'Tell us which town.' })

  const slug = placeSlug(cityText, req.body?.state)
  const place = await prisma.archivalPlace.upsert({
    where: { slug },
    create: {
      slug,
      city: cityText,
      state: req.body?.state ? String(req.body.state).slice(0, 40) : null,
      requestCount: 1,
      status: 'REQUESTED',
    },
    update: { requestCount: { increment: 1 } },
  })

  await prisma.archivalRequest.create({
    data: { userId: req.userId ?? null, placeId: place.id, cityText },
  })

  return res.json({ data: { ok: true, place: { slug: place.slug, city: place.city, status: place.status } } })
})

// POST /archives/find — any town, no digging (Emerald, Dec 18: "you just
// show what you can find as long as it doesn't violate content policy").
// Makes the place if it is new, remembers who asked (they get a
// notification when its prints are ready), and starts pulling it. Answers
// straight away; the app shows the nearest town's prints meanwhile and
// checks back on /places/:slug.
archivesRouter.post('/find', requireAuth, async (req: AuthRequest, res: Response) => {
  const cityText = tidyCity(String(req.body?.city ?? '').slice(0, 120))
  const state = req.body?.state ? String(req.body.state).trim().toUpperCase().slice(0, 2) : null
  const lat = Number.isFinite(Number(req.body?.lat)) ? Number(req.body.lat) : null
  const lon = Number.isFinite(Number(req.body?.lon)) ? Number(req.body.lon) : null
  if (!cityText) return res.status(400).json({ error: 'Tell us which town.' })
  const slug = placeSlug(cityText, state)
  let place
  try {
    place = await prisma.archivalPlace.upsert({
      where: { slug },
      create: { slug, city: cityText, state, lat, lon, requestCount: 1, status: 'REQUESTED' },
      update: { requestCount: { increment: 1 } },
    })
  } catch {
    return res.status(503).json({ error: 'The archive is not switched on yet.' })
  }
  const ready = await prisma.archivalPrint.count({ where: { placeId: place.id, status: 'APPROVED', uploadId: { not: null } } })
  // only ask to be told if there is something still to wait for
  if (!ready) await prisma.archivalRequest.create({ data: { userId: req.userId ?? null, placeId: place.id, cityText } })
  const fresh = !place.harvestedAt || Date.now() - +place.harvestedAt > 7 * 86_400_000
  if (fresh || place.status !== 'LIVE') queuePlace(place.id)
  return res.json({ data: { slug: place.slug, city: place.city, state: place.state, status: place.status, ready, working: isQueued(place.id) } })
})

// ─── Her swipe deck ──────────────────────────────────────────────────────────

// GET /admin/archives/deck?place=<slug> — the next candidates to judge.
archivesAdminRouter.get('/deck', async (req: AuthRequest, res: Response) => {
  const limit = Math.min(60, Math.max(1, Number(req.query.limit) || 30))
  const slug = req.query.place ? String(req.query.place) : null

  let place = null
  try {
    place = slug ? await prisma.archivalPlace.findUnique({ where: { slug } }) : null
  } catch {
    return res.status(503).json({ error: 'not-set-up' })
  }
  if (slug && !place) return res.status(404).json({ error: 'No such place.' })

  const prints = await prisma.archivalPrint.findMany({
    where: { status: 'IN_REVIEW', ...(place ? { placeId: place.id } : {}) },
    select: {
      ...publicPrint, sourceUrl: true, masterUrl: true,
      place: { select: { slug: true, city: true, state: true } },
    },
    orderBy: [{ year: 'asc' }],
    take: limit,
  })

  const remaining = await prisma.archivalPrint.count({
    where: { status: 'IN_REVIEW', ...(place ? { placeId: place.id } : {}) },
  })

  return res.json({ data: { prints, remaining } })
})

// POST /admin/archives/prints/:id/review — one swipe.
archivesAdminRouter.post('/prints/:id/review', async (req: AuthRequest, res: Response) => {
  const decision = String(req.body?.decision ?? '').toUpperCase()
  // IN_REVIEW is her undo: it puts the picture back in the deck.
  if (decision !== 'APPROVED' && decision !== 'REJECTED' && decision !== 'IN_REVIEW') {
    return res.status(400).json({ error: 'decision must be APPROVED, REJECTED or IN_REVIEW' })
  }
  try {
    const out = await reviewPrint(String(req.params.id), decision as any)
    return res.json({ data: out })
  } catch (e: any) {
    return res.status(400).json({ error: e?.message ?? 'Could not record that.' })
  }
})

// GET /admin/archives/places — every place with its counts, hers to manage.
archivesAdminRouter.get('/places', async (_req: AuthRequest, res: Response) => {
  // Until the tables exist this would hang until the gateway gives up, which
  // reads as a broken page rather than a feature that is not switched on yet.
  let places
  try {
    places = await prisma.archivalPlace.findMany({ orderBy: [{ status: 'asc' }, { city: 'asc' }] })
  } catch {
    return res.status(503).json({ error: 'not-set-up' })
  }
  const need = await getNumberSetting('archival.minApprovedForLive')
  const out = []
  for (const p of places) {
    const [inReview, approved, ready, rejected] = await Promise.all([
      prisma.archivalPrint.count({ where: { placeId: p.id, status: 'IN_REVIEW' } }),
      prisma.archivalPrint.count({ where: { placeId: p.id, status: 'APPROVED' } }),
      prisma.archivalPrint.count({ where: { placeId: p.id, status: 'APPROVED', uploadId: { not: null } } }),
      prisma.archivalPrint.count({ where: { placeId: p.id, status: 'REJECTED' } }),
    ])
    out.push({ ...p, counts: { inReview, approved, ready, rejected, needed: need } })
  }
  return res.json({ data: out })
})

// POST /admin/archives/places — add a town to the map.
archivesAdminRouter.post('/places', async (req: AuthRequest, res: Response) => {
  const city = tidyCity(String(req.body?.city ?? ''))
  if (!city) return res.status(400).json({ error: 'city is required' })
  const state = req.body?.state ? String(req.body.state).trim().toUpperCase() : null
  const place = await prisma.archivalPlace.upsert({
    where: { slug: placeSlug(city, state) },
    create: {
      slug: placeSlug(city, state),
      city,
      state,
      lat: req.body?.lat != null ? Number(req.body.lat) : null,
      lon: req.body?.lon != null ? Number(req.body.lon) : null,
      // The Library's own location tag. Defaults to the city name lowercased,
      // which is what it is for every one of her six, but it is editable
      // because the tag does not always match the everyday name.
      locFacet: req.body?.locFacet ? String(req.body.locFacet).toLowerCase() : city.toLowerCase(),
    },
    update: {},
  })
  return res.json({ data: place })
})

// PATCH /admin/archives/places/:id — fix a town she typed wrong.
//
// She adds towns on a phone, so "Taos" arrives as "toas" and the harvester
// then searches the Library of Congress for a place that does not exist and
// comes back empty, which looks like the town simply has no pictures.
// Renaming rewrites the slug and the Library's own location tag to match,
// unless she has deliberately set a different tag.
archivesAdminRouter.patch('/places/:id', async (req: AuthRequest, res: Response) => {
  const id = String(req.params.id)
  const place = await prisma.archivalPlace.findUnique({ where: { id } }).catch(() => null)
  if (!place) return res.status(404).json({ error: 'No such town.' })

  const city = req.body?.city != null ? tidyCity(String(req.body.city)) : place.city
  if (!city) return res.status(400).json({ error: 'A town needs a name.' })
  const state = req.body?.state !== undefined
    ? (req.body.state ? String(req.body.state).trim().toUpperCase() : null)
    : place.state

  const slug = placeSlug(city, state)
  if (slug !== place.slug) {
    const clash = await prisma.archivalPlace.findUnique({ where: { slug } })
    if (clash) {
      return res.status(409).json({
        error: `There is already a town called ${clash.city}${clash.state ? ', ' + clash.state : ''}.`,
      })
    }
  }

  // The location tag follows the name only while it was the automatic one.
  // If she set it by hand it is deliberate and must survive a rename.
  const wasAutomatic = place.locFacet === place.city.toLowerCase()
  const locFacet = req.body?.locFacet
    ? String(req.body.locFacet).toLowerCase()
    : wasAutomatic ? city.toLowerCase() : place.locFacet

  const updated = await prisma.archivalPlace.update({
    where: { id },
    data: { city, state, slug, locFacet },
  })
  return res.json({ data: updated })
})

// DELETE /admin/archives/places/:id — drop a town added by mistake.
// Refuses once it holds pictures, so a wrong tap can never bin her swiping.
archivesAdminRouter.delete('/places/:id', async (req: AuthRequest, res: Response) => {
  const id = String(req.params.id)
  const place = await prisma.archivalPlace.findUnique({
    where: { id },
    include: { _count: { select: { prints: true } } },
  }).catch(() => null)
  if (!place) return res.status(404).json({ error: 'No such town.' })
  if (place._count.prints > 0) {
    return res.status(409).json({
      error: `${place.city} holds ${place._count.prints} pictures. Rename it instead, or clear the pictures first.`,
    })
  }
  await prisma.archivalPlace.delete({ where: { id } })
  return res.json({ data: { ok: true } })
})

// POST /admin/archives/places/:id/harvest — go and fetch candidates.
//
// This RETURNS IMMEDIATELY and keeps working in the background, because a
// harvest can run for the better part of an hour: an item lookup against
// loc.gov takes around fifty seconds, and anything outside a blanket-cleared
// collection needs one. Holding the request open would hit the gateway's
// timeout long before the work finished, and the button would look broken.
// The place sits at HARVESTING until it is done; she just comes back.
const running = new Set<string>()

archivesAdminRouter.post('/places/:id/harvest', async (req: AuthRequest, res: Response) => {
  const id = String(req.params.id)
  const place = await prisma.archivalPlace.findUnique({ where: { id } }).catch(() => null)
  if (!place) return res.status(404).json({ error: 'No such place.' })
  if (running.has(id)) {
    return res.json({ data: { started: false, alreadyRunning: true, city: place.city } })
  }

  running.add(id)
  harvestPlace(id)
    .then((out) => {
      console.log(
        `[archives] ${place.city}: found ${out.found}, kept ${out.added}, ` +
        `no rights ${out.noRights}, too small ${out.tooSmall}, panoramic ${out.panoramic}, same picture ${out.duplicate}, ` +
        `no answer ${out.unreachable}`,
      )
    })
    .catch((e) => console.error(`[archives] harvest failed for ${place.city}:`, e?.message))
    .finally(() => running.delete(id))

  return res.json({ data: { started: true, city: place.city } })
})

// POST /admin/archives/catch-up — the one-time switch to "no curation"
// (Dec 18). 1) every live print that is still a double stereo picture is
// rebuilt from its master as ONE photo; 2) every town with prints still
// waiting in the old swipe deck is run through the automatic check.
// Answers at once and works in the background; progress is in the logs.
let catchingUp = false
archivesAdminRouter.post('/catch-up', async (_req: AuthRequest, res: Response) => {
  if (catchingUp) return res.json({ data: { started: false, alreadyRunning: true } })
  catchingUp = true
  ;(async () => {
    const live = await prisma.archivalPrint.findMany({ where: { status: 'APPROVED', uploadId: { not: null } }, select: { id: true, title: true, uploadId: true } })
    let recut = 0
    for (const p of live) {
      try {
        const up = await prisma.upload.findUnique({ where: { id: p.uploadId! }, select: { data: true } })
        if (!up || !(await planStereoCut(Buffer.from(up.data)))) continue
        if ((await buildPrintFile(p.id)) === 'built') { recut++; console.log(`[archives:catch-up] cut to one: ${p.title.slice(0, 60)}`) }
      } catch (e: any) { console.log(`[archives:catch-up] ${p.id}: ${e?.message}`) }
    }
    const places = await prisma.archivalPrint.groupBy({ by: ['placeId'], where: { status: 'IN_REVIEW' } })
    for (const pl of places) queuePlace(pl.placeId)
    console.log(`[archives:catch-up] re-cut ${recut} stereo prints, queued ${places.length} towns`)
  })().catch((e) => console.error('[archives:catch-up]', e?.message)).finally(() => { catchingUp = false })
  return res.json({ data: { started: true } })
})

// GET/POST /admin/archives/settings — the cutoff year lives here, because she
// said on Dec 4 that 1960 is "for now" and may move.
archivesAdminRouter.get('/settings', async (_req: AuthRequest, res: Response) => {
  return res.json({ data: await allArchivalSettings() })
})

archivesAdminRouter.post('/settings', async (req: AuthRequest, res: Response) => {
  const entries = Object.entries(req.body ?? {})
  for (const [k, v] of entries) {
    if (!k.startsWith('archival.')) continue
    await setSetting(k, String(v))
  }
  return res.json({ data: await allArchivalSettings() })
})

// GET /admin/archives/requests — which towns people are asking for.
archivesAdminRouter.get('/requests', async (_req: AuthRequest, res: Response) => {
  const rows = await prisma.archivalPlace.findMany({
    where: { requestCount: { gt: 0 } },
    orderBy: { requestCount: 'desc' },
    select: { id: true, slug: true, city: true, state: true, status: true, requestCount: true },
    take: 50,
  })
  return res.json({ data: rows })
})
