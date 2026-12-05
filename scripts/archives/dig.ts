// Run a harvest from the command line.
//
//   npx tsx scripts/archives/dig.ts santa-fe-nm
//   npx tsx scripts/archives/dig.ts            # every town that has nothing
//
// The API can do this too (the DIG button), but a harvest runs for a long
// time and running it here means watching it happen.

import { prisma } from '../../apps/api/src/lib/prisma'
import { harvestPlace } from '../../apps/api/src/lib/archives/harvest'

const slug = process.argv[2]

async function main() {
  const places = slug
    ? await prisma.archivalPlace.findMany({ where: { slug } })
    : await prisma.archivalPlace.findMany({ where: { harvestedAt: null } })

  if (!places.length) {
    console.log(slug ? `No town with slug "${slug}".` : 'Every town has been dug at least once.')
    return
  }

  for (const place of places) {
    const started = Date.now()
    console.log(`\nDigging ${place.city}, ${place.state}…`)
    try {
      const out = await harvestPlace(place.id)
      const mins = ((Date.now() - started) / 60000).toFixed(1)
      console.log(
        `  found ${out.found} | KEPT ${out.added} | ` +
        `no rights ${out.noRights} | too small ${out.tooSmall} | ` +
        `panoramic ${out.panoramic} | same picture ${out.duplicate} | no answer ${out.unreachable}  (${mins} min)`,
      )
    } catch (e: any) {
      console.log(`  failed: ${e?.message}`)
    }
  }
}

main().catch(console.error).finally(() => prisma.$disconnect())
