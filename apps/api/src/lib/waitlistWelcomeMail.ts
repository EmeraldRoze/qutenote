import { wrap } from './artistAgreementStore'

// Emerald, Dec 18 2026: a welcome email for people who join the waitlist.
// DRAFT: written for her approval, not sent by anything yet. Facts match the
// website and deck: April 2027 launch, first 1,000 get in first, first
// postcard on us.

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!))

export function waitlistWelcomeMail(name?: string | null) {
  const first = name?.trim().split(/\s+/)[0]
  const hi = first ? `Hi ${first},` : 'Hi there,'
  const subject = "You're on the QuteNote list"
  const text = `${hi}

You're on the QuteNote waitlist. Thank you for being early.

QuteNote turns what you write on your phone into a real postcard in the mail, with art by real artists and your words in a handwriting pen.

What happens next:
- We launch in April 2027.
- The first 1,000 people on the list get in first.
- Your first postcard is on us.

We'll email you the moment it's ready. Until then, think of someone who'd love a card.

With love,
Bobby, Emerald and Ryan
QuteNote
`
  const P = 'font-size:15px;line-height:1.6;margin:0 0 16px;color:#111111;'
  const LI = 'font-size:15px;line-height:1.6;margin:0 0 6px;color:#111111;'
  const html = wrap(`<p style="${P}text-align:center;font-weight:700;letter-spacing:0.1em;">YOU'RE ON THE LIST</p>
<p style="${P}">${esc(hi)}</p>
<p style="${P}">You're on the QuteNote waitlist. Thank you for being early.</p>
<p style="${P}">QuteNote turns what you write on your phone into a real postcard in the mail, with art by real artists and your words in a handwriting pen.</p>
<p style="${P}font-weight:700;margin-bottom:8px;">What happens next</p>
<ul style="margin:0 0 18px;padding-left:20px;">
<li style="${LI}">We launch in <b>April 2027</b>.</li>
<li style="${LI}">The <b>first 1,000</b> people on the list get in first.</li>
<li style="${LI}">Your <b>first postcard is on us</b>.</li>
</ul>
<p style="${P}">We'll email you the moment it's ready. Until then, think of someone who'd love a card.</p>
<p style="${P}margin-bottom:0;">With love,<br>Bobby, Emerald and Ryan</p>`)
  return { subject, text, html }
}
