import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import QIcon from '../components/QIcon'

// Forgot password — Torn Paper redesign (Nov 30 2026, screens/forgot.html).
// Back button with the mailbox level with it, one torn sheet asking for the
// email, a full-width SEND RESET LINK tape at the bottom. The sent state
// swaps the sheet copy for "Check your email".

const HEADER_PAD = 'max(calc(54px - env(safe-area-inset-top)), 0px)'

const col: React.CSSProperties = {
  width: '100%', maxWidth: '480px', margin: '0 auto', padding: '0 16px', boxSizing: 'border-box',
}
const backBtn: React.CSSProperties = {
  flex: 'none', width: '44px', height: '44px', borderRadius: '50%', background: '#F7F0E3',
  border: 'none', cursor: 'pointer', color: 'var(--ink)',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  boxShadow: '0 1px 2px rgba(74,36,36,.3), 0 6px 12px rgba(74,36,36,.18)',
}
const fieldTag: React.CSSProperties = {
  fontSize: '11px', fontWeight: 700, letterSpacing: '.14em', textTransform: 'uppercase',
}
const tapeBtn: React.CSSProperties = {
  border: 0, padding: 0, background: 'transparent', display: 'flex', minHeight: '44px',
  cursor: 'pointer', fontFamily: 'inherit', width: '100%',
  filter: 'drop-shadow(0 2px 2px rgba(74,36,36,.28)) drop-shadow(0 6px 8px rgba(74,36,36,.14))',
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
            <QIcon name="chevron-left" size={18} />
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
              position: 'relative', flex: 'none',
              filter: 'drop-shadow(0 1px 1px rgba(74,36,36,.22)) drop-shadow(0 9px 14px rgba(74,36,36,.22))',
            }}>
              <div aria-hidden="true" className="tn-u tn-ub" style={{ position: 'absolute', inset: '-2px' }} />
              <div className="tn-sheet tn-b" style={{ position: 'relative', padding: '20px 20px 22px' }}>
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
              <button type="submit" disabled={loading} style={{ ...tapeBtn, cursor: loading ? 'not-allowed' : 'pointer' }}>
                <span className="tn-tape" style={{
                  height: '56px', padding: '0 18px', fontSize: '15px', flex: 1,
                  backgroundColor: loading ? 'rgba(251,247,239,.95)' : 'rgba(238,252,78,.93)',
                }}>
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
