import { sendEmail } from './mail'

// Emerald, Dec 16 2026: "When a new artist signs up, send me and Bobby an email."
// This replaces her Dec 11 "no emails" ruling for the admin heads-up only (the
// in-app notification stays too). Both addresses are Cloudflare forwards.
const TEAM = ['emerald@qutenote.com', 'bobby@qutenote.com']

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

export async function emailArtistSignup(a: ArtistSignup): Promise<void> {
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
  const html = `<div style="font-family:Georgia,serif;font-size:16px;color:#111">
<p>A new artist just signed up.</p>
<table style="border-collapse:collapse">${rows.map(([k, v]) => `<tr><td style="padding:4px 16px 4px 0;color:#666">${k}</td><td style="padding:4px 0">${esc(v)}</td></tr>`).join('')}</table>
<p style="margin-top:20px"><a href="${link}" style="background:#111;color:#fff;padding:10px 18px;border-radius:999px;text-decoration:none">Review ${esc(name)}</a></p>
</div>`
  for (const to of TEAM) {
    const r = await sendEmail({ to, subject, text, html })
    if (!r.sent) console.error('[artist-signup-mail] not sent to', to, r.error)
  }
}
