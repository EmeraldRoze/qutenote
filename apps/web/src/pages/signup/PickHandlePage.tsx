import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../lib/api'
import { useAuth } from '../../context/AuthContext'
import { setSetupNext } from '../../lib/postAuthRoute'
import QIcon from '../../components/QIcon'

// Pick your handle — Torn Paper redesign (Nov 30 2026, screens/handle.html).
// Shown only after Apple or Google just created a NEW account (they don't
// give us a username). Pre-fills the auto-generated handle, checks
// availability live (tape chip says AVAILABLE or TAKEN), and offers free
// alternatives as tappable tape chips. CONTINUE tape at the bottom.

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
const chipBtn: React.CSSProperties = {
  border: 0, padding: 0, background: 'transparent', cursor: 'pointer', fontFamily: 'inherit',
  display: 'flex', filter: 'drop-shadow(0 2px 2px rgba(74,36,36,.25))',
}
const tapeBtn: React.CSSProperties = {
  border: 0, padding: 0, background: 'transparent', display: 'flex', minHeight: '44px',
  cursor: 'pointer', fontFamily: 'inherit', alignSelf: 'center',
  filter: 'drop-shadow(0 2px 2px rgba(74,36,36,.28)) drop-shadow(0 6px 8px rgba(74,36,36,.14))',
}

export default function PickHandlePage() {
  const navigate = useNavigate()
  const { user, refreshUser } = useAuth()

  const [handle, setHandle] = useState('')
  const [status, setStatus] = useState<'idle' | 'checking' | 'available' | 'taken'>('idle')
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const seeded = useRef(false)

  // Pre-fill with the handle the server suggested from their display name
  useEffect(() => {
    if (user && !seeded.current) {
      seeded.current = true
      setHandle(user.username)
    }
  }, [user])

  // Live availability check (debounced)
  useEffect(() => {
    if (!/^[a-z0-9_]{2,20}$/.test(handle)) { setStatus('idle'); return }
    setStatus('checking')
    const t = setTimeout(async () => {
      try {
        const res = await api.get(`/users/handle-check?u=${encodeURIComponent(handle)}`)
        setStatus(res.data.data.available ? 'available' : 'taken')
        if (res.data.data.suggestions?.length) setSuggestions(res.data.data.suggestions)
      } catch {
        setStatus('idle')
      }
    }, 300)
    return () => clearTimeout(t)
  }, [handle])

  async function save() {
    setError('')
    setSaving(true)
    try {
      await api.put('/users/me', { username: handle })
      // Await it, or the next screen greets them by the OLD name — her
      // "the one that is populating here at the top" (Nov 18 feedback).
      await refreshUser()
      setSetupNext('/signup/address')
      navigate('/signup/address')
    } catch (err: any) {
      setError(err.response?.data?.error ?? 'Something went wrong. Try again.')
      setSaving(false)
    }
  }

  const invalid = !/^[a-z0-9_]{2,20}$/.test(handle)

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', fontFamily: 'var(--font-body)', color: 'var(--ink)' }}>
      <div style={{ ...col, position: 'relative', flex: 1, display: 'flex', flexDirection: 'column', paddingBottom: '34px' }}>
        <header style={{
          height: '108px', boxSizing: 'border-box', paddingTop: HEADER_PAD, flex: 'none',
          display: 'grid', gridTemplateColumns: '44px 1fr 44px', alignItems: 'center', gap: '12px',
        }}>
          <button onClick={() => navigate(-1)} aria-label="Back" style={backBtn}>
            <QIcon name="chevron-left" size={18} />
          </button>
          <div />
          <div />
        </header>
        {/* the hands holding a card: centered, level with the back button */}
        <img
          className="tn-obj" src="/tn/hands-card-4.png" alt="" aria-hidden="true"
          style={{
            position: 'absolute', zIndex: 5, left: '50%', top: `calc(${HEADER_PAD} + 18px)`,
            transform: 'translate(-50%, -50%)', width: '168px', height: '91px',
          }}
        />

        <div style={{ position: 'relative', marginTop: '38px' }}>
          <div style={{
            position: 'relative', flex: 'none',
            filter: 'drop-shadow(0 1px 1px rgba(74,36,36,.22)) drop-shadow(0 9px 14px rgba(74,36,36,.22))',
          }}>
            <div aria-hidden="true" className="tn-u tn-uc" style={{ position: 'absolute', inset: '-2px' }} />
            <div className="tn-sheet tn-c" style={{ position: 'relative', padding: '20px 20px 22px' }}>
              <h1 style={{
                margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300,
                fontSize: '28px', lineHeight: 1.2, letterSpacing: '-0.01em',
              }}>
                Pick your <span className="tn-scrap" style={{ backgroundColor: '#EEFC4E' }}>handle</span>.
              </h1>
              <div style={{ height: '10px', flex: 'none' }} />
              <p style={{ margin: 0, fontSize: '15px', lineHeight: 1.5 }}>
                Choose the name your QTs will search for.
              </p>
              <div style={{ height: '8px', flex: 'none' }} />

              {error && (
                <div style={{
                  margin: '8px 0 0', padding: '10px 12px', background: 'var(--error-pale)',
                  border: '1.5px solid var(--error)', color: 'var(--error)', fontSize: '14px', lineHeight: 1.4,
                }}>
                  {error}
                </div>
              )}

              <label style={{ display: 'flex', flexDirection: 'column', gap: '3px', padding: '11px 0' }}>
                <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '.14em', textTransform: 'uppercase' }}>Username</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '2px', fontSize: '17px' }}>
                  <span style={{ color: '#9E625F', fontWeight: 700 }}>@</span>
                  <input
                    value={handle}
                    autoComplete="username"
                    onChange={(e) => setHandle(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                    style={{
                      flex: 1, minWidth: 0, border: 0, outline: 'none', background: 'transparent',
                      padding: '2px 0', fontFamily: 'inherit', fontSize: '17px', color: 'var(--ink)',
                    }}
                  />
                  {status === 'available' && (
                    <span style={{ flex: 'none', display: 'inline-flex' }}>
                      <span className="tn-tape" style={{ height: '26px', padding: '0 12px', backgroundColor: 'rgba(238,252,78,.95)', fontSize: '11px' }}>
                        <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#4A2424" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                        &nbsp;AVAILABLE
                      </span>
                    </span>
                  )}
                  {status === 'taken' && (
                    <span style={{ flex: 'none', display: 'inline-flex' }}>
                      <span className="tn-tape" style={{
                        height: '26px', padding: '0 12px', backgroundColor: 'var(--error-pale)',
                        color: 'var(--error)', fontSize: '11px',
                      }}>
                        TAKEN
                      </span>
                    </span>
                  )}
                </span>
              </label>
              <div style={{ height: '18px', flex: 'none' }} />

              {suggestions.length > 0 && (
                <>
                  <p style={{ margin: '0 0 10px', fontSize: '11px', fontWeight: 700, letterSpacing: '.14em', textTransform: 'uppercase' }}>
                    OR TRY ONE OF THESE
                  </p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                    {suggestions.map((s) => (
                      <button key={s} type="button" onClick={() => setHandle(s)} style={chipBtn}>
                        <span className="tn-tape" style={{ height: '44px', padding: '0 18px', backgroundColor: 'rgba(251,247,239,.95)', fontSize: '13px' }}>
                          @{s}
                        </span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        <div style={{ marginTop: 'auto', paddingTop: '18px', display: 'flex', justifyContent: 'center' }}>
          <button
            onClick={save}
            disabled={saving || status === 'taken' || invalid}
            style={{
              ...tapeBtn,
              cursor: saving ? 'not-allowed' : 'pointer',
              opacity: status === 'taken' || invalid ? 0.5 : 1,
            }}
          >
            <span className="tn-tape" style={{
              height: '56px', padding: '0 26px', fontSize: '15px',
              backgroundColor: saving ? 'rgba(251,247,239,.95)' : 'rgba(238,252,78,.93)',
            }}>
              {saving ? 'SAVING…' : 'CONTINUE'}
            </span>
          </button>
        </div>
      </div>
    </div>
  )
}
