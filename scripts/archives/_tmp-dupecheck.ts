import { PrismaClient } from '@prisma/client'
import sharp from 'sharp'

// Are two prints with the same caption the SAME PICTURE, or two frames of the
// same subject? A caption cannot tell you. The pixels can. Each preview is
// reduced to a 16x16 grey thumbnail and compared cell by cell; a mean
// difference under ~8 (out of 255) means the eye would call them the same.
async function fingerprint(url: string): Promise<Uint8Array | null> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(45000) })
    if (!res.ok) return null
    const buf = Buffer.from(await res.arrayBuffer())
    const { data } = await sharp(buf).greyscale().resize(16, 16, { fit: 'fill' }).raw().toBuffer({ resolveWithObject: true })
    return new Uint8Array(data)
  } catch { return null }
}
const diff = (a: Uint8Array, b: Uint8Array) => {
  let s = 0
  for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i])
  return s / a.length
}

async function main() {
  const p = new PrismaClient()
  const all = await p.archivalPrint.findMany({
    select: { id: true, sourceId: true, title: true, year: true, previewUrl: true, status: true, width: true, height: true, place: { select: { city: true } } },
  })
  const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
  const groups = new Map<string, typeof all>()
  for (const x of all) {
    const k = `${x.place.city}|${norm(x.title)}|${x.year ?? ''}`
    const g = groups.get(k) ?? []
    g.push(x); groups.set(k, g)
  }
  const dupeGroups = [...groups.entries()].filter(([, v]) => v.length > 1)
  console.log(`${dupeGroups.length} same-caption groups, ${dupeGroups.reduce((n, [, v]) => n + v.length - 1, 0)} surplus\n`)

  const fp = new Map<string, Uint8Array>()
  for (const [, v] of dupeGroups) for (const x of v) {
    const f = await fingerprint(x.previewUrl)
    if (f) fp.set(x.id, f)
  }
  let sameCount = 0, diffCount = 0
  for (const [k, v] of dupeGroups) {
    console.log(`[${v.length}x] ${k.split('|')[1].slice(0, 62)}  (${k.split('|')[0]})`)
    const base = v[0]
    for (const x of v.slice(1)) {
      const a = fp.get(base.id), b = fp.get(x.id)
      if (!a || !b) { console.log(`     ? ${x.sourceId} — could not read one of the previews`); continue }
      const d = diff(a, b)
      const same = d < 8
      same ? sameCount++ : diffCount++
      console.log(`     ${same ? 'SAME PICTURE  ' : 'different shot'} diff ${d.toFixed(1).padStart(5)}  ${x.sourceId}`)
    }
  }
  console.log(`\nTrue duplicates: ${sameCount}. Genuinely different frames sharing a caption: ${diffCount}.`)
  await p.$disconnect()
}
main()
