// What the Send a card map will show her, tab by tab.
//
//   npx tsx scripts/archives/status.ts
//

import { PrismaClient } from '@prisma/client'

async function main() {
  const p = new PrismaClient()

  console.log('ARCHIVAL PRINTS tab')
  const places = await p.archivalPlace.findMany({
    include: { prints: { select: { status: true, cropBox: true, fingerprint: true, uploadId: true } } },
    orderBy: { city: 'asc' },
  })
  let live = 0
  for (const pl of places) {
    const n = (s: string) => pl.prints.filter((x) => x.status === s).length
    // Sendable means APPROVED *and* the big print file is built. That is the
    // gate the public endpoint uses, so it is the only count that matters.
    const ready = pl.prints.filter((x) => x.status === 'APPROVED' && x.uploadId).length
    const cropped = pl.prints.filter((x) => x.cropBox).length
    const printed = pl.prints.filter((x) => x.fingerprint).length
    if (ready > 0) live++
    console.log(
      `  ${(pl.city + (pl.state ? ', ' + pl.state : '')).padEnd(20)} ${pl.status.padEnd(9)}` +
        ` SENDABLE ${String(ready).padStart(3)} | approved ${String(n('APPROVED')).padStart(3)}` +
        ` | in review ${String(n('IN_REVIEW')).padStart(4)} | rejected ${String(n('REJECTED')).padStart(3)}` +
        ` | black edge cut ${cropped}/${pl.prints.length} | fingerprinted ${printed}/${pl.prints.length}`,
    )
  }
  console.log(`  ${live} towns have at least one print she can actually send today.`)

  console.log('')
  console.log('LOCAL ARTISTS tab')
  const artists = await p.artistProfile.findMany({
    where: { status: 'APPROVED' },
    include: { cards: true, user: { select: { username: true } } },
  })
  if (!artists.length) console.log('  (none approved)')
  for (const a of artists) {
    const liveCards = a.cards.filter((c) => c.status === 'APPROVED').length
    console.log(`  ${(a.city + (a.state ? ', ' + a.state : '')).padEnd(20)} @${a.user?.username} | ${liveCards} cards she can send`)
  }

  await p.$disconnect()
}

main()
