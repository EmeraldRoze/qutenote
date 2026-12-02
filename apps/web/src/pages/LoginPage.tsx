import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { trackDismissed } from '../lib/analytics'
import { postSocialAuthRoute, setSetupNext, clearSetupNext } from '../lib/postAuthRoute'
import { useAuth } from '../context/AuthContext'
import { isNativeApp } from '../lib/native'
import { appleSignIn, openGoogleSignIn } from '../lib/nativeAuth'

// Log in — Torn Paper v2 (Dec 1 2026, screens/login.html). Yellow glass
// caret and small logo up top with the heart level with them, one full-bleed
// torn sheet (real paper photo) with Apple/Google first and the dashed email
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
  width: '12px', height: '17.4px', display: 'block',
  filter: 'drop-shadow(0 1px 1px rgba(17,17,17,.22))',
}
const fieldTag: React.CSSProperties = {
  fontSize: '11px', fontWeight: 700, letterSpacing: '.14em', textTransform: 'uppercase',
}
const fieldInput: React.CSSProperties = {
  flex: 1, minWidth: 0, width: '100%', border: 0, outline: 'none', background: 'transparent',
  padding: '2px 0', fontFamily: 'inherit', fontSize: '17px', color: 'var(--ink)',
}
const roundBtn: React.CSSProperties = {
  width: '60px', height: '60px', borderRadius: '50%', border: 'none',
  background: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
  boxShadow: '0 1px 2px rgba(17,17,17,.25), 0 6px 12px rgba(17,17,17,.15)',
}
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
  borderWidth: '0 23px 0 28px',
  borderImage: 'url(/tn/button-glass-lilac.png) 0 69 0 84 fill / 0 23px 0 28px stretch',
}
const pillIridescentBlue: React.CSSProperties = {
  ...pillBase,
  borderWidth: '0 24px 0 32px',
  borderImage: 'url(/tn/button-iridescent-blue.png) 0 74 0 96 fill / 0 24px 0 32px stretch',
}

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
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
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', fontFamily: 'var(--font-body)', color: 'var(--ink)' }}>
      <div style={{ ...col, position: 'relative', flex: 1, display: 'flex', flexDirection: 'column', paddingBottom: '34px' }}>
        <header style={{
          height: '108px', boxSizing: 'border-box', paddingTop: HEADER_PAD, flex: 'none',
          display: 'grid', gridTemplateColumns: '44px 1fr 44px', alignItems: 'center', gap: '12px',
        }}>
          <button onClick={() => navigate('/welcome')} aria-label="Back" style={backBtn}>
            <img src="/tn/back-caret-yellow.png" alt="" style={backCaret} />
          </button>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <img src="/tn/logo-qutenote.png" alt="QuteNote" style={{ height: '24px', width: 'auto' }} />
          </div>
          <div />
        </header>
        {/* the heart: on the blue background in the upper right corner, its
            middle on the SAME horizontal line as the logo's middle (Emerald,
            Dec 1). The header centers its content in the space left under
            HEADER_PAD, so that midline is HEADER_PAD/2 + 54px — a fixed top
            lands differently per phone because the safe area changes the
            logo's position. Its shadow is BAKED INTO the png — a CSS
            drop-shadow rasterized as an opaque white box on her iPhone
            (WKWebView filter glitch). 36px shadow pad: 74px wide = 64px heart. */}
        <img
          src="/tn/heart-1-shadow.png" alt="" aria-hidden="true"
          style={{
            position: 'absolute', zIndex: 5, right: '18px',
            top: `calc((${HEADER_PAD}) / 2 + 54px)`,
            transform: 'translateY(-50%)', width: '74px', height: 'auto',
          }}
        />

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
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
                  Your people are waiting on your mail.
                </p>
                <div style={{ height: '16px', flex: 'none' }} />

                <div style={{ display: 'flex', justifyContent: 'center', gap: '18px' }}>
                  {isNativeApp && (
                    <button
                      type="button"
                      aria-label="Log in with Apple"
                      onClick={async () => {
                        setError('')
                        try {
                          const data = await appleSignIn()
                          const isNew = (data as any).isNew === true
                          if (isNew) setSetupNext('/signup/handle')
                          login(data.token, data.user)
                          const dest = await postSocialAuthRoute(isNew, data.user)
                          if (dest === '/home') clearSetupNext(); else setSetupNext(dest)
                          navigate(dest, isNew ? { state: { provider: 'Apple' } } : undefined)
                        } catch (err: any) {
                          const code = String(err?.code ?? '')
                          const message = String(err?.message ?? '')
                          const canceled = code === '1001' || /cancel/i.test(message)
                          // Backing out of the Apple sheet was a silent no-op, so it left no
                          // trace at all. Seven dismissals and no account IS the finding.
                          if (canceled) { trackDismissed('backed out of the Apple sign-in sheet'); return }
                          setError(err?.response?.data?.error ?? `Apple sign-in didn't go through (${message || 'unknown error'}). Try again.`)
                        }
                      }}
                      style={{ ...roundBtn, color: 'var(--ink)', paddingBottom: '3px' }}
                    >
                      <svg width="22" height="26" viewBox="0 0 170 200" fill="currentColor"><path d="M150.4 69.2c-1.1.8-20.3 11.6-20.3 35.6 0 27.8 24.4 37.6 25.1 37.8-.1.6-3.9 13.4-12.9 26.5-8 11.5-16.4 23-29.1 23s-16-7.4-30.7-7.4c-14.3 0-19.4 7.6-31 7.6s-19.7-10.7-29-23.8C11.8 153.1 3 129.3 3 106.7c0-36.2 23.5-55.4 46.7-55.4 12.3 0 22.6 8.1 30.3 8.1 7.4 0 18.9-8.6 32.9-8.6 5.3 0 24.5.5 37.5 18.4zM106.3 35.5c5.8-6.9 9.9-16.5 9.9-26.1 0-1.3-.1-2.7-.4-3.8-9.4.4-20.7 6.3-27.4 14.1-5.3 6-10.3 15.6-10.3 25.3 0 1.5.2 2.9.3 3.4.6.1 1.6.2 2.6.2 8.5 0 19.1-5.7 25.3-13.1z" /></svg>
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
                    style={roundBtn}
                  >
                    <svg width="24" height="24" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.2C12.4 13.6 17.7 9.5 24 9.5z" /><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.8c4.3-4 6.9-9.9 6.9-17.2z" /><path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.2C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.8l7.9-6.2z" /><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.8c-2.1 1.4-4.8 2.3-8.5 2.3-6.3 0-11.6-4.1-13.5-9.9l-7.9 6.2C6.6 42.6 14.6 48 24 48z" /></svg>
                  </a>
                </div>

                <div style={{ margin: '16px 0 4px', display: 'flex', alignItems: 'center', gap: '12px', fontSize: '13px' }}>
                  <span style={{ flex: 1, borderTop: '1.5px dashed #111111' }} />
                  or use your email
                  <span style={{ flex: 1, borderTop: '1.5px dashed #111111' }} />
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
                  display: 'flex', flexDirection: 'column', gap: '3px', padding: '11px 0',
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
                  display: 'flex', flexDirection: 'column', gap: '3px', padding: '11px 0',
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
          <div style={{ marginTop: 'auto', paddingTop: '18px', display: 'flex', gap: '14px', justifyContent: 'center' }}>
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
