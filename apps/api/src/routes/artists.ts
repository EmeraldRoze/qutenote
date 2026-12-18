import { Router, Response } from 'express'
import { prisma } from '../lib/prisma'
import { requireAuth, AuthRequest } from '../middleware/auth'
import { hideDemoArtistsFor, cityKey } from '../lib/demoArtists'
import { ARTIST_EARNING_CENTS, monthKey } from '../lib/artistPay'
import { FULL_PX, MIN_PX } from '../lib/printSpec'
import { MAX_SCHEDULE_IMAGES, ScheduleItem, agreementHash, buildAgreementPdf, termsFor } from '../lib/artistAgreement'
import { verifyToken } from '../lib/jwt'
import { agreementStatus, emailAgreement, latestAgreement } from '../lib/artistAgreementStore'
import { emailArtistSignup } from '../lib/artistSignupMail'

// The artist program (Emerald, Oct 26). An artist profile is switched on
// inside a normal account: apply → she reviews → upload exactly three
// print-ready cards → each card is reviewed → PayPal address for payouts she
// makes by hand. Discovery is by CITY only; nothing finer is ever stored.

export const artistsRouter = Router()

// Print floor, raised from 1800x1200 on Nov 9 2026 when printing came
// in-house. A 6x8 card (Dec 12 2026; was 6x4) with 0.125in bleed is 8.25 x 6.25in, so 2475 x 1875 is
// a true 300dpi and 4950 x 3750 is the 600dpi
// Ryan's template is built at. Anything between the two is allowed and flagged
// as lower resolution rather than refused, because iPad artists working in
// Procreate are commonly capped at 300dpi by its layer limits.
// The numbers themselves live in lib/printSpec.ts, one source of truth with
// the app's copy in apps/web/src/pages/artist/ArtistUploadPage.tsx.
const MIN_W = MIN_PX.w
const MIN_H = MIN_PX.h
const IDEAL_W = FULL_PX.w
const IDEAL_H = FULL_PX.h
const BIO_MAX = 140

const publicArtist = {
  id: true,
  artistName: true,
  city: true,
  state: true,
  bio: true,
  portfolioUrl: true,
  instagram: true,
  featuredMonth: true,
  featuredOrder: true,
  user: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
}

// ─── Applying (step 1) ───────────────────────────────────────────────────────

// POST /artists/apply
artistsRouter.post('/apply', requireAuth, async (req: AuthRequest, res: Response) => {
  const { artistName, city, state, bio, portfolioUrl, instagram, phone, rightsConfirmed, sampleUploadIds, idUploadId } = req.body ?? {}

  if (typeof artistName !== 'string' || !artistName.trim()) return res.status(400).json({ error: 'What name do you go by?' })
  if (typeof city !== 'string' || !city.trim()) return res.status(400).json({ error: 'Which city are you in?' })
  if (typeof bio !== 'string' || !bio.trim()) return res.status(400).json({ error: 'Add a short bio.' })
  if (bio.trim().length > BIO_MAX) return res.status(400).json({ error: `Keep the bio under ${BIO_MAX} characters.` })
  if (!portfolioUrl && !instagram) return res.status(400).json({ error: 'Add a portfolio link or your Instagram.' })
  if (rightsConfirmed !== true) return res.status(400).json({ error: 'Please confirm the work is yours to sell.' })

  const samples = Array.isArray(sampleUploadIds) ? sampleUploadIds.slice(0, 3).map(String) : []

  const existing = await prisma.artistProfile.findUnique({ where: { userId: req.userId! } })
  if (existing && existing.status !== 'DECLINED') {
    return res.status(409).json({ error: existing.status === 'APPROVED' ? "You're already a QuteNote artist." : 'Your application is already in.' })
  }

  const data = {
    artistName: artistName.trim().slice(0, 80),
    city: city.trim(),
    state: typeof state === 'string' && state.trim() ? state.trim() : null,
    bio: bio.trim(),
    portfolioUrl: typeof portfolioUrl === 'string' && portfolioUrl.trim() ? portfolioUrl.trim() : null,
    instagram: typeof instagram === 'string' && instagram.trim() ? instagram.trim().replace(/^@/, '') : null,
    phone: typeof phone === 'string' && phone.trim() ? phone.trim() : null,
    rightsConfirmed: true,
    sampleUploadIds: samples,
    idUploadId: typeof idUploadId === 'string' && idUploadId ? idUploadId : null,
    status: 'PENDING' as const,
    appliedAt: new Date(),
    reviewedAt: null,
    reviewNote: null,
  }

  const profile = existing
    ? await prisma.artistProfile.update({ where: { id: existing.id }, data })
    : await prisma.artistProfile.create({ data: { ...data, userId: req.userId! } })

  // tell the admins straight away — an application sitting unseen is the
  // whole program stalled (Emerald asked for the push)
  const admins = await prisma.user.findMany({ where: { isAdmin: true }, select: { id: true } })
  const me = await prisma.user.findUnique({ where: { id: req.userId! }, select: { displayName: true } })
  for (const a of admins) {
    await prisma.notification.create({
      data: {
        userId: a.id,
        type: 'ARTIST_APPLICATION',
        title: 'New artist application',
        body: `${me?.displayName ?? 'Someone'} applied from ${profile.city}.`,
      },
    }).catch(() => {})
  }
  emailArtistSignup({ profileId: profile.id, artistName: profile.artistName, city: profile.city, state: profile.state,
    instagram: profile.instagram, portfolioUrl: profile.portfolioUrl, where: 'app' })
    .catch((e) => console.error('[artist-signup-mail]', e?.message ?? e))

  return res.status(201).json({ data: profile })
})

// ─── Website artist registration (Emerald, Dec 11) ──────────────────────────
// qutenote.com/artists/join collects work before the app is ready. Her
// rulings: a light account (username, no birthday), artist name, city/state,
// Instagram + website, up to SIX finished cards (title optional; was five,
// her Dec 12 ruling), one rights checkbox. Cards ADD to the ones already
// there (the Artist profile's ADD CARDS), never replace them. No bio, no phone, no ID photo, no emails. Lands PENDING in
// the same admin review as app applications, cards IN_REVIEW alongside.
const WEB_MAX_CARDS = 6

// POST /artists/register
artistsRouter.post('/register', requireAuth, async (req: AuthRequest, res: Response) => {
  const { artistName, city, state, portfolioUrl, instagram, rightsConfirmed, cards } = req.body ?? {}

  if (typeof artistName !== 'string' || !artistName.trim()) return res.status(400).json({ error: 'What name do you go by?' })
  if (typeof city !== 'string' || !city.trim()) return res.status(400).json({ error: 'Which city are you in?' })
  if (rightsConfirmed !== true) return res.status(400).json({ error: 'Please confirm the work is yours.' })

  const list = Array.isArray(cards) ? cards : []
  const existing = await prisma.artistProfile.findUnique({ where: { userId: req.userId! } })
  // declined cards don't count against the six
  const kept = existing ? await prisma.artistCard.count({ where: { artistId: existing.id, status: { not: 'REJECTED' } } }) : 0
  // an artist who already has cards may send just an info edit (no new cards)
  if (list.length < 1 && kept < 1) return res.status(400).json({ error: 'Add at least one card.' })
  if (kept + list.length > WEB_MAX_CARDS) {
    return res.status(400).json({ error: `Up to ${WEB_MAX_CARDS} cards in all. You have room for ${Math.max(0, WEB_MAX_CARDS - kept)} more.` })
  }

  for (const c of list) {
    if (!c?.uploadId || typeof c.uploadId !== 'string') return res.status(400).json({ error: 'Every card needs a picture.' })
    const w = Number(c.width ?? 0)
    const h = Number(c.height ?? 0)
    if (w && h && (Math.max(w, h) < MIN_W || Math.min(w, h) < MIN_H)) {
      return res.status(400).json({
        error: `One card is too small to print (${w}x${h}). Cards need at least ${MIN_H} by ${MIN_W}, and ${IDEAL_H} by ${IDEAL_W} prints sharpest.`,
      })
    }
  }
  // the pictures must be this person's own uploads. Like the app's card
  // upload, uploadId holds the upload's full URL; its last segment is the id.
  const ids = list.map((c: any) => String(c.uploadId).split('/').pop() ?? '')
  const owned = await prisma.upload.count({ where: { id: { in: ids }, userId: req.userId! } })
  if (owned !== new Set(ids).size) return res.status(400).json({ error: 'One of those pictures is missing. Add it again.' })

  // an approved artist adding cards stays approved; anyone else is (back) in review
  const data = {
    artistName: artistName.trim().slice(0, 80),
    city: city.trim().slice(0, 80),
    state: typeof state === 'string' && state.trim() ? state.trim().slice(0, 40) : null,
    bio: existing?.bio ?? '',
    portfolioUrl: typeof portfolioUrl === 'string' && portfolioUrl.trim() ? portfolioUrl.trim().slice(0, 300) : null,
    instagram: typeof instagram === 'string' && instagram.trim() ? instagram.trim().replace(/^@/, '').slice(0, 60) : null,
    rightsConfirmed: true,
    ...(existing?.status === 'APPROVED'
      ? {}
      : { status: 'PENDING' as const, appliedAt: new Date(), reviewedAt: null, reviewNote: null }),
  }
  const profile = existing
    ? await prisma.artistProfile.update({ where: { id: existing.id }, data })
    : await prisma.artistProfile.create({ data: { ...data, userId: req.userId! } })

  const made = await Promise.all(list.map((c: any) =>
    prisma.artistCard.create({
      data: {
        artistId: profile.id,
        title: typeof c.title === 'string' ? c.title.trim().slice(0, 60) : '',
        uploadId: String(c.uploadId),
        width: c.width ? Number(c.width) : null,
        height: c.height ? Number(c.height) : null,
        fileName: typeof c.fileName === 'string' && c.fileName.trim() ? c.fileName.trim().slice(0, 160) : null,
        status: 'IN_REVIEW',
      },
    })
  ))

  // email Emerald + Bobby (her Dec 16 ask) when someone NEW registers, not when
  // an approved artist just adds cards; the in-app heads-up below still fires for both
  if (made.length && existing?.status !== 'APPROVED') {
    emailArtistSignup({ profileId: profile.id, artistName: profile.artistName, city: profile.city, state: profile.state,
      instagram: profile.instagram, portfolioUrl: profile.portfolioUrl, cards: made.length, where: 'website' })
      .catch((e) => console.error('[artist-signup-mail]', e?.message ?? e))
  }

  // in-app heads-up for the admins
  const admins = await prisma.user.findMany({ where: { isAdmin: true }, select: { id: true } })
  if (made.length) for (const a of admins) {
    await prisma.notification.create({
      data: {
        userId: a.id,
        type: 'ARTIST_APPLICATION',
        title: 'New artist from the website',
        body: `${profile.artistName ?? 'Someone'} from ${profile.city} sent ${made.length} card${made.length === 1 ? '' : 's'}.`,
      },
    }).catch(() => {})
  }

  return res.status(201).json({ data: { ...profile, cards: made } })
})

// GET /artists/public/gallery — the website's Artist gallery. No sign-in.
// Approved artists with their approved cards only; demo props never show.
artistsRouter.get('/public/gallery', async (_req, res: Response) => {
  const artists = await prisma.artistProfile.findMany({
    where: { status: 'APPROVED', cards: { some: { status: 'APPROVED' } }, ...(await hideDemoArtistsFor(undefined)) },
    orderBy: [{ featuredOrder: 'asc' }, { appliedAt: 'asc' }],
    select: {
      artistName: true, city: true, state: true, instagram: true, portfolioUrl: true,
      user: { select: { username: true, displayName: true } },
      cards: { where: { status: 'APPROVED' }, orderBy: { createdAt: 'asc' }, select: { id: true, title: true, uploadId: true } },
    },
    take: 200,
  })
  res.set('Cache-Control', 'public, max-age=300')
  return res.json({
    data: artists.map((a) => ({
      name: a.artistName || a.user.displayName,
      username: a.user.username,
      city: a.city,
      state: a.state,
      instagram: a.instagram,
      portfolioUrl: a.portfolioUrl,
      cards: a.cards.map((c) => ({ id: c.id, title: c.title, image: c.uploadId })),
    })),
  })
})

// ─── The artist's own side ───────────────────────────────────────────────────

// GET /artists/me — my application, my cards, my earnings
artistsRouter.get('/me', requireAuth, async (req: AuthRequest, res: Response) => {
  const profile = await prisma.artistProfile.findUnique({
    where: { userId: req.userId! },
    include: { cards: { orderBy: { createdAt: 'asc' } } },
  })
  if (!profile) return res.json({ data: null })
  const me = await prisma.user.findUnique({ where: { id: req.userId! }, select: { email: true } })
  const agreement = await agreementStatus(profile.id, me?.email)

  const month = monthKey()
  const [thisMonth, allTime] = await Promise.all([
    prisma.artistEarning.aggregate({
      where: { artistId: profile.id, createdAt: { gte: new Date(`${month}-01T00:00:00Z`) } },
      _sum: { amountCents: true },
    }),
    prisma.artistEarning.aggregate({ where: { artistId: profile.id }, _sum: { amountCents: true } }),
  ])

  const hearts = await heartCounts(profile.cards.map((c) => c.id))

  return res.json({
    data: {
      ...profile,
      cards: profile.cards.map((c) => ({ ...c, hearts: hearts[c.id] ?? 0 })),
      agreement,
      earnings: {
        thisMonthCents: thisMonth._sum.amountCents ?? 0,
        allTimeCents: allTime._sum.amountCents ?? 0,
        perCardCents: ARTIST_EARNING_CENTS,
      },
    },
  })
})

// PUT /artists/me/cards — submit exactly three print-ready cards for review
artistsRouter.put('/me/cards', requireAuth, async (req: AuthRequest, res: Response) => {
  const profile = await prisma.artistProfile.findUnique({ where: { userId: req.userId! } })
  if (!profile) return res.status(404).json({ error: 'Apply first.' })
  if (profile.status !== 'APPROVED') return res.status(403).json({ error: 'Your application is still being reviewed.' })

  const cards = Array.isArray(req.body?.cards) ? req.body.cards : []
  if (cards.length !== 3) return res.status(400).json({ error: 'Three cards, no more and no less.' })

  for (const c of cards) {
    if (!c?.title || typeof c.title !== 'string') return res.status(400).json({ error: 'Every card needs a title.' })
    if (!c?.uploadId) return res.status(400).json({ error: 'Every card needs a picture.' })
    const w = Number(c.width ?? 0)
    const h = Number(c.height ?? 0)
    // 6x8 at print resolution. Reject small files here with a friendly line.
    if (w && h && (Math.max(w, h) < MIN_W || Math.min(w, h) < MIN_H)) {
      return res.status(400).json({
        error: `"${c.title}" is too small to print (${w}x${h}). Cards need at least ${MIN_W} by ${MIN_H}, and ${IDEAL_W} by ${IDEAL_H} prints sharpest.`,
      })
    }
  }

  await prisma.artistCard.deleteMany({ where: { artistId: profile.id, status: { not: 'APPROVED' } } })
  const made = await Promise.all(cards.map((c: any) =>
    prisma.artistCard.create({
      data: {
        artistId: profile.id,
        title: String(c.title).slice(0, 60),
        uploadId: String(c.uploadId),
        width: c.width ? Number(c.width) : null,
        height: c.height ? Number(c.height) : null,
        status: 'IN_REVIEW',
      },
    })
  ))

  const admins = await prisma.user.findMany({ where: { isAdmin: true }, select: { id: true } })
  for (const a of admins) {
    await prisma.notification.create({
      data: { userId: a.id, type: 'ARTIST_APPLICATION', title: 'Cards waiting for review', body: `${made.length} new cards from ${profile.city}.` },
    }).catch(() => {})
  }

  return res.json({ data: made })
})

// ─── The Artist Partner Agreement (Dec 13 2026) ──────────────────────────────

// GET /artists/agreement — the words, exactly as they will be signed
// Signed in: the words for THIS artist (a few founding artists have their own terms).
artistsRouter.get('/agreement', async (req: AuthRequest, res: Response) => {
  let paid = false
  const h = req.headers.authorization
  if (h?.startsWith('Bearer ')) {
    try {
      const { userId } = verifyToken(h.slice(7))
      paid = !!(await prisma.artistProfile.findUnique({ where: { userId }, select: { paidArtist: true } }))?.paidArtist
    } catch { /* not signed in: the standard words */ }
  }
  const t = termsFor(paid)
  return res.json({ data: { version: t.version, ...t.text } })
})

const clientIp = (req: AuthRequest) => (req.ip || '').replace(/^::ffff:/, '').slice(0, 64) || null
const fileVersionOf = (uploadId: string) => String(uploadId).split('/').pop() ?? uploadId

// POST /artists/agreement/sign
//   { version, legalName, consent: true, cards: [{ id, year?, restrictions? }] }
// Signs Schedule A = every card of theirs still in play (not rejected). The
// signature row is never edited afterwards; new cards mean a new signature.
artistsRouter.post('/agreement/sign', requireAuth, async (req: AuthRequest, res: Response) => {
  const { version, legalName, consent } = req.body ?? {}
  const paidRow = await prisma.artistProfile.findUnique({ where: { userId: req.userId! }, select: { paidArtist: true } })
  const terms = termsFor(paidRow?.paidArtist)
  if (version !== terms.version) return res.status(409).json({ error: 'The agreement was just updated. Reload the page to read the new version.' })
  if (consent !== true) return res.status(400).json({ error: 'Tick the box to agree to sign electronically.' })
  const name = typeof legalName === 'string' ? legalName.trim().replace(/\s+/g, ' ').slice(0, 120) : ''
  if (name.length < 3 || !/\s/.test(name)) return res.status(400).json({ error: 'Type your full legal name, first and last.' })

  const profile = await prisma.artistProfile.findUnique({ where: { userId: req.userId! } })
  if (!profile) return res.status(404).json({ error: 'Register as an artist first.' })
  const cards = await prisma.artistCard.findMany({ where: { artistId: profile.id, status: { not: 'REJECTED' } }, orderBy: { createdAt: 'asc' } })
  if (!cards.length) return res.status(400).json({ error: 'Add a card first.' })
  if (cards.length > MAX_SCHEDULE_IMAGES) return res.status(400).json({ error: `The agreement covers up to ${MAX_SCHEDULE_IMAGES} images.` })

  const extra: Record<string, { year?: unknown; restrictions?: unknown }> = Object.fromEntries(
    (Array.isArray(req.body?.cards) ? req.body.cards : []).map((c: any) => [String(c?.id), c]))
  const thisYear = new Date().getFullYear()
  for (const c of cards) {
    const e = extra[c.id]
    if (!e) continue
    const y = e.year === '' || e.year == null ? null : Number(e.year)
    if (y !== null && (!Number.isInteger(y) || y < 1900 || y > thisYear)) return res.status(400).json({ error: `"${c.title || 'Untitled'}": the year looks off.` })
    const r = typeof e.restrictions === 'string' ? e.restrictions.trim().slice(0, 300) : ''
    await prisma.artistCard.update({ where: { id: c.id }, data: { year: y, restrictions: r || null } })
    c.year = y; c.restrictions = r || null
  }

  const credit = [profile.artistName, profile.instagram ? `@${profile.instagram}` : null].filter(Boolean).join(' \u00b7 ')
  const schedule: ScheduleItem[] = cards.map((c) => ({
    cardId: c.id, title: c.title, year: c.year ?? null,
    fileName: c.fileName || `${(c.title || 'card').replace(/[^a-z0-9]+/gi, '-').toLowerCase()}`,
    fileVersion: fileVersionOf(c.uploadId), credit, restrictions: c.restrictions ?? '', uploadId: c.uploadId,
  }))
  const row = await prisma.artistAgreement.create({
    data: {
      artistId: profile.id, version: terms.version, legalName: name, schedule: schedule as any,
      textHash: agreementHash(name, schedule, terms.version), ip: clientIp(req),
      userAgent: String(req.headers['user-agent'] ?? '').slice(0, 300) || null,
    },
  })
  emailAgreement(row.id).catch((e) => console.error('[agreement-mail]', e?.message ?? e))
  return res.status(201).json({ data: { id: row.id, signedAt: row.signedAt } })
})

// GET /artists/agreement/pdf — your newest signed copy
artistsRouter.get('/agreement/pdf', requireAuth, async (req: AuthRequest, res: Response) => {
  const profile = await prisma.artistProfile.findUnique({ where: { userId: req.userId! } })
  const a = profile ? await latestAgreement(profile.id) : null
  if (!a) return res.status(404).json({ error: 'Nothing signed yet.' })
  const pdf = await buildAgreementPdf({ legalName: a.legalName, signedAt: a.signedAt, schedule: a.schedule as unknown as ScheduleItem[], textHash: a.textHash, ip: a.ip, countersignedAt: a.countersignedAt, countersignedBy: a.countersignedBy, version: a.version })
  res.setHeader('Content-Type', 'application/pdf')
  res.setHeader('Content-Disposition', 'inline; filename="QuteNote-Artist-Partner-Agreement.pdf"')
  return res.send(pdf)
})

// PUT /artists/me/paypal — where their money goes (paid by hand for now)
// fix a typo in one of your own card titles (her Dec 12 pen-to-edit note)
artistsRouter.patch('/me/cards/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 60) : null
  if (title === null) return res.status(400).json({ error: 'Send a title.' })
  const profile = await prisma.artistProfile.findUnique({ where: { userId: req.userId! } })
  if (!profile) return res.status(404).json({ error: 'No artist profile.' })
  const r = await prisma.artistCard.updateMany({ where: { id: String(req.params.id), artistId: profile.id }, data: { title } })
  if (!r.count) return res.status(404).json({ error: 'That card is not yours.' })
  return res.json({ data: { id: req.params.id, title } })
})

artistsRouter.put('/me/paypal', requireAuth, async (req: AuthRequest, res: Response) => {
  const email = String(req.body?.paypalEmail ?? '').trim()
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return res.status(400).json({ error: "That doesn't look like an email." })
  const profile = await prisma.artistProfile.findUnique({ where: { userId: req.userId! } })
  if (!profile) return res.status(404).json({ error: 'Apply first.' })
  const updated = await prisma.artistProfile.update({ where: { id: profile.id }, data: { paypalEmail: email } })
  return res.json({ data: { paypalEmail: updated.paypalEmail } })
})

// ─── Finding artists ─────────────────────────────────────────────────────────

// GET /artists/cities — every city with at least one approved artist
artistsRouter.get('/cities', requireAuth, async (req: AuthRequest, res: Response) => {
  const rows = await prisma.artistProfile.groupBy({
    by: ['city'],
    where: { status: 'APPROVED', ...(await hideDemoArtistsFor(req.userId)) },
    _count: { city: true },
    orderBy: { _count: { city: 'desc' } },
  })
  return res.json({ data: rows.map((r) => ({ city: r.city, artists: r._count.city })) })
})

// GET /artists?city=Austin — approved artists in a city (city match is loose
// so "austin" and "Austin " both land)
// POST /artists/recommend { handle, city, state } — "Know one?" on a town
// with no artists (Emerald, Dec 18 night). Saved for the team to reach out;
// the admins get an in-app heads-up.
artistsRouter.post('/recommend', requireAuth, async (req: AuthRequest, res: Response) => {
  const handle = String(req.body?.handle ?? '').trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/^@+/, '').replace(/[/?#].*$/, '')
  const city = String(req.body?.city ?? '').trim().slice(0, 80)
  const state = req.body?.state ? String(req.body.state).trim().slice(0, 20) : null
  if (!/^[A-Za-z0-9._]{1,30}$/.test(handle)) return res.status(400).json({ error: 'That doesn’t look like an Instagram handle.' })
  if (!city) return res.status(400).json({ error: 'Which town?' })
  const dupe = await prisma.artistRecommendation.findFirst({ where: { userId: req.userId!, handle: { equals: handle, mode: 'insensitive' } } })
  if (!dupe) {
    await prisma.artistRecommendation.create({ data: { userId: req.userId!, handle, city, state } })
    const admins = await prisma.user.findMany({ where: { isAdmin: true }, select: { id: true } })
    for (const a of admins) {
      await prisma.notification.create({
        data: { userId: a.id, type: 'ARTIST_APPLICATION', title: 'Artist recommended', body: `@${handle} in ${city}${state ? `, ${state}` : ''}. Reach out on Instagram.` },
      }).catch(() => {})
    }
  }
  return res.json({ data: { handle } })
})

// GET /artists/recommendations (admins) — the reach-out list, newest first
artistsRouter.get('/recommendations', requireAuth, async (req: AuthRequest, res: Response) => {
  const me = await prisma.user.findUnique({ where: { id: req.userId! }, select: { isAdmin: true } })
  if (!me?.isAdmin) return res.status(403).json({ error: 'Admins only.' })
  const rows = await prisma.artistRecommendation.findMany({ orderBy: { createdAt: 'desc' }, take: 300, select: { id: true, handle: true, city: true, state: true, createdAt: true, contactedAt: true, user: { select: { username: true } } } })
  return res.json({ data: rows })
})

artistsRouter.get('/', requireAuth, async (req: AuthRequest, res: Response) => {
  const city = String(req.query.city ?? '').trim()
  // Dec 11: matched loosely by town, so the map's "Santa Fe" finds an artist
  // who typed "Santa Fe, NM" (it used to find nobody).
  const all = await prisma.artistProfile.findMany({
    where: { status: 'APPROVED', ...(await hideDemoArtistsFor(req.userId)) },
    select: { ...publicArtist, cards: { where: { status: 'APPROVED' }, select: { id: true, title: true, uploadId: true, sentCount: true } } },
    take: 500,
  })
  const artists = (city ? all.filter((a) => cityKey(a.city) === cityKey(city)) : all).slice(0, 60)
  return res.json({ data: artists })
})

// GET /artists/featured — this month's five, in her order
artistsRouter.get('/featured', requireAuth, async (req: AuthRequest, res: Response) => {
  const artists = await prisma.artistProfile.findMany({
    where: { status: 'APPROVED', featuredMonth: monthKey(), ...(await hideDemoArtistsFor(req.userId)) },
    orderBy: { featuredOrder: 'asc' },
    select: { ...publicArtist, cards: { where: { status: 'APPROVED' }, select: { id: true, title: true, uploadId: true, sentCount: true } } },
    take: 5,
  })
  return res.json({ data: artists })
})

// GET /artists/:username — the public profile a stranger sees: name, handle,
// city, two counts and the cards for sale. Nothing else.
artistsRouter.get('/:username', requireAuth, async (req: AuthRequest, res: Response) => {
  const user = await prisma.user.findUnique({
    where: { username: String(req.params.username).toLowerCase() },
    select: { id: true, username: true, displayName: true, avatarUrl: true },
  })
  if (!user) return res.status(404).json({ error: 'No artist by that name.' })

  const profile = await prisma.artistProfile.findUnique({
    where: { userId: user.id },
    include: { cards: { where: { status: 'APPROVED' }, orderBy: { createdAt: 'asc' } } },
  })
  if (!profile || profile.status !== 'APPROVED') return res.status(404).json({ error: 'No artist by that name.' })

  const [cardsSent, postcardsSent, hearts, saved] = await Promise.all([
    prisma.artistCard.aggregate({ where: { artistId: profile.id }, _sum: { sentCount: true } }),
    prisma.note.count({ where: { senderId: user.id, status: { in: ['SENT', 'PRINTED'] } } }),
    heartCounts(profile.cards.map((c) => c.id)),
    prisma.savedItem.findMany({
      where: { userId: req.userId!, OR: [{ targetType: 'ARTIST', targetId: profile.id }, { targetType: 'ARTIST_CARD', targetId: { in: profile.cards.map((c) => c.id) } }] },
      select: { targetType: true, targetId: true },
    }),
  ])

  const savedSet = new Set(saved.map((s) => `${s.targetType}:${s.targetId}`))
  const myHearts = await prisma.heart.findMany({
    where: { userId: req.userId!, targetType: 'ARTIST_CARD', targetId: { in: profile.cards.map((c) => c.id) } },
    select: { targetId: true },
  })
  const mine = new Set(myHearts.map((h) => h.targetId))

  return res.json({
    data: {
      user,
      artistName: profile.artistName,
      city: profile.city,
      state: profile.state,
      bio: profile.bio,
      instagram: profile.instagram,
      portfolioUrl: profile.portfolioUrl,
      cardsSent: cardsSent._sum.sentCount ?? 0,
      postcardsSent,
      savedArtist: savedSet.has(`ARTIST:${profile.id}`),
      artistId: profile.id,
      cards: profile.cards.map((c) => ({
        id: c.id, title: c.title, uploadId: c.uploadId, sentCount: c.sentCount,
        hearts: hearts[c.id] ?? 0,
        heartedByMe: mine.has(c.id),
        savedByMe: savedSet.has(`ARTIST_CARD:${c.id}`),
      })),
    },
  })
})

// ─── Hearts and saves ────────────────────────────────────────────────────────

// POST /artists/cards/:id/heart — toggle
artistsRouter.post('/cards/:id/heart', requireAuth, async (req: AuthRequest, res: Response) => {
  const targetId = String(req.params.id)
  const existing = await prisma.heart.findUnique({
    where: { userId_targetType_targetId: { userId: req.userId!, targetType: 'ARTIST_CARD', targetId } },
  }).catch(() => null)
  if (existing) {
    await prisma.heart.delete({ where: { id: existing.id } })
  } else {
    await prisma.heart.create({ data: { userId: req.userId!, targetType: 'ARTIST_CARD', targetId } })
  }
  const count = await prisma.heart.count({ where: { targetType: 'ARTIST_CARD', targetId } })
  return res.json({ data: { hearted: !existing, count } })
})

// POST /artists/save — toggle a saved card or a saved artist
artistsRouter.post('/save', requireAuth, async (req: AuthRequest, res: Response) => {
  const targetType = req.body?.targetType === 'ARTIST' ? 'ARTIST' : 'ARTIST_CARD'
  const targetId = String(req.body?.targetId ?? '')
  if (!targetId) return res.status(400).json({ error: 'Nothing to save.' })
  const existing = await prisma.savedItem.findUnique({
    where: { userId_targetType_targetId: { userId: req.userId!, targetType, targetId } },
  }).catch(() => null)
  if (existing) await prisma.savedItem.delete({ where: { id: existing.id } })
  else await prisma.savedItem.create({ data: { userId: req.userId!, targetType, targetId } })
  return res.json({ data: { saved: !existing } })
})

// GET /artists/saved/mine — the Saved tab
artistsRouter.get('/saved/mine', requireAuth, async (req: AuthRequest, res: Response) => {
  const rows = await prisma.savedItem.findMany({ where: { userId: req.userId! }, orderBy: { createdAt: 'desc' } })
  const cardIds = rows.filter((r) => r.targetType === 'ARTIST_CARD').map((r) => r.targetId)
  const artistIds = rows.filter((r) => r.targetType === 'ARTIST').map((r) => r.targetId)
  const [cards, artists] = await Promise.all([
    prisma.artistCard.findMany({ where: { id: { in: cardIds }, status: 'APPROVED' }, include: { artist: { select: publicArtist } } }),
    prisma.artistProfile.findMany({ where: { id: { in: artistIds }, status: 'APPROVED' }, select: publicArtist }),
  ])
  return res.json({ data: { cards, artists } })
})

// ─── helpers ─────────────────────────────────────────────────────────────────

async function heartCounts(cardIds: string[]): Promise<Record<string, number>> {
  if (!cardIds.length) return {}
  const rows = await prisma.heart.groupBy({
    by: ['targetId'],
    where: { targetType: 'ARTIST_CARD', targetId: { in: cardIds } },
    _count: { targetId: true },
  })
  return Object.fromEntries(rows.map((r) => [r.targetId, r._count.targetId]))
}
