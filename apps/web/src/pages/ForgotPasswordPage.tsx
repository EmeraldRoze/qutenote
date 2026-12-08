import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../lib/api'

// Forgot password — Torn Paper v2 (Dec 1 2026, screens/forgot.html).
// Yellow glass caret with the mailbox level with it, one full-bleed torn
// sheet (real paper photo) asking for the email, the SEND RESET LINK neon
// yellow pill centered at the bottom (only as wide as its text). The sent
// state swaps the sheet copy for "Check your email".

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
// Pill button: the photo finish is a border-image 9-slice on the span; the
// wrapper button stays semantic for the global touch-feel.
const pillBtn: React.CSSProperties = {
  border: 0, padding: 0, background: 'transparent', display: 'flex', minHeight: '44px',
  cursor: 'pointer', fontFamily: 'inherit', justifyContent: 'center',
  filter: 'drop-shadow(0 2px 2px rgba(17,17,17,.28)) drop-shadow(0 6px 8px rgba(17,17,17,.14))',
}
// December 8: one button style at the bottom of a screen, the BLACK
// keyboard button. The neon pill is retired.
const pillNeonYellow: React.CSSProperties = {
  height: '56px', padding: '0 6px', fontSize: '15px', flexShrink: 0,
  borderStyle: 'solid', borderColor: 'transparent',
  borderWidth: '0 28px',
  borderImage: 'url(/tn/button-black.png) 0 160 fill / 0 28px stretch',
  color: '#F5F0E3', textShadow: '0 1px 1px rgba(0,0,0,.7)',
  textTransform: 'uppercase', letterSpacing: '.12em',
}

export default function ForgotPasswordPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await api.post('/auth/forgot-password', { email })
      setSent(true)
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
          <button onClick={() => navigate('/login')} aria-label="Back" style={backBtn}>
            <img src="/tn/back-caret.png" alt="" style={backCaret} />
          </button>
          <div />
          <div />
        </header>
        {/* the mailbox: centered, level with the back button */}
        <img
          className="tn-obj" src="/tn/mailbox-2.png" alt="" aria-hidden="true"
          style={{
            position: 'absolute', zIndex: 5, left: '50%', top: `calc(${HEADER_PAD} + 27px)`,
            transform: 'translate(-50%, -50%)', width: '100px', height: 'auto',
          }}
        />

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
          <div style={{ position: 'relative', marginTop: '38px' }}>
            <div style={{
              position: 'relative', flex: 'none', margin: '0 -24px',
              filter: 'drop-shadow(0 6px 12px rgba(17,17,17,.10))',
            }}>
              <div className="tn-sheet tn-b" style={{ position: 'relative', padding: '20px 40px 22px' }}>
                {sent ? (
                  <>
                    <h1 style={{
                      margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300,
                      fontSize: '28px', lineHeight: 1.2, letterSpacing: '-0.01em',
                    }}>
                      Check your <span className="tn-scrap" style={{ backgroundColor: '#EEFC4E' }}>email</span>
                    </h1>
                    <p style={{ margin: 0, fontSize: '15px', lineHeight: 1.5, marginTop: '8px' }}>
                      If that email is in our system, we sent you a link to reset your password. It expires in 1 hour.
                    </p>
                  </>
                ) : (
                  <>
                    <h1 style={{
                      margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300,
                      fontSize: '28px', lineHeight: 1.2, letterSpacing: '-0.01em',
                    }}>
                      Forgot your <span className="tn-scrap" style={{ backgroundColor: '#EEFC4E' }}>password</span>?
                    </h1>
                    <p style={{ margin: 0, fontSize: '15px', lineHeight: 1.5, marginTop: '8px' }}>
                      No stress. It happens to the best QTs.
                    </p>
                    <div style={{ height: '6px', flex: 'none' }} />
                    <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.5 }}>
                      Enter your email and we&rsquo;ll send you a link to reset it.
                    </p>
                    <div style={{ height: '6px', flex: 'none' }} />

                    {error && (
                      <div style={{
                        margin: '8px 0 0', padding: '10px 12px', background: 'var(--error-pale)',
                        border: '1.5px solid var(--error)', color: 'var(--error)', fontSize: '14px', lineHeight: 1.4,
                      }}>
                        {error}
                      </div>
                    )}

                    <label style={{ display: 'flex', flexDirection: 'column', gap: '3px', padding: '11px 0' }}>
                      <span style={fieldTag}>Email</span>
                      <input
                        type="email" placeholder="you@email.com" autoComplete="email" required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        style={{
                          border: 0, outline: 'none', background: 'transparent', padding: '2px 0',
                          fontFamily: 'inherit', fontSize: '17px', color: 'var(--ink)',
                        }}
                      />
                    </label>
                  </>
                )}
              </div>
            </div>
          </div>

          <div style={{ marginTop: 'auto', paddingTop: '18px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {!sent && (
              <button type="submit" disabled={loading} style={{ ...pillBtn, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1 }}>
                <span className="tn-pill" style={pillNeonYellow}>
                  {loading ? 'SENDING…' : 'SEND RESET LINK'}
                </span>
              </button>
            )}
            <Link to="/login" style={{
              alignSelf: 'center', minHeight: '44px', display: 'flex', alignItems: 'center',
              fontSize: '14px', fontWeight: 700, color: 'var(--ink)', textDecoration: 'none',
            }}>
              Back to login
            </Link>
          </div>
        </form>
      </div>
    </div>
  )
}
