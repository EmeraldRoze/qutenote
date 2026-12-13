import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { inviteByText } from '../lib/inviteText'
import { RING, ring } from '../lib/ring'
import { contactsAvailable } from '../lib/contacts'

// "Invite friends" — Black and White, Dec 2 evening (bwpkg2 invite.html). The
// animated rose-gold present hangs over the header, the tally sits in two
// flat ink-shadowed boxes, the invite preview rides the one full-bleed torn
// sheet (FOREVER stamp stays here — only the Sent screen loses it tonight),
// and the actions wear the black/white 9-slice button system.

interface Invite { id: string; recipientName: string; status: string; completedAt: string | null }

const inviteInputStyle: React.CSSProperties = {
  width: '100%', height: '52px', boxSizing: 'border-box', padding: '0 14px',
  border: '1.5px dashed #111111', background: '#FFFFFF', outline: 'none',
  fontFamily: 'var(--font-body)', fontSize: '15px', color: '#111111',
}

// Pill button chrome, slices copied exactly from screens/invite.html
const pillButtonStyle: React.CSSProperties = {
  border: 0, background: 'transparent', padding: 0, display: 'flex', justifyContent: 'center',
  minHeight: '44px', cursor: 'pointer',
  filter: 'drop-shadow(0 2px 2px rgba(17,17,17,.28)) drop-shadow(0 6px 8px rgba(17,17,17,.14))',
}
const pillBlack: React.CSSProperties = {
  height: '56px', padding: '0 6px', fontSize: '13px', flexShrink: 0, fontFamily: 'var(--font-body)',
  borderStyle: 'solid', borderColor: 'transparent', borderWidth: '0 28px',
  borderImage: 'url(/tn/button-black.png) 0 160 fill / 0 28px stretch',
  color: '#F5F0E3', textShadow: '0 1px 1px rgba(0,0,0,.7)',
  textTransform: 'uppercase', letterSpacing: '.12em',
}
const pillWhite: React.CSSProperties = {
  height: '56px', padding: '0 6px', fontSize: '13px', flexShrink: 0, fontFamily: 'var(--font-body)',
  borderStyle: 'solid', borderColor: 'transparent', borderWidth: '0 28px',
  borderImage: 'url(/tn/button-white.png) 0 130 fill / 0 28px stretch',
  color: '#111111', textShadow: '0 1px 0 rgba(255,255,255,.6)',
  textTransform: 'uppercase', letterSpacing: '.12em',
}

export default function InvitePage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [invites, setInvites] = useState<Invite[]>([])
  const [composing, setComposing] = useState(false)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [sentName, setSentName] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    api.get('/invites').then((r) => setInvites(r.data.data)).catch(() => {})
  }, [])

  const joined = invites.filter((i) => i.status === 'COMPLETED').length

  function formatPhone(value: string) {
    const digits = value.replace(/\D/g, '')
    if (digits.length <= 3) return digits
    if (digits.length <= 6) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6, 10)}`
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    const digits = phone.replace(/\D/g, '')
    if (digits.length < 10) {
      setError('That needs to be a 10-digit phone number.')
      return
    }
    setLoading(true)
    try {
      await api.post('/invites', { name, phone: digits })
      setSentName(name)
      setName('')
      setPhone('')
      setComposing(false)
      api.get('/invites').then((r) => setInvites(r.data.data)).catch(() => {})
    } catch (err: any) {
      setError(err.response?.data?.error ?? 'That did not go through. Try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', overflowX: 'clip', display: 'flex', flexDirection: 'column' }}>
      <div style={{ maxWidth: '480px', width: '100%', margin: '0 auto', boxSizing: 'border-box', padding: '0 16px 34px', display: 'flex', flexDirection: 'column', flex: 1, position: 'relative' }}>

        {/* Header: yellow glass caret; the present hangs centered on top */}
        <div style={{ height: '108px', boxSizing: 'border-box', paddingTop: '54px', flex: 'none', display: 'grid', gridTemplateColumns: '44px 1fr auto', alignItems: 'center', gap: '12px' }}>
          <button onClick={() => navigate(-1)} aria-label="Back" style={{
            flex: 'none', width: '44px', height: '44px', marginLeft: '-10px', border: 'none', background: 'transparent',
            cursor: 'pointer', color: '#111111', padding: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <img src="/tn/back-caret.png" alt="" style={{ width: '16px', height: '23px', display: 'block', filter: 'drop-shadow(0 1px 2px rgba(17,17,17,.3))' }} />
          </button>
          <div style={{ display: 'flex', justifyContent: 'center' }} />
          <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', minWidth: '44px' }} />
        </div>
        {/* no filter on the animated img itself — WKWebView rasterizes a
            filtered floating img as an opaque white box */}
        <img src="/tn/present-animated.png" alt="" style={{ position: 'absolute', zIndex: 5, left: '50%', top: '81px', transform: 'translate(-50%, -50%)', width: '96px', height: 'auto', pointerEvents: 'none' }} />

        <div style={{ height: '40px', flex: 'none' }} />
        <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '26px', lineHeight: 1.2, letterSpacing: '-0.01em', textAlign: 'center', color: '#111111' }}>
          Every 10 friends who join = a <span className="tn-scrap" style={{ backgroundColor: '#EEFC4E' }}>free card</span>.
        </h1>
        <div style={{ height: '20px', flex: 'none' }} />
        <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: '14px', lineHeight: 1.5, textAlign: 'center', color: '#111111' }}>
          They each get one too. No catch.
        </p>
        {/* Dec 13: ADD FRIENDS on Profile lands here, so syncing contacts lives here too (her pick: "Both") */}
        {contactsAvailable && (
          <button onClick={() => navigate('/connections?sync=1')} style={{ display: 'flex', justifyContent: 'center', margin: '18px auto 0', border: 0, background: 'none', padding: 0, cursor: 'pointer' }}>
            <span className={`tn-pill ${RING}`} style={ring(44, 12, 20)}>SYNC CONTACTS</span>
          </button>
        )}
        <div style={{ height: '32px', flex: 'none' }} />

        {/* The tally: two flat boxes side by side */}
        <div style={{ display: 'flex', gap: '14px' }}>
          <div style={{ flex: 1 }}>
            <div className="tn-flat" style={{ position: 'relative', padding: '12px 8px', boxShadow: '5px 5px 0 #111111' }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}>
                <span style={{ fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '30px', lineHeight: 1.2, color: '#111111' }}>{joined}</span>
                <span style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: '#111111' }}>friends joined</span>
              </div>
            </div>
          </div>
          <div style={{ flex: 1 }}>
            <div className="tn-flat" style={{ position: 'relative', padding: '12px 8px', boxShadow: '5px 5px 0 #111111' }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}>
                <span style={{ fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '30px', lineHeight: 1.2, color: '#111111' }}>{Math.floor(joined / 10)}</span>
                <span style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: '#111111' }}>free cards earned</span>
              </div>
            </div>
          </div>
        </div>

        {sentName && !composing && (
          <div className="tn-flat" style={{ marginTop: '14px', padding: '12px 14px', fontFamily: 'var(--font-body)', fontSize: '14px', color: '#111111' }}>
            Text sent. {sentName} gets a link to drop in their address, then your card can fly.
          </div>
        )}

        <div style={{ height: '38px', flex: 'none' }} />

        {/* What they get: the one full-bleed torn sheet */}
        <div style={{ position: 'relative', flex: 'none', margin: '0 -24px', filter: 'drop-shadow(0 6px 12px rgba(17,17,17,.10))' }}>
          <div className="tn-sheet tn-a" style={{ position: 'relative', padding: '24px 40px 26px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '12px' }}>
              <span style={{ alignSelf: 'flex-start', display: 'inline-flex', filter: 'drop-shadow(0 1px 1px rgba(17,17,17,.25))' }}>
                <span className="tn-tape" style={{ height: '26px', padding: '0 14px', backgroundColor: 'rgba(186,218,255,.95)', fontSize: '11px' }}>WHAT THEY GET</span>
              </span>
              <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '19px', lineHeight: 1.25, color: '#111111' }}>
                You've been invited to join QuteNote
              </h2>
              {/* The FOREVER stamp (invite.html, digit-for-digit): perforated
                  qn-stamp frame, ink-and-white sunburst, the animated wax
                  heart pressed in the middle, FOREVER on the ledge below. */}
              <span className="qn-stamp qn-stamp-tight" role="img" aria-label="Forever stamp with the QuteNote wax heart" style={{
                width: '130px', height: '154px', boxSizing: 'border-box', padding: 0, border: 'none',
                ['--qn-panel' as any]: '#FFFFFF', display: 'flex',
                filter: 'drop-shadow(0 0 1.5px rgba(17,17,17,.5)) drop-shadow(0 8px 12px rgba(17,17,17,.22))',
                flex: 'none', alignSelf: 'center',
              }}>
                <span style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '16px 16px 10px', gap: '6px' }}>
                  <span style={{
                    flex: 1, position: 'relative', overflow: 'hidden',
                    background: 'repeating-conic-gradient(from 0deg at 50% 50%, #111111 0deg 7deg, #FFFFFF 7deg 15deg)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    <img src="/tn/wax-heart-press-animated.png" alt="" style={{ width: '67px', height: 'auto', display: 'block', filter: 'drop-shadow(0 2px 3px rgba(17,17,17,.35))' }} />
                  </span>
                  <span style={{ textAlign: 'center', fontWeight: 700, fontSize: '13px', letterSpacing: '.12em', color: '#111111' }}>FOREVER</span>
                </span>
              </span>
              <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: '14px', lineHeight: 1.5, fontWeight: 700, color: '#111111' }}>
                Where birthdays are celebrated, hard times are acknowledged, and little surprises find their way to your mailbox.
              </p>
              <span style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: '#6E6E6E' }}>qutenote.com/i/{user?.username ?? 'you'}</span>
            </div>
          </div>
        </div>

        {/* Bottom actions */}
        <div style={{ marginTop: 'auto', paddingTop: '32px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {composing ? (
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Their first name" required style={inviteInputStyle} />
              <input value={phone} onChange={(e) => setPhone(formatPhone(e.target.value))} placeholder="(555) 123-4567" inputMode="tel" required style={inviteInputStyle} />
              {error && <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: '13px', fontWeight: 700, color: 'var(--error)' }}>{error}</p>}
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center', justifyContent: 'center' }}>
                <button type="submit" disabled={loading} style={{ ...pillButtonStyle, cursor: loading ? 'default' : 'pointer', opacity: loading ? 0.7 : 1 }}>
                  <span className="tn-pill" style={pillBlack}>
                    {loading ? 'SENDING…' : 'SEND THE TEXT'}
                  </span>
                </button>
                <button type="button" onClick={() => setComposing(false)} style={pillButtonStyle}>
                  <span className="tn-pill" style={pillWhite}>BACK</span>
                </button>
              </div>
            </form>
          ) : (
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center', justifyContent: 'center' }}>
              <button onClick={async () => { try { await inviteByText(user?.displayName?.split(' ')[0]); api.get('/invites').then((r) => setInvites(r.data.data)).catch(() => {}) } catch { setComposing(true) } }} style={pillButtonStyle}>
                <span className="tn-pill" style={pillBlack}>INVITE BY TEXT</span>
              </button>
              <button onClick={async () => {
                try {
                  const r = await api.post('/invites', {})
                  await navigator.clipboard?.writeText(r.data.data.link)
                  setCopied(true); setTimeout(() => setCopied(false), 2000)
                  api.get('/invites').then((res) => setInvites(res.data.data)).catch(() => {})
                } catch { /* clipboard or network said no, button just stays */ }
              }} style={pillButtonStyle}>
                <span className="tn-pill" style={pillWhite}>
                  {copied ? 'COPIED' : 'COPY LINK'}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
