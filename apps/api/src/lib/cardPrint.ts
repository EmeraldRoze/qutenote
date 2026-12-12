// The printed QuteNote card, 8 x 6 in (her Dec 12 2026 switch to 6 x 8; was
// 7 x 5), centred on a US Letter page.
//
// A TypeScript port of Ryan's docbuilder/cardbuilder.py (Dec 11 2026). Same
// template (assets/card/TEMPLATE.pdf, drawn at 6 x 4 and scaled up), same
// boxes, same rules: images fitted inside a 0.5 in margin, turned 90 degrees
// when that fills more of the space, never resampled; the QR is never turned;
// address in a monospace at a fixed size; recipient name line left blank.
//
// Two differences from the Python, both on purpose:
//  1. The QR is the note's own scanCode (qutenote.com/c/<scanCode>), the code
//     the app already looks up. The Python minted its own tokens into a local
//     tokens.json the app has never seen, so every scan would have said
//     "card not found".
//  2. It reads the note from the database instead of a folder + manifest.
//
// Built like the Python: the overlay is drawn with pdfkit, then laid over the
// template pages with pdf-lib.
import PDFDocument from 'pdfkit'
import { PDFDocument as LibDoc } from 'pdf-lib'
import QRCode from 'qrcode'
import sharp from 'sharp'
import path from 'path'
import fs from 'fs'
import { encodeSecret } from './secret'
import { drawFlowerText, hasFlowerAssets } from './flower'

const ASSETS = path.join(process.cwd(), 'assets')
const TEMPLATE = path.join(ASSETS, 'card', 'TEMPLATE.pdf')
// Andale Mono (the template's face) is Apple's to license, so the address uses
// Anonymous Pro, the free monospace the app already ships. Acumin is Adobe's;
// Helvetica stands in, exactly as the Python falls back.
const MONO = path.join(ASSETS, 'card', 'AnonymousPro-Regular.ttf')
const SECRET_FONT = path.join(ASSETS, 'QuteNoteSecret.otf')

// ---- Geometry (points, 72 per inch) ---------------------------------------
const LETTER_W = 612, LETTER_H = 792
export const CARD_W = 576, CARD_H = 432
const MARGIN = 36
const TPL_W = 432, TPL_H = 288
const SX = CARD_W / TPL_W, SY = CARD_H / TPL_H
type Box = [number, number, number, number] // x0, top, x1, bottom
const tbox = (x0: number, top: number, x1: number, bottom: number): Box => [x0 * SX, top * SY, x1 * SX, bottom * SY]

const FRONT_ART_ZONE = tbox(10.8, 10.8, 421.2, 277.2)
const BACK_MSG_ZONE = tbox(12.2, 10.8, 228.2, 277.2)
const MSG_GAP = 14
const ART_BOX: Box = [MARGIN, MARGIN, CARD_W - MARGIN, CARD_H - MARGIN]
export const MSG_BOX: Box = [MARGIN, MARGIN, BACK_MSG_ZONE[2] - MSG_GAP, CARD_H - MARGIN]
export const QR_BOX = tbox(264.4, 239.6, 293.2, 268.4)
const BORDER_COVER = 1.5

const INFO_LINES: [keyof ArtInfo, Box, string, number][] = [
  ['filename', tbox(253.1, 30.0, 296.3, 38.0), 'Helvetica-Bold', 8],
  ['date', tbox(253.1, 38.0, 276.4, 46.0), 'Helvetica-Oblique', 8],
  ['artist', tbox(253.1, 54.0, 276.6, 62.0), 'Helvetica-Bold', 8],
  ['artistHandle', tbox(253.1, 62.0, 276.6, 70.0), 'Helvetica', 8],
  // measured off the template's own #EDITION (it sits at 70-76, not 78-86)
  ['edition', tbox(253.1, 69.0, 296.3, 77.5), 'Helvetica-Oblique', 8],
]
const UNDERLINE = { line1: 143.2 * SY, line2: 164.8 * SY, line3: 186.4 * SY, line4: 208.0 * SY }
const ADDR_X0 = 258 * SX, ADDR_X1 = 414 * SX
const ADDR_CLEAR = 11 * SY
const ADDR_SIZE = 11
const USERNAME_BOX = tbox(298.8, 249.4, 366.0, 260.4)

// Closest built-in stand-ins for the pens until the real pen fonts ship with
// the API (same map as admin-pdf.ts).
const FONT_MAP: Record<string, string> = {
  YOUR_HANDWRITING: 'Helvetica-Oblique',
  FRAUNCES: 'Times-Italic',
  SORA: 'Helvetica',
  DM_MONO: 'Courier',
  ROCK_SALT: 'Helvetica-Oblique',
}

// Emerald's named hands (Dec 11) print in their real handwriting: the same
// fonts the app writes in, as TTF (pdfkit cannot draw WOFF2). They are drawn
// at a smaller x-height than Helvetica, hence the 1.2x size. Pen Pal has no
// file here yet, so it keeps a stand-in.
const PEN_DIR = path.join(ASSETS, 'pens')
const HAND_FONTS: Record<string, string> = {
  PENJAMIN: 'QNPenjamin.ttf',
  ALL_WRITE: 'QNAllWrite.ttf',
  DOODLE_DO: 'QNDoodleDo.ttf',
  WONKY: 'QNWonky.ttf',
}
FONT_MAP.PEN_PAL = 'Helvetica'

// Registers the pen's real font when it shipped; null means use FONT_MAP.
export function handFont(doc: PDFKit.PDFDocument, fontChoice: string): string | null {
  const file = HAND_FONTS[fontChoice]
  if (!file) return null
  const full = path.join(PEN_DIR, file)
  if (!fs.existsSync(full)) return null
  doc.registerFont(fontChoice, full)
  return fontChoice
}

export interface ArtInfo {
  filename?: string
  date?: string
  artist?: string
  artistHandle?: string
  edition?: string
}

export interface CardInput {
  artwork: Buffer | null
  messageText: string
  fontChoice: string
  // robot: leave the message panel blank for the pen plotter
  robot?: boolean
  info: ArtInfo
  address: { name?: string | null; street: string; cityState: string; zip: string } | null
  username: string
  qrUrl: string | null
  title: string
}

export const hasCardTemplate = () => fs.existsSync(TEMPLATE)

function whiteout(doc: PDFKit.PDFDocument, [x0, top, x1, bottom]: Box, inset = 0) {
  doc.rect(x0 + inset, top + inset, x1 - x0 - 2 * inset, bottom - top - 2 * inset).fill('#FFFFFF')
}

// Fit an image as large as possible in the box, turning it 90 degrees
// counter-clockwise when that fills more of the space. Pixels are not
// resampled: pdfkit embeds the file and scales it on the page.
async function placeImage(doc: PDFKit.PDFDocument, buf: Buffer, [x0, top, x1, bottom]: Box, rotate = true) {
  const aw = x1 - x0, ah = bottom - top
  // Honour camera rotation, and turn anything that is not PNG/JPEG into PNG.
  const meta = await sharp(buf).metadata()
  let img = sharp(buf).rotate()
  const oriented = await img.toBuffer({ resolveWithObject: true })
  let iw = oriented.info.width, ih = oriented.info.height
  const up = Math.min(aw / iw, ah / ih)
  const turned = Math.min(aw / ih, ah / iw)
  const turn = rotate && turned > up
  img = sharp(oriented.data)
  if (turn) { img = img.rotate(270); [iw, ih] = [ih, iw] }
  const out = meta.format === 'jpeg'
    ? await img.jpeg({ quality: 95 }).toBuffer()
    : await img.png().toBuffer()
  const scale = turn ? turned : up
  const w = iw * scale, h = ih * scale
  const ppi = iw / (w / 72)
  if (ppi < 300) console.warn(`[cardPrint] image prints at ${Math.round(ppi)} ppi (target 300)`)
  doc.image(out, x0 + (aw - w) / 2, top + (ah - h) / 2, { width: w, height: h })
}

// One line of text sitting on the box's baseline, shrunk until it fits.
function drawLine(doc: PDFKit.PDFDocument, text: string, [x0, , x1, bottom]: Box, font: string, size: number,
  opts: { shrink?: boolean; maxWidth?: number; baselineOffset?: number } = {}) {
  const limit = opts.maxWidth ?? x1 - x0
  doc.font(font)
  if (opts.shrink !== false) {
    while (size > 6 && doc.fontSize(size).widthOfString(text) > limit) size -= 0.25
  }
  doc.fontSize(size).fillColor('#000000')
  const base = bottom - (opts.baselineOffset ?? 0.2 * size)
  doc.text(text, x0, base, { lineBreak: false, baseline: 'alphabetic' })
}

function drawMessage(doc: PDFKit.PDFDocument, text: string, fontChoice: string) {
  const [x0, top, x1, bottom] = MSG_BOX
  const w = x1 - x0, h = bottom - top
  if (fontChoice === 'FLOWER' && hasFlowerAssets()) {
    drawFlowerText(doc, text, x0, top, w, 40)
    return
  }
  let body = text
  let font = FONT_MAP[fontChoice] ?? 'Helvetica-Oblique'
  const hand = handFont(doc, fontChoice)
  if (hand) font = hand
  if (fontChoice === 'SECRET' && fs.existsSync(SECRET_FONT)) {
    doc.registerFont('QuteNoteSecret', SECRET_FONT)
    font = 'QuteNoteSecret'
    body = encodeSecret(text)
  }
  doc.font(font)
  // Biggest size (up to 16 pt) at which the whole note fits the panel.
  let size = hand ? 19 : 16
  // The hands carry tall ascenders in their line box, so they need a tighter gap
  const gap = (sz: number) => (hand ? -sz * 0.55 : sz * 0.45)
  while (size > 7 && doc.fontSize(size).heightOfString(body, { width: w, lineGap: gap(size) }) > h) size -= 0.5
  const th = doc.fontSize(size).heightOfString(body, { width: w, lineGap: gap(size) })
  doc.fillColor('#111111').text(body, x0, top + Math.max(0, (h - th) / 2), { width: w, lineGap: gap(size) })
}

async function overlay(input: CardInput): Promise<Buffer> {
  const doc = new PDFDocument({ size: [CARD_W, CARD_H], margin: 0, autoFirstPage: true })
  const chunks: Buffer[] = []
  doc.on('data', (c: Buffer) => chunks.push(c))
  const done = new Promise<Buffer>(r => doc.on('end', () => r(Buffer.concat(chunks))))
  const mono = fs.existsSync(MONO) ? (doc.registerFont('CardMono', MONO), 'CardMono') : 'Courier'

  // Front: the artwork
  whiteout(doc, FRONT_ART_ZONE, -BORDER_COVER)
  if (input.artwork) await placeImage(doc, input.artwork, ART_BOX)

  // Back
  doc.addPage({ size: [CARD_W, CARD_H], margin: 0 })
  whiteout(doc, BACK_MSG_ZONE, -BORDER_COVER)
  if (!input.robot && input.messageText.trim()) drawMessage(doc, input.messageText, input.fontChoice)

  for (const [key, box, font, size] of INFO_LINES) {
    whiteout(doc, [box[0] - 0.5, box[1] - 0.5, box[2] + 0.5, box[3] + 0.5])
    const t = (input.info[key] ?? '').trim()
    if (t) drawLine(doc, t, box, font, size, { maxWidth: CARD_W - MARGIN - box[0] })
  }

  // Address: line 1 is the recipient's name (Emerald, Dec 11).
  const lines: [string, number][] = input.address
    ? [[input.address.name ?? '', UNDERLINE.line1], [input.address.street, UNDERLINE.line2], [input.address.cityState, UNDERLINE.line3], [input.address.zip, UNDERLINE.line4]]
    : [['', UNDERLINE.line1], ['', UNDERLINE.line2], ['', UNDERLINE.line3], ['', UNDERLINE.line4]]
  for (const [text, u] of lines) {
    whiteout(doc, [ADDR_X0 - 1, u - ADDR_CLEAR, ADDR_X1, u - 0.8])
    if (text) drawLine(doc, text, [ADDR_X0, u - ADDR_CLEAR, ADDR_X1, u], mono, ADDR_SIZE, { shrink: false, baselineOffset: 2 })
  }

  whiteout(doc, [QR_BOX[0] - 1.5, QR_BOX[1] - 1.5, QR_BOX[2] + 1.5, QR_BOX[3] + 1.5])
  if (input.qrUrl) {
    const qr = await QRCode.toBuffer(input.qrUrl, { errorCorrectionLevel: 'M', margin: 4, width: 600 })
    await placeImage(doc, qr, QR_BOX, false)
  }

  whiteout(doc, [USERNAME_BOX[0] - 0.5, USERNAME_BOX[1] - 0.5, USERNAME_BOX[2] + 0.5, USERNAME_BOX[3] + 0.5])
  if (input.username) drawLine(doc, input.username, USERNAME_BOX, 'Helvetica', 11, { maxWidth: USERNAME_BOX[2] - USERNAME_BOX[0] })

  doc.end()
  return done
}

// Two US Letter pages (front, back), each with the 8 x 6 card exactly centred:
// 0.75 in from the sides, 3 in from top and bottom. Print at 100%.
export async function buildCardPdf(input: CardInput): Promise<Buffer> {
  const tpl = await LibDoc.load(fs.readFileSync(TEMPLATE))
  if (tpl.getPageCount() !== 2) throw new Error(`card template must have 2 pages, found ${tpl.getPageCount()}`)
  const over = await LibDoc.load(await overlay(input))
  const out = await LibDoc.create()
  out.setTitle(input.title)
  const ox = (LETTER_W - CARD_W) / 2, oy = (LETTER_H - CARD_H) / 2
  const tplPages = await out.embedPages(tpl.getPages())
  const overPages = await out.embedPages(over.getPages())
  for (let i = 0; i < 2; i++) {
    const page = out.addPage([LETTER_W, LETTER_H])
    page.drawPage(tplPages[i], { x: ox, y: oy, xScale: SX, yScale: SY })
    page.drawPage(overPages[i], { x: ox, y: oy })
  }
  return Buffer.from(await out.save())
}
