import { sendEmail } from './mail'
import { wrap } from './artistAgreementStore'

// Emerald, Dec 16 2026: "When a new artist signs up, send me and Bobby an email."
// This replaces her Dec 11 "no emails" ruling for the admin heads-up only (the
// in-app notification stays too). All are Cloudflare forwards.
// Dec 18: Ryan added at her ask.
export const TEAM = ['emerald@qutenote.com', 'bobby@qutenote.com', 'ryan@qutenote.com']

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!))

export interface ArtistSignup {
  profileId: string
  artistName: string | null
  city: string
  state?: string | null
  instagram?: string | null
  portfolioUrl?: string | null
  cards?: number
  where: 'app' | 'website'
}

export function artistSignupMail(a: ArtistSignup) {
  const name = a.artistName?.trim() || 'Someone'
  const place = [a.city, a.state].filter(Boolean).join(', ')
  const link = `https://qutenote.com/admin/artists/${a.profileId}`
  const rows: [string, string][] = [
    ['Name', name],
    ['City', place],
    ['Signed up on', a.where === 'app' ? 'the app' : 'the website'],
    ...(a.instagram ? [['Instagram', '@' + a.instagram] as [string, string]] : []),
    ...(a.portfolioUrl ? [['Website', a.portfolioUrl] as [string, string]] : []),
    ...(a.cards ? [['Cards sent', String(a.cards)] as [string, string]] : []),
  ]
  const subject = `New QuteNote artist: ${name} (${place})`
  const text = rows.map(([k, v]) => `${k}: ${v}`).join('\n') + `\n\nReview: ${link}\n`
  // Dec 16: her branding, the same torn cream sheet + debossed logo as the artist emails
  const P = 'font-size:15px;line-height:1.6;margin:0 0 16px;'
  const html = wrap(`<p style="${P}text-align:center;font-weight:700;letter-spacing:0.1em;">NEW ARTIST</p>
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin:0 auto 24px;font-size:15px;line-height:1.6;">${rows.map(([k, v]) => `<tr><td style="padding:3px 18px 3px 0;color:#7A7262;">${k}</td><td style="padding:3px 0;color:#111111;">${esc(v)}</td></tr>`).join('')}</table>
<div style="text-align:center;"><a href="${link}" style="display:inline-block;padding:14px 30px;background:#111111;border-radius:28px;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:700;letter-spacing:0.1em;">REVIEW ${esc(name.toUpperCase())}</a></div>`)
  return { subject, text, html }
}

export async function emailArtistSignup(a: ArtistSignup): Promise<void> {
  const { subject, text, html } = artistSignupMail(a)
  for (const to of TEAM) {
    const r = await sendEmail({ to, subject, text, html })
    if (!r.sent) console.error('[artist-signup-mail] not sent to', to, r.error)
  }
}
