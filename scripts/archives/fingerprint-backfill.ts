// Give every print already in the database its fingerprint AND its crop box,
// so the harvester
// can tell "the same photograph, under a second archive id" from "a different
// frame of the same subject". New prints get one at harvest; this is for the
// ones that arrived before the column existed.
//
//   npx tsx scripts/archives/fingerprint-backfill.ts
//
// Safe to run again: it only touches rows that have no fingerprint yet.

import { PrismaClient } from '@prisma/client'
import { inspectPreview, fingerprintDistance } from '../../apps/api/src/lib/archives/loc'

const SAME_PICTURE = 8

async function main() {
  const prisma = new PrismaClient()
  const todo = await prisma.archivalPrint.findMany({
    where: { OR: [{ fingerprint: null }, { cropBox: null }] },
    select: { id: true, previewUrl: true, title: true, placeId: true, place: { select: { city: true } } },
  })
  console.log(`${todo.length} prints have no fingerprint yet`)

  let done = 0
  let failed = 0
  let cropped = 0
  for (const p of todo) {
    const look = await inspectPreview(p.previewUrl)
    if (!look) { failed++; continue }
    await prisma.archivalPrint.update({
      where: { id: p.id },
      data: { fingerprint: look.fingerprint, cropBox: look.cropBox },
    })
    if (look.cropBox) cropped++
    done++
    if (done % 25 === 0) console.log(`  …${done}`)
  }
  console.log(`fingerprinted ${done}, black edge cut off ${cropped}, could not read ${failed}`)

  // Now say what is actually duplicated, town by town. Nothing is changed
  // here: which of two copies to keep is her call, not the script's.
  const all = await prisma.archivalPrint.findMany({
    where: { fingerprint: { not: null } },
    select: { id: true, sourceId: true, title: true, year: true, status: true, fingerprint: true, place: { select: { city: true } } },
  })
  const byTown = new Map<string, typeof all>()
  for (const x of all) {
    const g = byTown.get(x.place.city) ?? []
    g.push(x)
    byTown.set(x.place.city, g)
  }
  let pairs = 0
  for (const [city, list] of byTown) {
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const d = fingerprintDistance(list[i].fingerprint as Buffer, list[j].fingerprint as Buffer)
        if (d < SAME_PICTURE) {
          pairs++
          console.log(`SAME PICTURE in ${city} (diff ${d.toFixed(1)}):`)
          console.log(`   ${list[i].status.padEnd(9)} ${list[i].sourceId}  ${list[i].title.slice(0, 50)}`)
          console.log(`   ${list[j].status.padEnd(9)} ${list[j].sourceId}  ${list[j].title.slice(0, 50)}`)
        }
      }
    }
  }
  console.log(`\n${pairs} true duplicate pairs across every town.`)
  await prisma.$disconnect()
}

main()
