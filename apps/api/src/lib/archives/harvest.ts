import { prisma } from '../prisma'
import { harvestLoc, verifyLocItem } from './loc'
import { getNumberSetting } from './settings'

// Harvest and review for "From the Archives" (Emerald, Dec 4 2026).
//
// The split that matters: approving a print is FAST (it verifies rights from a
// small JSON record and nothing else), while building the print-ready file is
// SLOW (a Library of Congress master can be 140MB). So a swipe never downloads
// anything. She approves, and scripts/archives/build-prints.mjs fills in the
// real file afterwards. A place only goes live once three approved prints have
// an actual print-ready file behind them, never on approvals alone.

export function placeSlug(city: string, state?: string | null): string {
  const base = `${city} ${state ?? ''}`.trim().toLowerCase()
  return base.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

/** Pull fresh candidates for a place into her review deck. */
export async function harvestPlace(placeId: string): Promise<{ found: number; added: number }> {
  const place = await prisma.archivalPlace.findUnique({ where: { id: placeId } })
  if (!place) throw new Error('place not found')

  const facet = place.locFacet || place.city.toLowerCase()
  const cutoffYear = await getNumberSetting('archival.cutoffYear')
  const earliestYear = await getNumberSetting('archival.earliestYear')

  await prisma.archivalPlace.update({ where: { id: placeId }, data: { status: 'HARVESTING' } })

  let added = 0
  let found = 0
  try {
    const candidates = await harvestLoc({ locFacet: facet, earliestYear, cutoffYear })
    found = candidates.length

    for (const c of candidates) {
      // createMany would be faster, but the unique key is (source, sourceId)
      // and re-harvesting the same town is normal, so skipping duplicates one
      // at a time keeps her deck free of things she has already judged.
      const existing = await prisma.archivalPrint.findUnique({
        where: { source_sourceId: { source: 'LOC', sourceId: c.sourceId } },
      })
      if (existing) continue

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
          // Filled in properly when she approves; the harvest never claims
          // rights it has not read.
          creditLine: 'Library of Congress, Prints & Photographs Division',
          rightsText: 'Not yet verified — checked at approval',
          previewUrl: c.previewUrl,
          masterUrl: c.largestKnownUrl,
          status: 'IN_REVIEW',
        },
      })
      added++
    }
  } finally {
    await refreshPlaceStatus(placeId)
  }

  await prisma.archivalPlace.update({ where: { id: placeId }, data: { harvestedAt: new Date() } })
  return { found, added }
}

/**
 * Approve or reject one print. Approval is gated on the archive's own words:
 * if the item record does not plainly say public domain, the print is rejected
 * however good it looks, because these cards are sold.
 */
export async function reviewPrint(
  printId: string,
  decision: 'APPROVED' | 'REJECTED',
): Promise<{ status: string; reason?: string }> {
  const print = await prisma.archivalPrint.findUnique({ where: { id: printId } })
  if (!print) throw new Error('print not found')

  if (decision === 'REJECTED') {
    await prisma.archivalPrint.update({
      where: { id: printId },
      data: { status: 'REJECTED', reviewedAt: new Date() },
    })
    await refreshPlaceStatus(print.placeId)
    return { status: 'REJECTED' }
  }

  if (print.source !== 'LOC') throw new Error(`no rights check written for source ${print.source}`)

  const rights = await verifyLocItem(print.sourceId)
  if (!rights) {
    return { status: 'IN_REVIEW', reason: 'The archive did not answer. Left in the deck to try again.' }
  }
  if (!rights.ok) {
    await prisma.archivalPrint.update({
      where: { id: printId },
      data: {
        status: 'REJECTED',
        rightsText: rights.rightsText,
        reviewedAt: new Date(),
      },
    })
    await refreshPlaceStatus(print.placeId)
    return { status: 'REJECTED', reason: 'The archive does not state this is public domain, so it cannot go on a card we sell.' }
  }

  await prisma.archivalPrint.update({
    where: { id: printId },
    data: {
      status: 'APPROVED',
      reviewedAt: new Date(),
      rightsText: rights.rightsText,
      creditLine: rights.creditLine,
      masterUrl: rights.masterUrl ?? print.masterUrl,
      width: rights.width,
      height: rights.height,
    },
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
  const need = await getNumberSetting('archival.minApprovedForLive')
  const ready = await prisma.archivalPrint.count({
    where: { placeId, status: 'APPROVED', uploadId: { not: null } },
  })
  const waiting = await prisma.archivalPrint.count({ where: { placeId, status: 'IN_REVIEW' } })

  const status = ready >= need ? 'LIVE' : waiting > 0 ? 'REVIEWING' : 'REQUESTED'
  await prisma.archivalPlace.update({ where: { id: placeId }, data: { status: status as any } })
  return status
}
