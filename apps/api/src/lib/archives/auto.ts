import { prisma } from '../prisma'
import { harvestPlace, refreshPlaceStatus } from './harvest'
import { checkPrint } from './moderate'
import { buildPrintFile } from './build'
import { notifyUser } from '../notify'

// "From the Archives" with no curator (Emerald, Dec 18 2026): "you no longer
// need to curate everything from a city on the app, so no digging, you just
// show what you can find as long as it doesn't violate content policy."
//
// For one town: pull candidates (rights + size are still checked first,
// harvest.ts), run each through the content check, build its print file
// (stereo cards cut to one photo), and publish it. The town goes live with
// its first print, and everyone who searched for it gets a notification.
//
// One town at a time, one print at a time: a master can be 140MB and the
// Library of Congress is slow, so nothing here runs in parallel.

const MAX_PER_PASS = 40 // prints built per town per pass; more on the next search
const queue: string[] = []
let busy = false

export function queuePlace(placeId: string) {
  if (!queue.includes(placeId)) queue.push(placeId)
  if (!busy) void drain()
}
export const isQueued = (placeId: string) => queue.includes(placeId)

async function drain() {
  busy = true
  try {
    while (queue.length) {
      const id = queue[0]
      try { await runPlace(id) } catch (e: any) { console.error(`[archives:auto] ${id}:`, e?.message) }
      queue.shift()
    }
  } finally { busy = false }
}

export async function runPlace(placeId: string) {
  const place = await prisma.archivalPlace.findUnique({ where: { id: placeId } })
  if (!place) return
  // Harvest once a week at most; a re-search inside that just finishes the
  // building that is left.
  const stale = !place.harvestedAt || Date.now() - +place.harvestedAt > 7 * 86_400_000
  if (stale) {
    const h = await harvestPlace(placeId)
    console.log(`[archives:auto] ${place.city}: found ${h.found}, new ${h.added}`)
  }
  const waiting = await prisma.archivalPrint.findMany({
    where: { placeId, status: 'IN_REVIEW' }, orderBy: [{ year: 'asc' }], take: MAX_PER_PASS,
  })
  let built = 0, flagged = 0
  for (const p of waiting) {
    const v = await checkPrint(p.title, p.previewUrl)
    if (v.ok === null) { console.log(`[archives:auto] check skipped (${v.why}), will retry`); continue }
    if (v.ok === false) {
      flagged++
      await prisma.archivalPrint.update({ where: { id: p.id }, data: { status: 'REJECTED', reviewedAt: new Date() } })
      continue
    }
    try {
      if ((await buildPrintFile(p.id)) !== 'built') continue
    } catch (e: any) { console.log(`[archives:auto] build failed: ${e?.message}`); continue }
    await prisma.archivalPrint.update({ where: { id: p.id }, data: { status: 'APPROVED', reviewedAt: new Date() } })
    built++
    if ((await refreshPlaceStatus(placeId)) === 'LIVE') await tellWhoAsked(placeId)
  }
  await refreshPlaceStatus(placeId)
  console.log(`[archives:auto] ${place.city}: published ${built}, flagged ${flagged}`)
}

/** Everyone who searched this town and has not heard yet. */
async function tellWhoAsked(placeId: string) {
  const place = await prisma.archivalPlace.findUnique({ where: { id: placeId } })
  if (!place) return
  const asks = await prisma.archivalRequest.findMany({ where: { placeId, notified: false, userId: { not: null } } })
  const told = new Set<string>()
  for (const a of asks) {
    if (told.has(a.userId!)) continue
    told.add(a.userId!)
    const title = `${place.city} from the archives`
    const body = `Old photos of ${place.city} are ready to send as a card.`
    await prisma.notification.create({ data: { userId: a.userId!, type: 'ARCHIVES_READY', title, body } }).catch(() => {})
    await notifyUser(a.userId!, 'archivesReady', title, body).catch(() => {})
  }
  await prisma.archivalRequest.updateMany({ where: { placeId, notified: false }, data: { notified: true } })
}
