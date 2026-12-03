import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'

// Privacy, Terms, Support and Accessibility, in QuteNote's own voice on
// QuteNote's own paper. Torn Paper round, December 1 revision: structure,
// spacing and copy come from QuteNote-TornPaper/screens/policy.html,
// terms.html, support.html and accessibility.html (yellow caret back button
// with the title in line with it, kicker tape below the header). The package's
// privacy.html is a privacy SETTINGS screen, not this page. Google's OAuth
// verification needs these reachable without logging in, and Apple asks for
// the support URL at submission, so the full text stays even where the design
// sheet only drew the top of the page.

const INK = 'var(--ink)'
const mono = 'var(--font-body)'
const display = 'var(--font-display)'

const OPERATOR = 'Mixtape Labs LLC'
const CONTACT = 'hello@qutenote.com'
const UPDATED = 'October 29, 2026'

const wrap: React.CSSProperties = {
  maxWidth: '640px', margin: '0 auto', padding: '0 16px 90px', boxSizing: 'border-box',
  display: 'flex', flexDirection: 'column', alignItems: 'stretch',
}
const h1: React.CSSProperties = {
  margin: 0, textAlign: 'left', fontFamily: display, fontWeight: 300, letterSpacing: '-0.01em',
  color: INK, fontSize: '26px', lineHeight: 1.2,
}
const h2: React.CSSProperties = {
  margin: '40px 0 22px', fontFamily: display, fontWeight: 300,
  color: INK, fontSize: '22px', lineHeight: 1.25,
}
const p: React.CSSProperties = {
  margin: '0 0 12px', fontFamily: mono, fontSize: '14px', lineHeight: 1.5, color: INK,
}
const li: React.CSSProperties = { ...p }
const list: React.CSSProperties = { margin: 0, padding: 0, listStyle: 'none' }
const foot: React.CSSProperties = {
  marginTop: '56px', paddingTop: '20px', borderTop: '1.5px dashed var(--outline)',
  display: 'flex', gap: '18px', flexWrap: 'wrap',
}
const footLink: React.CSSProperties = {
  fontFamily: mono, fontSize: '14px', color: INK, textDecoration: 'none', fontWeight: 700,
}

function Mail() {
  return <a href={`mailto:${CONTACT}`} style={{ color: INK, fontWeight: 700 }}>{CONTACT}</a>
}

function Shell({ kicker, title, longTitle, intro, children }: { kicker: string; title: string; longTitle?: boolean; intro: React.ReactNode; children: React.ReactNode }) {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return (
    <div style={{ minHeight: '100vh', color: INK, fontFamily: mono }}>
      <div style={wrap}>
        {/* Header: yellow caret, title in line with it */}
        <div style={{
          minHeight: '108px', boxSizing: 'border-box', paddingTop: '54px', flex: 'none',
          display: 'grid', gridTemplateColumns: '44px 1fr auto', alignItems: 'center', gap: '12px',
        }}>
          <Link to="/" aria-label="Back to QuteNote" style={{
            flex: 'none', width: '44px', height: '44px', marginLeft: '-10px', color: INK,
            display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none',
          }}>
            <img src="/tn/back-caret-glass.png" alt="" style={{ width: '16px', height: '23px', display: 'block', filter: 'drop-shadow(0 1px 1px rgba(17,17,17,.22))' }} />
          </Link>
          <div style={{ display: 'flex', justifyContent: 'flex-start', minWidth: 0 }}>
            {/* "Terms of service" is long, so it drops to 22px and refuses to
                wrap, exactly as terms.html draws it */}
            <h1 style={longTitle ? { ...h1, whiteSpace: 'nowrap', fontSize: '22px' } : h1}><span className="tn-scrap" style={{ backgroundColor: '#EEFC4E' }}>{title}</span></h1>
          </div>
          <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', minWidth: '44px' }} />
        </div>
        {/* December 2 evening: the tape chip and the date line up UNDER the
            highlighter headline (56px in, past the caret column), and the
            tape is baby blue now, not yellow */}
        <span style={{ alignSelf: 'flex-start', marginLeft: '56px', display: 'inline-flex', filter: 'drop-shadow(0 1px 1px rgba(17,17,17,.25))' }}>
          <span className="tn-tape" style={{ height: '26px', padding: '0 14px', backgroundColor: 'rgba(186,218,255,.95)', fontSize: '11px' }}>
            {kicker}
          </span>
        </span>
        <div style={{ height: '22px', flex: 'none' }} />
        <div style={{ height: '6px', flex: 'none' }} />
        <p style={{ margin: '0 0 0 56px', fontFamily: mono, fontSize: '13px', lineHeight: 1.5, color: 'var(--ink-mid)' }}>Last updated {UPDATED}</p>
        <div style={{ height: '30px', flex: 'none' }} />
        <div className="tn-flat" style={{ position: 'relative', padding: '16px 18px', backgroundColor: '#FFFFFF', boxShadow: '5px 5px 0 #111111' }}>
          <p style={{ ...p, margin: 0 }}>{intro}</p>
        </div>
        {children}
        <div style={foot}>
          <Link to="/privacy" style={footLink}>Privacy</Link>
          <Link to="/terms" style={footLink}>Terms</Link>
          <Link to="/support" style={footLink}>Support</Link>
          <Link to="/accessibility" style={footLink}>Accessibility</Link>
          <a href={`mailto:${CONTACT}`} style={footLink}>{CONTACT}</a>
        </div>
      </div>
    </div>
  )
}

export function PrivacyPage() {
  return (
    <Shell
      kicker="The short version"
      title="Privacy policy"
      intro={<>QuteNote is run by {OPERATOR}. This explains what we collect, why, and what we will never do with it. If anything here is unclear, write to <Mail /> and a person will answer.</>}
    >
      <h2 style={h2}>What we collect</h2>
      <ul style={list}>
        <li style={li}><b>Your account.</b> Your name, username, email, and if you choose, your photo and birthday.</li>
        <li style={li}><b>Your mailing address.</b> So cards can reach you.</li>
        <li style={li}><b>What you write and send.</b> The words on your cards, the art you pick, photos you upload, voice notes you record, and the handwriting samples you give us so we can print in your hand.</li>
        <li style={li}><b>Your dates and your QTs.</b> Birthdays and occasions you save, and the people you connect with.</li>
        <li style={li}><b>Basic usage.</b> Which screens get opened and which buttons get tapped, so we can tell what is confusing. No advertising trackers, ever.</li>
      </ul>

      <h2 style={h2}>Addresses</h2>
      <p style={p}>
        A mailing address is the most sensitive thing we hold, so it gets the strictest rule in this document.
        An address is used for one purpose: printing and mailing a card. It is encrypted where it is stored.
        <b> It is never shown to the person sending the card.</b> You can send someone a card without ever
        learning where they live, and they can receive one without handing you their address.
      </p>

      <h2 style={h2}>Contacts and Google</h2>
      <p style={p}>
        If you ask us to, QuteNote can read your phone's address book or your Google Contacts to find birthdays
        worth remembering. That only happens when you tap the button and grant permission, and here is exactly
        what we do with it:
      </p>
      <ul style={list}>
        <li style={li}>We read names, email addresses, and birthdays.</li>
        <li style={li}>We keep only the people you choose to add, and only their name and the month and day. We do not store the year.</li>
        <li style={li}>We never store your Google password or keep long-term access to your Google account. The permission we receive lasts minutes and is used once.</li>
        <li style={li}>We never message, email, or mail anyone from your contacts. Nothing is sent on your behalf, ever.</li>
        <li style={li}>We do not sell, rent, or share contact data with anyone.</li>
      </ul>
      <p style={p}>
        QuteNote's use of information received from Google APIs follows the{' '}
        <a href="https://developers.google.com/terms/api-services-user-data-policy" style={{ color: INK, fontWeight: 700 }}>Google API Services User Data Policy</a>,
        including the Limited Use requirements. Google user data is never used for advertising, never sold, and
        never used to train any model.
      </p>

      <h2 style={h2}>Who else sees your data</h2>
      <p style={p}>
        Only the companies that make the product work, and only the piece each one needs: our print and mail
        partner gets the card and the delivery address, our payment processor handles your payment (we never see
        your card number), our hosting and database providers store the app, and our email service sends things
        like password resets. We do not sell your data, and we do not share it for advertising.
      </p>

      <h2 style={h2}>Deleting everything</h2>
      <p style={p}>
        In the app, open Settings, then Account, then Delete account. That erases your profile, your addresses,
        your dates, your connections, and the cards you have written. It cannot be undone. A card already in the
        mail cannot be recalled, and we keep the minimum billing records the law requires. You can also write to{' '}
        <Mail /> and ask us to do it for you.
      </p>

      <h2 style={h2}>Children</h2>
      <p style={p}>QuteNote is for people 13 and over. If we learn we have data from a child under 13, we delete it.</p>

      <h2 style={h2}>Changes</h2>
      <p style={p}>
        If this policy changes in a way that matters, we will say so in the app rather than quietly editing this
        page. Questions go to <Mail />.
      </p>
    </Shell>
  )
}

export function TermsPage() {
  return (
    <Shell
      kicker="The deal between us"
      title="Terms of service"
      longTitle
      intro={<>QuteNote is run by {OPERATOR}. Using the app means you agree to what follows. It is short on purpose.</>}
    >
      <h2 style={h2}>Your account</h2>
      <p style={p}>
        You need to be 13 or older. Keep your login to yourself, and tell us at <Mail /> if something looks wrong
        with your account.
      </p>

      <h2 style={h2}>What you send</h2>
      <p style={p}>
        You own what you write and the photos you upload. You give us permission to print and mail them, which is
        the whole point. We do not sell your words or your pictures, and we do not use them to train anything.
      </p>
      <p style={p}>
        Do not use QuteNote to harass anyone, to send threats, hate, or sexual content involving minors, to break
        the law, or to mail someone who has asked you to stop. We can refuse or cancel a card, and close accounts
        that do this.
      </p>

      <h2 style={h2}>Paying and printing</h2>
      <p style={p}>
        Prices are shown before you pay. Once a card is sent to the printer we usually cannot stop it, so check
        your spelling. If a card arrives damaged, never arrives, or we print it wrong, write to <Mail /> and we
        will reprint it or refund you. Mail delivery times belong to the postal service, not to us.
      </p>

      <h2 style={h2}>Artists</h2>
      <p style={p}>
        If you sell art through QuteNote, you confirm the work is yours to sell, you keep owning it, and you give
        us permission to print it on cards and show it in the app. You earn a share of each card sent with your
        art, paid out as described in the app. We can remove art that is not yours or does not fit the product.
      </p>

      <h2 style={h2}>The honest disclaimer</h2>
      <p style={p}>
        QuteNote is provided as it is. We work hard to keep it running and to get your mail where it is going, but
        we cannot promise the app will never break or that the post will never lose something. To the extent the
        law allows, {OPERATOR} is not liable for indirect or consequential damages, and our total liability is
        limited to what you paid us in the past twelve months.
      </p>

      <h2 style={h2}>Ending things</h2>
      <p style={p}>
        You can delete your account whenever you like, in Settings, then Account. We can close an account that
        breaks these terms. These terms are governed by the laws of the State of New Mexico.
      </p>
    </Shell>
  )
}

export function AccessibilityPage() {
  return (
    <Shell
      kicker="Everyone gets their mail"
      title="Accessibility"
      intro={<>QuteNote is built by {OPERATOR}, and we want it to work for everyone, including people who use a screen reader, navigate by keyboard, or need larger text and stronger contrast.</>}
    >
      <h2 style={h2}>What we aim for</h2>
      <p style={p}>
        We measure ourselves against the Web Content Accessibility Guidelines, WCAG 2.1, at level AA, on both the
        website and the app. We test every screen with automated tooling and fix what it finds.
      </p>

      <h2 style={h2}>What we have done</h2>
      <ul style={list}>
        <li style={li}>Every image carries alternative text, and decorative art is marked so screen readers skip it.</li>
        <li style={li}>Every form field has a label, and every icon-only button has a spoken name.</li>
        <li style={li}>Text meets the 4.5 to 1 contrast minimum against its background.</li>
        <li style={li}>Keyboard focus is always visible, and a skip link jumps past the menu.</li>
        <li style={li}>Animation respects your system setting for reduced motion.</li>
      </ul>

      <h2 style={h2}>Where we know we fall short</h2>
      <p style={p}>
        Text in the app does not yet grow when you raise the text size in your phone's settings. We are working on
        it. If that makes QuteNote hard for you to use, tell us and we will help you directly in the meantime.
      </p>

      <h2 style={h2}>Tell us</h2>
      <p style={p}>
        If anything here is hard to use, write to <Mail /> and say what happened and what device you were on. We
        answer, and we treat it as a bug, not a suggestion.
      </p>
    </Shell>
  )
}

export function SupportPage() {
  return (
    <Shell
      kicker="A person, not a bot"
      title="Support"
      intro={<>Write to <Mail /> and you will get a real answer, usually within a day or two. Tell us your username and, if something looks broken, send a screenshot.</>}
    >
      <h2 style={h2}>Common things</h2>

      <p style={{ ...p, fontWeight: 700, marginBottom: '2px' }}>I cannot log in</p>
      <p style={p}>
        Use Forgot password on the login screen. Your email and username are not case sensitive, so capital letters
        are not the problem. If the reset email does not arrive, check spam, then write to us.
      </p>

      <p style={{ ...p, fontWeight: 700, marginBottom: '2px' }}>Where is my card?</p>
      <p style={p}>
        Cards are printed and handed to the postal service, which usually takes a few days to deliver inside the
        United States. If it has been more than two weeks, write to us and we will reprint it or refund you.
      </p>

      <p style={{ ...p, fontWeight: 700, marginBottom: '2px' }}>Importing birthdays</p>
      <p style={p}>
        On the Dates screen you can pull birthdays from your phone's contacts or from Google Contacts. We only
        read names and birthdays, we only keep the people you choose, and we never message anyone in your list.
      </p>

      <p style={{ ...p, fontWeight: 700, marginBottom: '2px' }}>Deleting your account</p>
      <p style={p}>
        In the app: Settings, then Account, then Delete account. It erases your profile, addresses, dates,
        connections, and cards, and it cannot be undone. Prefer we do it? Email <Mail /> from the address on your
        account.
      </p>

      <p style={{ ...p, fontWeight: 700, marginBottom: '2px' }}>Becoming an artist</p>
      <p style={p}>
        Settings, then Become a QuteNote artist. You send samples and a photo ID, we review by hand, and you earn
        on every card sent with your art.
      </p>

      <h2 style={h2}>Who we are</h2>
      <p style={p}>QuteNote is made by {OPERATOR}. Reach us any time at <Mail />.</p>
    </Shell>
  )
}
