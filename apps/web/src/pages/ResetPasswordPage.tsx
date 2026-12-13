import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../lib/api'

// Set a new password — no screen of its own in the Torn Paper package, so it
// wears forgot.html's Dec 1 look: yellow glass caret with the mailbox level
// with it, one full-bleed torn sheet (real paper photo) with the dashed
// fields, the neon yellow pill centered at the bottom.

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
// Pill button: the photo finish is a border-image 9-slice on the span; the
// wrapper stays semantic for the global touch-feel.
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
const h1Style: React.CSSProperties = {
  margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300,
  fontSize: '28px', lineHeight: 1.2, letterSpacing: '-0.01em',
}

function Shell({ children, bottom }: { children: React.ReactNode; bottom?: React.ReactNode }) {
  const navigate = useNavigate()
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
        <div style={{ position: 'relative', marginTop: '38px' }}>
          <div style={{
            position: 'relative', flex: 'none', margin: '0 -24px',
            filter: 'drop-shadow(0 6px 12px rgba(17,17,17,.10))',
          }}>
            <div className="tn-sheet tn-b" style={{ position: 'relative', padding: '20px 40px 22px' }}>
              {children}
            </div>
          </div>
        </div>
        {bottom}
      </div>
    </div>
  )
}

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') ?? ''
  // asked from the artist page (Dec 13): LOG IN goes back there, not to the app login
  const loginTo = searchParams.get('from') === 'artist' ? '/artists/join?login=1' : '/login'
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    if (password !== confirm) {
      setError("Passwords don't match.")
      return
    }

    setLoading(true)
    try {
      await api.post('/auth/reset-password', { token, password })
      setDone(true)
    } catch (err: any) {
      setError(err.response?.data?.error ?? 'Something went wrong. Try again.')
    } finally {
      setLoading(false)
    }
  }

  if (!token) {
    return (
      <Shell>
        <h1 style={h1Style}>Invalid reset link</h1>
        <p style={{ margin: 0, fontSize: '15px', lineHeight: 1.5, marginTop: '8px' }}>
          This link is missing or broken. Try requesting a new one.
        </p>
        <Link to="/forgot-password" style={{
          display: 'flex', alignItems: 'center', minHeight: '44px',
          fontSize: '14px', fontWeight: 700, color: 'var(--ink)',
        }}>
          Request a new reset link
        </Link>
      </Shell>
    )
  }

  if (done) {
    return (
      <Shell
        bottom={
          <div style={{ marginTop: 'auto', paddingTop: '18px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <Link to={loginTo} style={{ ...pillBtn, textDecoration: 'none', color: 'var(--ink)' }}>
              <span className="tn-pill" style={pillNeonYellow}>LOG IN</span>
            </Link>
          </div>
        }
      >
        <h1 style={h1Style}>
          Password <span className="tn-scrap" style={{ backgroundColor: '#EEFC4E' }}>updated</span>!
        </h1>
        <p style={{ margin: 0, fontSize: '15px', lineHeight: 1.5, marginTop: '8px' }}>
          You're all set. Log in with your new password.
        </p>
      </Shell>
    )
  }

  return (
    <Shell
      bottom={
        <div style={{ marginTop: 'auto', paddingTop: '18px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <button type="submit" form="reset-form" disabled={loading} style={{ ...pillBtn, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1 }}>
            <span className="tn-pill" style={pillNeonYellow}>
              {loading ? 'UPDATING…' : 'UPDATE PASSWORD'}
            </span>
          </button>
        </div>
      }
    >
      <h1 style={h1Style}>
        Set a new <span className="tn-scrap" style={{ backgroundColor: '#EEFC4E' }}>password</span>
      </h1>
      <p style={{ margin: 0, fontSize: '15px', lineHeight: 1.5, marginTop: '8px' }}>
        Choose something you'll remember (at least 8 characters).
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

      <form id="reset-form" onSubmit={handleSubmit}>
        <label style={{
          display: 'flex', flexDirection: 'column', gap: '3px', padding: '11px 0',
          borderBottom: '1.5px dashed #111111',
        }}>
          <span style={fieldTag}>New password</span>
          <input
            type="password" autoComplete="new-password" required minLength={8} style={fieldInput}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        <label style={{ display: 'flex', flexDirection: 'column', gap: '3px', padding: '11px 0' }}>
          <span style={fieldTag}>Confirm password</span>
          <input
            type="password" autoComplete="new-password" required minLength={8} style={fieldInput}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </label>
      </form>
    </Shell>
  )
}
