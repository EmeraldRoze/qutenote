// Before and after, side by side, on real prints from her deck: the raw scan
// with the black unexposed edge of the negative, next to the same scan with
// that edge cut off. The only way to check the detector is not eating the
// photograph.
//
//   npx tsx scripts/archives/crop-proof.ts "/path/to/sheet.jpg"
//
import { PrismaClient } from '@prisma/client'
import { findContentBox } from '../../apps/api/src/lib/archives/loc'
import sharp from 'sharp'
import { writeFile } from 'fs/promises'

// Before and after, side by side, on real prints from her deck.
async function main() {
  const p = new PrismaClient()
  const prints = await p.archivalPrint.findMany({
    where: { status: { in: ['IN_REVIEW', 'APPROVED'] } },
    select: { title: true, year: true, previewUrl: true, place: { select: { city: true } } },
    take: 60,
  })
  const H = 260, GAP = 12
  const rows: Buffer[] = []
  let shown = 0
  for (const pr of prints) {
    if (shown >= 5) break
    const res = await fetch(pr.previewUrl, { signal: AbortSignal.timeout(45000) })
    if (!res.ok) continue
    const buf = Buffer.from(await res.arrayBuffer())
    const box = await findContentBox(buf)
    if (!box) continue
    const [l, t, r, b] = box.split(',').map(Number)
    const m = await sharp(buf).metadata()
    if (!m.width || !m.height) continue
    const left = Math.round(l * m.width), top = Math.round(t * m.height)
    const w = Math.round(m.width * (1 - l - r)), h = Math.round(m.height * (1 - t - b))
    const before = await sharp(buf).resize({ height: H, fit: 'inside' }).jpeg().toBuffer()
    const after = await sharp(buf).extract({ left, top, width: w, height: h }).resize({ height: H, fit: 'inside' }).jpeg().toBuffer()
    const bm = await sharp(before).metadata(), am = await sharp(after).metadata()
    const rowW = (bm.width ?? 0) + GAP + (am.width ?? 0)
    const row = await sharp({ create: { width: rowW, height: H, channels: 3, background: '#d8d8d8' } })
      .composite([{ input: before, left: 0, top: 0 }, { input: after, left: (bm.width ?? 0) + GAP, top: 0 }])
      .jpeg().toBuffer()
    rows.push(row)
    console.log(`${pr.place.city} ${pr.year ?? '?'} ${pr.title.slice(0, 46)}  cut ${box}`)
    shown++
  }
  const metas = await Promise.all(rows.map((r) => sharp(r).metadata()))
  const sheetW = Math.max(...metas.map((m) => m.width ?? 0)) + GAP * 2
  const sheetH = rows.length * (H + GAP) + GAP
  const sheet = await sharp({ create: { width: sheetW, height: sheetH, channels: 3, background: '#d8d8d8' } })
    .composite(rows.map((r, i) => ({ input: r, left: GAP, top: GAP + i * (H + GAP) })))
    .jpeg({ quality: 92 }).toBuffer()
  await writeFile(process.argv[2], sheet)
  console.log('wrote', process.argv[2])
  await p.$disconnect()
}
main()
