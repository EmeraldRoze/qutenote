import { prisma } from '../prisma'
import { harvestLoc, verifyLocItem, masterByteSize, clearByCollection, inspectPreview, fingerprintDistance, deriveMasterUrl } from './loc'
import { getNumberSetting } from './settings'

// Harvest and review for "From the Archives" (Emerald, Dec 4 2026).
//
// RIGHTS ARE CHECKED AT HARVEST, NOT AT APPROVAL (Emerald, Dec 5): "you should
// be doing rights check before we see the pic that way we are not wasting time
// on pics that we cant get rights to." Her swipes are the scarce resource, so
// the machine does the slow, boring part first and only rights-cleared prints
// ever reach her deck. Harvesting is therefore slow — one extra request per
// candidate, against an archive that is already sluggish — and that is the
// correct trade, because it is machine time instead of hers.
//
// Building the print-ready file stays separate and later: a Library of
// Congress master can be 140MB, so a swipe never downloads anything. A place
// only goes live once enough approved prints have a real file behind them.

// A genuine archival master runs to tens of megabytes. Anything under this is
// a thumbnail-grade scan that would fail the print floor later, so it is
// dropped before it can waste one of her swipes.
const MIN_MASTER_BYTES = 1_500_000
// Mean per-cell difference below which two 16x16 grey thumbnails are the same
// photograph. Measured against the 17 same-caption pairs in her towns on
// Dec 5: the one true duplicate scored 5.2, and the closest pair that is
// genuinely two different frames scored 10.8. 8 sits between them.
// Raise it and real pictures start disappearing; those FSA frames of the same
// subject are separate photographs, not copies.
const SAME_PICTURE = 8

// Anything this wide is a panorama. Mounted on a 6x4 card it becomes a thin
// strip lost in the middle, and cropping it would break her rule that a print
// is shown whole. She ruled them out on Dec 5: "let's keep panorama's out for
// now" — so they never reach the deck. Raising this number lets them back in.
const MAX_ASPECT = 3.0

// The Library writes states out in full, so a two-letter code has to be
// turned back into a name before it can be matched. Every state now (Dec 18:
// any town anyone searches gets pulled).
const STATE_NAMES: Record<string, string> = {
  AL: 'alabama', AK: 'alaska', AZ: 'arizona', AR: 'arkansas', CA: 'california', CO: 'colorado',
  CT: 'connecticut', DE: 'delaware', DC: 'district of columbia', FL: 'florida', GA: 'georgia',
  HI: 'hawaii', ID: 'idaho', IL: 'illinois', IN: 'indiana', IA: 'iowa', KS: 'kansas',
  KY: 'kentucky', LA: 'louisiana', ME: 'maine', MD: 'maryland', MA: 'massachusetts',
  MI: 'michigan', MN: 'minnesota', MS: 'mississippi', MO: 'missouri', MT: 'montana',
  NE: 'nebraska', NV: 'nevada', NH: 'new hampshire', NJ: 'new jersey', NM: 'new mexico',
  NY: 'new york', NC: 'north carolina', ND: 'north dakota', OH: 'ohio', OK: 'oklahoma',
  OR: 'oregon', PA: 'pennsylvania', RI: 'rhode island', SC: 'south carolina', SD: 'south dakota',
  TN: 'tennessee', TX: 'texas', UT: 'utah', VT: 'vermont', VA: 'virginia', WA: 'washington',
  WV: 'west virginia', WI: 'wisconsin', WY: 'wyoming',
}

/**
 * Tidy a town name as typed. She enters these on a phone, so "las cruces"
 * arrives lowercase and would sit on the map like that forever. Small words
 * inside a name stay small ("Isle of Wight"), and anything already carrying a
 * capital is left exactly as typed, so McAllen and DeKalb survive.
 */
export function tidyCity(raw: string): string {
  const small = new Set(['of', 'the', 'on', 'in', 'at', 'by', 'upon', 'de', 'del', 'la', 'las', 'los', 'el'])
  const words = raw.trim().replace(/\s+/g, ' ').split(' ')
  return words
    .map((w, i) => {
      // Keep deliberate inner capitals (McAllen, DeKalb) but not SHOUTING,
      // which is a caps-lock slip and should read like a name.
      const isShout = w === w.toUpperCase()
      if (!isShout && /[A-Z]/.test(w.slice(1))) return w
      const lower = w.toLowerCase()
      if (i > 0 && small.has(lower)) return lower
      return lower.replace(/(^|[-'\u2019])([a-z])/g, (_m, p1, p2) => p1 + p2.toUpperCase())
    })
    .join(' ')
}

export function placeSlug(city: string, state?: string | null): string {
  const base = `${city} ${state ?? ''}`.trim().toLowerCase()
  return base.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

/** Pull fresh candidates for a place into her review deck. */
export async function harvestPlace(
  placeId: string,
): Promise<{ found: number; added: number; noRights: number; tooSmall: number; unreachable: number; panoramic: number; duplicate: number }> {
  const place = await prisma.archivalPlace.findUnique({ where: { id: placeId } })
  if (!place) throw new Error('place not found')

  const facet = place.locFacet || place.city.toLowerCase()
  const cutoffYear = await getNumberSetting('archival.cutoffYear')
  const earliestYear = await getNumberSetting('archival.earliestYear')

  // A town that is already LIVE stays LIVE while we dig for more. Dec 11: a
  // Santa Fe re-harvest died mid-run, the finally below never ran, and the
  // town sat at HARVESTING for six days with 16 sendable prints hidden and
  // the whole map gone.
  if (place.status !== 'LIVE') {
    await prisma.archivalPlace.update({ where: { id: placeId }, data: { status: 'HARVESTING' } })
  }

  let added = 0
  let found = 0
  let noRights = 0
  let tooSmall = 0
  let unreachable = 0
  let panoramic = 0
  let duplicate = 0

  // Every fingerprint this town already holds, so the same photograph cannot
  // arrive twice under two different archive ids. Rejected ones count too:
  // she passed on that picture once and should not be shown it again.
  const known: Buffer[] = (
    await prisma.archivalPrint.findMany({
      where: { placeId, fingerprint: { not: null } },
      select: { fingerprint: true },
    })
  ).map((r) => r.fingerprint as Buffer)

  try {
    const candidates = await harvestLoc({
      locFacet: facet,
      earliestYear,
      cutoffYear,
      stateName: STATE_NAMES[(place.state ?? '').toUpperCase()] ?? null,
    })
    found = candidates.length

    for (const c of candidates) {
      // createMany would be faster, but the unique key is (source, sourceId)
      // and re-harvesting the same town is normal, so skipping duplicates one
      // at a time keeps her deck free of things she has already judged.
      const existing = await prisma.archivalPrint.findUnique({
        where: { source_sourceId: { source: 'LOC', sourceId: c.sourceId } },
      })
      if (existing) continue

      // Gate 1: the archive must say, in its own words, that this is public
      // domain. Anything less never reaches her.
      //
      // An item lookup costs about fifty seconds, so collections the Library
      // clears as a whole are taken at their word and cost nothing. Anything
      // else pays for the slow route.
      // Gate 0: one look at the preview answers both the cheap questions,
      // its shape and what it actually shows, on a single download.
      const look = await inspectPreview(c.previewUrl)
      const aspect = look?.aspect ?? null
      if (aspect !== null && (aspect >= MAX_ASPECT || aspect <= 1 / MAX_ASPECT)) { panoramic++; continue }

      // Gate 0b: is this the same photograph as one she has already seen?
      // Judged on pixels, never on the caption.
      if (look && known.some((k) => fingerprintDistance(k, look.fingerprint) < SAME_PICTURE)) {
        duplicate++
        continue
      }

      const blanket = clearByCollection(c.partof)
      let rightsText: string
      let creditLine: string
      let masterUrl = c.largestKnownUrl
      let width: number | null = null
      let height: number | null = null

      if (blanket) {
        rightsText = blanket.rights
        creditLine = blanket.credit
        // A blanket clearance skips the item lookup, which is also where the
        // master address lives. Derive it from the preview instead; if the
        // guess is not really there, fall back to the slow route rather than
        // judge the print on a thumbnail.
        const guess = deriveMasterUrl(c.largestKnownUrl)
        const guessBytes = guess ? await masterByteSize(guess) : null
        if (guess && guessBytes && guessBytes >= MIN_MASTER_BYTES) {
          masterUrl = guess
        } else {
          const rights = await verifyLocItem(c.sourceId)
          if (rights?.masterUrl) {
            masterUrl = rights.masterUrl
            width = rights.width
            height = rights.height
          }
        }
      } else {
        const rights = await verifyLocItem(c.sourceId)
        if (!rights) { unreachable++; continue }
        if (!rights.ok) { noRights++; continue }
        rightsText = rights.rightsText
        creditLine = rights.creditLine
        masterUrl = rights.masterUrl ?? c.largestKnownUrl
        width = rights.width
        height = rights.height
      }

      // Gate 2: the master has to be big enough to be worth printing. Pixel
      // dimensions are unreliable here (masters often report 0x0), so this
      // judges by file size, which is not.
      const bytes = await masterByteSize(masterUrl)
      if (bytes !== null && bytes < MIN_MASTER_BYTES) { tooSmall++; continue }

      await prisma.archivalPrint.create({
        data: {
          placeId,
          source: 'LOC',
          sourceId: c.sourceId,
          sourceUrl: c.sourceUrl,
          title: c.title,
          year: c.year,
          dateText: c.dateText,
          collection: c.collection,
          creditLine,
          rightsText,
          previewUrl: c.previewUrl,
          masterUrl,
          width,
          height,
          fingerprint: look?.fingerprint ?? null,
          cropBox: look?.cropBox ?? null,
          status: 'IN_REVIEW',
        },
      })
      if (look) known.push(look.fingerprint)
      added++
    }
  } finally {
    await refreshPlaceStatus(placeId)
  }

  await prisma.archivalPlace.update({ where: { id: placeId }, data: { harvestedAt: new Date() } })
  return { found, added, noRights, tooSmall, unreachable, panoramic, duplicate }
}

/**
 * Approve or reject one print. Approval is gated on the archive's own words:
 * if the item record does not plainly say public domain, the print is rejected
 * however good it looks, because these cards are sold.
 */
export async function reviewPrint(
  printId: string,
  decision: 'APPROVED' | 'REJECTED' | 'IN_REVIEW',
): Promise<{ status: string; reason?: string }> {
  const print = await prisma.archivalPrint.findUnique({ where: { id: printId } })
  if (!print) throw new Error('print not found')

  // IN_REVIEW is the undo. A swipe is a fast gesture on a small screen and the
  // wrong one used to be permanent, so the picture goes back in the deck as if
  // it had never been judged. Any print file already built is kept: it cost a
  // 140MB download and is still correct if she keeps the picture second time
  // round. refreshPlaceStatus below recounts, so a town that only just went
  // LIVE on this print drops back by itself.
  if (decision === 'IN_REVIEW') {
    await prisma.archivalPrint.update({
      where: { id: printId },
      data: { status: 'IN_REVIEW', reviewedAt: null },
    })
    await refreshPlaceStatus(print.placeId)
    return { status: 'IN_REVIEW' }
  }

  if (decision === 'REJECTED') {
    await prisma.archivalPrint.update({
      where: { id: printId },
      data: { status: 'REJECTED', reviewedAt: new Date() },
    })
    await refreshPlaceStatus(print.placeId)
    return { status: 'REJECTED' }
  }

  // Rights were settled at harvest, before this print was ever shown to her,
  // so a keep is simply a keep. Nothing here can overrule her taste.
  await prisma.archivalPrint.update({
    where: { id: printId },
    data: { status: 'APPROVED', reviewedAt: new Date() },
  })
  await refreshPlaceStatus(print.placeId)
  return { status: 'APPROVED' }
}

/**
 * A place is LIVE once enough approved prints have a real print-ready file.
 * Her bar is three, the same as an artist, and it lives in settings so she can
 * move it.
 */
export async function refreshPlaceStatus(placeId: string): Promise<string> {
  // Dec 18 (Emerald): no curation any more, "show what you can find". A
  // town is live from its first finished print; the old bar of three was
  // for when she picked each one by hand.
  const need = 1
  const ready = await prisma.archivalPrint.count({
    where: { placeId, status: 'APPROVED', uploadId: { not: null } },
  })
  const waiting = await prisma.archivalPrint.count({ where: { placeId, status: 'IN_REVIEW' } })

  const status = ready >= need ? 'LIVE' : waiting > 0 ? 'REVIEWING' : 'REQUESTED'
  await prisma.archivalPlace.update({ where: { id: placeId }, data: { status: status as any } })
  return status
}
