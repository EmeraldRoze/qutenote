// The QuteNote Artist Partner Agreement (her PDF, Dec 13 2026), signed in the
// browser as the last step of artist registration.
//
// The words live HERE and only here: the website fetches them from
// GET /artists/agreement, the signed PDF is drawn from them, and every
// signature stores a SHA-256 of exactly what was shown (text + Schedule A +
// legal name), so there is never a question about what someone agreed to.
//
// One change from her PDF, her call on Dec 13: registration allows up to six
// cards, so Section 01 and Schedule A cover up to six images (the PDF said
// "the three images"). Lawyer to OK that wording.
//
// Bump AGREEMENT_VERSION whenever a single word changes: everyone whose
// signature is on an older version is asked to sign again.
import crypto from 'crypto'
import path from 'path'
import fs from 'fs'
import PDFDocument from 'pdfkit'
import sharp from 'sharp'

// Dec 15: restrictions taken out (her ruling). Signatures on 2026-12-13 stay
// valid (STILL_VALID): those artists are NOT asked to sign again.
export const AGREEMENT_VERSION = '2026-12-15'
export const STILL_VALID = ['2026-12-13']
export const QUTENOTE_SIGNER = 'Emerald Cohen, CEO'
export const MAX_SCHEDULE_IMAGES = 6

export interface AgreementSection { n: string; title: string; paras: string[] }

export const AGREEMENT = {
  title: 'Artist Partner Agreement',
  subtitle: 'Postcard image license for QuteNote artist partners',
  parties: [
    ['QuteNote', 'Mixtape Labs, LLC (“QuteNote”)'],
    ['Effective date', 'The Launch Date, the day the QuteNote app goes public'],
    ['Term', 'One year from the Launch Date'],
  ] as [string, string][],
  sections: [
    { n: '01', title: 'The artist partner program', paras: [
      'QuteNote is a social media app where messages arrive as physical postcards: a user writes a note in the app, and QuteNote prints it on an artwork postcard and mails it. This agreement covers the images and image files listed in Schedule A, up to six.',
    ] },
    { n: '02', title: 'Permission to use the images', paras: [
      'Artist grants QuteNote a nonexclusive license during the term to show the approved images in the QuteNote app and website, and to print, sell, and mail 6 × 8 inch postcards for customer orders, plus reasonable proofs and launch samples. Previews may be seen worldwide; postcards ship only within the United States unless both parties agree otherwise in writing.',
      'QuteNote may use the images and artist credit to promote the postcards and the QuteNote app on its website, email, social media, paid ads, press, and printed launch materials, without implying Artist endorses any unrelated product, partner, or cause. Exhibitions, prints, limited editions, other merchandise, and third-party campaigns need a separate written agreement.',
    ] },
    { n: '03', title: 'Copyright and payment', paras: [
      'Artist keeps all rights in the artwork and files, including copyright, and may keep selling, exhibiting, and licensing the work. All rights outside this license are reserved.',
      'QuteNote will provide a free six-month QuteNote membership starting on the Launch Date, including its monthly postcards, and pay $1.00 (USD) for each postcard sold during the term featuring an approved image, paid monthly under Section 04. No upfront or per-image fee is due; the per-card payment is the only monetary compensation. QuteNote sets prices and covers production and fulfillment. Renewal or expanded use needs a new written agreement.',
    ] },
    { n: '04', title: 'Monthly sales report', paras: [
      'Within 30 days after each calendar month of the term, including the final month, QuteNote will email Artist a report showing postcards sold and amounts earned for each approved image, and will send that month’s payment with it. A report is sent even for months with no sales. QuteNote will answer reasonable questions about a report and correct any confirmed error in the next payment.',
    ] },
    { n: '05', title: 'Image handling and credit', paras: [
      'QuteNote will reproduce the images as supplied. It may resize them and make technical adjustments for printing and display, but will not make material crops, color changes, or overlays on the artwork. Artist will be credited by name and Instagram handle, as listed in Schedule A, on the back of each postcard, in the app, on the website, and in promotional materials.',
    ] },
    { n: '06', title: 'Customer messages', paras: [
      'Messages on postcards are written by QuteNote customers. Artist does not write, review, or control them, and no message is a statement or endorsement by Artist. Messages print only in the message area of the approved template, never over the artwork. QuteNote moderates messages under its content policy, removes those that are unlawful, hateful, harassing, threatening, or sexually explicit, and will promptly review any message Artist reports.',
      'QuteNote is solely responsible for customer messages. Artist has no liability for them, and QuteNote will defend, indemnify, and hold Artist harmless from any third-party claim, loss, or expense arising from a customer message printed or shown with an approved image, to the extent allowed by law.',
    ] },
    { n: '07', title: 'Image protection', paras: [
      'QuteNote may share files with printers, fulfillment, hosting, and other vendors only to do the authorized work, and remains responsible for their use, security, and deletion of the files. QuteNote will not offer source files for download, allow customer reproduction, sell image files, use them for AI training, or grant rights to third parties, and may not assign this agreement without Artist’s written consent.',
    ] },
    { n: '08', title: 'Term and removal', paras: [
      'The license begins on the date the QuteNote app is first made available to the public (the “Launch Date”) and runs for one (1) year. The parties may sign before launch; signing does not start the term. QuteNote will tell Artist the Launch Date in writing. Either party may end the license early on 30 days’ written notice, or for a material breach not cured within 10 business days of written notice. QuteNote will promptly suspend any image that receives a credible rights complaint while it is assessed.',
      'When the license ends, QuteNote will stop new orders and new promotion of the images, and within 15 days remove them from listings, promotional channels, and paid ads it controls and ask its vendors and press outlets to remove them. QuteNote may fill orders accepted before the end date within 30 days, unless the issue concerns rights in the image. Cards already mailed may stay in circulation. QuteNote may keep restricted copies for legal records and backups, and will delete production copies, and have vendors do the same, once fulfillment ends.',
    ] },
    { n: '09', title: 'Rights and claims', paras: [
      'Artist confirms that Artist owns or controls the rights needed for this license, including any permissions from photographers, co-creators, or identifiable people. QuteNote is responsible for its own uses, layouts, copy, customer messages, production, and fulfillment. Except as stated in Section 06, each party is responsible for losses caused by its own breach or misconduct, to the extent allowed by law. The parties will promptly notify each other of any claim, cooperate on fixes, and get the other’s written consent before settling a claim on its behalf.',
    ] },
    { n: '10', title: 'General terms', paras: [
      'This agreement and Schedule A are the parties’ full agreement for these images and can be changed only in writing signed by both. Notices may be sent to the email address each party has on file with the other. Electronic signatures are accepted. Copyright, payment and reporting, customer message, claim, and post-termination terms continue after the license ends.',
    ] },
  ] as AgreementSection[],
  scheduleIntro: 'The exact files, with a reference image of each work.',
  consent: 'I have read the Artist Partner Agreement, I agree to its terms, and I agree to sign it electronically. Typing my name below is my signature.',
}

export type AgreementText = typeof AGREEMENT

// The words the first four artists signed (version 2026-12-13), kept exactly so
// their signed PDFs and fingerprints never change.
const AGREEMENT_2026_12_13: AgreementText = {
  ...AGREEMENT,
  sections: AGREEMENT.sections.map((s) => s.n !== '09' ? s : { ...s, paras: [s.paras[0]!.replace('or identifiable people. QuteNote', 'or identifiable people, and will list any restrictions in Schedule A. QuteNote'), ...s.paras.slice(1)] }),
  scheduleIntro: 'The exact files, with a reference image of each work. Any crop, credit, or use restrictions are recorded here.',
}

// ---- Founding artists with their own terms (Emerald, Dec 15 2026) ----------
// Same agreement as everyone else, with the term and payment changed for the
// artist. Keyed by the artist's account email (lowercase). Each one has its own
// version string, so a signature always records which words were signed.
const NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
function foundingTerms(feeUsd: number, termMonths: number, social = false): AgreementText {
  return {
    ...AGREEMENT,
    parties: AGREEMENT.parties.map(([k, v]) => (k === 'Term' ? [k, `${NUM[termMonths]![0]!.toUpperCase()}${NUM[termMonths]!.slice(1)} months from the Launch Date`] : [k, v])) as [string, string][],
    sections: AGREEMENT.sections.map((s) => {
      if (s.n === '03') return { ...s, paras: [
        s.paras[0]!,
        `QuteNote has paid Artist a one-time flat fee of $${feeUsd.toFixed(2)} (USD) for this license. QuteNote will also provide a free six-month QuteNote membership starting on the Launch Date, including its monthly postcards, and pay $1.00 (USD) for each postcard sold during the term featuring an approved image, paid monthly under Section 04. Other than the flat fee and the per-card payment, no license fee, royalty, or share of postcard revenue is owed. QuteNote sets prices and covers production and fulfillment. Renewal or expanded use needs a new written agreement.`,
      ] }
      if (s.n === '08') return { ...s, paras: [s.paras[0]!.replace('runs for one (1) year', `runs for ${NUM[termMonths]} (${termMonths}) months`), ...s.paras.slice(1)] }
      return s
    }).concat(social ? [SOCIAL_SECTION] : []),
  }
}

// Emerald, Dec 16 2026: paid artists post about QuteNote. Her picks: a launch
// post + one story a month, each tags @qutenote, carries the app link, and is
// marked paid; a missed one is made up the next month, no money back.
const SOCIAL_SECTION: AgreementSection = { n: '11', title: 'Social media', paras: [
  'Because Artist is paid a flat fee, Artist will share the postcards and the QuteNote app on the Instagram account listed in Schedule A: one feed post (a photo, carousel, or Reel) within 7 days after the Launch Date, and one story in each later calendar month of the term.',
  'Each post and story will tag @qutenote, include a link to download the QuteNote app (a link sticker in stories, and a link in Artist’s bio for at least 7 days after the feed post), and be clearly marked as paid, using Instagram’s paid partnership label or #ad, as US advertising law requires. Artist writes and controls the content and will keep what it says about QuteNote truthful. QuteNote may reshare Artist’s posts and stories on its own channels, with credit.',
  'If a post or story is missed, QuteNote will send a reminder by email and Artist will make it up within the following calendar month. A missed post does not change the flat fee or the per-card payments.',
] }

const FOUNDING: Record<string, { version: string; text: AgreementText }> = {
  // Anthony Hurd: paid $500, six months from launch (her ruling Dec 15);
  // social media section added Dec 16 before he had signed (nobody signed 12-15)
  'howdy@anthonyhurd.com': { version: '2026-12-16-anthony-hurd', text: foundingTerms(500, 6, true) },
}

/** The agreement this person is asked to sign. */
export function termsFor(email?: string | null): { version: string; text: AgreementText } {
  const f = email ? FOUNDING[email.trim().toLowerCase()] : undefined
  return f ?? { version: AGREEMENT_VERSION, text: AGREEMENT }
}

/** The words of a signed version (for redrawing a signature's PDF). */
export function termsByVersion(version?: string | null): AgreementText {
  if (version === '2026-12-13') return AGREEMENT_2026_12_13
  return Object.values(FOUNDING).find((f) => f.version === version)?.text ?? AGREEMENT
}

export interface ScheduleItem {
  cardId: string
  title: string
  year: number | null
  fileName: string
  fileVersion: string // the upload's id, so the exact file is never in doubt
  credit: string
  restrictions: string
  uploadId: string // URL of the file
}

export function agreementHash(legalName: string, schedule: ScheduleItem[], version: string = AGREEMENT_VERSION): string {
  return crypto.createHash('sha256')
    .update(JSON.stringify({ version, agreement: termsByVersion(version), legalName, schedule }))
    .digest('hex')
}

export function initialsOf(name: string): string {
  return name.trim().split(/\s+/).filter(Boolean).map((w) => w[0]!.toUpperCase()).slice(0, 3).join('')
}

// ---- The signed PDF ---------------------------------------------------------

const ASSETS = path.join(process.cwd(), 'assets')
const MONO = path.join(ASSETS, 'card', 'AnonymousPro-Regular.ttf')
const PEN = path.join(ASSETS, 'pens', 'QNPenjamin.ttf')
const LOGO = path.join(ASSETS, 'agreement', 'logo-qutenote.png')

async function thumb(url: string): Promise<Buffer | null> {
  try {
    const r = await fetch(url)
    if (!r.ok) return null
    const buf = Buffer.from(await r.arrayBuffer())
    return await sharp(buf).rotate().resize(360, 360, { fit: 'inside' }).jpeg({ quality: 82 }).toBuffer()
  } catch { return null }
}

const fmtDate = (d: Date) => d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'America/Denver' })

export interface SignedAgreementInput {
  legalName: string
  signedAt: Date
  schedule: ScheduleItem[]
  textHash: string
  ip?: string | null
  countersignedAt?: Date | null
  countersignedBy?: string | null
  version?: string | null
}

export async function buildAgreementPdf(a: SignedAgreementInput): Promise<Buffer> {
  const AGREEMENT = termsByVersion(a.version)
  const version = a.version || AGREEMENT_VERSION
  const thumbs = await Promise.all(a.schedule.map((s) => thumb(s.uploadId)))
  const doc = new PDFDocument({ size: 'LETTER', margins: { top: 64, bottom: 72, left: 64, right: 64 }, bufferPages: true, info: { Title: `QuteNote Artist Partner Agreement - ${a.legalName}` } })
  const chunks: Buffer[] = []
  doc.on('data', (c: Buffer) => chunks.push(c))
  const done = new Promise<Buffer>((ok) => doc.on('end', () => ok(Buffer.concat(chunks))))

  const mono = fs.existsSync(MONO) ? (doc.registerFont('Mono', MONO), 'Mono') : 'Courier'
  const pen = fs.existsSync(PEN) ? (doc.registerFont('Pen', PEN), 'Pen') : 'Helvetica-Oblique'
  const INK = '#111111', MUTED = '#6B6B6B', RULE = '#CFCFCF', CREAM = '#F8F6F1'
  const L = 64, R = 612 - 64, W = R - L
  const paint = () => { doc.save().rect(0, 0, 612, 792).fill(CREAM).restore() }
  paint()
  doc.on('pageAdded', paint)

  const rule = (y?: number) => { const yy = y ?? doc.y; doc.save().moveTo(L, yy).lineTo(R, yy).lineWidth(0.75).strokeColor(RULE).stroke().restore() }
  const label = (t: string, x: number, y: number, w?: number) => doc.font(mono).fontSize(7).fillColor(MUTED).text(t.toUpperCase().split('').join(' '), x, y, { width: w ?? 160, lineBreak: true })
  const ensure = (h: number) => { if (doc.y + h > 792 - 80) doc.addPage() }

  // header
  if (fs.existsSync(LOGO)) doc.image(LOGO, L, 40, { height: 26 })
  doc.save().rect(R - 132, 42, 132, 18).fill('#EEFC4E').restore()
  doc.font(mono).fontSize(7).fillColor(INK).text('A R T I S T   P A R T N E R S', R - 132, 48, { width: 132, align: 'center' })
  doc.font('Helvetica').fontSize(30).fillColor(INK).text(AGREEMENT.title, L, 96)
  label(AGREEMENT.subtitle, L, doc.y + 4, W)
  doc.moveDown(1.4); rule(); doc.moveDown(0.8)

  const row = (k: string, v: string, italic?: string) => {
    const y = doc.y
    label(k, L, y + 2)
    doc.font(mono).fontSize(10).fillColor(INK).text(v, L + 150, y, { width: W - 150 })
    if (italic) doc.font('Helvetica-Oblique').fontSize(9).fillColor(MUTED).text(italic, L + 150, doc.y + 2)
    doc.moveDown(0.7)
  }
  row(AGREEMENT.parties[0][0], AGREEMENT.parties[0][1])
  row('Artist legal name', a.legalName, '(“Artist”)')
  row(AGREEMENT.parties[1][0], AGREEMENT.parties[1][1])
  row(AGREEMENT.parties[2][0], AGREEMENT.parties[2][1])
  rule(); doc.moveDown(1)

  for (const s of AGREEMENT.sections) {
    // measure the whole section first and start a fresh page if it won't fit,
    // so a section never splits (a split left a half-empty page)
    doc.font(mono).fontSize(9)
    const h = s.paras.reduce((t, p) => t + doc.heightOfString(p, { width: W - 150, lineGap: 3 }) + 9, 0) + 24
    ensure(Math.max(h, 60))
    const y = doc.y
    doc.font(mono).fontSize(7).fillColor(MUTED).text(s.n, L, y)
    doc.font('Helvetica').fontSize(13).fillColor(INK).text(s.title, L, y + 12, { width: 140 })
    const leftEnd = doc.y
    doc.y = y
    for (const p of s.paras) {
      doc.font(mono).fontSize(9).fillColor(INK).text(p, L + 150, doc.y, { width: W - 150, lineGap: 3 })
      doc.moveDown(0.6)
    }
    doc.y = Math.max(doc.y, leftEnd) + 4
    rule(); doc.moveDown(0.9)
  }

  // Schedule A
  ensure(60)
  label('Schedule A — Approved images', L, doc.y, W)
  doc.moveDown(0.6); rule(); doc.moveDown(0.6)
  doc.font('Helvetica-Oblique').fontSize(9).fillColor(MUTED).text(AGREEMENT.scheduleIntro, L, doc.y, { width: W })
  doc.moveDown(0.8)
  a.schedule.forEach((s, i) => {
    const boxH = 132
    ensure(boxH + 12)
    const y = doc.y
    doc.save().rect(L, y, W, boxH).fillAndStroke('#F2EFE8', RULE).restore()
    doc.font('Helvetica').fontSize(13).fillColor(INK).text(`Image ${i + 1}`, L + 14, y + 12)
    const t = thumbs[i]
    if (t) doc.image(t, R - 14 - 96, y + 14, { fit: [96, 104], align: 'center', valign: 'center' })
    const fields: [string, string][] = [
      [s.year ? 'Artwork title and year' : 'Artwork title', `${s.title || 'Untitled'}${s.year ? `, ${s.year}` : ''}`],
      ['Filename and version', `${s.fileName} (v. ${s.fileVersion.slice(0, 8)})`],
      ['Credit (name and Instagram)', s.credit],
      ...(s.restrictions ? [['Restrictions or permissions', s.restrictions] as [string, string]] : []),
    ]
    fields.forEach(([k, v], j) => {
      const fy = y + 40 + j * 22
      doc.font(mono).fontSize(7).fillColor(MUTED).text(k, L + 14, fy + 2, { width: 150 })
      doc.font(mono).fontSize(9).fillColor(INK).text(v, L + 170, fy, { width: W - 170 - 124, height: 20, ellipsis: true })
    })
    doc.y = y + boxH + 12
  })

  // Signatures
  ensure(250)
  doc.moveDown(0.6)
  label('Signatures', L, doc.y, W)
  doc.moveDown(0.6); rule(); doc.moveDown(0.8)
  const sigBox = (title: string, sig: string | null, date: string, printed: string, keys: [string, string, string]) => {
    const y = doc.y, h = 118
    doc.save().rect(L, y, W, h).fillAndStroke('#F2EFE8', RULE).restore()
    doc.font('Helvetica').fontSize(13).fillColor(INK).text(title, L + 14, y + 12)
    const lines: [string, string, boolean][] = [[keys[0], sig ?? '', true], [keys[1], date, false], [keys[2], printed, false]]
    lines.forEach(([k, v, isSig], j) => {
      const ly = y + 44 + j * 24
      doc.font(mono).fontSize(7).fillColor(MUTED).text(k, L + 14, ly + 4, { width: 150 })
      if (v) {
        if (isSig) doc.font(pen).fontSize(20).fillColor('#1B2A4A').text(v, L + 170, ly - 8, { width: W - 184, lineBreak: false })
        else doc.font(mono).fontSize(9).fillColor(INK).text(v, L + 170, ly + 2, { width: W - 184 })
      }
      doc.save().moveTo(L + 170, ly + 14).lineTo(R - 14, ly + 14).lineWidth(0.5).strokeColor(RULE).stroke().restore()
    })
    doc.y = y + h + 12
  }
  sigBox('Artist', a.legalName, fmtDate(a.signedAt), a.legalName, ['Signature', 'Date', 'Printed name'])
  const cs = a.countersignedAt
  const signer = a.countersignedBy ?? QUTENOTE_SIGNER
  sigBox('Mixtape Labs, LLC (QuteNote)', cs ? signer.split(',')[0]! : null, cs ? fmtDate(cs) : '', cs ? signer : '', ['Authorized signature', 'Date', 'Printed name and title'])

  // the e-signature record
  ensure(70)
  doc.font(mono).fontSize(7).fillColor(MUTED).text(
    `Signed electronically by ${a.legalName} on ${a.signedAt.toISOString()}${a.ip ? ` from ${a.ip}` : ''}. ` +
    `Agreement version ${version}. Record fingerprint (SHA-256): ${a.textHash}.` +
    (cs ? ` Countersigned electronically for Mixtape Labs, LLC by ${signer} on ${cs.toISOString()}.` : ' Not yet countersigned by QuteNote.'),
    L, doc.y, { width: W, lineGap: 2 })

  // footers on every page
  const initials = initialsOf(a.legalName)
  const range = doc.bufferedPageRange()
  for (let i = 0; i < range.count; i++) {
    doc.switchToPage(i)
    // writing inside the bottom margin would make pdfkit start a new page
    doc.page.margins.bottom = 0
    const y = 792 - 48
    doc.font(mono).fontSize(7).fillColor(INK)
    doc.text('QUTENOTE ARTIST PARTNER AGREEMENT', L, y, { lineBreak: false })
    doc.text(`INITIALS ${initials}     PAGE ${i + 1} OF ${range.count}`, L, y, { width: W, align: 'right', lineBreak: false })
  }
  doc.end()
  return done
}
