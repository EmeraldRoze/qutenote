// Who has signed what, and the two emails that carry the signed PDF
// (Dec 13 2026, her rulings):
//  - the artist signs as the last step of registration, right before submit
//  - QuteNote (Emerald Cohen, CEO) countersigns automatically the first time
//    one of their cards is APPROVED, and the fully signed PDF is emailed then
//  - artists who registered before the agreement are asked to sign on their
//    profile; their waiting cards can't be approved until they do
//  - demo cast accounts (qt.demo+) are props: never asked, never emailed
import { prisma } from './prisma'
import { sendEmail } from './mail'
import { QUTENOTE_SIGNER, STILL_VALID, ScheduleItem, buildAgreementPdf, termsFor } from './artistAgreement'

export const isDemoEmail = (email?: string | null) => !!email && email.startsWith('qt.demo+')

export async function latestAgreement(artistId: string) {
  return prisma.artistAgreement.findFirst({ where: { artistId }, orderBy: { signedAt: 'desc' } })
}

// Cards still in play (not rejected) that the newest current-version signature does not cover.
export async function uncoveredCards(artistId: string, email?: string | null) {
  const [cards, latest, profile] = await Promise.all([
    prisma.artistCard.findMany({ where: { artistId, status: { not: 'REJECTED' } }, orderBy: { createdAt: 'asc' } }),
    latestAgreement(artistId),
    prisma.artistProfile.findUnique({ where: { id: artistId }, select: { paidArtist: true } }),
  ])
  void email
  const want = termsFor(profile?.paidArtist).version
  if (!latest || (latest.version !== want && !STILL_VALID.includes(latest.version))) return cards
  const covered = new Set(((latest.schedule as unknown as ScheduleItem[]) ?? []).map((s) => s.cardId))
  return cards.filter((c) => !covered.has(c.id))
}

export async function agreementStatus(artistId: string, email?: string | null) {
  if (isDemoEmail(email)) return { needsSignature: false, signedAt: null as Date | null, countersignedAt: null as Date | null }
  const [latest, missing] = await Promise.all([latestAgreement(artistId), uncoveredCards(artistId, email)])
  return {
    needsSignature: missing.length > 0,
    signedAt: latest?.signedAt ?? null,
    countersignedAt: latest?.countersignedAt ?? null,
  }
}

const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!))
const T = 'https://qutenote.com/tn/email/torn-'
const P = 'font-size:15px;line-height:1.6;margin:0 0 16px;'
// the same torn cream sheet as the card-decision emails (admin.ts)
export const wrap = (body: string) => `<table role="presentation" width="480" cellpadding="0" cellspacing="0" border="0" align="center" style="width:480px;max-width:100%;margin:0 auto;border-collapse:collapse;"><tr><td colspan="3" style="padding:0;line-height:0;font-size:0;"><img src="${T}top.png" width="480" height="12" alt="" style="display:block;width:100%;height:12px;border:0;"></td></tr><tr><td width="12" style="width:12px;padding:0;background:url(${T}left.png) repeat-y;background-size:12px 120px;"></td><td style="font-family:'Courier New',monospace;padding:28px 12px;background:#F5F0E3;color:#111111;"><div style="text-align:center;margin:0 0 22px;"><img src="https://qutenote.com/tn/email/logo-deboss.png" width="118" height="35" alt="QuteNote" style="display:inline-block;width:118px;height:35px;border:0;"></div>${body}</td><td width="12" style="width:12px;padding:0;background:url(${T}right.png) repeat-y;background-size:12px 120px;"></td></tr><tr><td colspan="3" style="padding:0;line-height:0;font-size:0;"><img src="${T}bottom.png" width="480" height="12" alt="" style="display:block;width:100%;height:12px;border:0;"></td></tr></table>`

export function agreementEmailHtml(firstName: string, countersigned: boolean) {
  const first = esc(firstName || 'there')
  return countersigned
    ? wrap(`<p style="${P}">Hi ${first},</p><p style="${P}">Your Artist Partner Agreement is now signed by both of us. Your copy is attached, so keep it somewhere safe.</p><p style="${P}">Questions? Just reply to this email.</p><p style="${P}margin-top:24px;">So much love,<br>Team QuteNote</p>`)
    : wrap(`<p style="${P}">Hi ${first},</p><p style="${P}">Thank you for signing the QuteNote Artist Partner Agreement. Your signed copy is attached. Once your cards are approved, QuteNote signs too and we'll send you the finished copy.</p><p style="${P}">Questions? Just reply to this email.</p><p style="${P}margin-top:24px;">So much love,<br>Team QuteNote</p>`)
}

export async function emailAgreement(agreementId: string) {
  const a = await prisma.artistAgreement.findUnique({ where: { id: agreementId }, include: { artist: { include: { user: { select: { email: true, displayName: true } } } } } })
  if (!a) return
  const to = a.artist.user.email
  if (!to || isDemoEmail(to)) return
  const pdf = await buildAgreementPdf({
    legalName: a.legalName, signedAt: a.signedAt, schedule: a.schedule as unknown as ScheduleItem[],
    textHash: a.textHash, ip: a.ip, countersignedAt: a.countersignedAt, countersignedBy: a.countersignedBy,
    version: a.version,
  })
  const first = (a.artist.artistName || a.legalName || '').trim().split(/\s+/)[0] ?? ''
  const done = !!a.countersignedAt
  const r = await sendEmail({
    to,
    subject: done ? 'Your signed QuteNote Artist Partner Agreement' : 'Your QuteNote Artist Partner Agreement',
    html: agreementEmailHtml(first, done),
    attachments: [{ filename: `QuteNote-Artist-Partner-Agreement${done ? '' : '-artist-signed'}.pdf`, content: pdf }],
  })
  if (!r.sent) console.error(`[agreement-mail] could not email agreement ${agreementId} (${r.error})`)
}

// Called (from the delayed card-decision mail, so Undo still takes it back)
// when a card is approved: countersign the newest signature covering it.
export async function countersignForCard(cardId: string) {
  const card = await prisma.artistCard.findUnique({ where: { id: cardId }, include: { artist: { include: { user: { select: { email: true } } } } } })
  if (!card || card.status !== 'APPROVED' || isDemoEmail(card.artist.user.email)) return
  const latest = await latestAgreement(card.artistId)
  if (!latest || latest.countersignedAt) return
  const covers = ((latest.schedule as unknown as ScheduleItem[]) ?? []).some((s) => s.cardId === cardId)
  if (!covers) return
  await prisma.artistAgreement.update({ where: { id: latest.id }, data: { countersignedAt: new Date(), countersignedBy: QUTENOTE_SIGNER } })
  await emailAgreement(latest.id)
}
