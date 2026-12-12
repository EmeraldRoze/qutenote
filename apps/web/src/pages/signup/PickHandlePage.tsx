import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../lib/api'
import { useAuth } from '../../context/AuthContext'
import { setSetupNext, getArtistReturn, clearSetupNext } from '../../lib/postAuthRoute'
import { RING, ring } from '../../lib/ring'

// Pick your handle — Black and White, Dec 2 evening (bwpkg2 handle.html).
// Shown only after Apple or Google just created a NEW account (they don't
// give us a username). Pre-fills the auto-generated handle, checks
// availability live (a baby blue tape chip says AVAILABLE, or TAKEN), and
// offers free alternatives as white pills with a dashed black outline.
// The animated hands hold the wax-sealed envelope over the header, and
// CONTINUE is the black 9-slice button at the bottom.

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
const chipBtn: React.CSSProperties = {
  border: 0, padding: 0, background: 'transparent', cursor: 'pointer', fontFamily: 'inherit',
  display: 'flex', filter: 'drop-shadow(0 2px 2px rgba(17,17,17,.25))',
}
// Pill button: the photo finish is a border-image 9-slice on the span; the
// wrapper button stays semantic for the global touch-feel.
const pillBtn: React.CSSProperties = {
  border: 0, padding: 0, background: 'transparent', display: 'flex', minHeight: '44px',
  cursor: 'pointer', fontFamily: 'inherit', alignSelf: 'center',
  filter: 'drop-shadow(0 2px 2px rgba(17,17,17,.28)) drop-shadow(0 6px 8px rgba(17,17,17,.14))',
}
const pillBlack: React.CSSProperties = {
  height: '56px', padding: '0 6px', fontSize: '15px', flexShrink: 0,
  borderStyle: 'solid', borderColor: 'transparent',
  borderWidth: '0 28px',
  borderImage: 'url(/tn/button-black.png) 0 160 fill / 0 28px stretch',
  color: '#F5F0E3', textShadow: '0 1px 1px rgba(0,0,0,.7)',
  textTransform: 'uppercase', letterSpacing: '.12em',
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
      // came from the website's artist registration: straight back there
      const artist = getArtistReturn()
      if (artist) { clearSetupNext(); navigate(artist, { replace: true }); return }
      setSetupNext('/signup/address')
      navigate('/signup/address')
    } catch (err: any) {
      setError(err.response?.data?.error ?? 'Something went wrong. Try again.')
      setSaving(false)
    }
  }

  const invalid = !/^[a-z0-9_]{2,20}$/.test(handle)

  return (
    <div style={{ height: '100svh', overflow: 'hidden', display: 'flex', flexDirection: 'column', fontFamily: 'var(--font-body)', color: 'var(--ink)' }}>
      <div style={{ ...col, position: 'relative', flex: 1, display: 'flex', flexDirection: 'column', paddingBottom: '34px' }}>
        <header style={{
          height: '108px', boxSizing: 'border-box', paddingTop: HEADER_PAD, flex: 'none',
          display: 'grid', gridTemplateColumns: '44px 1fr 44px', alignItems: 'center', gap: '12px',
        }}>
          <button onClick={() => navigate(-1)} aria-label="Back" style={backBtn}>
            <img src="/tn/back-caret.png" alt="" style={backCaret} />
          </button>
          <div />
          <div />
        </header>
        {/* the animated hands holding the wax-sealed envelope: centered,
            level with the back button (Dec 2 handle.html) */}
        {/* no filter on the animated img itself — WKWebView rasterizes a
            filtered floating img as an opaque white box */}
        <img
          src="/tn/hands-heart-animated.png" alt="" aria-hidden="true"
          style={{
            position: 'absolute', zIndex: 5, left: '50%', top: `calc(${HEADER_PAD} + 18px)`,
            transform: 'translate(-50%, -50%)', width: '168px', height: '104px', objectFit: 'contain',
            pointerEvents: 'none',
          }}
        />

        <div style={{ position: 'relative', marginTop: '38px' }}>
          <div style={{
            position: 'relative', flex: 'none', margin: '0 -24px',
            filter: 'drop-shadow(0 6px 12px rgba(17,17,17,.10))',
          }}>
            <div className="tn-sheet tn-c" style={{ position: 'relative', padding: '20px 40px 22px' }}>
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
                  <span style={{ color: '#111111', fontWeight: 700 }}>@</span>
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
                      <span className="tn-tape" style={{ height: '26px', padding: '0 12px', backgroundColor: 'rgba(186,218,255,.95)', fontSize: '11px' }}>
                        <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#111111" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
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
                        {/* December 8 (handle.html): the suggestions are gold
                            ring buttons, 44px tall, 13px text, 20px padding. */}
                        <span className={RING} style={{ ...ring(44, 13, 20), letterSpacing: '.1em' }}>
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
              ...pillBtn,
              cursor: saving ? 'not-allowed' : 'pointer',
              opacity: saving ? 0.7 : status === 'taken' || invalid ? 0.5 : 1,
            }}
          >
            <span className="tn-pill" style={pillBlack}>
              {saving ? 'SAVING…' : 'CONTINUE'}
            </span>
          </button>
        </div>
      </div>
    </div>
  )
}
