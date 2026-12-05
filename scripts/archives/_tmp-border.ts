import { PrismaClient } from '@prisma/client'
import sharp from 'sharp'

// How dark is the outer frame of each preview? A film rebate (the unexposed
// black edge of a negative) shows up as a very dark ring around the picture.
async function edgeDarkness(url: string) {
  const res = await fetch(url, { signal: AbortSignal.timeout(45000) })
  if (!res.ok) return null
  const buf = Buffer.from(await res.arrayBuffer())
  const W = 200, H = 200
  const { data } = await sharp(buf).greyscale().resize(W, H, { fit: 'fill' }).raw().toBuffer({ resolveWithObject: true })
  const at = (x: number, y: number) => data[y * W + x]
  const band: number[] = []
  const t = 6 // how many pixels in from each edge count as "the frame"
  for (let x = 0; x < W; x++) for (let y = 0; y < t; y++) { band.push(at(x, y)); band.push(at(x, H - 1 - y)) }
  for (let y = 0; y < H; y++) for (let x = 0; x < t; x++) { band.push(at(x, y)); band.push(at(W - 1 - x, y)) }
  const mean = band.reduce((a, b) => a + b, 0) / band.length
  const darkShare = band.filter((v) => v < 60).length / band.length
  return { mean: Math.round(mean), darkShare: +(darkShare * 100).toFixed(0) }
}

async function main() {
  const p = new PrismaClient()
  const prints = await p.archivalPrint.findMany({
    where: { status: { in: ['IN_REVIEW', 'APPROVED'] } },
    select: { title: true, year: true, previewUrl: true, status: true, place: { select: { city: true } } },
    take: 400,
  })
  const hits: any[] = []
  for (const pr of prints) {
    try {
      const e = await edgeDarkness(pr.previewUrl)
      if (e && e.darkShare >= 55) hits.push({ ...e, city: pr.place.city, year: pr.year, status: pr.status, title: pr.title.slice(0, 50) })
    } catch { /* skip */ }
  }
  console.log(`checked ${prints.length} prints`)
  console.log(`prints whose outer frame is mostly black: ${hits.length}`)
  hits.sort((a, b) => b.darkShare - a.darkShare)
  for (const h of hits.slice(0, 20)) console.log(`  ${String(h.darkShare).padStart(3)}% dark edge | ${h.city} ${h.year ?? '?'} ${h.status} | ${h.title}`)
  await p.$disconnect()
}
main()
