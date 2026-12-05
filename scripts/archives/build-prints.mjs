#!/usr/bin/env node
// Turn Emerald's approved swipes into real print-ready files.
//
// Why this is a script and not part of the approve request: a Library of
// Congress master can be 140MB. Downloading that inside an HTTP call would
// make every swipe wait and would eventually run the API container out of
// memory. So she swipes instantly, and this walks the backlog afterwards.
//
//   node scripts/archives/build-prints.mjs            # everything waiting
//   node scripts/archives/build-prints.mjs --limit 5  # just a few
//   node scripts/archives/build-prints.mjs --keep-border
//
// Safe to stop and re-run: it only ever looks at approved prints that still
// have no file, and it writes one print at a time.

import { PrismaClient } from '@prisma/client'
import sharp from 'sharp'
import { createWriteStream } from 'node:fs'
import { mkdtemp, rm, stat } from 'node:fs/promises'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

const prisma = new PrismaClient()
const args = process.argv.slice(2)
const LIMIT = Number(args[args.indexOf('--limit') + 1]) || 0
const KEEP_BORDER = args.includes('--keep-border')
const UA = 'QuteNote archival builder (public-domain research)'

// The press numbers, kept in step with apps/api/src/lib/printSpec.ts.
const PRESS = { w: 3750, h: 2550 }
const FLOOR = { w: 1875, h: 1275 }

/**
 * Find and remove the black film rebate around a negative scan.
 *
 * The Farm Security Administration scans Emerald is keeping are whole
 * negatives: the picture sits inside a black frame with the negative's number
 * scratched into it. Printed as-is, a card would have a black border and a
 * stray serial number on it.
 *
 * The border is very dark and very flat, so: shrink the image right down,
 * then walk in from each edge while the line stays dark, and stop at the
 * first line with real brightness in it. If that would eat more than a third
 * of the picture the detection is probably wrong, so nothing is cropped.
 */
async function findContentBox(file) {
  const probeW = 400
  // failOn 'none': a few Library of Congress TIFFs carry a malformed tag, and
  // sharp's default refuses the whole file over a warning. Santa Fe Fiesta,
  // De Vargas Day 1921 failed on "ASCII value for tag DocumentName does not
  // [end in null]". The picture itself is perfectly good, so a cosmetic
  // metadata complaint must not cost her a print.
  const { data, info } = await sharp(file, { failOn: 'none' })
    .resize({ width: probeW, fit: 'inside' })
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true })

  const { width: w, height: h } = info
  const at = (x, y) => data[y * w + x]
  const DARK = 62 // 0-255; film rebate sits well below this

  const rowBright = (y) => { let s = 0; for (let x = 0; x < w; x++) s += at(x, y); return s / w }
  const colBright = (x) => { let s = 0; for (let y = 0; y < h; y++) s += at(x, y); return s / h }

  let top = 0, bottom = h - 1, left = 0, right = w - 1
  while (top < h - 1 && rowBright(top) < DARK) top++
  while (bottom > top && rowBright(bottom) < DARK) bottom--
  while (left < w - 1 && colBright(left) < DARK) left++
  while (right > left && colBright(right) < DARK) right--

  const keptW = (right - left + 1) / w
  const keptH = (bottom - top + 1) / h
  if (keptW < 0.65 || keptH < 0.65) return null // detection looks wrong, leave it alone

  // A couple of probe pixels of safety, so no dark fringe survives.
  const pad = 2
  return {
    leftPct: Math.min(0.2, (left + pad) / w),
    topPct: Math.min(0.2, (top + pad) / h),
    rightPct: Math.min(0.2, (w - 1 - right + pad) / w),
    bottomPct: Math.min(0.2, (h - 1 - bottom + pad) / h),
  }
}

async function download(url, dest) {
  const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(600_000) })
  if (!res.ok) throw new Error(`download failed: HTTP ${res.status}`)
  await pipeline(Readable.fromWeb(res.body), createWriteStream(dest))
  return (await stat(dest)).size
}

async function buildOne(print, admin) {
  const dir = await mkdtemp(path.join(tmpdir(), 'qn-arch-'))
  const raw = path.join(dir, 'master')
  try {
    const bytes = await download(print.masterUrl, raw)
    let img = sharp(raw, { limitInputPixels: 500_000_000, failOn: 'none' })
    let meta = await img.metadata()
    if (!meta.width || !meta.height) throw new Error('could not read the image')

    if (!KEEP_BORDER) {
      const box = await findContentBox(raw)
      if (box) {
        const L = Math.round(meta.width * box.leftPct)
        const T = Math.round(meta.height * box.topPct)
        const W = Math.round(meta.width * (1 - box.leftPct - box.rightPct))
        const H = Math.round(meta.height * (1 - box.topPct - box.bottomPct))
        if (W > 200 && H > 200) {
          img = sharp(raw, { limitInputPixels: 500_000_000, failOn: 'none' }).extract({ left: L, top: T, width: W, height: H })
          meta = { ...meta, width: W, height: H }
        }
      }
    }

    // Her rule: mounted with a margin, never cropped. So the file we keep is
    // the whole picture at the best size it can honestly fill, and the card
    // layout floats it on paper later. No aspect ratio is forced here.
    const longEdge = Math.max(PRESS.w, PRESS.h)
    const out = await img
      .resize({ width: longEdge, height: longEdge, fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 92, chromaSubsampling: '4:4:4' })
      .toBuffer({ resolveWithObject: true })

    const w = out.info.width
    const h = out.info.height
    const tooSmall = Math.max(w, h) < FLOOR.w || Math.min(w, h) < FLOOR.h

    if (tooSmall) {
      console.log(`  ✗ ${print.title.slice(0, 48)} — only ${w}x${h}, under the ${FLOOR.w}x${FLOOR.h} print floor`)
      await prisma.archivalPrint.update({
        where: { id: print.id },
        data: { status: 'REJECTED', width: w, height: h },
      })
      return 'too-small'
    }

    const upload = await prisma.upload.create({
      data: { userId: admin.id, mime: 'image/jpeg', data: out.data },
    })
    await prisma.archivalPrint.update({
      where: { id: print.id },
      data: { uploadId: upload.id, width: w, height: h },
    })

    const mb = (bytes / 1_048_576).toFixed(0)
    console.log(`  ✓ ${print.title.slice(0, 48)} — ${w}x${h} from a ${mb}MB master`)
    return 'built'
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

async function main() {
  const admin = await prisma.user.findFirst({ where: { isAdmin: true }, select: { id: true } })
  if (!admin) throw new Error('no admin account to own the files')

  const waiting = await prisma.archivalPrint.findMany({
    where: { status: 'APPROVED', uploadId: null },
    orderBy: { reviewedAt: 'asc' },
    ...(LIMIT ? { take: LIMIT } : {}),
  })

  if (!waiting.length) {
    console.log('Nothing waiting. Every approved print already has a file.')
    return
  }
  console.log(`Building ${waiting.length} print${waiting.length === 1 ? '' : 's'}…\n`)

  const tally = { built: 0, 'too-small': 0, failed: 0 }
  const touched = new Set()
  for (const p of waiting) {
    try {
      tally[await buildOne(p, admin)]++
    } catch (e) {
      tally.failed++
      console.log(`  ! ${p.title.slice(0, 48)} — ${String(e.message).slice(0, 90)}`)
    }
    touched.add(p.placeId)
  }

  // A town goes live on files that exist, never on approvals alone. This
  // mirrors refreshPlaceStatus() in apps/api/src/lib/archives/harvest.ts; it
  // is repeated here rather than imported because that file is TypeScript and
  // this script runs under plain node.
  const needRow = await prisma.appSetting.findUnique({ where: { key: 'archival.minApprovedForLive' } })
  const need = Number(needRow?.value) || 3
  for (const placeId of touched) {
    const ready = await prisma.archivalPrint.count({
      where: { placeId, status: 'APPROVED', uploadId: { not: null } },
    })
    const inReview = await prisma.archivalPrint.count({ where: { placeId, status: 'IN_REVIEW' } })
    const status = ready >= need ? 'LIVE' : inReview > 0 ? 'REVIEWING' : 'REQUESTED'
    const place = await prisma.archivalPlace.update({ where: { id: placeId }, data: { status } })
    if (status === 'LIVE') console.log(`  → ${place.city} is now LIVE with ${ready} prints`)
  }

  console.log(`\nBuilt ${tally.built}, too small ${tally['too-small']}, failed ${tally.failed}.`)
}

main()
  .catch((e) => { console.error(e); process.exitCode = 1 })
  .finally(() => prisma.$disconnect())
