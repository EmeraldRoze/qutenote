import { useEffect, useState } from 'react'
import { trackFunnel } from '../../lib/analytics'
import { useNavigate } from 'react-router-dom'
import { api } from '../../lib/api'
import { useAuth } from '../../context/AuthContext'
import { setSetupNext } from '../../lib/postAuthRoute'
import AddressAutocomplete from '../../components/AddressAutocomplete'

// Sign-up: address — Torn Paper v2 (Dec 1 2026, screens/address.html).
// The airstream level with the yellow glass caret, one full-bleed torn sheet
// (real paper photo) with dashed fields (the design shows street + apt;
// city/state/zip stay because the server needs them when autocomplete has
// nothing to say), the private-address card below as a rounded soft-shadow
// box, VERIFY ADDRESS as the iridescent lilac pill at the bottom. Same
// endpoints as the settings AddressPage (POST /address runs Lob verification
// server-side). On save → /signup/birthday.
// The design shows no skip path, so there isn't one.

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
const fieldRow: React.CSSProperties = {
  display: 'flex', flexDirection: 'column', gap: '3px', padding: '11px 0',
  borderBottom: '1.5px dashed #111111',
}
// Pill button: the photo finish is a border-image 9-slice on the span; the
// wrapper button stays semantic for the global touch-feel.
const pillBtn: React.CSSProperties = {
  border: 0, padding: 0, background: 'transparent', display: 'flex', minHeight: '44px',
  cursor: 'pointer', fontFamily: 'inherit', alignSelf: 'center',
  filter: 'drop-shadow(0 2px 2px rgba(17,17,17,.28)) drop-shadow(0 6px 8px rgba(17,17,17,.14))',
}
// December 8: the main action at the bottom of a screen is the BLACK
// keyboard button (address.html, birthday.html). The iridescent pill is
// retired; the name stays so the call sites read unchanged.
const pillIridescentLilac: React.CSSProperties = {
  height: '56px', padding: '0 6px', fontSize: '15px', flexShrink: 0,
  borderStyle: 'solid', borderColor: 'transparent',
  borderWidth: '0 28px',
  borderImage: 'url(/tn/button-black.png) 0 160 fill / 0 28px stretch',
  color: '#F5F0E3', textShadow: '0 1px 1px rgba(0,0,0,.7)',
  textTransform: 'uppercase', letterSpacing: '.12em',
}

export default function SignupAddressPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  // The name the post office reads on line 1 of their cards (Emerald, Dec 11).
  // Starts as their account name; Apple and Google sign-ups often hide it.
  const [form, setForm] = useState({ name: user?.displayName ?? '', line1: '', line2: '', city: '', state: '', zip: '', country: 'US' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // If they already saved one (e.g. backed up mid-signup), pick up where they left off
  useEffect(() => {
    api.get('/address/me').then((res) => {
      if (res.data.data) {
        const a = res.data.data
        setForm((f) => ({ name: a.name || f.name, line1: a.line1, line2: a.line2 ?? '', city: a.city, state: a.state, zip: a.zip, country: a.country }))
      }
    }).catch(() => {})
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setSaving(true)
    try {
      await api.post('/address', form)
      trackFunnel('setup', 'address-saved')
      setSetupNext('/signup/birthday')
      navigate('/signup/birthday')
    } catch (err: any) {
      setError(err.response?.data?.error ?? 'Something went wrong. Try again.')
      setSaving(false)
    }
  }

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
        {/* the airstream: centered, level with the back button */}
        <img
          className="tn-obj" src="/tn/house-airstream.png" alt="" aria-hidden="true"
          style={{
            position: 'absolute', zIndex: 5, left: '50%', top: `calc(${HEADER_PAD} + 20px)`,
            transform: 'translate(-50%, -50%)', width: '203px', height: '102px',
          }}
        />

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
          <div style={{ position: 'relative', marginTop: '38px' }}>
            <div style={{
              position: 'relative', flex: 'none', margin: '0 -24px',
              filter: 'drop-shadow(0 6px 12px rgba(17,17,17,.10))',
            }}>
              <div className="tn-sheet tn-a" style={{ position: 'relative', padding: '20px 40px 22px' }}>
                <h1 style={{
                  margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300,
                  fontSize: '28px', lineHeight: 1.2, letterSpacing: '-0.01em',
                }}>
                  Where do they <span className="tn-scrap" style={{ backgroundColor: '#EEFC4E' }}>go</span>?
                </h1>
                <div style={{ height: '10px', flex: 'none' }} />

                {error && (
                  <div style={{
                    margin: '0 0 8px', padding: '10px 12px', background: 'var(--error-pale)',
                    border: '1.5px solid var(--error)', color: 'var(--error)', fontSize: '14px', lineHeight: 1.4,
                  }}>
                    {error}
                  </div>
                )}

                <div style={fieldRow}>
                  <label htmlFor="mailname" style={fieldTag}>Name on your mail</label>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '2px', fontSize: '17px' }}>
                    <input
                      id="mailname" placeholder="First and last name" name="name" autoComplete="name" required style={fieldInput}
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                    />
                  </span>
                </div>

                <div style={fieldRow}>
                  <label htmlFor="street" style={fieldTag}>Street address</label>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '2px', fontSize: '17px' }}>
                    {/* pick a real address instead of typing one nobody can deliver to */}
                    <AddressAutocomplete
                      id="street" required style={fieldInput}
                      value={form.line1}
                      onChange={(v: string) => setForm({ ...form, line1: v })}
                      onPick={(a) => setForm({ ...form, line1: a.line1, city: a.city, state: a.state, zip: a.zip })}
                    />
                  </span>
                </div>

                <div style={fieldRow}>
                  <label htmlFor="apt" style={fieldTag}>Apt or unit (optional)</label>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '2px', fontSize: '17px' }}>
                    <input
                      id="apt" placeholder="Apt 204" name="address-line2" autoComplete="address-line2" style={fieldInput}
                      value={form.line2}
                      onChange={(e) => setForm({ ...form, line2: e.target.value })}
                    />
                  </span>
                </div>

                <div style={fieldRow}>
                  <label htmlFor="city" style={fieldTag}>City</label>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '2px', fontSize: '17px' }}>
                    <input
                      id="city" name="city" autoComplete="address-level2" required style={fieldInput}
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                    />
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                  <div style={{ ...fieldRow, borderBottom: 'none' }}>
                    <label htmlFor="state" style={fieldTag}>State</label>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '2px', fontSize: '17px' }}>
                      <input
                        id="state" name="state" autoComplete="address-level1" required style={fieldInput}
                        value={form.state}
                        onChange={(e) => setForm({ ...form, state: e.target.value })}
                      />
                    </span>
                  </div>
                  <div style={{ ...fieldRow, borderBottom: 'none' }}>
                    <label htmlFor="zip" style={fieldTag}>ZIP code</label>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '2px', fontSize: '17px' }}>
                      <input
                        id="zip" name="zip" autoComplete="postal-code" required style={fieldInput}
                        value={form.zip}
                        onChange={(e) => setForm({ ...form, zip: e.target.value })}
                      />
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div style={{ height: '34px', flex: 'none' }} />
          <div style={{ padding: '0 18px' }}>
            {/* shadow box: white, rounded, soft shadow, no outline (v2) */}
            <div style={{
              position: 'relative', padding: '12px 14px', backgroundColor: '#FFFFFF', borderRadius: '16px',
              boxShadow: '0 1px 2px rgba(17,17,17,.18), 0 8px 22px rgba(17,17,17,.16)',
            }}>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#111111" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}>
                  <rect x="5" y="11" width="14" height="10" rx="2" />
                  <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                </svg>
                <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.5 }}>
                  Your address is private. It stays between us and the post office.
                </p>
              </div>
            </div>
          </div>

          <div style={{ marginTop: 'auto', paddingTop: '18px', display: 'flex', justifyContent: 'center' }}>
            <button type="submit" disabled={saving} style={{ ...pillBtn, cursor: saving ? 'not-allowed' : 'pointer', opacity: saving ? 0.7 : 1 }}>
              <span className="tn-pill" style={pillIridescentLilac}>
                {saving ? 'VERIFYING…' : 'VERIFY ADDRESS'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
