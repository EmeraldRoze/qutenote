import { Router } from 'express'
import { prisma } from '../lib/prisma'
import { requireAdmin } from '../middleware/auth'
import type { AuthRequest } from '../middleware/auth'
import { isOwnUploadUrl } from '../lib/imageUrl'
import { decryptAddress } from '../lib/addressCrypto'
import PDFDocument from 'pdfkit'
import QRCode from 'qrcode'
import path from 'path'
import fs from 'fs'
import { encodeSecret } from '../lib/secret'
import { drawFlowerText, hasFlowerAssets } from '../lib/flower'
import { buildCardPdf, buildRollPdf, hasCardTemplate, handFont, isBackMethod, isSheet, type BackMethod, type CardInput } from '../lib/cardPrint'
import { dueForPrint } from '../lib/submitNote'
import { PDFDocument as LibDoc } from 'pdf-lib'

export const adminPdfRouter = Router()

// This router used to accept the login token from the web address, because a
// download opens in a new window and a new window cannot carry a header. That
// put a thirty-day admin session into the address bar, the browser history and
// the logs of every machine between here and the admin's laptop, where anyone
// who later read one of those could reuse it. The download now fetches with a
// header like every other request (see AdminPage.tsx), so the header check is
// all we need — and it guards the whole router, so a route added here later
// cannot accidentally arrive with no check on it at all.
adminPdfRouter.use(requireAdmin)

// The card in points (72 points per inch): 8 x 6 since her Dec 12 2026
// switch to 6 x 8 cards (was 6 x 4). Everything below is laid out off these.
const WIDTH = 8 * 72   // 576
const HEIGHT = 6 * 72   // 432

// The built-in PDF fonts have no ♥ glyph (it printed as "&e"), so hearts are
// drawn as a real vector path. (cx, cy) is the heart's center, h its height.
function drawHeart(doc: PDFKit.PDFDocument, cx: number, cy: number, h: number, color: string) {
  const s = h / 16
  doc.save().translate(cx - 9 * s, cy - 7.5 * s).scale(s)
  doc.path('M9 16c-6-4-9-7.5-9-11C0 2.5 2 .5 4.5.5 6.3.5 7.8 1.5 9 3c1.2-1.5 2.7-2.5 4.5-2.5C16 .5 18 2.5 18 5c0 3.5-3 7-9 11z').fill(color)
  doc.restore()
}

// Closest built-in PDF stand-ins for the Oct 2026 pens. Real pen fonts on
// the printed card (including the person's own handwriting font) are a
// known follow-up — Emerald prints at home for now.
const FONT_MAP: Record<string, string> = {
  YOUR_HANDWRITING: 'Helvetica-Oblique',
  FRAUNCES: 'Times-Italic',
  SORA: 'Helvetica',
  DM_MONO: 'Courier',
  ROCK_SALT: 'Helvetica-Oblique',
}

// Emerald's cipher font, shipped with the API so printed secret cards render
// the real symbols. assets/ sits next to src/ and dist/, so resolve from cwd.
const SECRET_FONT_PATH = path.join(process.cwd(), 'assets', 'QuteNoteSecret.otf')
const hasSecretFont = fs.existsSync(SECRET_FONT_PATH)

// GET /admin/notes/:id/pdf — generate a printable postcard PDF
adminPdfRouter.get('/notes/:id/pdf', async (req: AuthRequest, res) => {
  const { id } = req.params

  const note = await prisma.note.findUnique({
    where: { id },
    include: {
      sender: { select: { displayName: true, username: true } },
      recipient: { select: { id: true, displayName: true, username: true } },
      cardDesign: true,
      archivalPrint: { select: { creditLine: true } },
    },
  })

  if (!note) return res.status(404).json({ error: 'Note not found.' })

  // Get recipient address
  const address = await prisma.address.findUnique({
    where: { userId: note.recipientId },
  })

  const doc = new PDFDocument({
    size: [WIDTH, HEIGHT],
    margins: { top: 20, bottom: 20, left: 24, right: 24 },
    info: {
      Title: `QuteNote — ${note.sender.displayName} to ${note.recipient.displayName}`,
      Author: 'QuteNote',
    },
  })

  res.setHeader('Content-Type', 'application/pdf')
  res.setHeader('Content-Disposition', `attachment; filename="qutenote-${id.slice(0, 8)}.pdf"`)
  doc.pipe(res)

  // ─── PAGE 1: FRONT (card design) ───────────────────────────────────────────
  // Second gate, on purpose. POST /notes refuses a photo address that is not
  // ours, but rows saved before that check existed are still in the database,
  // so nothing gets fetched here until it has been checked again.
  const candidate = note.cardImageUrl ?? note.cardDesign?.imageUrl
  const imageUrl = isOwnUploadUrl(candidate) ? candidate : null

  // Background
  doc.rect(0, 0, WIDTH, HEIGHT).fill('#F1EBE3')

  // Her answer 14: a "From the Archives" print is MOUNTED WITH A MARGIN and
  // never cropped, so it gets a white card with the whole picture fitted
  // inside. A sender's own photo still fills the card edge to edge.
  const isArchive = !!note.archivalPrint
  const MOUNT = 22 // points, about 0.3in of white on all four sides

  if (imageUrl) {
    try {
      const response = await fetch(imageUrl)
      const arrayBuffer = await response.arrayBuffer()
      const buffer = Buffer.from(arrayBuffer)
      if (isArchive) {
        doc.rect(0, 0, WIDTH, HEIGHT).fill('#FFFFFF')
        doc.image(buffer, MOUNT, MOUNT, {
          fit: [WIDTH - MOUNT * 2, HEIGHT - MOUNT * 2],
          align: 'center',
          valign: 'center',
        })
      } else {
        doc.image(buffer, 0, 0, { width: WIDTH, height: HEIGHT, cover: [WIDTH, HEIGHT] as any })
      }
    } catch {
      // If image fails, show placeholder
      doc.rect(0, 0, WIDTH, HEIGHT).fill('#F4ECE6')
      doc.fontSize(24).font('Helvetica-Bold').fillColor('#4A2424')
      doc.text('QuteNote', 0, HEIGHT / 2 - 30, { align: 'center', width: WIDTH })
      doc.fontSize(14).font('Helvetica').fillColor('#A07D7D')
      doc.text(note.occasionType.replace('_', ' '), 0, HEIGHT / 2 + 10, { align: 'center', width: WIDTH })
    }
  } else {
    doc.rect(0, 0, WIDTH, HEIGHT).fill('#F4ECE6')
    doc.fontSize(28).font('Helvetica-Bold').fillColor('#4A2424')
    doc.text('QuteNote', 0, HEIGHT / 2 - 30, { align: 'center', width: WIDTH })
    doc.fontSize(14).font('Helvetica').fillColor('#A07D7D')
    doc.text(note.occasionType.replace('_', ' '), 0, HEIGHT / 2 + 10, { align: 'center', width: WIDTH })
  }

  // ─── PAGE 2: BACK (note text + address) ────────────────────────────────────
  doc.addPage({ size: [WIDTH, HEIGHT], margins: { top: 20, bottom: 20, left: 24, right: 24 } })

  // Background — parchment with ruled lines
  doc.rect(0, 0, WIDTH, HEIGHT).fill('#F1EBE3')
  doc.strokeColor('#C4A396').lineWidth(0.5)
  for (let y = 40; y < HEIGHT - 20; y += 22) {
    doc.moveTo(20, y).lineTo(WIDTH - 20, y).stroke()
  }

  // Vertical divider down the middle
  const midX = WIDTH / 2
  doc.strokeColor('#D5ADA3').lineWidth(0.8)
  doc.moveTo(midX, 20).lineTo(midX, HEIGHT - 20).stroke()

  // LEFT SIDE: note text. Secret-pen cards print the cipher itself — the
  // recipient decodes with the in-app key. Fall back to italic plain text
  // only if the font file is somehow missing.
  const isSecret = (note.fontChoice as string) === 'SECRET'
  const isFlower = (note.fontChoice as string) === 'FLOWER'
  if (isFlower && hasFlowerAssets()) {
    // Flower Language: the printed card IS the bouquet arrangement.
    drawFlowerText(doc, note.noteText, 28, 46, midX - 56, 46)
  } else if (isSecret && hasSecretFont) {
    doc.registerFont('QuteNoteSecret', SECRET_FONT_PATH)
    doc.font('QuteNoteSecret').fontSize(13).fillColor('#4A2424')
    doc.text(encodeSecret(note.noteText), 28, 46, {
      width: midX - 56,
      lineGap: 12,
    })
  } else {
    const hand = isSecret || isFlower ? null : handFont(doc, note.fontChoice)
    const noteFont = hand ?? (isSecret || isFlower ? 'Helvetica-Oblique' : (FONT_MAP[note.fontChoice] ?? 'Helvetica'))
    doc.font(noteFont).fontSize(hand ? 13 : 11).fillColor('#4A2424')
    doc.text(note.noteText, 28, 46, {
      width: midX - 56,
      lineGap: 10.5,
    })
  }

  // Sender sign-off at bottom left
  doc.fontSize(9).fillColor('#A07D7D')
  doc.text(`— ${note.sender.displayName}`, 28, HEIGHT - 40, { width: midX - 56 })

  // Her answer 7: the archive credit, small, on the back. Stored verbatim
  // from the archive and printed verbatim; it is the thing that makes the
  // card honest about where the picture came from.
  if (note.archivalPrint?.creditLine) {
    doc.font('Helvetica').fontSize(5.5).fillColor('#A07D7D')
    doc.text(note.archivalPrint.creditLine, 28, HEIGHT - 27, { width: midX - 56, lineGap: 0.5 })
  }

  // RIGHT SIDE: stamp area + address
  // Stamp placeholder
  doc.rect(WIDTH - 64, 24, 40, 48).lineWidth(1).strokeColor('#B4897A').stroke()
  doc.rect(WIDTH - 64, 24, 40, 48).fill('#F4ECE6')
  // the wax seal heart (all stamp hearts are wax now; falls back to a drawn
  // heart only if the asset is somehow missing)
  const WAX_PATH = path.join(process.cwd(), 'assets', 'wax_heart.png')
  if (fs.existsSync(WAX_PATH)) {
    doc.image(WAX_PATH, WIDTH - 55, 38, { width: 22 })
  } else {
    drawHeart(doc, WIDTH - 44, 48, 18, '#EEFC4E')
  }

  // "QuteNote" small branding top-right
  doc.fontSize(7).font('Helvetica-Bold').fillColor('#B4897A')
  doc.text('QuteNote', midX + 12, 28)

  // Recipient address
  if (address) {
    const to = decryptAddress(address)
    const addrY = HEIGHT / 2 - 20
    doc.font('Helvetica').fontSize(11).fillColor('#4A2424')
    doc.text(note.recipient.displayName, midX + 16, addrY, { width: WIDTH / 2 - 40 })
    doc.text(to.line1, midX + 16, addrY + 16, { width: WIDTH / 2 - 40 })
    if (to.line2) {
      doc.text(to.line2, midX + 16, addrY + 32, { width: WIDTH / 2 - 40 })
    }
    const cityLine = `${to.city}, ${to.state} ${to.zip}`
    const cityY = to.line2 ? addrY + 48 : addrY + 32
    doc.text(cityLine, midX + 16, cityY, { width: WIDTH / 2 - 40 })
  } else {
    doc.font('Helvetica-Oblique').fontSize(10).fillColor('#A07D7D')
    doc.text('No address on file', midX + 16, HEIGHT / 2 - 10, { width: WIDTH / 2 - 40 })
  }

  // Address lines (decorative)
  const lineStartX = midX + 16
  const lineEndX = WIDTH - 32
  for (let i = 0; i < 3; i++) {
    const ly = HEIGHT / 2 + 50 + i * 20
    doc.strokeColor('#C4A396').lineWidth(0.5)
    doc.moveTo(lineStartX, ly).lineTo(lineEndX, ly).stroke()
  }

  // Bottom-right QR — scanning opens the card in the app (reply, decode,
  // voice note). Printed on its own light patch so the ruled lines don't
  // bleed into the code.
  if (note.scanCode) {
    const QR_SIZE = 44
    const qrX = WIDTH - 24 - QR_SIZE
    const qrY = HEIGHT - 20 - QR_SIZE
    const qrPng = await QRCode.toBuffer(`https://qutenote.com/c/${note.scanCode}`, {
      errorCorrectionLevel: 'M',
      margin: 0,
      width: 220,
      color: { dark: '#4A2424', light: '#F1EBE3' },
    })
    doc.rect(qrX - 4, qrY - 16, QR_SIZE + 8, QR_SIZE + 20).fill('#F1EBE3')
    doc.image(qrPng, qrX, qrY, { width: QR_SIZE, height: QR_SIZE })
    doc.font('Helvetica-Bold').fontSize(6.5).fillColor('#B4897A')
    const caption = 'Scan me'
    const capW = doc.widthOfString(caption) + 9
    const capX = qrX + QR_SIZE / 2 - capW / 2
    doc.text(caption, capX, qrY - 13, { lineBreak: false })
    drawHeart(doc, capX + capW - 3.5, qrY - 10, 7, '#9E625F')
  }

  doc.end()
})

// Everything one printed card needs, read from the database (Dec 16: pulled out
// of the card-pdf route so the 17 x 13 roll sheets can build many at once).
async function cardInputFor(noteId: string, back: BackMethod): Promise<CardInput | null> {
  const note = await prisma.note.findUnique({
    where: { id: noteId },
    include: {
      sender: { select: { username: true, displayName: true } },
      recipient: { select: { displayName: true } },
      cardDesign: true,
      archivalPrint: { select: { title: true, year: true, creditLine: true } },
    },
  })
  if (!note) return null

  const stored = await prisma.address.findUnique({ where: { userId: note.recipientId } })
  let address: CardInput['address'] = null
  if (stored) {
    const a = decryptAddress(stored)
    // The post office's cleaned-up version when Melissa gave us one, else what they typed.
    const std = !!a.stdLine1
    address = {
      // the name they gave for their mail, else their account name
      name: a.name || note.recipient?.displayName || null,
      street: [std ? a.stdLine1 : a.line1, std ? a.stdLine2 : a.line2].filter(Boolean).join(', '),
      cityState: `${std ? a.stdCity : a.city}, ${std ? a.stdState : a.state}`,
      zip: (std ? a.stdZip : a.zip) ?? '',
    }
  }

  // Same double check as /pdf: only ever fetch pictures from our own storage.
  const candidate = note.cardImageUrl ?? note.cardDesign?.imageUrl
  let artwork: Buffer | null = null
  if (isOwnUploadUrl(candidate)) {
    try { artwork = Buffer.from(await (await fetch(candidate!)).arrayBuffer()) } catch { artwork = null }
  }

  const info = note.archivalPrint
    ? { filename: note.archivalPrint.title, date: note.archivalPrint.year ? String(note.archivalPrint.year) : '',
        artist: note.archivalPrint.creditLine, edition: 'From the Archives' }
    : note.cardDesign
      ? { filename: note.cardDesign.title, date: String(note.cardDesign.createdAt.getFullYear()),
          // Emerald, Dec 11: no edition label unless the card really has one
          artist: note.cardDesign.artistName }
      : {}

  return {
    artwork,
    messageText: note.noteText,
    fontChoice: note.fontChoice as string,
    // pen plotter and laser: leave the message panel blank
    robot: back !== 'ink',
    mounted: !!note.archivalPrint,
    info,
    address,
    username: note.sender.username ? `@${note.sender.username}` : note.sender.displayName,
    qrUrl: note.scanCode ? `https://qutenote.com/c/${note.scanCode}` : null,
    title: `QuteNote card ${note.id.slice(0, 8)}`,
  }
}

const backOf = (q: unknown): BackMethod => (isBackMethod(q) ? q : 'ink')

// GET /admin/notes/:id/card-pdf?sheet=letter|card&back=ink|pen|laser — one
// card, front page then back page. ?robot=1 still means back=pen.
adminPdfRouter.get('/notes/:id/card-pdf', async (req: AuthRequest, res) => {
  if (!hasCardTemplate()) return res.status(500).json({ error: 'Card template is missing on the server.' })
  const back = req.query.robot === '1' ? 'pen' : backOf(req.query.back)
  const sheet = req.query.sheet === 'card' ? 'card' : 'letter'
  const input = await cardInputFor(req.params.id, back)
  if (!input) return res.status(404).json({ error: 'Note not found.' })
  try {
    const pdf = await buildCardPdf(input, sheet)
    res.setHeader('Content-Type', 'application/pdf')
    res.setHeader('Content-Disposition', `attachment; filename="qutenote-card-${req.params.id.slice(0, 8)}.pdf"`)
    res.send(pdf)
  } catch (e) {
    console.error('[card-pdf]', e)
    res.status(500).json({ error: 'Could not build the card.' })
  }
})

// GET /admin/notes/print-queue — the cards ready to print right now, oldest
// first: past the edit window, and a scheduled card only once its day comes.
adminPdfRouter.get('/notes/print-queue', async (_req: AuthRequest, res) => {
  const ids = await dueForPrint(200)
  const notes = await prisma.note.findMany({
    where: { id: { in: ids } },
    orderBy: { createdAt: 'asc' },
    select: {
      id: true, noteText: true, occasionType: true, createdAt: true, mailAt: true,
      sender: { select: { displayName: true } }, recipient: { select: { displayName: true } },
    },
  })
  res.json({ data: notes })
})

// POST /admin/notes/print-sheets { ids?: string[], sheet, back, side }
// Ryan's batch print (Emerald, Dec 16): the cards he ticked, or with no ids
// every card waiting to print, oldest first. sheet=roll gives 17 x 13 sheets
// of 4 (side=front or side=back, the backs mirrored to line up); letter/card
// give one PDF with each card's front then back.
adminPdfRouter.post('/notes/print-sheets', async (req: AuthRequest, res) => {
  if (!hasCardTemplate()) return res.status(500).json({ error: 'Card template is missing on the server.' })
  const { ids, sheet, back, side } = req.body ?? {}
  if (!isSheet(sheet)) return res.status(400).json({ error: 'Pick what you are printing on.' })
  const method = backOf(back)
  let list: string[]
  if (Array.isArray(ids) && ids.length) {
    const found = await prisma.note.findMany({ where: { id: { in: ids.map(String) } }, select: { id: true, createdAt: true }, orderBy: { createdAt: 'asc' } })
    list = found.map((n) => n.id)
  } else {
    list = await dueForPrint(200)
  }
  if (!list.length) return res.status(404).json({ error: 'No cards are waiting to print.' })
  try {
    const inputs = (await Promise.all(list.map((id) => cardInputFor(id, method)))).filter((x): x is CardInput => !!x)
    const stamp = new Date().toISOString().slice(0, 10)
    let pdf: Buffer
    let name: string
    if (sheet === 'roll') {
      const s = side === 'back' ? 'back' : 'front'
      pdf = await buildRollPdf(inputs, s, `QuteNote ${inputs.length} cards ${s}s`)
      name = `qutenote-${stamp}-${inputs.length}-cards-17x13-${s}s.pdf`
    } else {
      const s = side === 'back' ? 'back' : side === 'front' ? 'front' : undefined
      const parts = await Promise.all(inputs.map((i) => buildCardPdf(i, sheet, s)))
      const out = await LibDoc.create()
      for (const part of parts) {
        const d = await LibDoc.load(part)
        for (const pg of await out.copyPages(d, d.getPageIndices())) out.addPage(pg)
      }
      pdf = Buffer.from(await out.save())
      name = `qutenote-${stamp}-${inputs.length}-cards-${sheet === 'card' ? '8x6' : 'letter'}${s ? `-${s}s` : ''}.pdf`
    }
    res.setHeader('Content-Type', 'application/pdf')
    res.setHeader('Content-Disposition', `attachment; filename="${name}"`)
    res.send(pdf)
  } catch (e) {
    console.error('[print-sheets]', e)
    res.status(500).json({ error: 'Could not build the sheets.' })
  }
})
