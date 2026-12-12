import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../lib/api'
import { useAuth } from '../../context/AuthContext'
import { setArtistReturn, clearArtistReturn, clearSetupNext } from '../../lib/postAuthRoute'
import { trackFunnel } from '../../lib/analytics'
import { MIN_PX, IDEAL_PX } from '../../lib/printSpec'
import DebossLogo from '../../components/DebossLogo'

// Website Artist registration (Emerald, Dec 11): qutenote.com/artists/join.
// Collects artists' finished cards before the app is ready. Her rulings:
//  - one page: a short intro and the rules, then the form
//  - rules: vertical 4x6 at print quality, original work only, no AI art
//  - pay is NOT mentioned
//  - a light account inside the page: username required, no birthday;
//    Google or email + password (Apple on the web needs its own Apple setup)
//  - artist name, city/state, Instagram + portfolio; no bio, phone or ID
//  - up to five cards, title optional, one rights checkbox
//  - no emails: a thank-you screen only. Review is the existing admin screen.

const MAX_CARDS = 5
const MAX_BYTES = 9.5 * 1024 * 1024 // the upload route's limit is 10mb

const col: React.CSSProperties = {
  width: '100%', maxWidth: '560px', margin: '0 auto', padding: '0 16px 64px', boxSizing: 'border-box',
}
const sheetShadow = 'drop-shadow(0 6px 12px rgba(17,17,17,.10))'
const pillShadow = 'drop-shadow(0 2px 2px rgba(17,17,17,.28)) drop-shadow(0 6px 8px rgba(17,17,17,.14))'
const fieldRow: React.CSSProperties = {
  display: 'flex', flexDirection: 'column', gap: '3px', padding: '11px 0',
  borderBottom: '1.5px dashed var(--outline)',
}
const fieldLabel: React.CSSProperties = {
  fontSize: '11px', fontWeight: 700, letterSpacing: '.14em', textTransform: 'uppercase', color: 'var(--ink)',
}
const fieldInput: React.CSSProperties = {
  border: 0, outline: 'none', background: 'transparent', padding: '2px 0',
  fontFamily: 'inherit', fontSize: '17px', color: 'var(--ink)', width: '100%',
}
const h2: React.CSSProperties = {
  margin: '0 0 6px', fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '24px', lineHeight: 1.2,
}
const blackPill: React.CSSProperties = {
  height: '54px', padding: '0 8px', fontSize: '15px', borderStyle: 'solid', borderColor: 'transparent',
  borderWidth: '0 28px', borderImage: 'url(/tn/button-black.png) 0 160 fill / 0 28px stretch',
  color: '#F5F0E3', textShadow: '0 1px 1px rgba(0,0,0,.7)', textTransform: 'uppercase', letterSpacing: '.12em',
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box',
}

interface Slot { url: string; width: number; height: number; title: string }

export default function ArtistJoinPage() {
  const { user, loading, login } = useAuth()
  const [existing, setExisting] = useState<any>(undefined)
  const [done, setDone] = useState(false)

  // landing back here after Google or the username step: this page is the
  // destination now, so the "finish your setup" breadcrumbs are cleared
  // (a tick later and cancelled on unmount: a brand-new Apple account signs in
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

  return (
    <div style={{ minHeight: '100vh', fontFamily: 'var(--font-body)', color: 'var(--ink)' }}>
      <div style={col}>
        <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '22px 0 8px' }}>
          <a href="/" aria-label="QuteNote home" style={{ display: 'block', textDecoration: 'none' }}><DebossLogo width={120} /></a>
          <a href="/artists/" style={{ color: 'var(--ink)', fontSize: '13px', letterSpacing: '.12em', textTransform: 'uppercase', fontWeight: 700 }}>Artist gallery</a>
        </header>

        {/* The intro: who we are and the three rules (her picks) */}
        <div style={{ position: 'relative', margin: '64px -24px 0', filter: sheetShadow }}>
          <img className="tn-obj" src="/tn/paint-palette.png" alt="" style={{ position: 'absolute', width: '78px', height: 'auto', zIndex: 3, right: '10px', top: '-34px' }} />
          <div className="tn-sheet tn-a" style={{ position: 'relative', padding: '22px 40px 24px' }}>
            <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '32px', lineHeight: 1.15 }}>
              Artist <span className="tn-scrap" style={{ backgroundColor: '#EEFC4E' }}>registration</span>
            </h1>
            <p style={{ margin: '12px 0 0', fontSize: '16px', lineHeight: 1.55 }}>
              QuteNote turns what people write on their phones into real postcards, printed and mailed. The front of every card is a piece of art, and we want it to be yours.
            </p>
            <p style={{ margin: '10px 0 0', fontSize: '16px', lineHeight: 1.55 }}>
              Send us up to {MAX_CARDS} cards. We look at every one.
            </p>
            <ul style={{ margin: '14px 0 0', padding: '0 0 0 20px', fontSize: '15px', lineHeight: 1.7 }}>
              <li><b>Vertical 4 x 6, print quality:</b> at least {MIN_PX.h} x {MIN_PX.w} pixels. {IDEAL_PX.h} x {IDEAL_PX.w} prints sharpest.</li>
              <li><b>Original work only:</b> you made it and it's yours to share.</li>
              <li><b>No AI-generated art.</b> Made by human hands.</li>
            </ul>
          </div>
        </div>

        {/* local preview only (never in a real build): ?preview=form shows step 2 */}
        {import.meta.env.DEV && new URLSearchParams(location.search).get('preview') === 'form' ? (
          <ArtistForm existing={null} onDone={() => setDone(true)} />
        ) : loading || (user && existing === undefined) ? (
          <p style={{ marginTop: '40px', textAlign: 'center' }}>Loading...</p>
        ) : done ? (
          <ThankYou />
        ) : !user ? (
          <AccountStep onLoggedIn={login} />
        ) : existing && existing.status === 'APPROVED' ? (
          <Note title="You're already a QuteNote artist." body="Your cards live in the app. Thank you!" />
        ) : existing && existing.status === 'PENDING' ? (
          <Note title="We have your work." body="It's in review now. You can send a fresh set below, which replaces the cards waiting for review." extra={<ArtistForm existing={existing} onDone={() => setDone(true)} />} />
        ) : (
          <ArtistForm existing={existing} onDone={() => setDone(true)} />
        )}
      </div>
    </div>
  )
}


// ─── Sign in with Apple on the website (Dec 11) ──────────────────────────────
// Apple's own script, loaded only on this page, in popup mode: the token comes
// straight back to the page, then goes to the same /auth/apple the iPhone
// uses. Needs the Services ID (club.cutenote.app.web) set up in her Apple
// account with qutenote.com and the return URL below.
const APPLE_WEB_CLIENT_ID = 'club.cutenote.app.web'
const APPLE_RETURN_URL = 'https://qutenote.com/artists/join'
let appleScript: Promise<any> | null = null
function loadAppleJs(): Promise<any> {
  if ((window as any).AppleID) return Promise.resolve((window as any).AppleID)
  appleScript ??= new Promise((resolve, reject) => {
    const el = document.createElement('script')
    el.src = 'https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js'
    el.onload = () => resolve((window as any).AppleID)
    el.onerror = () => { appleScript = null; reject(new Error("Apple's sign-in didn't load")) }
    document.head.appendChild(el)
  })
  return appleScript
}
async function appleWebSignIn(): Promise<{ token: string; user: any; isNew: boolean }> {
  const AppleID = await loadAppleJs()
  AppleID.auth.init({ clientId: APPLE_WEB_CLIENT_ID, scope: 'name email', redirectURI: APPLE_RETURN_URL, usePopup: true })
  const r = await AppleID.auth.signIn()
  const idToken = r?.authorization?.id_token
  if (!idToken) throw new Error('Apple did not return a sign-in token')
  const n = r?.user?.name
  const fullName = n ? [n.firstName, n.lastName].filter(Boolean).join(' ') : ''
  const res = await api.post('/auth/apple', { identityToken: idToken, fullName })
  return res.data.data
}

// ─── Step 1: the light account ───────────────────────────────────────────────

function AccountStep({ onLoggedIn }: { onLoggedIn: (token: string, user: any) => void }) {
  const navigate = useNavigate()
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
  const [mode, setMode] = useState<'new' | 'login'>('new')
  const [form, setForm] = useState({ email: '', password: '', username: '', displayName: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value })

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const res = mode === 'new'
        ? await api.post('/auth/register', { ...form, displayName: form.displayName || form.username })
        : await api.post('/auth/login', { identifier: form.email, password: form.password })
      trackFunnel('artist', mode === 'new' ? 'web-account-created' : 'web-logged-in')
      onLoggedIn(res.data.data.token, res.data.data.user)
    } catch (err: any) {
      setError(err.response?.data?.error ?? 'Something went wrong. Try again.')
      setBusy(false)
    }
  }

  return (
    <section style={{ marginTop: '40px' }}>
      <h2 style={h2}>{mode === 'new' ? 'First, make your account' : 'Welcome back'}</h2>
      <p style={{ margin: '0 0 14px', fontSize: '15px' }}>
        {mode === 'new' ? 'So your cards stay yours. It takes a minute.' : 'Log in to send your cards.'}
      </p>

      <button type="button" onClick={apple} style={{
        width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', height: '50px', marginBottom: '12px',
        border: '1.5px solid #111111', borderRadius: '999px', background: '#111111', color: '#F5F0E3',
        fontSize: '15px', fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer', textTransform: 'none', letterSpacing: 0,
      }}>
        <img src="/tn/seal-apple.png" alt="" style={{ width: '30px', height: 'auto' }} />
        Continue with Apple
      </button>
      <a
        href="/api/auth/google"
        onClick={() => setArtistReturn()}
        style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', height: '50px',
          border: '1.5px solid #111111', borderRadius: '999px', background: '#FFFFFF', color: '#111111',
          textDecoration: 'none', fontSize: '15px', fontWeight: 600,
        }}
      >
        <img src="/tn/seal-google.png" alt="" style={{ width: '30px', height: 'auto' }} />
        Continue with Google
      </a>

      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', margin: '18px 0 4px', fontSize: '12px', letterSpacing: '.14em', textTransform: 'uppercase' }}>
        <span style={{ flex: 1, height: '1.5px', background: '#111111' }} />or with email<span style={{ flex: 1, height: '1.5px', background: '#111111' }} />
      </div>

      <form onSubmit={submit}>
        <label style={fieldRow}><span style={fieldLabel}>{mode === 'new' ? 'Email' : 'Email or username'}</span>
          <input style={fieldInput} type={mode === 'new' ? 'email' : 'text'} autoCapitalize="none" autoComplete="email" required value={form.email} onChange={set('email')} /></label>
        {mode === 'new' && (
          <label style={fieldRow}><span style={fieldLabel}>Username</span>
            <input style={fieldInput} autoComplete="username" autoCapitalize="none" required minLength={2} maxLength={30} pattern="[a-z0-9_]+" title="Lowercase letters, numbers and underscores" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '') })} /></label>
        )}
        <label style={fieldRow}><span style={fieldLabel}>Password</span>
          <input style={fieldInput} type="password" autoComplete={mode === 'new' ? 'new-password' : 'current-password'} required minLength={mode === 'new' ? 8 : 1} value={form.password} onChange={set('password')} /></label>

        {error && <p role="alert" style={{ color: '#B3261E', fontSize: '14px', margin: '12px 0 0' }}>{error}</p>}

        <div style={{ display: 'flex', justifyContent: 'center', marginTop: '22px' }}>
          <button type="submit" disabled={busy} style={{ border: 0, padding: 0, background: 'transparent', cursor: 'pointer', filter: pillShadow, fontFamily: 'inherit' }}>
            <span style={blackPill}>{busy ? 'One sec...' : mode === 'new' ? 'Create account' : 'Log in'}</span>
          </button>
        </div>
      </form>

      <p style={{ textAlign: 'center', fontSize: '14px', marginTop: '18px' }}>
        {mode === 'new' ? 'Already on QuteNote? ' : 'New here? '}
        <button type="button" onClick={() => { setMode(mode === 'new' ? 'login' : 'new'); setError('') }}
          style={{ border: 0, background: 'none', padding: 0, textDecoration: 'underline', fontSize: '14px', cursor: 'pointer', color: 'var(--ink)', fontFamily: 'inherit' }}>
          {mode === 'new' ? 'Log in' : 'Make an account'}
        </button>
      </p>
    </section>
  )
}

// ─── Step 2: the artist + their cards ────────────────────────────────────────

function ArtistForm({ existing, onDone }: { existing: any; onDone: () => void }) {
  const [name, setName] = useState(existing?.artistName ?? '')
  const [city, setCity] = useState(existing?.city ?? '')
  const [state, setState] = useState(existing?.state ?? '')
  const [instagram, setInstagram] = useState(existing?.instagram ?? '')
  const [portfolio, setPortfolio] = useState(existing?.portfolioUrl ?? '')
  const [slots, setSlots] = useState<(Slot | null)[]>(Array(MAX_CARDS).fill(null))
  // starts unticked on purpose (her Nov 18 rule: a pre-ticked promise is worthless)
  const [rights, setRights] = useState(false)
  const [uploadingAt, setUploadingAt] = useState<number | null>(null)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const slotRef = useRef(0)

  function pick(i: number) { slotRef.current = i; fileRef.current?.click() }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const at = slotRef.current
    setError(''); setNotice('')
    setUploadingAt(at)
    try {
      const { width, height, dataUrl } = await readPrintFile(file)
      if (Math.max(width, height) < MIN_PX.w || Math.min(width, height) < MIN_PX.h) {
        setError(`That file is ${width} x ${height}, too small to print. Cards need at least ${MIN_PX.h} x ${MIN_PX.w}.`)
        return
      }
      if (width > height) setNotice('That one is sideways. Cards are vertical, so we may turn it upright.')
      else if (Math.max(width, height) < IDEAL_PX.w) setNotice(`That one is ${width} x ${height}. It will print fine; ${IDEAL_PX.h} x ${IDEAL_PX.w} prints sharper.`)
      const r = await api.post('/uploads', { dataUrl })
      const url = r.data.data.url as string
      setSlots((prev) => { const next = [...prev]; next[at] = { url, width, height, title: prev[at]?.title ?? '' }; return next })
    } catch (err: any) {
      setError(err?.response?.data?.error ?? `That file didn't go through (${err?.message ?? 'unknown'}).`)
    } finally {
      setUploadingAt(null)
    }
  }

  async function submit() {
    setError('')
    const ready = slots.filter(Boolean) as Slot[]
    if (!name.trim()) return setError('What name do you go by?')
    if (!city.trim()) return setError('Which city are you in?')
    if (!ready.length) return setError('Add at least one card.')
    if (!rights) return setError('Please tick the box to confirm the work is yours.')
    setBusy(true)
    try {
      await api.post('/artists/register', {
        artistName: name, city, state, instagram, portfolioUrl: portfolio, rightsConfirmed: true,
        cards: ready.map((c) => ({ uploadId: c.url, title: c.title, width: c.width, height: c.height })),
      })
      trackFunnel('artist', 'web-registration-sent')
      window.scrollTo({ top: 0, behavior: 'smooth' })
      onDone()
    } catch (err: any) {
      setError(err?.response?.data?.error ?? "That didn't send. Try again.")
      setBusy(false)
    }
  }

  return (
    <section style={{ marginTop: '40px' }}>
      <h2 style={h2}>About you</h2>
      <label style={fieldRow}><span style={fieldLabel}>Artist name</span>
        <input style={fieldInput} value={name} onChange={(e) => setName(e.target.value)} placeholder="The name on your work" maxLength={80} /></label>
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '16px' }}>
        <label style={fieldRow}><span style={fieldLabel}>City</span>
          <input style={fieldInput} value={city} onChange={(e) => setCity(e.target.value)} autoComplete="address-level2" maxLength={80} /></label>
        <label style={fieldRow}><span style={fieldLabel}>State</span>
          <input style={fieldInput} value={state} onChange={(e) => setState(e.target.value)} autoComplete="address-level1" maxLength={40} /></label>
      </div>
      <label style={fieldRow}><span style={fieldLabel}>Instagram</span>
        <input style={fieldInput} value={instagram} onChange={(e) => setInstagram(e.target.value)} placeholder="@yourname" autoCapitalize="none" maxLength={60} /></label>
      <label style={fieldRow}><span style={fieldLabel}>Portfolio link</span>
        <input style={fieldInput} type="url" value={portfolio} onChange={(e) => setPortfolio(e.target.value)} placeholder="https://" autoCapitalize="none" maxLength={300} /></label>

      <h2 style={{ ...h2, marginTop: '36px' }}>Your cards</h2>
      <p style={{ margin: '0 0 14px', fontSize: '15px' }}>Up to {MAX_CARDS}. Titles are optional.</p>
      <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" onChange={onFile} style={{ display: 'none' }} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '16px' }}>
        {slots.map((s, i) => (
          <div key={i}>
            <button type="button" onClick={() => pick(i)} aria-label={s ? `Replace card ${i + 1}` : `Add card ${i + 1}`} style={{
              width: '100%', aspectRatio: '2 / 3', border: s ? 0 : '1.5px dashed #111111', borderRadius: '6px',
              background: s ? `#FFFFFF url(${s.url}) center / cover no-repeat` : 'rgba(255,255,255,.6)',
              boxShadow: s ? '0 6px 14px rgba(17,17,17,.16)' : 'none',
              cursor: 'pointer', fontFamily: 'inherit', fontSize: '14px', color: 'var(--ink)',
            }}>
              {uploadingAt === i ? 'Uploading...' : s ? '' : `+ Card ${i + 1}`}
            </button>
            {s && (
              <input value={s.title} maxLength={60} placeholder="Title (optional)"
                onChange={(e) => setSlots((prev) => { const n = [...prev]; n[i] = { ...s, title: e.target.value }; return n })}
                style={{ ...fieldInput, fontSize: '14px', borderBottom: '1.5px dashed var(--outline)', marginTop: '6px' }} />
            )}
          </div>
        ))}
      </div>
      {notice && <p style={{ fontSize: '14px', margin: '12px 0 0' }}>{notice}</p>}

      <label style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', marginTop: '28px', fontSize: '15px', lineHeight: 1.5, cursor: 'pointer' }}>
        <input type="checkbox" checked={rights} onChange={(e) => setRights(e.target.checked)} style={{ width: '20px', height: '20px', marginTop: '2px', accentColor: '#111111', flex: 'none' }} />
        <span>I made this work myself, it isn't AI-generated, and QuteNote may print it on cards.</span>
      </label>

      {error && <p role="alert" style={{ color: '#B3261E', fontSize: '14px', margin: '16px 0 0' }}>{error}</p>}

      <div style={{ display: 'flex', justifyContent: 'center', marginTop: '28px' }}>
        <button type="button" onClick={submit} disabled={busy || uploadingAt !== null} style={{ border: 0, padding: 0, background: 'transparent', cursor: 'pointer', filter: pillShadow, fontFamily: 'inherit' }}>
          <span style={blackPill}>{busy ? 'Sending...' : 'Send my cards'}</span>
        </button>
      </div>
    </section>
  )
}

function ThankYou() {
  return (
    <section style={{ marginTop: '48px', textAlign: 'center' }}>
      <img src="/tn/postmark-black.png" alt="" style={{ width: '220px', maxWidth: '70%', height: 'auto' }} />
      <h2 style={{ ...h2, fontSize: '28px', marginTop: '18px' }}>Thank you. We got your cards.</h2>
      <p style={{ fontSize: '16px', lineHeight: 1.55, margin: '8px auto 0', maxWidth: '420px' }}>
        We look at every card by hand. Once yours are approved, they'll show up in the Artist gallery and in the app.
      </p>
      <p style={{ marginTop: '24px' }}><a href="/" style={{ color: 'var(--ink)' }}>Back to QuteNote</a></p>
    </section>
  )
}

function Note({ title, body, extra }: { title: string; body: string; extra?: React.ReactNode }) {
  return (
    <section style={{ marginTop: '40px' }}>
      <div className="tn-flat" style={{ padding: '14px 16px', boxShadow: '5px 5px 0 #111111', fontSize: '15px', lineHeight: 1.5 }}>
        <b>{title}</b> {body}
      </div>
      {extra}
    </section>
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
