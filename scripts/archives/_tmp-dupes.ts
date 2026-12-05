import { PrismaClient } from '@prisma/client'
async function main() {
  const p = new PrismaClient()
  const all = await p.archivalPrint.findMany({
    select: { id: true, sourceId: true, title: true, year: true, previewUrl: true, masterUrl: true, status: true,
      place: { select: { city: true } } },
    orderBy: [{ title: 'asc' }],
  })
  console.log('total prints:', all.length)

  const group = (keyOf: (x: typeof all[0]) => string, label: string) => {
    const m = new Map<string, typeof all>()
    for (const x of all) {
      const k = keyOf(x)
      if (!k) continue
      ;(m.get(k) ?? m.set(k, []).get(k)!).push(x)
    }
    const dupes = [...m.entries()].filter(([, v]) => v.length > 1)
    const extra = dupes.reduce((n, [, v]) => n + v.length - 1, 0)
    console.log(`\n${label}: ${dupes.length} groups, ${extra} surplus copies`)
    for (const [k, v] of dupes.slice(0, 12)) {
      console.log(`  [${v.length}x] ${k.slice(0, 80)}`)
      for (const x of v) console.log(`        ${x.place.city} ${x.year ?? '?'} ${x.status} ${x.sourceId}`)
    }
    return dupes
  }

  group((x) => x.previewUrl, 'SAME PREVIEW FILE')
  group((x) => x.masterUrl, 'SAME MASTER FILE')
  group((x) => `${x.place.city}|${(x.title || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()}|${x.year ?? ''}`, 'SAME TOWN + TITLE + YEAR')
  await p.$disconnect()
}
main()
