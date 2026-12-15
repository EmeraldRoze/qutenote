import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../../lib/api'
import { useAuth } from '../../context/AuthContext'
import { setArtistReturn, clearArtistReturn, clearSetupNext } from '../../lib/postAuthRoute'
import { trackFunnel } from '../../lib/analytics'
import { MIN_PX, IDEAL_PX } from '../../lib/printSpec'
import { appleWebSignIn } from '../../lib/appleWeb'
import ArtistAgreementStep from './ArtistAgreementStep'
import type { SignPayload } from './ArtistAgreementStep'
import { H1, frame, fieldRow, fieldLabel, fieldInput, StepHeader, Sheet, BottomPill, Tape, StatusTag, MAX_CARDS, RULED, MailboxFlight } from './artistWebUi'

// Website Artist registration: qutenote.com/artists/join. Built to Emerald's
// approved Dec 12 mockup (v5, design/refs/artist-application-dec11):
//   1. Account: "Become a QuteNote artist", Apple/Google seals or email +
//      username + password. No intro paragraph.
//   2. About you + cards: artist name, city/state, Instagram, Website; the
//      three rules sit right above the uploads; up to SIX cards, title
//      optional; the no-AI rights checkbox (unticked to start).
//   3. Submitted: her thank-you letter in Rock Salt on lined paper, then the
//      ARTIST PROFILE button (/artists/profile).
// ?add=1 opens step 2 to add more cards (the profile's ADD CARDS).
// No emails, no mention of pay (her Dec 11 rulings).

const MAX_BYTES = 9.5 * 1024 * 1024 // the upload route's limit is 10mb

// Sign in with Apple on the website needs the Services ID created in her
// Apple account first (club.cutenote.app.web). Until she has, the Apple seal
// stays hidden rather than failing in an artist's face. ON since Dec 12 (she made
// it; Apple's authorize page accepts the client id + return URL).
const APPLE_WEB_READY = true

export default function ArtistJoinPage() {
  const { user, loading, login } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const adding = params.get('add') === '1'
  // ?sign=1 (the profile's "sign the agreement" button) must not bounce back to the profile (Dec 14 fix)
  const signing = params.get('sign') === '1'
  const preview = import.meta.env.DEV ? params.get('preview') : null
  const [existing, setExisting] = useState<any>(undefined)
  const [done, setDone] = useState(false)

  // landing back here after Google or the username step: this page is the
  // destination now, so the "finish your setup" breadcrumbs are cleared (a
  // tick later and cancelled on unmount: a brand-new Apple account signs in
  // and leaves for the username step in the same moment, and must keep it)
  useEffect(() => {
    if (!user) return
    const t = setTimeout(() => { clearArtistReturn(); clearSetupNext() }, 0)
    return () => clearTimeout(t)
  }, [user])

  useEffect(() => {
    if (!user) { setExisting(undefined); return }
    api.get('/artists/me').then((r) => setExisting(r.data.data ?? null)).catch(() => setExisting(null))
  }, [user])

  useEffect(() => { document.title = 'Artist registration · QuteNote' }, [])

  // someone who already sent cards lands on their profile, unless adding more
  const hasCards = !!existing?.cards?.length
  useEffect(() => {
    if (!done && !adding && !signing && !preview && user && hasCards) navigate('/artists/profile', { replace: true })
  }, [done, adding, signing, preview, user, hasCards, navigate])

  if (preview === 'form') return <CardsStep existing={null} onDone={() => setDone(true)} />
  if (preview === 'agree') return <ArtistAgreementStep source="/_agreement-preview.json"
    cards={[1, 2, 3].map((i) => ({ key: 'p' + i, title: ['Feeling Ones Oats', 'We’ve Come So Far', 'This Is For You'][i - 1]!, url: `/_ah${i}.jpg`, fileName: ['AHurd_FeelingOnesOats_8x10_300dpi.tif', 'AHurd_WeveComeSoFar_8x10_300dpi.tif', 'AHurd_ThisIsForYou_8x10_300dpi.tif'][i - 1]!, restrictions: 'Printed postcards and within app' }))}
    credit="Anthony Hurd · @anthonyhurd" onBack={() => {}} onSign={async () => { throw new Error('Preview only') }} />
  // Back from the thank-you letter returns to the form with their info, so
  // they can fix anything (her Dec 12 note: it used to dead-end on the profile)
  const backToForm = () => {
    api.get('/artists/me').then((r) => setExisting(r.data.data ?? null)).catch(() => {}).finally(() => {
      setDone(false); navigate('/artists/join?add=1', { replace: true }); window.scrollTo({ top: 0 })
    })
  }
  if (preview === 'done' || done) return <SubmittedStep onBack={backToForm} />
  if (loading || (user && existing === undefined)) return <div style={frame}><p style={{ marginTop: '120px', textAlign: 'center' }}>Loading...</p></div>
  if (!user) return <AccountStep onLoggedIn={login} />
  // Dec 13: artists who registered before the agreement sign it from their profile (?sign=1)
  if (params.get('sign') === '1' && existing?.cards?.length) {
    const cards = (existing.cards as any[]).filter((c) => c.status !== 'REJECTED')
    return <ArtistAgreementStep
      cards={cards.map((c) => ({ key: c.id, title: c.title, url: c.uploadId, fileName: c.fileName, year: c.year, restrictions: c.restrictions }))}
      credit={[existing.artistName, existing.instagram ? '@' + existing.instagram : null].filter(Boolean).join(' · ')}
      onBack={() => navigate('/artists/profile')}
      onSign={async (p) => {
        await api.post('/artists/agreement/sign', { version: p.version, legalName: p.legalName, consent: true, cards: cards.map((c) => ({ id: c.id, ...p.extras[c.id] })) })
        trackFunnel('artist', 'agreement-signed')
        window.scrollTo({ top: 0 })
        navigate('/artists/profile', { replace: true })
      }} />
  }
  return <CardsStep existing={existing} onDone={() => setDone(true)} />
}

// Sign in with Apple on the website lives in lib/appleWeb.ts (shared with /login and /signup since Dec 13)

const sealBtn: React.CSSProperties = {
  width: '64px', height: '64px', border: 0, padding: 0, background: 'transparent', cursor: 'pointer',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
}

// ─── Step 1: the account ─────────────────────────────────────────────────────

function AccountStep({ onLoggedIn }: { onLoggedIn: (token: string, user: any) => void }) {
  const navigate = useNavigate()
  // ?login=1: back from a password reset, straight to LOG IN
  const [mode, setMode] = useState<'new' | 'login' | 'forgot'>(() => { const q = new URLSearchParams(window.location.search).get('login'); return q === 'forgot' ? 'forgot' : q ? 'login' : 'new' })
  const [form, setForm] = useState({ email: '', password: '', username: '' })
  const [error, setError] = useState('')
  const [taken, setTaken] = useState(false)
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const swap = (m: 'new' | 'login' | 'forgot') => { setMode(m); setError(''); setTaken(false); setSent(false) }

  async function apple() {
    setError('')
    try {
      const data = await appleWebSignIn()
      trackFunnel('artist', 'web-apple')
      if (data.isNew) {
        // brand-new Apple accounts pick a username first, then come back here
        setArtistReturn()
        onLoggedIn(data.token, data.user)
        navigate('/signup/handle', { replace: true, state: { provider: 'Apple' } })
      } else {
        onLoggedIn(data.token, data.user)
      }
    } catch (err: any) {
      const msg = String(err?.error ?? err?.message ?? '')
      if (/popup_closed|user_cancelled/i.test(msg)) return
      setError(err?.response?.data?.error ?? `Apple sign-in didn't go through (${msg || 'unknown error'}). Try again.`)
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setTaken(false)
    setBusy(true)
    if (mode === 'forgot') {
      // her Dec 13 ask: a forgot-password loop for artists; the email link comes back here
      try {
        await api.post('/auth/forgot-password', { email: form.email.trim(), from: 'artist' })
        setSent(true)
      } catch (err: any) {
        setError(err.response?.data?.error ?? 'Something went wrong. Try again.')
      }
      setBusy(false)
      return
    }
    try {
      const res = mode === 'new'
        ? await api.post('/auth/register', { ...form, displayName: form.username })
        : await api.post('/auth/login', { identifier: form.email, password: form.password })
      trackFunnel('artist', mode === 'new' ? 'web-account-created' : 'web-logged-in')
      onLoggedIn(res.data.data.token, res.data.data.user)
    } catch (err: any) {
      setError(err.response?.data?.error ?? 'Something went wrong. Try again.')
      // already on the app (Bobby, Dec 13): one account works for both, so send them to log in
      if (mode === 'new' && err.response?.status === 409) setTaken(true)
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} style={frame}>
      <StepHeader step={1} />
      <Sheet tear="a" obj="/tn/paint-palette-cut.png" flat>
        {/* her Dec 13 note: "Become a" on one line, "QuteNote artist" on the next */}
        <h1 style={H1}>Become a<br />QuteNote <span className="tn-scrap" style={{ backgroundColor: '#EEFC4E' }}>artist</span></h1>
        <div style={{ height: '22px' }} />
        <p style={{ margin: '0 0 10px', fontSize: '11px', fontWeight: 700, letterSpacing: '.14em', textAlign: 'center' }}>
          {mode === 'new' ? 'MAKE YOUR ACCOUNT' : mode === 'login' ? 'WELCOME BACK' : 'RESET YOUR PASSWORD'}
        </p>
        {mode !== 'forgot' && <>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '18px', filter: 'drop-shadow(0 2px 3px rgba(17,17,17,.25))' }}>
          {APPLE_WEB_READY && (
            <button type="button" aria-label="Continue with Apple" onClick={apple} style={sealBtn}>
              <img src="/tn/seal-apple.png" alt="" style={{ width: '64px', height: 'auto' }} />
            </button>
          )}
          <a href="/api/auth/google" aria-label="Continue with Google" onClick={() => setArtistReturn()} style={sealBtn}>
            <img src="/tn/seal-google.png" alt="" style={{ width: '64px', height: 'auto' }} />
          </a>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', margin: '12px 0 0', fontSize: '11px', letterSpacing: '.14em' }}>
          <span style={{ flex: 1, height: '1px', background: '#CFCFCF' }} />OR<span style={{ flex: 1, height: '1px', background: '#CFCFCF' }} />
        </div>
        </>}
        {mode === 'forgot' && (
          <p style={{ margin: '4px 0 6px', fontSize: '13px', lineHeight: 1.55, textAlign: 'center' }}>
            {sent ? 'Check your email. We sent a link to make a new password. It works for one hour.' : "Type the email on your QuteNote account and we'll send you a link."}
          </p>
        )}
        <label style={fieldRow}><span style={fieldLabel}>{mode === 'login' ? 'Email or username' : 'Email'}</span>
          <input className="aw-input" style={fieldInput} type={mode === 'login' ? 'text' : 'email'} autoCapitalize="none" autoComplete="email" required
            placeholder="you@email.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
        {mode === 'new' && (
          <label style={fieldRow}><span style={fieldLabel}>Username</span>
            <input className="aw-input" style={fieldInput} autoComplete="username" autoCapitalize="none" required minLength={2} maxLength={30} pattern="[a-z0-9_]+"
              title="Lowercase letters, numbers and underscores" placeholder="your name" value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '') })} /></label>
        )}
        {/* her Dec 13 note: every line in the ruled-paper gray, and a line under Password too so it's written on a line */}
        {mode !== 'forgot' && <label style={fieldRow}><span style={fieldLabel}>Password</span>
          <input className="aw-input" style={fieldInput} type="password" autoComplete={mode === 'new' ? 'new-password' : 'current-password'} required
            minLength={mode === 'new' ? 8 : 1} placeholder={mode === 'new' ? '8 or more characters' : ''} value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })} /></label>}
        {mode === 'login' && (
          <div style={{ textAlign: 'right' }}>
            <button type="button" onClick={() => swap('forgot')} style={linkBtn}>Forgot password?</button>
          </div>
        )}
      </Sheet>

      {error && <p role="alert" style={{ color: '#B3261E', fontSize: '14px', margin: '16px 4px 0' }}>{error}</p>}
      {taken && (
        <p style={{ fontSize: '13px', lineHeight: 1.55, margin: '8px 4px 0' }}>
          Already on the QuteNote app? Your app account works here too, with the same username. Tap <b>LOG IN</b> below,
          or tap the Google or Apple button if that's how you joined the app.
        </p>
      )}
      <p style={{ margin: '22px 0 0', textAlign: 'center', fontSize: '13px' }}>
        {mode === 'new' ? 'Already on QuteNote? ' : mode === 'login' ? 'New here? ' : 'Remembered it? '}
        <button type="button" onClick={() => swap(mode === 'login' ? 'new' : 'login')} style={{ ...linkBtn, fontWeight: 700 }}>
          {mode === 'login' ? 'MAKE AN ACCOUNT' : 'LOG IN'}</button>
      </p>
      {!(mode === 'forgot' && sent) && (
        <BottomPill type="submit" disabled={busy}>{busy ? 'ONE SEC...' : mode === 'new' ? 'CREATE ACCOUNT' : mode === 'login' ? 'LOG IN' : 'SEND RESET LINK'}</BottomPill>
      )}
    </form>
  )
}

const linkBtn: React.CSSProperties = {
  border: 0, background: 'none', padding: '6px 0', fontFamily: 'inherit', fontSize: '13px',
  textDecoration: 'underline', textUnderlineOffset: '3px', cursor: 'pointer', color: '#111111', letterSpacing: 0,
}

// ─── Step 2: about you + the cards ───────────────────────────────────────────

interface Slot { url: string; width: number; height: number; title: string; fileName: string }

const RULES: [string, string][] = [
  // her Dec 13 ask: horizontal cards are welcome too
  ['Vertical 6 x 8 or horizontal 8 x 6', `, at least ${MIN_PX.h} x ${MIN_PX.w} px.`],
  // her Dec 13 ask: "Print-ready files only" moved up into the list as #2
  ['Print-ready files only.', ' JPG or PNG.'],
  ['Original work only.', ' You made it.'],
  ['No AI-generated art.', ''],
]

function CardsStep({ existing, onDone }: { existing: any; onDone: () => void }) {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const already = (existing?.cards ?? []).filter((c: any) => c.status !== 'REJECTED').length
  const room = Math.max(0, MAX_CARDS - already)
  const [name, setName] = useState(existing?.artistName ?? '')
  const [city, setCity] = useState(existing?.city ?? '')
  const [state, setState] = useState(existing?.state ?? '')
  const [instagram, setInstagram] = useState(existing?.instagram ?? '')
  const [website, setWebsite] = useState(existing?.portfolioUrl ?? '')
  const [slots, setSlots] = useState<Slot[]>([])
  // cards already sent: titles editable here, so EDIT YOUR INFO covers every change
  const kept = ((existing?.cards ?? []) as any[]).filter((c) => c.status !== 'REJECTED')
  const [titles, setTitles] = useState<Record<string, string>>(() => Object.fromEntries(kept.map((c) => [c.id, c.title ?? ''])))
  // starts unticked on purpose (her Nov 18 rule: a pre-ticked promise is worthless)
  const [rights, setRights] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setError(''); setNotice('')
    setUploading(true)
    try {
      const { width, height, dataUrl } = await readPrintFile(file)
      if (Math.max(width, height) < MIN_PX.w || Math.min(width, height) < MIN_PX.h) {
        setError(`That file is ${width} x ${height}, too small to print. Cards need at least ${MIN_PX.h} x ${MIN_PX.w}.`)
        return
      }
      if (Math.max(width, height) < IDEAL_PX.w) setNotice(`That one is ${width} x ${height}. It will print fine; ${IDEAL_PX.h} x ${IDEAL_PX.w} prints sharper.`)
      const r = await api.post('/uploads', { dataUrl })
      setSlots((prev) => [...prev, { url: r.data.data.url as string, width, height, title: '', fileName: file.name }])
    } catch (err: any) {
      setError(err?.response?.data?.error ?? `That file didn't go through (${err?.message ?? 'unknown'}).`)
    } finally {
      setUploading(false)
    }
  }

  // Dec 13: the Artist Partner Agreement is the last step, right before the
  // application goes (her pick). NEXT opens it; signing sends everything.
  const [agreeing, setAgreeing] = useState(false)
  const registered = useRef(false)
  const needsAgreement = slots.length > 0 || !!existing?.agreement?.needsSignature

  function next() {
    setError('')
    if (!name.trim()) return setError('What name do you go by?')
    if (!city.trim()) return setError('Which city are you in?')
    if (!slots.length && !already) return setError('Add at least one card.')
    if (!rights) return setError('Please tick the box to confirm the work is yours.')
    if (!needsAgreement) return submit()
    setAgreeing(true)
    window.scrollTo({ top: 0 })
  }

  // register (once, even if signing is retried), then sign over every card in play
  async function signAndSend(p: SignPayload) {
    if (!registered.current) {
      for (const c of kept) {
        const t = (titles[c.id] ?? '').trim()
        if (t !== (c.title ?? '')) await api.patch(`/artists/me/cards/${c.id}`, { title: t })
      }
      await api.post('/artists/register', {
        artistName: name, city, state, instagram, portfolioUrl: website, rightsConfirmed: true,
        cards: slots.map((c) => ({ uploadId: c.url, title: c.title, width: c.width, height: c.height, fileName: c.fileName })),
      })
      registered.current = true
      trackFunnel('artist', 'web-registration-sent')
    }
    const me = (await api.get('/artists/me')).data.data
    const live = ((me?.cards ?? []) as any[]).filter((c) => c.status !== 'REJECTED')
    await api.post('/artists/agreement/sign', {
      version: p.version, legalName: p.legalName, consent: true,
      // extras are keyed by card id (cards already sent) or upload URL (new ones)
      cards: live.map((c) => ({ id: c.id, ...(p.extras[c.id] ?? p.extras[c.uploadId] ?? {}) })),
    })
    trackFunnel('artist', 'agreement-signed')
    window.scrollTo({ top: 0 })
    if (!slots.length) navigate('/artists/profile')
    else onDone()
  }

  async function submit() {
    setBusy(true)
    try {
      for (const c of kept) {
        const t = (titles[c.id] ?? '').trim()
        if (t !== (c.title ?? '')) await api.patch(`/artists/me/cards/${c.id}`, { title: t })
      }
      await api.post('/artists/register', {
        artistName: name, city, state, instagram, portfolioUrl: website, rightsConfirmed: true,
        cards: slots.map((c) => ({ uploadId: c.url, title: c.title, width: c.width, height: c.height })),
      })
      trackFunnel('artist', 'web-registration-sent')
      window.scrollTo({ top: 0 })
      // an info-only edit goes straight back to the profile; new cards get the letter
      if (!slots.length) navigate('/artists/profile')
      else onDone()
    } catch (err: any) {
      setError(err?.response?.data?.error ?? "That didn't send. Try again.")
      setBusy(false)
    }
  }

  const count = already + slots.length
  if (agreeing) {
    return <ArtistAgreementStep
      cards={[
        ...kept.map((c) => ({ key: c.id, title: (titles[c.id] ?? c.title ?? '').trim(), url: c.uploadId, fileName: c.fileName, year: c.year, restrictions: c.restrictions })),
        ...slots.map((s) => ({ key: s.url, title: s.title.trim(), url: s.url, fileName: s.fileName })),
      ]}
      credit={[name.trim(), instagram.trim() ? '@' + instagram.trim().replace(/^@/, '') : null].filter(Boolean).join(' · ')}
      onBack={() => { setAgreeing(false); window.scrollTo({ top: 0 }) }}
      onSign={signAndSend} />
  }
  return (
    <div style={frame}>
      {/* her Dec 13 note: Back on step 2 goes to step 1 (her screenshot: the Make your account page), not the website; it signs them out so step 1 shows */}
      <StepHeader step={2} onBack={existing?.cards?.length ? () => navigate('/artists/profile') : () => { logout(); navigate('/artists/join', { replace: true }); window.scrollTo({ top: 0 }) }} />
      <Sheet tear="b">
        <h1 style={H1}>Artist Info</h1>
        {/* LINED PAPER (her Dec 12 note): one ruled line every 32px, edge to
            edge across the sheet. Every label, entry and rule sits on its own
            line, and City + State share one straight line. Everything inside
            keeps a 32px rhythm so the words never drift off the lines. */}
        <div style={LINED}>
          <div style={{ height: '32px' }} />
          <LinedField label="Artist name">
            <input className="aw-input" style={linedInput} value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" maxLength={80} />
          </LinedField>
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '14px' }}>
            <LinedField label="City">
              <input className="aw-input" style={linedInput} value={city} onChange={(e) => setCity(e.target.value)} placeholder="Your city" autoComplete="address-level2" maxLength={80} />
            </LinedField>
            <LinedField label="State">
              <input className="aw-input" style={linedInput} value={state} onChange={(e) => setState(e.target.value)} placeholder="Your state" autoComplete="address-level1" maxLength={40} />
            </LinedField>
          </div>
          <LinedField label="Instagram">
            <input className="aw-input" style={linedInput} value={instagram} onChange={(e) => setInstagram(e.target.value)} placeholder="Your Instagram" autoCapitalize="none" maxLength={60} />
          </LinedField>
          <LinedField label="Website">
            <input className="aw-input" style={linedInput} type="url" value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="Your website" autoCapitalize="none" maxLength={300} />
          </LinedField>
          <div style={{ height: '32px' }} />
        </div>
      </Sheet>

      {/* Below the tear: on the tan page (her Dec 12 note) */}
      <div style={{ padding: '0 4px', marginTop: '36px' }}>
        <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '22px' }}>Image requirements</h2>
        <div style={{ height: '8px' }} />
        {RULES.map(([b, rest], i) => (
          <div key={i} style={{ display: 'flex', gap: '10px', padding: '5px 0' }}>
            <b style={{ fontSize: '13px', lineHeight: 1.5, width: '20px', flex: 'none' }}>{i + 1}.</b>
            <p style={{ margin: 0, fontSize: '13px', lineHeight: 1.5 }}><b>{b}</b>{rest}</p>
          </div>
        ))}
        <p style={{ margin: '22px 0 0', fontSize: '11px', fontWeight: 700, letterSpacing: '.14em' }}>YOUR CARDS · {count} OF {MAX_CARDS}</p>
        {kept.map((c) => (
          <div key={c.id} style={{ display: 'flex', gap: '16px', alignItems: 'center', padding: '12px 0', borderBottom: RULED }}>
            <div className="tn-photo" style={{ flex: 'none' }}>
              <img src={c.uploadId} alt="" style={{ display: 'block', maxWidth: '80px', maxHeight: '80px' }} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <input value={titles[c.id] ?? ''} maxLength={60} placeholder="Title (optional)" aria-label="Card title"
                onChange={(e) => setTitles((prev) => ({ ...prev, [c.id]: e.target.value }))}
                style={{ ...fieldInput, fontSize: '16px', fontWeight: 700, paddingBottom: '4px', borderBottom: '1.5px solid #111111' }} />
              <div style={{ marginTop: '10px' }}><StatusTag status={c.status} /></div>
            </div>
          </div>
        ))}
        {slots.map((s, i) => (
          <div key={s.url} style={{ display: 'flex', gap: '16px', alignItems: 'center', padding: '12px 0', borderBottom: RULED }}>
            <div className="tn-photo" style={{ flex: 'none' }}>
              <img src={s.url} alt="" style={{ display: 'block', maxWidth: '80px', maxHeight: '80px' }} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <input value={s.title} maxLength={60} placeholder="Title (optional)" aria-label={`Title for card ${i + 1}`}
                onChange={(e) => setSlots((prev) => prev.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))}
                style={{ ...fieldInput, fontSize: '16px', fontWeight: 700, paddingBottom: '4px', borderBottom: '1.5px solid #111111' }} />
              <div style={{ marginTop: '10px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                <Tape lime={false}>UPLOADED</Tape>
                <button type="button" onClick={() => setSlots((prev) => prev.filter((_, j) => j !== i))} style={{
                  border: 0, background: 'none', padding: 0, fontFamily: 'inherit', fontSize: '12px', textDecoration: 'underline', cursor: 'pointer', color: '#111111', letterSpacing: 0,
                }}>Remove</button>
              </div>
            </div>
          </div>
        ))}
        <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" onChange={onFile} style={{ display: 'none' }} />
        {slots.length < room ? (
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: '18px' }}>
            <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} style={{ border: 0, padding: 0, background: 'transparent', cursor: 'pointer', fontFamily: 'inherit' }}>
              <span className="qn-wrap qn-gold" style={{ height: '46px', padding: '0 24px', fontSize: '12px', fontWeight: 700, letterSpacing: '.12em', color: '#111111', whiteSpace: 'nowrap' }}>
                {uploading ? 'UPLOADING...' : count ? '+ ADD ANOTHER CARD' : '+ ADD YOUR FIRST CARD'}
              </span>
            </button>
          </div>
        ) : (
          <p style={{ margin: '14px 0 0', fontSize: '13px' }}>That's all {MAX_CARDS}.</p>
        )}
        {notice && <p style={{ fontSize: '13px', margin: '10px 0 0' }}>{notice}</p>}
      </div>

      <div style={{ height: '36px' }} />
      {/* her Dec 13 note: the promise box is a realistic postage stamp (perforated edge, inner frame) */}
      <div className="qn-stamp" style={{ padding: '16px 18px', '--qn-panel': '#FFFFFF',
        filter: 'drop-shadow(0 0 1.5px rgba(17,17,17,.5)) drop-shadow(0 8px 12px rgba(17,17,17,.22))' } as React.CSSProperties}>
        <label style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', fontSize: '14px', lineHeight: 1.5, cursor: 'pointer' }}>
          <input type="checkbox" checked={rights} onChange={(e) => setRights(e.target.checked)} style={{ position: 'absolute', opacity: 0, width: '1px', height: '1px' }} />
          <span aria-hidden="true" style={{
            width: '22px', height: '22px', flex: 'none', borderRadius: '4px', border: '1.5px solid #111111',
            background: rights ? '#EEFC4E' : '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            {rights && <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#111111" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>}
          </span>
          <span>I made these myself, they aren't AI-generated, and QuteNote may print them on cards.</span>
        </label>
      </div>
      {error && <p role="alert" style={{ color: '#B3261E', fontSize: '14px', margin: '16px 4px 0' }}>{error}</p>}
      <BottomPill onClick={next} disabled={busy || uploading}>{busy ? 'SENDING...' : needsAgreement ? 'NEXT' : 'SAVE'}</BottomPill>
    </div>
  )
}

// ─── Step 3: submitted, her letter ───────────────────────────────────────────

function SubmittedStep({ onBack }: { onBack: () => void }) {
  const navigate = useNavigate()
  const hand: React.CSSProperties = { margin: 0, fontFamily: "'Rock Salt', cursive", fontSize: '14px', lineHeight: '32px' }
  return (
    <div style={frame}>
      <StepHeader step={4} onBack={onBack} />
      <h1 style={{ ...H1, fontSize: '28px', margin: '6px 0 30px' }}><span className="tn-scrap" style={{ backgroundColor: '#EEFC4E' }}>Submitted</span>.</h1>
      {/* Her letter, word for word (Dec 13 rewrite), in Rock Salt (her pick), written
          straight on a lined torn sheet (no second paper behind it) */}
      <Sheet tear="c" objW={76} objNode={<MailboxFlight width={76} />} lined>
        <p style={hand}>Thanks for being here at the very beginning of this adventure. We are very grateful to show your work. QuteNote is a small team with a big dream, and having talented artists like you be part of it makes it all the more special.</p>
        {/* Dec 13: "first to know" line removed; one blank ruled line between the two paragraphs */}
        <p style={{ ...hand, marginTop: '32px' }}>Here's to good art, more quteness in your mailbox, and making the world feel a little more connected.</p>
        <p style={{ ...hand, textAlign: 'right' }}>So much love,<br />Team QuteNote</p>
      </Sheet>
      <BottomPill onClick={() => navigate('/artists/profile')}>ARTIST PROFILE</BottomPill>
    </div>
  )
}

// Read the file at full size and measure it. Under the upload limit it goes up
// untouched (this is the file that gets printed); over it, it is re-saved as a
// near-lossless JPEG at the SAME size, since a 3750px PNG is often 15mb+.
function readPrintFile(file: File): Promise<{ width: number; height: number; dataUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('could not read that file'))
    reader.onload = () => {
      const dataUrl = String(reader.result)
      const img = new Image()
      img.onload = () => {
        const width = img.naturalWidth, height = img.naturalHeight
        if (file.size <= MAX_BYTES) return resolve({ width, height, dataUrl })
        const c = document.createElement('canvas')
        c.width = width; c.height = height
        const g = c.getContext('2d')!
        g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, width, height)
        g.drawImage(img, 0, 0)
        for (const q of [0.95, 0.9, 0.85]) {
          const out = c.toDataURL('image/jpeg', q)
          if (out.length * 0.75 <= MAX_BYTES) return resolve({ width, height, dataUrl: out })
        }
        reject(new Error('that file is too big even after shrinking; try exporting a JPEG'))
      }
      img.onerror = () => reject(new Error('that file is not a picture this can read'))
      img.src = dataUrl
    }
    reader.readAsDataURL(file)
  })
}

// ─── lined paper for the Artist Info sheet ───────────────────────────────────
// Lines run the full width of the torn sheet (the sheet has 40px of padding,
// so the block reaches back out over it), one every 32px.
const LINED: React.CSSProperties = {
  margin: '0 -40px', padding: '0 40px',
  backgroundImage: 'repeating-linear-gradient(transparent, transparent 31px, #CFCFCF 31px, #CFCFCF 32px)',
}
const linedInput: React.CSSProperties = {
  width: '100%', minWidth: 0, boxSizing: 'border-box', height: '32px', border: 0, outline: 'none', background: 'transparent',
  padding: '6px 0 0', fontFamily: 'inherit', fontSize: '17px', lineHeight: '24px', color: '#111111',
}
function LinedField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label style={{ display: 'block' }}>
      {/* Her Dec 12 pick: each label on a yellow highlighter scrap, and the
          entry line shows gray "Your ..." text that clears when they type. */}
      <span style={{ display: 'block', height: '32px', paddingTop: '9px', boxSizing: 'border-box' }}>
        <span className="tn-scrap" style={{ ...fieldLabel, backgroundColor: '#EEFC4E', padding: '1px 6px' }}>{label}</span>
      </span>
      {children}
    </label>
  )
}
