import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../lib/api'
import { trackFunnel } from '../../lib/analytics'

// Step 3 of 3: get paid with PayPal. Torn Paper round, December 1 revision:
// structure, spacing and copy come from
// QuteNote-TornPaper/screens/artist-payout.html (yellow caret, full-bleed
// sheet, clear blue glass pill).
// Emerald, Oct 26: no PayPal API yet — we keep the address and she pays by
// hand, so this screen only has to collect an email it can trust.

const col: React.CSSProperties = {
  width: '100%', maxWidth: '480px', margin: '0 auto', padding: '0 16px 34px', boxSizing: 'border-box',
}
const sheetShadow = 'drop-shadow(0 6px 12px rgba(17,17,17,.10))'
const pillShadow = 'drop-shadow(0 2px 2px rgba(17,17,17,.28)) drop-shadow(0 6px 8px rgba(17,17,17,.14))'
const chipShadow = 'drop-shadow(0 1px 1px rgba(17,17,17,.25))'

export default function ArtistPayoutsPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/artists/me').then((r) => {
      const p = r.data.data
      if (!p) { navigate('/artist/apply', { replace: true }); return }
      if (p.paypalEmail) { setEmail(p.paypalEmail); setSaved(true) }
    }).catch(() => {})
  }, [navigate])

  async function connect() {
    setError('')
    setSaving(true)
    try {
      await api.put('/artists/me/paypal', { paypalEmail: email.trim() })
      trackFunnel('artist', 'paypal-connected')
      setSaved(true)
      navigate(`/profile/${(await api.get('/auth/me')).data.data.username}`)
    } catch (err: any) {
      setError(err?.response?.data?.error ?? "That didn't save. Try again.")
      setSaving(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', overflowX: 'clip', display: 'flex', flexDirection: 'column' }}>
      <div style={{ ...col, flex: 1, display: 'flex', flexDirection: 'column' }}>
        <div style={{
          minHeight: '108px', boxSizing: 'border-box', paddingTop: '54px',
          display: 'grid', gridTemplateColumns: '44px 1fr auto', alignItems: 'center', gap: '12px',
        }}>
          <button onClick={() => navigate(-1)} aria-label="Back" style={{
            flex: 'none', width: '44px', height: '44px', marginLeft: '-10px', border: 'none', background: 'transparent',
            color: 'var(--ink)', cursor: 'pointer', padding: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <img src="/tn/back-caret-yellow.png" alt="" style={{ width: '12px', height: '17.4px', display: 'block', filter: 'drop-shadow(0 1px 1px rgba(17,17,17,.22))' }} />
          </button>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <span style={{ display: 'inline-flex', filter: chipShadow }}>
              <span className="tn-tape" style={{ height: '26px', padding: '0 14px', backgroundColor: 'rgba(186,218,255,.95)', fontSize: '11px' }}>
                STEP 3 OF 3
              </span>
            </span>
          </div>
          <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', minWidth: '44px' }} />
        </div>

        {/* The one torn sheet on this screen: the PayPal email, full bleed */}
        <div style={{ position: 'relative', marginTop: '18px' }}>
          <div style={{ position: 'relative', flex: 'none', margin: '0 -24px', filter: sheetShadow }}>
            <div className="tn-sheet tn-c" style={{ position: 'relative', padding: '20px 40px 22px' }}>
              <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '28px', lineHeight: 1.2, letterSpacing: '-0.01em' }}>
                Get paid with <span className="tn-scrap" style={{ backgroundColor: '#EEFC4E' }}>PayPal</span>.
              </h1>
              <div style={{ height: '10px', flex: 'none' }} />
              <p style={{ margin: 0, fontSize: '15px', lineHeight: 1.5 }}>
                You earn money every time someone sends one of your cards. We pay you through PayPal.
              </p>
              <div style={{ height: '6px', flex: 'none' }} />
              <label style={{ display: 'flex', flexDirection: 'column', gap: '3px', padding: '11px 0' }}>
                <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '.14em', textTransform: 'uppercase' }}>PayPal email</span>
                <input
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setSaved(false) }}
                  placeholder="you@email.com"
                  type="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  style={{
                    border: 0, outline: 'none', background: 'transparent', padding: '2px 0',
                    fontFamily: 'inherit', fontSize: '17px', color: 'var(--ink)', width: '100%',
                  }}
                />
              </label>
            </div>
          </div>
          <img className="tn-obj" src="/tn/money-with-wings.png" alt="" style={{ position: 'absolute', width: '104px', height: 'auto', zIndex: 3, right: '-10px', top: '-36px' }} />
        </div>

        {error && (
          <div className="tn-flat" style={{ color: 'var(--ink)', padding: '12px 16px', marginTop: '18px', fontSize: '14px', lineHeight: 1.5, fontFamily: 'var(--font-body)' }}>
            {error}
          </div>
        )}

        <div style={{ height: '34px', flex: 'none' }} />
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <button
            onClick={connect}
            disabled={saving}
            style={{
              border: 0, background: 'transparent', padding: 0, display: 'flex', minHeight: '44px',
              cursor: saving ? 'default' : 'pointer', fontFamily: 'inherit', filter: pillShadow, opacity: saving ? 0.7 : 1,
            }}
          >
            <span className="tn-pill" style={{
              height: '56px', padding: '0 10px', fontSize: '15px', flexShrink: 0,
              borderStyle: 'solid', borderColor: 'transparent', borderWidth: '0 28px 0 28px',
              borderImage: 'url(/tn/button-glass-blue.png) 0 82 0 83 fill / 0 28px 0 28px stretch',
              fontFamily: 'inherit', textTransform: 'uppercase', letterSpacing: '.12em',
            }}>
              {saving ? 'SAVING…' : saved ? 'SAVED' : 'CONNECT PAYPAL'}
            </span>
          </button>
        </div>
        <div style={{ height: '24px', flex: 'none' }} />
        <p style={{ margin: 0, fontSize: '13px', lineHeight: 1.5, textAlign: 'center' }}>
          You can change this anytime in Settings.
        </p>
      </div>
    </div>
  )
}
