import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { trackDismissed } from '../lib/analytics'
import { postSocialAuthRoute, setSetupNext, clearSetupNext } from '../lib/postAuthRoute'
import { useAuth } from '../context/AuthContext'
import DebossLogo from '../components/DebossLogo'
import { useSteadyKeyboard } from '../lib/useSteadyKeyboard'
import { isNativeApp } from '../lib/native'
import { appleSignIn, openGoogleSignIn } from '../lib/nativeAuth'
import { appleWebSignIn } from '../lib/appleWeb'

// Log in — Torn Paper v2 (Dec 1 2026, screens/login.html). Yellow glass
// caret and small logo up top with the heart level with them, one full-bleed
// torn sheet (real paper photo) with the Apple/Google cream wax seals first
// (B/W era, Dec 2026) and the dashed email
// form below, SIGN UP and LOG IN as glass/iridescent pills side by side at
// the bottom.
// Log in only signs into an existing account; it never creates one — but if
// Apple/Google end up creating a brand-new account, we still route them to
// pick their handle.

const HEADER_PAD = 'max(calc(54px - env(safe-area-inset-top)), 0px)'

const col: React.CSSProperties = {
  width: '100%', maxWidth: '480px', margin: '0 auto', padding: '0 16px', boxSizing: 'border-box',
}
// Back button is the small yellow glass caret — no circle
const backBtn: React.CSSProperties = {
  flex: 'none', width: '44px', height: '44px', marginLeft: '-10px',
  border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--ink)',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
}
const backCaret: React.CSSProperties = {
  width: '16px', height: '23px', display: 'block',
  filter: 'drop-shadow(0 1px 1px rgba(17,17,17,.22))',
}
const fieldTag: React.CSSProperties = {
  fontSize: '11px', fontWeight: 700, letterSpacing: '.14em', textTransform: 'uppercase',
}
const fieldInput: React.CSSProperties = {
  flex: 1, minWidth: 0, width: '100%', border: 0, outline: 'none', background: 'transparent',
  padding: '2px 0', fontFamily: 'inherit', fontSize: '17px', color: 'var(--ink)',
}
// Apple/Google are cream wax seals now (B/W era, screens/login.html). The
// drop-shadow lives on the WRAPPER, never on the <img> itself (WKWebView
// rasterizes a filtered floating img as an opaque white box).
const sealBtn: React.CSSProperties = {
  width: '72px', height: '72px', border: 0, padding: 0, background: 'transparent', cursor: 'pointer',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  filter: 'drop-shadow(0 2px 3px rgba(17,17,17,.25))',
}
const sealImg: React.CSSProperties = { width: '72px', height: 'auto', display: 'block' }
// Pill buttons: the photo finish is a border-image 9-slice on the span; the
// wrapper button stays semantic for the global touch-feel.
const pillBtn: React.CSSProperties = {
  border: 0, padding: 0, background: 'transparent', display: 'flex', minHeight: '44px',
  cursor: 'pointer', fontFamily: 'inherit', alignSelf: 'center',
  filter: 'drop-shadow(0 2px 2px rgba(17,17,17,.28)) drop-shadow(0 6px 8px rgba(17,17,17,.14))',
}
const pillBase: React.CSSProperties = {
  height: '54px', padding: '0 10px', fontSize: '15px', flexShrink: 0,
  borderStyle: 'solid', borderColor: 'transparent',
  textTransform: 'uppercase', letterSpacing: '.12em',
}
const pillGlassLilac: React.CSSProperties = {
  ...pillBase,
  borderWidth: '0 27px',
  borderImage: 'url(/tn/button-white.png) 0 130 fill / 0 27px stretch',
  color: '#111111', textShadow: '0 1px 0 rgba(255,255,255,.6)',
}
const pillIridescentBlue: React.CSSProperties = {
  ...pillBase,
  borderWidth: '0 27px',
  borderImage: 'url(/tn/button-black.png) 0 160 fill / 0 27px stretch',
  color: '#F5F0E3', textShadow: '0 1px 1px rgba(0,0,0,.7)',
}

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const keyboard = useSteadyKeyboard()
  const [form, setForm] = useState({ identifier: '', password: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await api.post('/auth/login', form)
      login(res.data.data.token, res.data.data.user)
      navigate('/home')
    } catch (err: any) {
      setError(err.response?.data?.error ?? 'Something went wrong. Try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ height: 'calc(100vh - env(safe-area-inset-top) - env(safe-area-inset-bottom))', boxSizing: 'border-box', overflow: 'hidden', display: 'flex', flexDirection: 'column', fontFamily: 'var(--font-body)', color: 'var(--ink)' }}>
      <div style={{ ...col, position: 'relative', flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', paddingBottom: '34px' }}>
        {/* the logo sits EXACTLY where Welcome's does — same 164px, same
            top (HEADER_PAD + 6) — so the mark never jumps between screens
            (Emerald, Dec 3). The caret centers on the logo's midline. */}
        <header style={{ height: `calc(${HEADER_PAD} + 76px)`, boxSizing: 'border-box', paddingTop: `calc(${HEADER_PAD} + 26px)`, flex: 'none', position: 'relative' }}>
          <button onClick={() => navigate('/welcome')} aria-label="Back" style={{ ...backBtn, position: 'absolute', left: '-10px', top: `calc(${HEADER_PAD} + 21.5px)` }}>
            <img src="/tn/back-caret.png" alt="" style={backCaret} />
          </button>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <DebossLogo width={164} />
          </div>
        </header>
        {/* the heart: on the blue background in the upper right corner, its
            middle on the SAME horizontal line as the logo's middle (Emerald,
            Dec 1). The header centers its content in the space left under
            HEADER_PAD, so that midline is HEADER_PAD/2 + 54px — a fixed top
            lands differently per phone because the safe area changes the
            logo's position. Its shadow is BAKED INTO the png — a CSS
            drop-shadow rasterized as an opaque white box on her iPhone
            (WKWebView filter glitch). 36px shadow pad: 74px wide = 64px heart. */}
        {/* HER golden glass hand waves hello (Emerald, Dec 3): the chrome
            wave-lines hold still while the hand itself rocks at the wrist.
            Two registered layers from the same art; no CSS filters on
            floating imgs (WKWebView white-box). */}
        <span aria-hidden="true" style={{
          position: 'absolute', zIndex: 5, right: '10px',
          top: `calc(${HEADER_PAD} + 43.5px)`,
          transform: 'translateY(-50%)', width: '94px', height: '94px', display: 'block',
        }}>
          {/* lines wave WITH the hand (Emerald, Dec 3) — one piece, rocking */}
          <img className="qn-wave" src="/tn/hand-gold-full.png" alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain' }} />
        </span>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
          {/* the middle flexes (and quietly scrolls if a tiny screen ever
              needs it) so the buttons below are ALWAYS pinned on screen —
              Welcome's skeleton, now the rule for all three (Dec 3) */}
          <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', WebkitOverflowScrolling: 'touch', margin: '0 -24px', padding: `0 24px ${8 + keyboard}px` }}>

          <div style={{ position: 'relative', marginTop: '18px' }}>
            <div style={{
              position: 'relative', flex: 'none', margin: '0 -24px',
              filter: 'drop-shadow(0 6px 12px rgba(17,17,17,.10))',
            }}>
              <div className="tn-sheet tn-c" style={{ position: 'relative', padding: '20px 40px 22px' }}>
                <h1 style={{
                  margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300,
                  fontSize: '28px', lineHeight: 1.2, letterSpacing: '-0.01em', maxWidth: '325px',
                }}>
                  {/* the period is glued to the scrap so it can never wrap
                      onto a line of its own */}
                  Welcome back, <span style={{ whiteSpace: 'nowrap' }}><span className="tn-scrap" style={{ backgroundColor: '#EEFC4E' }}>QT</span>.</span>
                </h1>
                <div style={{ height: '10px', flex: 'none' }} />
                <p style={{ margin: 0, fontSize: '15px', lineHeight: 1.5 }}>
                  Let's get sendy.
                </p>
                <div style={{ height: '16px', flex: 'none' }} />

                <div style={{ display: 'flex', justifyContent: 'center', gap: '18px' }}>
                  {/* Apple on the website too (her Dec 13 note: the website login only showed Google) */ (
                    <button
                      type="button"
                      aria-label="Log in with Apple"
                      onClick={async () => {
                        setError('')
                        try {
                          const data = isNativeApp ? await appleSignIn() : await appleWebSignIn()
                          const isNew = (data as any).isNew === true
                          if (isNew) setSetupNext('/signup/handle')
                          login(data.token, data.user)
                          const dest = await postSocialAuthRoute(isNew, data.user)
                          if (dest === '/home') clearSetupNext(); else setSetupNext(dest)
                          navigate(dest, isNew ? { state: { provider: 'Apple' } } : undefined)
                        } catch (err: any) {
                          const code = String(err?.code ?? '')
                          const message = String(err?.message ?? '')
                          const canceled = code === '1001' || /cancel|popup_closed|user_cancelled/i.test(message + ' ' + String(err?.error ?? ''))
                          // Backing out of the Apple sheet was a silent no-op, so it left no
                          // trace at all. Seven dismissals and no account IS the finding.
                          if (canceled) { trackDismissed('backed out of the Apple sign-in sheet'); return }
                          setError(err?.response?.data?.error ?? `Apple sign-in didn't go through (${message || 'unknown error'}). Try again.`)
                        }
                      }}
                      style={sealBtn}
                    >
                      <img src="/tn/seal-apple.png" alt="" style={sealImg} />
                    </button>
                  )}
                  <a
                    href="/api/auth/google"
                    aria-label="Log in with Google"
                    onClick={isNativeApp ? (e) => {
                      e.preventDefault()
                      setError('')
                      openGoogleSignIn().catch((err: any) => {
                        setError(`Google sign-in didn't open (${err?.message ?? 'unknown error'}). Try again.`)
                      })
                    } : undefined}
                    style={sealBtn}
                  >
                    <img src="/tn/seal-google.png" alt="" style={sealImg} />
                  </a>
                </div>

                <div style={{ margin: '16px 0 4px', display: 'flex', alignItems: 'center', gap: '12px', fontSize: '13px' }}>
                  <span style={{ flex: 1, borderTop: '1.5px solid #111111' }} />
                  or use your email
                  <span style={{ flex: 1, borderTop: '1.5px solid #111111' }} />
                </div>

                {error && (
                  <div style={{
                    margin: '8px 0 0', padding: '10px 12px', background: 'var(--error-pale)',
                    border: '1.5px solid var(--error)', color: 'var(--error)', fontSize: '14px', lineHeight: 1.4,
                  }}>
                    {error}
                  </div>
                )}

                <label style={{
                  display: 'flex', flexDirection: 'column', gap: '4px', padding: '18px 0 6px',
                  borderBottom: '1.5px dashed #111111',
                }}>
                  <span style={fieldTag}>Email or username</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '2px', fontSize: '17px' }}>
                    <input
                      type="text" placeholder="you@email.com" autoComplete="username" required style={fieldInput}
                      autoCapitalize="none" autoCorrect="off" spellCheck={false} inputMode="email"
                      value={form.identifier}
                      onChange={(e) => setForm({ ...form, identifier: e.target.value })}
                    />
                  </span>
                </label>
                <label style={{
                  display: 'flex', flexDirection: 'column', gap: '4px', padding: '18px 0 6px',
                  borderBottom: '1.5px dashed #111111',
                }}>
                  <span style={fieldTag}>Password</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '2px', fontSize: '17px' }}>
                    <input
                      type={showPassword ? 'text' : 'password'} placeholder="Your password" autoComplete="current-password" required
                      style={fieldInput}
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                    />
                    <button type="button" onClick={() => setShowPassword((s) => !s)} style={{
                      minHeight: '44px', border: 0, background: 'transparent', fontFamily: 'inherit',
                      fontSize: '12px', fontWeight: 700, letterSpacing: '.12em', color: 'var(--ink)', cursor: 'pointer',
                    }}>
                      {showPassword ? 'HIDE' : 'SHOW'}
                    </button>
                  </span>
                </label>
                <Link to="/forgot-password" style={{
                  display: 'flex', justifyContent: 'flex-end', alignItems: 'center', minHeight: '44px',
                  fontSize: '14px', fontWeight: 700, color: 'var(--ink)', textDecoration: 'none',
                }}>
                  Forgot password?
                </Link>
              </div>
            </div>
          </div>

          {/* two buttons side by side, never stacked — the SIGN UP pill is how
              a logged-out tester finds their way to a new account */}
          </div>

          <div style={{ flex: 'none', marginTop: '16px', marginBottom: '28px', display: 'flex', gap: '14px', justifyContent: 'center' }}>
            <button type="button" onClick={() => navigate('/signup')} style={pillBtn}>
              <span className="tn-pill" style={pillGlassLilac}>SIGN UP</span>
            </button>
            <button type="submit" disabled={loading} style={{ ...pillBtn, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1 }}>
              <span className="tn-pill" style={pillIridescentBlue}>
                {loading ? 'LOGGING IN…' : 'LOG IN'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
