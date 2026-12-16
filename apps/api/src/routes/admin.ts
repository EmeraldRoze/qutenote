import { Router } from 'express'
import { prisma } from '../lib/prisma'
import { requireAdmin } from '../middleware/auth'
import { sendEmail } from '../lib/mail'
import { creditArtist } from '../lib/submitNote'
import { oldMailPhotos } from '../lib/archives/loc'
import type { AuthRequest } from '../middleware/auth'
import { agreementStatus, countersignForCard, isDemoEmail, uncoveredCards, latestAgreement } from '../lib/artistAgreementStore'
import { buildAgreementPdf, ScheduleItem } from '../lib/artistAgreement'

export const adminRouter = Router()
adminRouter.use(requireAdmin)

// GET /admin/weekly-summary?days=7 — the Sunday email, rendered word-for-word
// but NOT sent. The dashboard shows it so what lands in the inbox is never
// a surprise; the only real sender is the scheduler.
adminRouter.get('/weekly-summary', async (req: AuthRequest, res) => {
  const days = Math.min(90, Math.max(1, Number(req.query.days) || 7))
  const { buildWeeklySummary } = await import('../lib/weeklySummary')
  return res.json({ data: await buildWeeklySummary(days) })
})

// GET /admin/early-access — the launch list (pre-launch email collection)
adminRouter.get('/early-access', async (_req: AuthRequest, res) => {
  const rows = await prisma.earlySignup.findMany({ orderBy: { createdAt: 'desc' } })
  return res.json({ data: rows })
})

// GET /admin/old-mail — the admin home picture (Emerald, Dec 16: "Old mail
// from the Archives" instead of cats). Public-domain FSA/OWI mail photos from
// the Library of Congress (cached a day), plus the mail photos already in our
// own From the Archives collection, which also cover a day loc.gov is down.
const OLD_MAIL_WORDS = ['mail', 'post office', 'postman', 'postmaster', 'letter carrier', 'mailbox']
adminRouter.get('/old-mail', async (_req: AuthRequest, res) => {
  const ours = await prisma.archivalPrint.findMany({
    where: { OR: OLD_MAIL_WORDS.map((w) => ({ title: { contains: w, mode: 'insensitive' as const } })) },
    select: { title: true, year: true, previewUrl: true, sourceUrl: true },
    take: 100,
  })
  const loc = await oldMailPhotos().catch(() => [])
  const items = [...ours.map((o) => ({ title: o.title, year: o.year, url: o.previewUrl, sourceUrl: o.sourceUrl })), ...loc]
  return res.json({ data: items })
})

// GET /admin/notes — all notes with sender/recipient info, newest first
adminRouter.get('/notes', async (_req: AuthRequest, res) => {
  const notes = await prisma.note.findMany({
    include: {
      sender: { select: { id: true, displayName: true, username: true } },
      recipient: { select: { id: true, displayName: true, username: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
  })
  return res.json({ data: notes })
})

// Moving a card along: PRINTED when Ryan prints it, SENT when it's in the
// mail. SENT stamps sentAt, tells the sender it's on its way, and pays the
// artist (Dec 16: marking sent here never paid the artist before; only the
// retired Lob path did. No artist card had been mailed yet, so nobody was
// shorted). Paying is safe to repeat: one earning per note at most.
async function setNoteStatus(id: string, status: 'PRINTED' | 'SENT' | 'FAILED') {
  const note = await prisma.note.findUnique({ where: { id } })
  if (!note) return null
  if (status === 'SENT' && note.status === 'SENT') return note
  const updated = await prisma.note.update({ where: { id }, data: { status, ...(status === 'SENT' ? { sentAt: new Date() } : {}) } })
  if (status === 'SENT') {
    const recipient = await prisma.user.findUnique({ where: { id: note.recipientId }, select: { displayName: true } })
    await prisma.notification.create({
      data: {
        userId: note.senderId,
        type: 'NOTE_SENT',
        title: 'Your note is on its way!',
        body: `Your note to ${recipient?.displayName ?? 'your friend'} has been printed and mailed. It should arrive in 3-5 business days.`,
      },
    }).catch(() => {})
    await creditArtist(note.id, note.cardDesignId).catch((e) => console.error('[credit-artist]', note.id, e?.message ?? e))
  }
  return updated
}

// PATCH /admin/notes/:id/status — update note status (PRINTED or SENT)
adminRouter.patch('/notes/:id/status', async (req: AuthRequest, res) => {
  const { status } = req.body
  if (!status || !['PRINTED', 'SENT', 'FAILED'].includes(status)) {
    return res.status(400).json({ error: 'Status must be PRINTED, SENT, or FAILED.' })
  }
  const updated = await setNoteStatus(req.params.id, status)
  if (!updated) return res.status(404).json({ error: 'Note not found.' })
  return res.json({ data: updated })
})

// POST /admin/notes/mark { ids, status } — Ryan's batch (Dec 16): every
// printed card at once to PRINTED, or every mailed card at once to SENT.
adminRouter.post('/notes/mark', async (req: AuthRequest, res) => {
  const { ids, status } = req.body ?? {}
  if (!Array.isArray(ids) || !ids.length) return res.status(400).json({ error: 'Tick at least one card.' })
  if (status !== 'PRINTED' && status !== 'SENT') return res.status(400).json({ error: 'Status must be PRINTED or SENT.' })
  let done = 0
  for (const id of ids.slice(0, 500).map(String)) if (await setNoteStatus(id, status)) done++
  return res.json({ data: { done } })
})

// ─── ARTIST PROGRAM REVIEW (Emerald, Oct 26) ─────────────────────────────────
// Every application and every card needs her yes. She asked for this in two
// places — here on the web and on an admin screen in the app — so both call
// these same endpoints.

// GET /admin/artists/applications?status=PENDING
adminRouter.get('/artists/applications', async (req: AuthRequest, res) => {
  const status = String(req.query.status ?? 'PENDING').toUpperCase()
  const rows = await prisma.artistProfile.findMany({
    where: status === 'ALL' ? {} : { status: status as any },
    include: {
      user: { select: { id: true, username: true, displayName: true, email: true } },
      cards: { select: { id: true, title: true, uploadId: true, status: true } },
    },
    orderBy: { appliedAt: 'desc' },
    take: 100,
  })
  return res.json({ data: rows })
})

// POST /admin/artists/:id/decision  { approve: true|false, note?: string }
adminRouter.post('/artists/:id/decision', async (req: AuthRequest, res) => {
  const approve = req.body?.approve === true

  // The ID photo exists only for this moment. Once she has decided, the
  // image is deleted and the link cleared (Emerald, Oct 26).
  const before = await prisma.artistProfile.findUnique({ where: { id: String(req.params.id) }, select: { idUploadId: true } })
  if (before?.idUploadId) {
    const uploadId = before.idUploadId.split('/').pop() ?? ''
    await prisma.upload.delete({ where: { id: uploadId } }).catch(() => {})
  }

  const profile = await prisma.artistProfile.update({
    where: { id: String(req.params.id) },
    data: {
      status: approve ? 'APPROVED' : 'DECLINED',
      reviewedAt: new Date(),
      reviewNote: typeof req.body?.note === 'string' ? req.body.note.slice(0, 300) : null,
      idUploadId: null,
    },
  })
  await prisma.notification.create({
    data: {
      userId: profile.userId,
      type: approve ? 'ARTIST_APPROVED' : 'ARTIST_APPLICATION',
      title: approve ? "You're a QuteNote artist" : 'About your artist application',
      body: approve
        ? 'Upload your three cards and we will get them in the shop.'
        : 'We are not able to take you on right now. You can apply again later.',
    },
  }).catch(() => {})
  return res.json({ data: profile })
})

// GET /admin/artists/cards?status=IN_REVIEW
adminRouter.get('/artists/cards', async (req: AuthRequest, res) => {
  const status = String(req.query.status ?? 'IN_REVIEW').toUpperCase()
  const rows = await prisma.artistCard.findMany({
    where: status === 'ALL' ? {} : { status: status as any },
    include: { artist: { include: { user: { select: { username: true, displayName: true } } } } },
    orderBy: { createdAt: 'desc' },
    take: 200,
  })
  return res.json({ data: rows })
})

// POST /admin/artists/cards/:id/decision
//   { approve: true }                                  -> APPROVED, happy email
//   { approve: false, reasons: [...], note?: string }  -> REJECTED, reasons email
//   { reset: true }                                    -> back to IN_REVIEW (Undo)
// Her Dec 13 swipe review. Emails go out 45 seconds after the decision, and only
// if the card still has that decision then, so Undo really takes it back.
const REASONS = ['LOW_RES', 'DIMENSIONS', 'NOT_FIT', 'GUIDELINES', 'OTHER'] as const
adminRouter.post('/artists/cards/:id/decision', async (req: AuthRequest, res) => {
  const id = String(req.params.id)
  if (req.body?.reset === true) {
    const card = await prisma.artistCard.update({ where: { id }, data: { status: 'IN_REVIEW', reviewedAt: null, rejectReasons: [], rejectNote: null } })
    return res.json({ data: card })
  }
  const approve = req.body?.approve === true
  const reasons: string[] = approve ? [] : (Array.isArray(req.body?.reasons) ? req.body.reasons.map(String).filter((r: string) => (REASONS as readonly string[]).includes(r)) : [])
  const note = approve ? null : (typeof req.body?.note === 'string' && req.body.note.trim() ? req.body.note.trim().slice(0, 500) : null)
  if (!approve && !reasons.length) return res.status(400).json({ error: 'Pick at least one reason.' })
  if (reasons.includes('OTHER') && !note) return res.status(400).json({ error: 'Write a note for "Something else".' })
  // Dec 13 (her ruling): no approving until the artist has signed the Artist Partner Agreement
  if (approve) {
    const c = await prisma.artistCard.findUnique({ where: { id }, include: { artist: { include: { user: { select: { email: true } } } } } })
    if (!c) return res.status(404).json({ error: 'That card is gone.' })
    if (!isDemoEmail(c.artist.user.email) && (await uncoveredCards(c.artistId, c.artist.user.email)).some((u) => u.id === id)) {
      return res.status(409).json({ error: `${c.artist.artistName || 'This artist'} hasn't signed the Artist Partner Agreement yet. They'll be asked on their artist profile. Skip for now.` })
    }
  }
  const reviewedAt = new Date()
  const card = await prisma.artistCard.update({
    where: { id },
    data: { status: approve ? 'APPROVED' : 'REJECTED', reviewedAt, rejectReasons: reasons, rejectNote: note },
    include: { artist: true },
  })
  if (approve) {
    await prisma.notification.create({
      data: {
        userId: card.artist.userId,
        type: 'ARTIST_CARD_APPROVED',
        title: 'Your card is in the shop',
        body: `"${card.title}" is live and can be sent.`,
      },
    }).catch(() => {})
  }
  setTimeout(() => { mailCardDecision(id, reviewedAt).catch((e) => console.error('[artist-mail]', e?.message ?? e)) }, 45_000)
  return res.json({ data: card })
})

const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!))
async function mailCardDecision(id: string, reviewedAt: Date) {
  const card = await prisma.artistCard.findUnique({ where: { id }, include: { artist: { include: { user: { select: { email: true, displayName: true } } } } } })
  // undone or decided again since: this email is stale, skip it
  if (!card || card.status === 'IN_REVIEW' || card.reviewedAt?.getTime() !== reviewedAt.getTime()) return
  const to = card.artist.user.email
  if (!to || to.startsWith('qt.demo+')) return // demo cast accounts never get mail
  const first = esc(((card.artist.artistName || card.artist.user.displayName || '').trim().split(/\s+/)[0]) || 'there')
  const title = esc(card.title || 'your card')
  const P = 'font-size:15px;line-height:1.6;margin:0 0 16px;'
  // her Dec 13 note: torn edges all the way round the cream paper. Email can't clip, so the tear
  // is four hosted pictures around a 480px table (tools/paper/email_torn_edges.py).
  const T = 'https://qutenote.com/tn/email/torn-'
  const wrap = (body: string) => `<table role="presentation" width="480" cellpadding="0" cellspacing="0" border="0" align="center" style="width:480px;max-width:100%;margin:0 auto;border-collapse:collapse;"><tr><td colspan="3" style="padding:0;line-height:0;font-size:0;"><img src="${T}top.png" width="480" height="12" alt="" style="display:block;width:100%;height:12px;border:0;"></td></tr><tr><td width="12" style="width:12px;padding:0;background:url(${T}left.png) repeat-y;background-size:12px 120px;"></td><td style="font-family:'Courier New',monospace;padding:28px 12px;background:#F5F0E3;color:#111111;"><div style="text-align:center;margin:0 0 22px;"><img src="https://qutenote.com/tn/email/logo-deboss.png" width="118" height="35" alt="QuteNote" style="display:inline-block;width:118px;height:35px;border:0;"></div>${body}</td><td width="12" style="width:12px;padding:0;background:url(${T}right.png) repeat-y;background-size:12px 120px;"></td></tr><tr><td colspan="3" style="padding:0;line-height:0;font-size:0;"><img src="${T}bottom.png" width="480" height="12" alt="" style="display:block;width:100%;height:12px;border:0;"></td></tr></table>`
  const sign = (love: boolean) => `<p style="${P}margin-top:24px;">${love ? 'So much love,<br>' : ''}Team QuteNote</p>`
  let subject: string, html: string
  if (card.status === 'APPROVED') {
    subject = `"${card.title}" is approved!`
    html = wrap(`<p style="${P}">Hi ${first},</p><p style="${P}">Great news: "${title}" is approved and ready for QuteNote. Thank you for being part of this from the very beginning. As soon as the app launches, you'll be the first to know.</p>${sign(true)}`)
  } else if (card.rejectReasons.includes('GUIDELINES')) {
    subject = `About your card "${card.title}"`
    html = wrap(`<p style="${P}">Hi ${first},</p><p style="${P}">Thank you for sharing "${title}" with us. After a look, it doesn't fit QuteNote's community guidelines, so we won't be printing it.</p><p style="${P}">Questions? Just reply to this email.</p>${sign(false)}`)
  } else if (card.rejectReasons.includes('NOT_FIT')) {
    // her Dec 13 add: "Not a fit" gets a kind note, not the fix-it list
    subject = `About your card "${card.title}"`
    html = wrap(`<p style="${P}">Hi ${first},</p><p style="${P}">Thank you for sharing "${title}" with us. It isn't quite the right fit for QuteNote right now, but we'd love to see more of your work. Feel free to upload another card from your artist profile.</p><a href="https://qutenote.com/artists/profile" style="display:inline-block;padding:14px 30px;background:#111111;border-radius:28px;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:700;letter-spacing:0.1em;">UPLOAD ANOTHER</a>${sign(true)}`)
  } else {
    const lines: string[] = []
    if (card.rejectReasons.includes('LOW_RES')) lines.push('The resolution is too low to print sharp at 6 x 8. Upload a file at least 1875 x 2475 px.')
    if (card.rejectReasons.includes('DIMENSIONS')) lines.push("The shape isn't right. Cards are vertical 6 x 8 or horizontal 8 x 6.")
    if (card.rejectNote) lines.push(esc(card.rejectNote))
    subject = `About your card "${card.title}"`
    html = wrap(`<p style="${P}">Hi ${first},</p><p style="${P}">Thank you for sharing "${title}" with us. We'd love to potentially showcase your work on QuteNote, but this one can't go to print just yet:</p><ul style="${P}padding-left:20px;">${lines.map((l) => `<li style="margin:0 0 8px;">${l}</li>`).join('')}</ul><p style="${P}">Fix it up and upload it again from your artist profile. We can't wait to see it.</p><a href="https://qutenote.com/artists/profile" style="display:inline-block;padding:14px 30px;background:#111111;border-radius:28px;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:700;letter-spacing:0.1em;">UPLOAD AGAIN</a>${sign(true)}`)
  }
  const r = await sendEmail({ to, subject, html })
  if (!r.sent) console.error(`[artist-mail] could not email card ${id} (${r.error})`)
  // first approval covered by their signature: QuteNote countersigns and the finished PDF goes out
  if (card.status === 'APPROVED') await countersignForCard(id).catch((e) => console.error('[agreement]', e?.message ?? e))
}

// GET /admin/artists/:id/agreement/pdf — an artist's newest signed agreement (Curate)
adminRouter.get('/artists/:id/agreement/pdf', async (req: AuthRequest, res) => {
  const a = await latestAgreement(String(req.params.id))
  if (!a) return res.status(404).json({ error: 'Not signed yet.' })
  const pdf = await buildAgreementPdf({ legalName: a.legalName, signedAt: a.signedAt, schedule: a.schedule as unknown as ScheduleItem[], textHash: a.textHash, ip: a.ip, countersignedAt: a.countersignedAt, countersignedBy: a.countersignedBy, version: a.version })
  res.setHeader('Content-Type', 'application/pdf')
  res.setHeader('Content-Disposition', `inline; filename="Agreement-${a.legalName.replace(/[^a-z0-9]+/gi, '-')}.pdf"`)
  return res.send(pdf)
})

// POST /admin/artists/featured  { month: "2026-11", artistIds: [...] }
// The five she features this month, in the order she lists them.
adminRouter.post('/artists/featured', async (req: AuthRequest, res) => {
  const month = String(req.body?.month ?? '').trim()
  if (!/^\d{4}-\d{2}$/.test(month)) return res.status(400).json({ error: 'Month looks like 2026-11.' })
  const ids: string[] = Array.isArray(req.body?.artistIds) ? req.body.artistIds.map(String).slice(0, 5) : []

  // clear this month, then set the new line-up in order
  await prisma.artistProfile.updateMany({ where: { featuredMonth: month }, data: { featuredMonth: null, featuredOrder: null } })
  for (let i = 0; i < ids.length; i++) {
    await prisma.artistProfile.update({ where: { id: ids[i] }, data: { featuredMonth: month, featuredOrder: i } })
  }
  return res.json({ data: { month, artistIds: ids } })
})

// GET /admin/artists/earnings — what she owes, grouped by artist
adminRouter.get('/artists/earnings', async (_req: AuthRequest, res) => {
  const rows = await prisma.artistEarning.groupBy({
    by: ['artistId'],
    where: { paidOutAt: null },
    _sum: { amountCents: true },
    _count: { id: true },
  })
  const artists = await prisma.artistProfile.findMany({
    where: { id: { in: rows.map((r) => r.artistId) } },
    select: { id: true, paypalEmail: true, city: true, user: { select: { username: true, displayName: true } } },
  })
  const byId = Object.fromEntries(artists.map((a) => [a.id, a]))
  return res.json({
    data: rows.map((r) => ({
      artist: byId[r.artistId],
      owedCents: r._sum.amountCents ?? 0,
      cardsSent: r._count.id,
    })),
  })
})

// POST /admin/artists/earnings/paid  { artistId }
// She pays by hand in PayPal, then marks it settled here.
adminRouter.post('/artists/earnings/paid', async (req: AuthRequest, res) => {
  const artistId = String(req.body?.artistId ?? '')
  const r = await prisma.artistEarning.updateMany({
    where: { artistId, paidOutAt: null },
    data: { paidOutAt: new Date() },
  })
  return res.json({ data: { settled: r.count } })
})

// DELETE /admin/artists/:id — REMOVE ARTIST (Emerald, Dec 16): ends someone's
// artist side for good: their profile, cards and signed agreements go (the
// database cascades). Their QuteNote account stays, so a test artist made
// from a real login (hers included) only loses the artist part. Refused once
// money has been earned, so a pay record is never wiped.
adminRouter.delete('/artists/:id', async (req: AuthRequest, res) => {
  const id = String(req.params.id)
  const earned = await prisma.artistEarning.count({ where: { artistId: id } })
  if (earned) return res.status(409).json({ error: 'This artist has earnings on record, so they can\'t be removed.' })
  const r = await prisma.artistProfile.deleteMany({ where: { id } })
  if (!r.count) return res.status(404).json({ error: 'No artist by that id.' })
  return res.json({ data: { removed: true } })
})

// POST /admin/artists/:id/paid { paid } — the PAID ARTIST switch (Dec 16):
// a paid artist signs the paid-artist agreement ($500, 6 months, $1 a card,
// monthly story reshare). Accounts we set up for an artist are paid artists.
adminRouter.post('/artists/:id/paid', async (req: AuthRequest, res) => {
  const paid = req.body?.paid === true
  const r = await prisma.artistProfile.updateMany({ where: { id: String(req.params.id) }, data: { paidArtist: paid } })
  if (!r.count) return res.status(404).json({ error: 'No artist by that id.' })
  return res.json({ data: { paidArtist: paid } })
})

// GET /admin/artists/:id — one application, everything she needs to judge it
adminRouter.get('/artists/:id', async (req: AuthRequest, res) => {
  const profile = await prisma.artistProfile.findUnique({
    where: { id: String(req.params.id) },
    include: {
      user: { select: { id: true, username: true, displayName: true, email: true, createdAt: true } },
      cards: { orderBy: { createdAt: 'asc' } },
    },
  })
  if (!profile) return res.status(404).json({ error: 'No application by that id.' })

  const [sent, earned] = await Promise.all([
    prisma.artistCard.aggregate({ where: { artistId: profile.id }, _sum: { sentCount: true } }),
    prisma.artistEarning.aggregate({ where: { artistId: profile.id }, _sum: { amountCents: true } }),
  ])

  const agreement = await agreementStatus(profile.id, profile.user.email)
  const latest = await latestAgreement(profile.id)
  return res.json({
    data: { ...profile, cardsSent: sent._sum.sentCount ?? 0, earnedCents: earned._sum.amountCents ?? 0,
      agreement: { ...agreement, legalName: latest?.legalName ?? null } },
  })
})
