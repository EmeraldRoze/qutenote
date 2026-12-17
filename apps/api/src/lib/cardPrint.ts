// The printed QuteNote card, 8 x 6 in, on Ryan's native 8 x 6 template (Dec 15 2026) (her Dec 12 2026 switch to 6 x 8; was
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
// Ryan's native 8 x 6 template (Dec 15 2026, 6X8_POSTCARD_TEMPLATE.pdf), so no
// scaling: every box below is measured straight off his PDF.
const LETTER_W = 612, LETTER_H = 792
export const CARD_W = 576, CARD_H = 432
const MARGIN = 36
const SX = 1, SY = 1
type Box = [number, number, number, number] // x0, top, x1, bottom

// Front: his black 7 x 5 in art box, 0.5 in in from the sides.
const FRONT_ART_ZONE: Box = [36, 38.17, 540, 398.17]
const ART_BOX: Box = FRONT_ART_ZONE
// Back: his black message box on the left.
const BACK_MSG_ZONE: Box = [22.1, 21.5, 272.3, 412.8]
export const MSG_BOX: Box = [BACK_MSG_ZONE[0] + 6, BACK_MSG_ZONE[1] + 6, BACK_MSG_ZONE[2] - 6, BACK_MSG_ZONE[3] - 6]
// Her Dec 15 call: the QR sits in the bottom right corner, right edge on the address rules' end.
export const QR_BOX: Box = [509, 364.8, 557, 412.8]
const BORDER_COVER = 1.5

// #TITLE# #YEAR# / #ARTIST NAME# #ARTIST USERNAME# #EDITION X/X# under REVERSE:
// (Acumin in his file; Helvetica stands in). Box bottoms sit on his baselines + descent.
const INFO_X0 = 312.6, INFO_X1 = 480
const INFO_LINES: [keyof ArtInfo, Box, string, number][] = [
  ['filename', [INFO_X0, 36.2, INFO_X1, 52.3], 'Helvetica-BoldOblique', 12],
  ['date', [INFO_X0, 48.6, INFO_X1, 64.8], 'Helvetica-Oblique', 12],
  ['artist', [INFO_X0, 73.5, INFO_X1, 89.7], 'Helvetica', 11],
  ['artistHandle', [INFO_X0, 86.0, INFO_X1, 102.1], 'Helvetica', 11],
  ['edition', [INFO_X0, 98.4, INFO_X1, 114.6], 'Helvetica', 11],
]
// His four grey address rules, 320.1 to 557.0 across.
const UNDERLINE = { line1: 216.0, line2: 249.6, line3: 283.3, line4: 316.9 }
const ADDR_X0 = 321.8, ADDR_X1 = 557
const ADDR_CLEAR = 23
const ADDR_SIZE = 15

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
  // archive prints: fitted inside a white margin, never cropped
  mounted?: boolean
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

// Her Dec 15 call: the front is FULL BLEED. The picture covers the whole 8 x 6
// card (turned to landscape when it is upright) and is trimmed evenly off the
// long side; Ryan fine-tunes the crop by hand at print time.
async function placeBleed(doc: PDFKit.PDFDocument, buf: Buffer) {
  const meta = await sharp(buf).metadata()
  const oriented = await sharp(buf).rotate().toBuffer({ resolveWithObject: true })
  let iw = oriented.info.width, ih = oriented.info.height
  let img = sharp(oriented.data)
  if (ih > iw) { img = img.rotate(270); [iw, ih] = [ih, iw] }
  const out = meta.format === 'jpeg' ? await img.jpeg({ quality: 95 }).toBuffer() : await img.png().toBuffer()
  const scale = Math.max(CARD_W / iw, CARD_H / ih)
  const w = iw * scale, h = ih * scale
  const ppi = iw / (w / 72)
  if (ppi < 300) console.warn(`[cardPrint] image prints at ${Math.round(ppi)} ppi (target 300)`)
  doc.save().rect(0, 0, CARD_W, CARD_H).clip()
  doc.image(out, (CARD_W - w) / 2, (CARD_H - h) / 2, { width: w, height: h })
  doc.restore()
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
  // Archive prints keep their white mount (her answer 14: never cropped);
  // everything else is full bleed (her Dec 15 call).
  if (input.artwork) {
    if (input.mounted) await placeImage(doc, input.artwork, ART_BOX)
    else await placeBleed(doc, input.artwork)
  }

  // Back
  doc.addPage({ size: [CARD_W, CARD_H], margin: 0 })
  whiteout(doc, BACK_MSG_ZONE, -BORDER_COVER)
  if (!input.robot && input.messageText.trim()) drawMessage(doc, input.messageText, input.fontChoice)

  for (const [key, box, font, size] of INFO_LINES) {
    whiteout(doc, [box[0] - 0.5, box[1] - 0.5, box[2] + 0.5, box[3] + 0.5])
    const t = (input.info[key] ?? '').trim()
    if (t) drawLine(doc, t, [box[0], box[1], box[2], box[3] - 3.5], font, size, { maxWidth: box[2] - box[0] })
  }

  // Address: line 1 is the recipient's name (Emerald, Dec 11).
  const lines: [string, number][] = input.address
    ? [[input.address.name ?? '', UNDERLINE.line1], [input.address.street, UNDERLINE.line2], [input.address.cityState, UNDERLINE.line3], [input.address.zip, UNDERLINE.line4]]
    : [['', UNDERLINE.line1], ['', UNDERLINE.line2], ['', UNDERLINE.line3], ['', UNDERLINE.line4]]
  for (const [text, u] of lines) {
    whiteout(doc, [ADDR_X0 - 1, u - ADDR_CLEAR, ADDR_X1, u - 0.8])
    if (text) drawLine(doc, text, [ADDR_X0, u - ADDR_CLEAR, ADDR_X1, u], mono, ADDR_SIZE, { maxWidth: ADDR_X1 - ADDR_X0 - 2, baselineOffset: 6.9 })
  }

  whiteout(doc, [QR_BOX[0] - 1.5, QR_BOX[1] - 1.5, QR_BOX[2] + 1.5, QR_BOX[3] + 1.5])
  if (input.qrUrl) {
    const qr = await QRCode.toBuffer(input.qrUrl, { errorCorrectionLevel: 'M', margin: 4, width: 600 })
    await placeImage(doc, qr, QR_BOX, false)
  }

  // (Dec 15) the sender's username is no longer printed

  doc.end()
  return done
}

// ---- What Ryan prints on (Emerald, Dec 16 2026) ---------------------------
// He picks the sheet and how the back is made in admin.
//   letter : US Letter, the 8 x 6 card centred (0.75 in sides, 3 in top/bottom)
//   card   : the card exactly, 8 x 6 in, no margin
//   roll   : a 17 x 13 in slice of his roll, 4 cards in a 2 x 2 grid whose
//            inside corners meet, 0.5 in of paper all round, cut after printing
// Back method: ink = the full back printed; pen / laser = the message panel
// left blank for the plotter or laser (the old ?robot=1). Laser gets its own
// file type once we know his laser software.
// HER RULE (Dec 16): the back is ALWAYS horizontal, 8 wide x 6 tall.
export type Sheet = 'letter' | 'card' | 'roll'
export type BackMethod = 'ink' | 'pen' | 'laser'
export const ROLL_W = 17 * 72, ROLL_H = 13 * 72
export const isSheet = (v: unknown): v is Sheet => v === 'letter' || v === 'card' || v === 'roll'
export const isBackMethod = (v: unknown): v is BackMethod => v === 'ink' || v === 'pen' || v === 'laser'

async function cardPages(out: LibDoc, input: CardInput) {
  const tpl = await LibDoc.load(fs.readFileSync(TEMPLATE))
  if (tpl.getPageCount() !== 2) throw new Error(`card template must have 2 pages, found ${tpl.getPageCount()}`)
  const over = await LibDoc.load(await overlay(input))
  const t = await out.embedPages(tpl.getPages())
  const o = await out.embedPages(over.getPages())
  return [[t[0]!, o[0]!], [t[1]!, o[1]!]] as const
}

// One card: front page then back page, on Letter or on the card itself.
// side 'front' or 'back' keeps just that page (Print's two buttons, Dec 16).
export async function buildCardPdf(input: CardInput, sheet: Exclude<Sheet, 'roll'> = 'letter', side?: 'front' | 'back'): Promise<Buffer> {
  const out = await LibDoc.create()
  out.setTitle(input.title)
  const [pw, ph] = sheet === 'card' ? [CARD_W, CARD_H] : [LETTER_W, LETTER_H]
  const ox = (pw - CARD_W) / 2, oy = (ph - CARD_H) / 2
  const pages = await cardPages(out, input)
  for (const [tpl, over] of side === 'front' ? [pages[0]] : side === 'back' ? [pages[1]] : pages) {
    const page = out.addPage([pw, ph])
    page.drawPage(tpl, { x: ox, y: oy, xScale: SX, yScale: SY })
    page.drawPage(over, { x: ox, y: oy })
  }
  return Buffer.from(await out.save())
}

// Many cards on 17 x 13 roll slices, 4 to a sheet, oldest first. side 'front'
// = the fronts file, 'back' = the backs file. The backs are laid out as the
// mirror image (left and right columns swapped), so when a front sheet is
// turned over like a page, each back lands behind its own front.
export async function buildRollPdf(inputs: CardInput[], side: 'front' | 'back', title: string): Promise<Buffer> {
  const out = await LibDoc.create()
  out.setTitle(title)
  const ox = (ROLL_W - 2 * CARD_W) / 2, oy = (ROLL_H - 2 * CARD_H) / 2
  // slot 0 top-left, 1 top-right, 2 bottom-left, 3 bottom-right (pdf y runs up)
  const at = (slot: number) => {
    let col = slot % 2
    const row = Math.floor(slot / 2)
    if (side === 'back') col = 1 - col
    return { x: ox + col * CARD_W, y: oy + (1 - row) * CARD_H }
  }
  for (let i = 0; i < inputs.length; i += 4) {
    const page = out.addPage([ROLL_W, ROLL_H])
    const group = inputs.slice(i, i + 4)
    for (let k = 0; k < group.length; k++) {
      const pages = await cardPages(out, group[k]!)
      const [tpl, over] = pages[side === 'front' ? 0 : 1]
      const { x, y } = at(k)
      page.drawPage(tpl, { x, y, xScale: SX, yScale: SY })
      page.drawPage(over, { x, y })
    }
  }
  return Buffer.from(await out.save())
}
