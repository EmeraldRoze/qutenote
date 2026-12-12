import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import AddressAutocomplete from '../components/AddressAutocomplete'
import { RING, ring } from '../lib/ring'

// Your address ("Where you at?") — Torn Paper v2, Dec 1 package
// (screens/address-settings.html). The adobe house hangs over the top of the
// one torn sheet, which now bleeds off both sides; fields sit on dashed rules
// inside it; the privacy note is a rounded white shadow box; SAVE ADDRESS is
// the clear lilac glass pill; back is the yellow glass caret. Serves both
// /address and /settings/address. Save goes through the existing Lob AVS
// verification on POST /address.

interface AddressData {
  name?: string
  line1: string
  line2: string
  city: string
  state: string
  zip: string
  country: string
}

const fieldStyle: React.CSSProperties = {
  flex: 1, minWidth: 0, border: 0, outline: 'none', background: 'transparent', padding: '2px 0',
  fontFamily: 'var(--font-body)', fontSize: '17px', color: '#111111', width: '100%',
}
const labelStyle: React.CSSProperties = {
  fontFamily: 'var(--font-body)', fontSize: '11px', fontWeight: 700, letterSpacing: '.14em',
  textTransform: 'uppercase', color: '#111111',
}
const rowStyle: React.CSSProperties = {
  display: 'flex', flexDirection: 'column', gap: '3px', padding: '11px 0',
  borderBottom: '1.5px dashed #111111',
}

export default function AddressPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState<AddressData>({ line1: '', line2: '', city: '', state: '', zip: '', country: 'US' })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [isVerified, setIsVerified] = useState(false)
  const [error, setError] = useState('')
  // Three states now, not a yes/no (Nov 9): GOOD, BAD, UNCHECKED. A BAD one
  // blocks cards being sent here, so this screen has to say WHY and offer the
  // post office's own spelling of what it thinks was meant — otherwise the
  // person is just stuck guessing at their own address.
  const [verifyStatus, setVerifyStatus] = useState<'GOOD' | 'BAD' | 'UNCHECKED' | null>(null)
  const [verifyReason, setVerifyReason] = useState<string | null>(null)
  const [suggestion, setSuggestion] = useState<AddressData | null>(null)

  useEffect(() => {
    api.get('/address/me').then((res) => {
      if (res.data.data) {
        const a = res.data.data
        setForm({ name: a.name ?? '', line1: a.line1, line2: a.line2 ?? '', city: a.city, state: a.state, zip: a.zip, country: a.country })
        setIsVerified(!!a.isVerified)
        setVerifyStatus(a.verifyStatus ?? null)
        setVerifyReason(a.verifyReason ?? null)
      }
    }).finally(() => setLoading(false))
  }, [])

  async function save(body: AddressData) {
    setError('')
    setSaving(true)
    setSaved(false)
    setSuggestion(null)
    try {
      const res = await api.post('/address', body)
      const d = res.data.data
      setIsVerified(!!d?.isVerified)
      setVerifyStatus(d?.verifyStatus ?? null)
      setVerifyReason(d?.verifyReason ?? null)
      if (d?.suggestion) setSuggestion({ ...d.suggestion, line2: d.suggestion.line2 ?? '', country: 'US' })
      setSaved(true)
    } catch (err: any) {
      setError(err.response?.data?.error ?? 'Something went wrong. Try again.')
    } finally {
      setSaving(false)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    await save(form)
  }

  // One tap: take the post office's spelling and re-check it straight away.
  async function acceptSuggestion() {
    if (!suggestion) return
    // the post office suggests a street, never a name: keep theirs
    const next = { ...suggestion, name: form.name }
    setForm(next)
    await save(next)
  }

  return (
    <div style={{ minHeight: '100vh', overflowX: 'clip', display: 'flex', flexDirection: 'column' }}>
      <div style={{ maxWidth: '480px', width: '100%', margin: '0 auto', boxSizing: 'border-box', padding: '0 16px 34px', display: 'flex', flexDirection: 'column', flex: 1, position: 'relative' }}>

        {/* Header: yellow glass caret; the adobe house hangs centered over the sheet */}
        <div style={{ height: '108px', boxSizing: 'border-box', paddingTop: '54px', flex: 'none', display: 'grid', gridTemplateColumns: '44px 1fr auto', alignItems: 'center', gap: '12px' }}>
          <button onClick={() => navigate(-1)} aria-label="Back" style={{
            flex: 'none', width: '44px', height: '44px', marginLeft: '-10px', border: 'none', background: 'transparent',
            cursor: 'pointer', color: '#111111', padding: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <img src="/tn/back-caret.png" alt="" style={{ width: '16px', height: '23px', display: 'block', filter: 'drop-shadow(0 1px 2px rgba(17,17,17,.3))' }} />
          </button>
          <div style={{ display: 'flex', justifyContent: 'center' }} />
          <div style={{ minWidth: '44px' }} />
        </div>
        <img className="tn-obj" src="/tn/house-adobe.png" alt="" style={{ position: 'absolute', zIndex: 5, left: '50%', top: '74px', transform: 'translate(-50%, -50%)', width: '140px', height: 'auto' }} />

        {loading ? (
          <p style={{ textAlign: 'center', fontFamily: 'var(--font-body)', color: '#6E6E6E', fontSize: '14px', padding: '60px 0' }}>Loading...</p>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>

            {/* The one torn sheet, full bleed: title + fields */}
            <div style={{ position: 'relative', marginTop: '38px' }}>
              <div style={{ position: 'relative', flex: 'none', margin: '0 -24px', filter: 'drop-shadow(0 6px 12px rgba(17,17,17,.10))' }}>
                <div className="tn-sheet tn-b" style={{ position: 'relative', padding: '20px 40px 22px' }}>
                  <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '28px', lineHeight: 1.2, letterSpacing: '-0.01em', color: '#111111' }}>
                    Where you <span className="tn-scrap" style={{ backgroundColor: '#EEFC4E' }}>at</span>?
                  </h1>
                  <div style={{ height: '8px', flex: 'none' }} />

                  <label style={rowStyle}>
                    <span style={labelStyle}>Name on your mail</span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '2px', fontSize: '17px' }}>
                      <input value={form.name ?? ''} placeholder="First and last name" onChange={(e) => setForm({ ...form, name: e.target.value })} name="name" autoComplete="name" style={fieldStyle} />
                    </span>
                  </label>
                  <label style={rowStyle}>
                    <span style={labelStyle}>Street address</span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '2px', fontSize: '17px' }}>
                      <AddressAutocomplete
                        value={form.line1}
                        onChange={(v: string) => setForm({ ...form, line1: v })}
                        onPick={(a) => setForm({ ...form, line1: a.line1, city: a.city, state: a.state, zip: a.zip })}
                        required style={fieldStyle}
                      />
                    </span>
                  </label>
                  <label style={rowStyle}>
                    <span style={labelStyle}>Apt, suite, etc. (optional)</span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '2px', fontSize: '17px' }}>
                      <input value={form.line2} placeholder="Apt 4B" onChange={(e) => setForm({ ...form, line2: e.target.value })} name="address-line2" autoComplete="address-line2" style={fieldStyle} />
                    </span>
                  </label>
                  <label style={rowStyle}>
                    <span style={labelStyle}>City</span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '2px', fontSize: '17px' }}>
                      <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} required name="city" autoComplete="address-level2" style={fieldStyle} />
                    </span>
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                    <label style={rowStyle}>
                      <span style={labelStyle}>State</span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '2px', fontSize: '17px' }}>
                        <input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} required name="state" autoComplete="address-level1" style={fieldStyle} />
                      </span>
                    </label>
                    <label style={rowStyle}>
                      <span style={labelStyle}>ZIP code</span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '2px', fontSize: '17px' }}>
                        <input value={form.zip} onChange={(e) => setForm({ ...form, zip: e.target.value })} required inputMode="numeric" name="zip" autoComplete="postal-code" style={fieldStyle} />
                      </span>
                    </label>
                  </div>

                  {/* Verified tape, on the sheet with the fields */}
                  {isVerified && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '12px' }}>
                      <span style={{ display: 'inline-flex' }}>
                        <span className="tn-tape" style={{ height: '28px', padding: '0 12px', backgroundColor: 'rgba(186,218,255,.95)', fontSize: '11px', fontFamily: 'var(--font-body)' }}>
                          <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#111111" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                          &nbsp;VERIFIED
                        </span>
                      </span>
                      <span style={{ fontFamily: 'var(--font-body)', fontSize: '14px', color: '#111111' }}>Ready for mail</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Saving states the mockup doesn't draw, kept in the same paper voice */}
            {error && (
              <div className="tn-flat" style={{ marginTop: '18px', borderColor: 'var(--error)', background: 'var(--error-pale)', padding: '12px 14px', fontFamily: 'var(--font-body)', fontSize: '14px', color: 'var(--error)', fontWeight: 700 }}>
                {error}
              </div>
            )}
            {saved && verifyStatus !== 'BAD' && (
              <div className="tn-flat" style={{ marginTop: '18px', padding: '12px 14px', fontFamily: 'var(--font-body)', fontSize: '14px', color: '#111111', fontWeight: 700 }}>
                Address saved!
              </div>
            )}

            {/* The post office says this one cannot be delivered to. Cards
                sent here are held until it is fixed, so say why, and offer
                the corrected spelling as a single tap. */}
            {verifyStatus === 'BAD' && (
              <div className="tn-flat" style={{ marginTop: '18px', borderColor: 'var(--error)', background: 'var(--error-pale)', padding: '14px 16px', fontFamily: 'var(--font-body)' }}>
                <p style={{ margin: 0, fontSize: '14px', fontWeight: 700, color: 'var(--error)' }}>
                  The post office can't deliver here yet.
                </p>
                {verifyReason && (
                  <p style={{ margin: '6px 0 0', fontSize: '14px', lineHeight: 1.5, color: '#111111' }}>{verifyReason}</p>
                )}
                <p style={{ margin: '6px 0 0', fontSize: '13px', lineHeight: 1.5, color: '#6E6E6E' }}>
                  It's saved either way, but cards can't be mailed here until it checks out.
                </p>
                {suggestion && (
                  <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1.5px dashed #111111' }}>
                    <p style={{ margin: 0, fontSize: '13px', color: '#6E6E6E' }}>Did you mean</p>
                    <p style={{ margin: '4px 0 0', fontSize: '14px', lineHeight: 1.5, fontWeight: 700, color: '#111111' }}>
                      {suggestion.line1}{suggestion.line2 ? `, ${suggestion.line2}` : ''}<br />
                      {suggestion.city}, {suggestion.state} {suggestion.zip}
                    </p>
                    <button type="button" onClick={acceptSuggestion} disabled={saving} style={{
                      marginTop: '10px', border: 0, background: 'transparent', padding: 0,
                      cursor: saving ? 'default' : 'pointer', display: 'flex', minHeight: '44px',
                      opacity: saving ? 0.6 : 1,
                      filter: 'drop-shadow(0 2px 2px rgba(17,17,17,.28)) drop-shadow(0 6px 8px rgba(17,17,17,.14))',
                    }}>
                      {/* December 8: a button in the middle of a screen is
                          the gold ring. */}
                      <span className={`tn-pill ${RING}`} style={ring(40, 12, 20)}>USE THIS INSTEAD</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* We could not reach the checker. Never pretend that means the
                address is wrong — cards still go. */}
            {saved && verifyStatus === 'UNCHECKED' && (
              <p style={{ margin: '10px 4px 0', fontFamily: 'var(--font-body)', fontSize: '13px', lineHeight: 1.5, color: '#6E6E6E' }}>
                We couldn't double-check it with the post office just now. Your cards will still go out.
              </p>
            )}

            <div style={{ height: '34px', flex: 'none' }} />

            {/* Privacy note: rounded white shadow box, ink lock */}
            <div style={{ padding: '0 14px' }}>
              <div style={{ position: 'relative', padding: '12px 14px', backgroundColor: '#FFFFFF', borderRadius: '16px', boxShadow: '0 1px 2px rgba(17,17,17,.18), 0 8px 22px rgba(17,17,17,.16)' }}>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#111111" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
                  <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: '14px', lineHeight: 1.5, color: '#111111' }}>
                    Your address is private. It stays between us and the post office.
                  </p>
                </div>
              </div>
            </div>

            {/* Save */}
            <div style={{ marginTop: 'auto', paddingTop: '32px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
              <button
                type="submit"
                disabled={saving}
                style={{
                  border: 0, background: 'transparent', padding: 0, alignSelf: 'center',
                  display: 'flex', minHeight: '44px', cursor: saving ? 'default' : 'pointer',
                  opacity: saving ? 0.6 : 1,
                  filter: 'drop-shadow(0 2px 2px rgba(17,17,17,.28)) drop-shadow(0 6px 8px rgba(17,17,17,.14))',
                }}
              >
                <span className="tn-pill" style={{
                  height: '56px', padding: '0 6px', fontSize: '15px', flexShrink: 0,
                  fontFamily: 'var(--font-body)', textTransform: 'uppercase', letterSpacing: '.12em',
                  borderStyle: 'solid', borderColor: 'transparent', borderWidth: '0 28px',
                  borderImage: 'url(/tn/button-black.png) 0 160 fill / 0 28px stretch',
                  color: '#F5F0E3', textShadow: '0 1px 1px rgba(0,0,0,.7)',
                }}>
                  {saving ? 'SAVING…' : 'SAVE ADDRESS'}
                </span>
              </button>
              <p style={{ margin: 0, textAlign: 'center', fontFamily: 'var(--font-body)', fontSize: '13px', lineHeight: 1.5, color: '#111111' }}>
                US addresses only for now. More countries coming soon.
              </p>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
