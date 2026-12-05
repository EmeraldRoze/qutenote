import { prisma } from '../prisma'

// Small key/value settings so Emerald can move a rule without a code change.
// She set the archival cutoff to 1960 on Dec 4 2026 and said outright that it
// may move later, so it lives here rather than in a constant.

const DEFAULTS: Record<string, string> = {
  'archival.cutoffYear': '1960',
  'archival.earliestYear': '1840', // photography barely exists before this
  'archival.minApprovedForLive': '3', // her rule: same bar as an artist
}

export async function getSetting(key: string): Promise<string> {
  const row = await prisma.appSetting.findUnique({ where: { key } })
  return row?.value ?? DEFAULTS[key] ?? ''
}

export async function getNumberSetting(key: string): Promise<number> {
  const n = Number(await getSetting(key))
  return Number.isFinite(n) ? n : Number(DEFAULTS[key] ?? 0)
}

export async function setSetting(key: string, value: string): Promise<void> {
  await prisma.appSetting.upsert({
    where: { key },
    create: { key, value },
    update: { value },
  })
}

export async function allArchivalSettings(): Promise<Record<string, string>> {
  const out: Record<string, string> = { ...DEFAULTS }
  const rows = await prisma.appSetting.findMany({ where: { key: { startsWith: 'archival.' } } })
  for (const r of rows) out[r.key] = r.value
  return out
}
