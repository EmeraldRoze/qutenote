// The Library of Congress adapter (Emerald's "From the Archives", Dec 4 2026).
//
// Everything in here was learned the hard way against the live API:
//
//  * NEVER search by place name as free text. `q=santa fe new mexico` returns
//    1,059 records full of the Santa Fe RAILROAD and 2003 chain stores.
//    `fa=location:santa fe` returns 51, every one the actual city. The
//    location facet is the whole feature.
//  * loc.gov is slow and flaky. Ask for 25 at a time, allow 2 minutes, pause
//    between calls, and retry when the body comes back empty — an empty body
//    is the normal failure, not an error status.
//  * Some responses contain raw control characters inside JSON strings, which
//    is illegal JSON and makes JSON.parse throw. They have to be stripped.
//  * Search results carry NO rights information. Rights live on the item
//    record, so they are verified at approval time, never assumed here.
//  * The easy JPEG derivatives top out around 1024px, far below the 1875x1275
//    print floor. The real file is the master TIFF, which can be 140MB, so it
//    is only ever fetched for a print she has actually approved.

const UA = 'QuteNote archival harvester (public-domain research)'
import OLD_MAIL_BAKED from './oldMail.json'

const BASE = 'https://www.loc.gov'

// Collections that answer a location search with something that is not a
// picture of the place. Dropped before anything is verified, because
// verifying one costs about 50 seconds.
//
// The card catalog was found on Dec 5: Austin returned 89 records and 79 of
// them failed the size gate. They were right to fail — they are scans of
// typed index cards from the folk-music catalog, about 70KB each — but they
// had already burned the whole four-page search budget, so Austin ended up
// with 6 prints out of a city that has far more.
const JUNK_COLLECTIONS = /card catalog/i

export type LocCandidate = {
  sourceId: string
  sourceUrl: string
  title: string
  year: number | null
  dateText: string | null
  collection: string | null
  previewUrl: string
  largestKnownUrl: string
  partof: string[]
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** loc.gov sometimes emits raw control characters inside JSON strings. */
function parseLoose(text: string): any {
  const cleaned = text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ' ')
  return JSON.parse(cleaned)
}

/** One request, with the retries loc.gov needs to be usable. */
async function getJson(url: string, attempts = 5): Promise<any | null> {
  for (let i = 0; i < attempts; i++) {
    // Backs off hard. After an hour of harvesting loc.gov starts refusing
    // outright, and Chicago came back with nothing on Dec 5 because three
    // quick tries all landed inside the same cold shoulder.
    if (i > 0) await sleep(5000 * i * i)
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': UA, Accept: 'application/json' },
        signal: AbortSignal.timeout(120_000),
      })
      if (!res.ok) continue
      const text = await res.text()
      if (text.length < 200) continue // the usual failure: an empty body
      return parseLoose(text)
    } catch {
      // fall through to the next attempt
    }
  }
  return null
}

function pickImages(raw: unknown): { preview: string; largest: string } | null {
  if (!Array.isArray(raw)) return null
  const urls = raw
    .filter((u): u is string => typeof u === 'string')
    .map((u) => u.split('#')[0])
    .filter((u) => u.startsWith('http'))
  if (!urls.length) return null
  // loc.gov's derivative suffixes, smallest to largest: _150px / t.gif, then
  // r.jpg (640), then v.jpg (1024).
  const big = urls.find((u) => u.endsWith('v.jpg')) || urls.find((u) => u.endsWith('r.jpg')) || urls[urls.length - 1]
  const small = urls.find((u) => u.endsWith('r.jpg')) || big
  return { preview: small, largest: big }
}

function yearFrom(date: unknown): number | null {
  const m = String(date ?? '').match(/\b(1[6-9]\d{2}|20\d{2})\b/)
  return m ? Number(m[1]) : null
}

function idFrom(url: unknown): string | null {
  const m = String(url ?? '').match(/\/item\/([^/]+)\/?/)
  return m ? m[1] : null
}

/**
 * Pull candidates for one place. `locFacet` is the Library's own location tag
 * (for example "santa fe"), never a sentence we made up.
 */
export async function harvestLoc(opts: {
  locFacet: string
  earliestYear: number
  cutoffYear: number
  /** Two-letter state. "portland" alone matches Oregon AND Maine. */
  stateName?: string | null
  maxPages?: number
}): Promise<LocCandidate[]> {
  const { locFacet, earliestYear, cutoffYear, stateName, maxPages = 6 } = opts
  const wantState = (stateName ?? '').trim().toLowerCase()
  const out: LocCandidate[] = []
  const seen = new Set<string>()

  for (let page = 1; page <= maxPages; page++) {
    // TWO facets, pipe-joined. The second one confines the search to the
    // Prints & Photographs Division, which is where printable photographs
    // and their masters actually live. Measured Dec 5 on every one of her
    // towns before it was adopted, and it is nearly free:
    //   Santa Fe 51 -> 51, Brooklyn 307 -> 306, Los Angeles 1493 -> 1492,
    //   Chicago 5613 -> 5460, Portland 358 -> 343.
    // Austin is the reason it exists: 552 -> 133, because the other 419 are
    // typed index cards from a folk-music catalog that answer a location
    // search and are not pictures of anywhere. Without this, a four-page
    // search spent its whole budget on them and Austin looked like a city
    // with six old photographs.
    // The colon and pipe are written literally; loc.gov wants them that way.
    const url =
      `${BASE}/photos/?fa=location:${encodeURIComponent(locFacet)}` +
      `%7Cpartof:prints%20and%20photographs%20division` +
      `&dates=${earliestYear}/${cutoffYear - 1}` +
      `&fo=json&c=25&sp=${page}&at=results,pagination`

    if (page > 1) await sleep(5000) // loc.gov starts refusing without a pause
    const data = await getJson(url)
    // One refused page must never end the town. Before Dec 5 this was a
    // `break`, so a stumble on page 1 reported the whole city as empty.
    if (!data) continue

    const results: any[] = Array.isArray(data.results) ? data.results : []
    if (!results.length) continue

    for (const r of results) {
      const sourceId = idFrom(r.id) || idFrom(r.url)
      if (!sourceId || seen.has(sourceId)) continue
      const imgs = pickImages(r.image_url)
      if (!imgs) continue // nothing to show her in the deck
      const formats: string[] = Array.isArray(r.online_format) ? r.online_format : []
      if (formats.length && !formats.includes('image')) continue

      const partof: string[] = Array.isArray(r.partof) ? r.partof.map((x: unknown) => String(x)) : []
      if (partof.some((x) => JUNK_COLLECTIONS.test(x))) continue

      // Same town name, wrong state. Only rejects when the record actually
      // says a state, so an untagged record is never thrown away for it.
      if (wantState) {
        const states = (Array.isArray(r.location_state) ? r.location_state : [r.location_state])
          .filter(Boolean)
          .map((x: unknown) => String(x).toLowerCase())
        if (states.length && !states.some((st: string) => st.includes(wantState))) continue
      }

      seen.add(sourceId)
      out.push({
        sourceId,
        sourceUrl: typeof r.url === 'string' ? r.url : `${BASE}/item/${sourceId}/`,
        title: String(r.title ?? 'Untitled').trim().slice(0, 300),
        year: yearFrom(r.date),
        dateText: r.date ? String(r.date).slice(0, 60) : null,
        collection: partof.length ? partof[0].slice(0, 120) : null,
        partof,
        previewUrl: imgs.preview,
        largestKnownUrl: imgs.largest,
      })
    }

    const last = data?.pagination?.last
    if (!last || !String(last).includes(`sp=`)) break
    const lastPage = Number(String(last).match(/sp=(\d+)/)?.[1] ?? page)
    if (page >= lastPage) break
  }

  return out
}

const PD_PHRASES = [
  'public domain',
  'no known restrictions',
  'free to use and reuse',
  'no known copyright',
  'cc0',
]

export type LocRights = {
  ok: boolean
  rightsText: string
  creditLine: string
  masterUrl: string | null
  width: number | null
  height: number | null
}

function stripTags(s: string): string {
  return s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
}

/**
 * Verify one item is genuinely public domain and find its real master file.
 * Called only when Emerald approves a print, never during harvest: these cards
 * are sold, so a print is never trusted on the strength of its collection.
 */
export async function verifyLocItem(sourceId: string): Promise<LocRights | null> {
  const data = await getJson(`${BASE}/item/${encodeURIComponent(sourceId)}/?fo=json&at=item,resources`)
  if (!data) return null

  const item = data.item ?? {}
  const rightsRaw = [item.rights, item.rights_advisory, item.rights_information]
    .flat()
    .filter(Boolean)
    .map((x: unknown) => stripTags(String(x)))
    .join(' | ')
  const haystack = rightsRaw.toLowerCase()
  const ok = PD_PHRASES.some((p) => haystack.includes(p))

  // The archive's own credit line, printed small on the back of the card.
  const creditMatch = rightsRaw.match(/Credit Line:\s*([^|]+)/i)
  const creditLine = (creditMatch?.[1] ?? 'Library of Congress, Prints & Photographs Division').trim().slice(0, 300)

  // Walk the file list for the biggest thing on offer. The master TIFF often
  // reports 0x0 in the metadata even though it is the largest file there.
  let masterUrl: string | null = null
  let width: number | null = null
  let height: number | null = null
  let bestPixels = -1
  const resources: any[] = Array.isArray(data.resources) ? data.resources : []
  for (const res of resources) {
    const groups: any[] = Array.isArray(res.files) ? res.files : []
    for (const group of groups) {
      const variants: any[] = Array.isArray(group) ? group : [group]
      for (const v of variants) {
        const u = typeof v?.url === 'string' ? v.url : null
        if (!u) continue
        const w = Number(v.width) || 0
        const h = Number(v.height) || 0
        const isTiff = /\.tiff?$/i.test(u) || String(v.mimetype ?? '').includes('tiff')
        // A master TIFF wins outright; otherwise the largest pixel count wins.
        const score = isTiff ? Number.MAX_SAFE_INTEGER - 1 : w * h
        if (score > bestPixels) {
          bestPixels = score
          masterUrl = u
          width = w || null
          height = h || null
        }
      }
    }
  }

  return { ok, rightsText: rightsRaw.slice(0, 2000) || 'No rights statement found', creditLine, masterUrl, width, height }
}

/**
 * How big the master file is, without downloading it.
 *
 * The item record usually reports the master TIFF as 0x0, so pixel dimensions
 * cannot be trusted as a size check. File size can: a real archival master is
 * tens of megabytes, while a thumbnail-grade scan is well under one. This is
 * a cheap way to keep prints that would later fail the print floor out of
 * Emerald's deck entirely.
 */
export async function masterByteSize(url: string): Promise<number | null> {
  try {
    const res = await fetch(url, {
      method: 'HEAD',
      headers: { 'User-Agent': UA },
      signal: AbortSignal.timeout(45_000),
    })
    if (!res.ok) return null
    const len = Number(res.headers.get('content-length'))
    return Number.isFinite(len) && len > 0 ? len : null
  } catch {
    return null
  }
}

/**
 * Collections the Library clears as a whole.
 *
 * An item lookup against loc.gov takes about fifty seconds, so checking every
 * candidate one at a time would mean forty minutes per town. These are
 * collections whose rights statement is written about the entire collection,
 * not a single item, quoted from the Library's own wording. Matching one of
 * these clears a print without a second request.
 *
 * Nothing goes in this list that has not been read from a real item record
 * first. Anything not matched here still takes the slow, per-item route.
 */
export const CLEARED_COLLECTIONS: { match: RegExp; rights: string; credit: string }[] = [
  {
    match: /farm security administration|office of war information/i,
    rights:
      'The contents of the Library of Congress Farm Security Administration/Office of War Information ' +
      'Black-and-White Negatives are in the public domain and are free to use and reuse.',
    credit:
      'Library of Congress, Prints & Photographs Division, ' +
      'Farm Security Administration/Office of War Information Collection',
  },
  // DELIBERATELY NOT HERE: the Detroit Publishing Company collection. Its
  // statement reads "many of the papers ... are in the public domain or have
  // no known copyright restrictions" — "many", not all, and hedged with "or".
  // That is not a blanket clearance, so every Detroit Publishing print takes
  // the slow per-item route, where the record does say "No known restrictions
  // on publication". Checked on Dec 5 2026 against item 2016818127, not
  // assumed from the collection's reputation.
]

export function clearByCollection(partof: string[]): { rights: string; credit: string } | null {
  const hay = partof.join(' | ')
  for (const c of CLEARED_COLLECTIONS) {
    if (c.match.test(hay)) return { rights: c.rights, credit: c.credit }
  }
  return null
}

/**
 * The shape of a candidate, read from its small preview file.
 *
 * Used to keep panoramas out of her deck (Emerald, Dec 5: "let's keep
 * panorama's out for now"). A 5:1 panorama mounted on a 6x4 card is a thin
 * strip stranded in the middle, and cropping one would break her rule that a
 * print is never cropped. So they are dropped before she sees them.
 *
 * The preview is a few tens of kilobytes from a CDN, so this is fast, unlike
 * the item lookups.
 */
export async function previewAspect(url: string): Promise<number | null> {
  const look = await inspectPreview(url)
  return look?.aspect ?? null
}

/**
 * One look at the small preview, giving back both things worth knowing about
 * it: its shape, and a fingerprint of what it actually shows.
 *
 * The fingerprint is a 16x16 grey thumbnail. Two prints are the same picture
 * when their thumbnails match cell for cell, and NOTHING ELSE can tell you
 * that. Captions certainly cannot: of 17 prints sharing a town, a caption and
 * a year on Dec 5, exactly ONE was the same photograph. The other 16 were
 * separate frames an FSA photographer shot of the same subject and filed under
 * the same words. Collapsing those by caption would have thrown away sixteen
 * real pictures.
 */
export type PreviewLook = { aspect: number; fingerprint: Buffer; cropBox: string | null }

export async function inspectPreview(url: string): Promise<PreviewLook | null> {
  try {
    const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(45_000) })
    if (!res.ok) return null
    const buf = Buffer.from(await res.arrayBuffer())
    const sharp = (await import('sharp')).default
    const { width, height } = await sharp(buf).metadata()
    if (!width || !height) return null
    const fingerprint = await sharp(buf).greyscale().resize(16, 16, { fit: 'fill' }).raw().toBuffer()
    const cropBox = await findContentBox(buf)
    return { aspect: width / height, fingerprint, cropBox }
  } catch {
    return null
  }
}

/**
 * Where the picture actually starts, inside a scan that carries the black
 * unexposed edge of the negative around it (the film rebate).
 *
 * The printing step has always cut this off, so the mailed card is clean. The
 * SWIPE DECK was showing the raw scan, black frame and all, so she was judging
 * pictures that looked nothing like the card they become (her note, Dec 5:
 * 240 of 312 prints have a mostly-black outer edge). Measuring it here, on the
 * preview that is already being downloaded, lets the deck show the same crop
 * the printer will make, for free.
 *
 * Returned as "left,top,right,bottom" insets in fractions of the whole, which
 * drops straight into a CSS inset() with no arithmetic in the app.
 */
export async function findContentBox(buf: Buffer): Promise<string | null> {
  try {
    const sharp = (await import('sharp')).default
    const { data, info } = await sharp(buf).resize({ width: 400, fit: 'inside' }).greyscale().raw()
      .toBuffer({ resolveWithObject: true })
    const w = info.width, h = info.height
    const at = (x: number, y: number) => data[y * w + x]
    const DARK = 62 // 0-255; the rebate sits well below this
    const rowBright = (y: number) => { let s = 0; for (let x = 0; x < w; x++) s += at(x, y); return s / w }
    const colBright = (x: number) => { let s = 0; for (let y = 0; y < h; y++) s += at(x, y); return s / h }

    let top = 0, bottom = h - 1, left = 0, right = w - 1
    while (top < h - 1 && rowBright(top) < DARK) top++
    while (bottom > top && rowBright(bottom) < DARK) bottom--
    while (left < w - 1 && colBright(left) < DARK) left++
    while (right > left && colBright(right) < DARK) right--

    // If the walk would eat more than a third of the picture the detection is
    // probably wrong, and a wrong crop is worse than a black edge.
    if ((right - left + 1) / w < 0.65 || (bottom - top + 1) / h < 0.65) return null
    if (top === 0 && left === 0 && bottom === h - 1 && right === w - 1) return null // nothing to cut

    // A real film rebate is a thin frame: across her towns the cuts measure
    // 2% to 7% a side. Anything claiming more than 12% is not a rebate, it is
    // a picture that happens to be dark at that edge, and cutting it would
    // take the photograph. Found on a 1942 Chicago church interior, where the
    // dark top of the frame drove the walk 20% into the picture.
    // So a side that overreaches is simply not cut.
    const MAX_SIDE = 0.12
    const pad = 2 // probe pixels of safety, so no dark fringe survives
    const f = (n: number) => {
      const v = Math.max(0, n)
      return (v > MAX_SIDE ? 0 : v).toFixed(4)
    }
    const box = [
      f((left + pad) / w),
      f((top + pad) / h),
      f((w - 1 - right + pad) / w),
      f((h - 1 - bottom + pad) / h),
    ]
    if (box.every((v) => Number(v) === 0)) return null
    return box.join(',')
  } catch {
    return null
  }
}

/** Mean per-cell difference of two fingerprints, 0 (identical) to 255. */
export function fingerprintDistance(a: Buffer, b: Buffer): number {
  if (a.length !== b.length || !a.length) return 255
  let total = 0
  for (let i = 0; i < a.length; i++) total += Math.abs(a[i] - b[i])
  return total / a.length
}

/**
 * Work out a master file's address from a derivative's, without asking.
 *
 * loc.gov files follow a fixed shape:
 *   .../storage-services/service/pnp/fsa/8d14000/8d14900/8d14942v.jpg   (1024px)
 *   .../storage-services/master/pnp/fsa/8d14000/8d14900/8d14942u.tif    (139MB)
 *
 * This matters because a collection cleared as a whole skips the item lookup,
 * and the item lookup is also where the master address comes from. Without
 * this, blanket-cleared prints were judged on a thumbnail and thrown out as
 * "too small" — which silently binned the best FSA photographs in Santa Fe.
 * Caller must still confirm the derived address exists.
 */
export function deriveMasterUrl(derivativeUrl: string): string | null {
  if (!derivativeUrl.includes('/service/')) return null
  const m = derivativeUrl.match(/^(.*)\/([^/]+?)[rv]\.jpg$/i)
  if (!m) return null
  return `${m[1].replace('/service/', '/master/')}/${m[2]}u.tif`
}

// ---- Old mail for the admin home (Emerald, Dec 16 2026) --------------------
// Vintage post office, mailbox and mail-carrier photos from the Farm Security
// Administration / Office of War Information negatives, a collection that is
// public domain as a whole (see CLEARED_COLLECTIONS). Shown only on the admin
// home, never printed. Fetched at most once a day; a bad day at loc.gov just
// means the admin falls back to the mail photos already in our archive.
export type OldMail = { title: string; year: number | null; url: string; sourceUrl: string }
const OLD_MAIL_QUERIES = ['post office', 'mailbox', 'mail carrier', 'rural free delivery', 'mail']
const OLD_MAIL_TITLE = /mail|post office|postmaster|postman|letter carrier|r\.f\.d/i
let oldMailCache: { at: number; items: OldMail[] } | null = null
// The admin home serves the BAKED list (oldMail.json, 165 photos, Dec 16):
// loc.gov's search does not answer from DigitalOcean (25s, then nothing), so
// the live fetch left the picture blank. The photos themselves load straight
// from tile.loc.gov in the browser. Re-bake by running fetchOldMailPhotos()
// on a laptop and writing its result to oldMail.json.
export async function oldMailPhotos(): Promise<OldMail[]> {
  return OLD_MAIL_BAKED as OldMail[]
}

export async function fetchOldMailPhotos(): Promise<OldMail[]> {
  if (oldMailCache && Date.now() - oldMailCache.at < 24 * 3600_000) return oldMailCache.items
  const seen = new Set<string>()
  const items: OldMail[] = []
  for (const q of OLD_MAIL_QUERIES) {
    const data = await getJson(
      `${BASE}/photos/?q=${encodeURIComponent(q)}` +
      `&fa=partof:farm%20security%20administration/office%20of%20war%20information%20black-and-white%20negatives` +
      `&fo=json&c=60&at=results`, 2)
    for (const r of data?.results ?? []) {
      const img = pickImages(r.image_url)
      const title = String(r.title ?? '')
      if (!img || !OLD_MAIL_TITLE.test(title) || /^\[untitled/i.test(title) || seen.has(img.largest)) continue
      seen.add(img.largest)
      items.push({ title, year: yearFrom(r.date), url: img.largest, sourceUrl: String(r.url ?? r.id ?? '') })
    }
  }
  if (items.length) oldMailCache = { at: Date.now(), items }
  return items
}
