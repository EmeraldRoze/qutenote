// A proof sheet of every finished print, each one laid out the way it will be
// mailed: mounted with a margin on a 6x4 card, never cropped (her answer 14).
// This is the only way to SEE what the pipeline actually produced.
//
//   npx tsx scripts/archives/proof-sheet.ts "/path/to/sheet.jpg"
//
import { PrismaClient } from '@prisma/client'
import sharp from 'sharp'
import { writeFile } from 'fs/promises'

// A proof sheet of the finished prints: each one as it will be mailed,
// mounted with a margin on a 6x4 card, with its printed credit underneath.
const CARD_W = 900
const CARD_H = 600
const MOUNT = 46

async function main() {
  const p = new PrismaClient()
  const prints = await p.archivalPrint.findMany({
    where: { status: 'APPROVED', uploadId: { not: null } },
    select: { id: true, title: true, year: true, creditLine: true, uploadId: true, width: true, height: true, place: { select: { city: true } } },
    orderBy: { year: 'asc' },
  })
  console.log('finished prints:', prints.length)

  const cards: Buffer[] = []
  for (const pr of prints) {
    const up = await p.upload.findUnique({ where: { id: pr.uploadId! }, select: { data: true, mime: true } })
    if (!up) { console.log('  ! no file for', pr.title); continue }
    const inner = await sharp(up.data)
      .resize({ width: CARD_W - MOUNT * 2, height: CARD_H - MOUNT * 2, fit: 'inside', withoutEnlargement: false })
      .toBuffer()
    const card = await sharp({ create: { width: CARD_W, height: CARD_H, channels: 3, background: '#ffffff' } })
      .composite([{ input: inner, gravity: 'center' }])
      .jpeg({ quality: 92 })
      .toBuffer()
    cards.push(card)
    console.log(`  ${pr.year ?? '?'}  ${pr.title.slice(0, 54)}  (${pr.width}x${pr.height})`)
    console.log(`        credit: ${pr.creditLine}`)
  }

  const GAP = 26
  const sheetH = cards.length * CARD_H + (cards.length + 1) * GAP
  const sheet = await sharp({ create: { width: CARD_W + GAP * 2, height: sheetH, channels: 3, background: '#e8e8e8' } })
    .composite(cards.map((c, i) => ({ input: c, left: GAP, top: GAP + i * (CARD_H + GAP) })))
    .jpeg({ quality: 90 })
    .toBuffer()
  await writeFile(process.argv[2], sheet)
  console.log('wrote', process.argv[2])
  await p.$disconnect()
}
main()
