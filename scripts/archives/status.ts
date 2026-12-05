// Where every town stands: how many prints are waiting for her, how many she
// kept, how many she passed on.
//
//   npx tsx scripts/archives/status.ts
//
import { PrismaClient } from '@prisma/client'
async function main() {
  const p = new PrismaClient()
  const places = await p.archivalPlace.findMany({ orderBy: { city: 'asc' }, select: { slug: true, city: true, status: true } })
  for (const pl of places) {
    const inReview = await p.archivalPrint.count({ where: { place: { slug: pl.slug }, status: 'IN_REVIEW' } })
    const approved = await p.archivalPrint.count({ where: { place: { slug: pl.slug }, status: 'APPROVED' } })
    const rejected = await p.archivalPrint.count({ where: { place: { slug: pl.slug }, status: 'REJECTED' } })
    console.log(`${pl.city.padEnd(14)} ${pl.status.padEnd(10)} to swipe ${String(inReview).padStart(3)} | kept ${String(approved).padStart(3)} | passed ${String(rejected).padStart(3)}`)
  }
  await p.$disconnect()
}
main()
