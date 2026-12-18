import sharp from 'sharp'
import { createWriteStream } from 'node:fs'
import { mkdtemp, rm } from 'node:fs/promises'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { prisma } from '../prisma'
import { cutStereoIfPair } from './stereo'

// The print-ready file for one archive print, made on the server (Dec 18:
// "you no longer need to curate everything", so nobody runs
// scripts/archives/build-prints.mjs by hand any more). Same steps as that
// script, plus the stereo cut: a stereograph card keeps ONE of its two
// photos.

const UA = 'QuteNote archival builder (public-domain research)'
// The press numbers, kept in step with lib/printSpec.ts.
const PRESS_LONG = 3750
const FLOOR = { long: 1875, short: 1275 }
const OPEN = { limitInputPixels: 500_000_000, failOn: 'none' as const }

/** The black film rebate round a negative scan, as fractions to trim. */
async function findContentBox(file: string) {
  const { data, info } = await sharp(file, OPEN).resize({ width: 400, fit: 'inside' }).greyscale().raw().toBuffer({ resolveWithObject: true })
  const { width: w, height: h } = info
  const DARK = 62
  const rowB = (y: number) => { let s = 0; for (let x = 0; x < w; x++) s += data[y * w + x]; return s / w }
  const colB = (x: number) => { let s = 0; for (let y = 0; y < h; y++) s += data[y * w + x]; return s / h }
  let top = 0, bottom = h - 1, left = 0, right = w - 1
  while (top < h - 1 && rowB(top) < DARK) top++
  while (bottom > top && rowB(bottom) < DARK) bottom--
  while (left < w - 1 && colB(left) < DARK) left++
  while (right > left && colB(right) < DARK) right--
  if ((right - left + 1) / w < 0.65 || (bottom - top + 1) / h < 0.65) return null
  const pad = 2
  return {
    l: Math.min(0.2, (left + pad) / w), t: Math.min(0.2, (top + pad) / h),
    r: Math.min(0.2, (w - 1 - right + pad) / w), b: Math.min(0.2, (h - 1 - bottom + pad) / h),
  }
}

async function download(url: string, dest: string) {
  const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(600_000) })
  if (!res.ok || !res.body) throw new Error(`download failed: HTTP ${res.status}`)
  await pipeline(Readable.fromWeb(res.body as any), createWriteStream(dest))
}

/** owner of the stored files: the first admin, as build-prints.mjs does */
async function fileOwner(): Promise<string> {
  const admin = await prisma.user.findFirst({ where: { isAdmin: true }, select: { id: true } })
  if (!admin) throw new Error('no admin account to own the files')
  return admin.id
}

/**
 * Build (or rebuild) one print's file. Returns what happened; on success the
 * print has a new uploadId. The old upload, if any, is left in place (a sent
 * card may still point at it).
 */
export async function buildPrintFile(printId: string): Promise<'built' | 'too-small'> {
  const print = await prisma.archivalPrint.findUnique({ where: { id: printId } })
  if (!print) throw new Error('print not found')
  const dir = await mkdtemp(path.join(tmpdir(), 'qn-arch-'))
  const raw = path.join(dir, 'master')
  try {
    await download(print.masterUrl, raw)
    let img = sharp(raw, OPEN)
    const meta = await img.metadata()
    if (!meta.width || !meta.height) throw new Error('could not read the image')
    const box = await findContentBox(raw)
    if (box) {
      const L = Math.round(meta.width * box.l), T = Math.round(meta.height * box.t)
      const W = Math.round(meta.width * (1 - box.l - box.r)), H = Math.round(meta.height * (1 - box.t - box.b))
      if (W > 200 && H > 200) img = sharp(raw, OPEN).extract({ left: L, top: T, width: W, height: H })
    }
    // Twice the press size first, so a stereo card still has a full-size
    // photo after it loses half its width.
    const big = await img.resize({ width: PRESS_LONG * 2, height: PRESS_LONG * 2, fit: 'inside', withoutEnlargement: true })
      .png({ compressionLevel: 1 }).toBuffer()
    const { out: single } = await cutStereoIfPair(big)
    const out = await sharp(single, OPEN)
      .resize({ width: PRESS_LONG, height: PRESS_LONG, fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 92, chromaSubsampling: '4:4:4' })
      .toBuffer({ resolveWithObject: true })
    const w = out.info.width, h = out.info.height
    if (Math.max(w, h) < FLOOR.long || Math.min(w, h) < FLOOR.short) {
      await prisma.archivalPrint.update({ where: { id: printId }, data: { status: 'REJECTED', width: w, height: h } })
      return 'too-small'
    }
    const upload = await prisma.upload.create({ data: { userId: await fileOwner(), mime: 'image/jpeg', data: out.data } })
    await prisma.archivalPrint.update({ where: { id: printId }, data: { uploadId: upload.id, width: w, height: h } })
    return 'built'
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

