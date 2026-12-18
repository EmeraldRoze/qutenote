// The archives worker that runs on the Mac mini (Emerald's pick, Dec 18
// night). The Library of Congress blocks picture downloads from
// DigitalOcean's network (HTTP 403), so the live server can't build prints.
// This runs every 5 minutes via launchd (com.qutenote.archives) and does the
// same job the server would: for every town someone searched or that has
// prints waiting, find its prints, content-check them, build the print files,
// publish, and tell whoever asked. Same code as the server (lib/archives).
import fs from 'node:fs'
import { prisma } from '../src/lib/prisma'
import { harvestPlace } from '../src/lib/archives/harvest'
import { runPlace } from '../src/lib/archives/auto'

const STATE = `${process.env.HOME}/Library/Application Support/QuteNote/archives-worker.json`
const MAX_TOWNS = 3

;(async () => {
  const state: Record<string, number> = fs.existsSync(STATE) ? JSON.parse(fs.readFileSync(STATE, 'utf8')) : {}
  const waiting = await prisma.archivalPrint.groupBy({ by: ['placeId'], where: { status: 'IN_REVIEW' } })
  const asked = await prisma.archivalRequest.findMany({ where: { notified: false, placeId: { not: null }, place: { status: { not: 'LIVE' } } }, select: { placeId: true }, distinct: ['placeId'] })
  // towns people are waiting on come first
  const ids = [...new Set([...asked.map((a) => a.placeId!), ...waiting.map((w) => w.placeId)])].slice(0, MAX_TOWNS)
  if (!ids.length) { await prisma.$disconnect(); return }
  for (const id of ids) {
    const place = await prisma.archivalPlace.findUnique({ where: { id }, select: { city: true, state: true } })
    const total = await prisma.archivalPrint.count({ where: { placeId: id } })
    // The server may have "searched" it while blocked (found 0) and marked it
    // done; search again from here, at most once a day per town.
    if (total === 0 && Date.now() - (state[id] ?? 0) > 86_400_000) {
      const h = await harvestPlace(id).catch((e) => { console.log(`[worker] ${place?.city}: search failed: ${e?.message}`); return null })
      state[id] = Date.now()
      if (h) console.log(`[worker] ${place?.city}, ${place?.state}: found ${h.found}, new ${h.added}`)
    }
    await runPlace(id).catch((e) => console.log(`[worker] ${place?.city}: ${e?.message}`))
  }
  fs.mkdirSync(STATE.replace(/\/[^/]+$/, ''), { recursive: true })
  fs.writeFileSync(STATE, JSON.stringify(state))
  await prisma.$disconnect()
})()
