import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { inviteByText } from '../lib/inviteText'

// "Invite friends" — Torn Paper redesign (screens/invite.html). The present
// hangs over the header, the tally sits in two flat slate-shadowed boxes,
// and the invite preview rides the one full-bleed torn sheet.

interface Invite { id: string; recipientName: string; status: string; completedAt: string | null }

const inviteInputStyle: React.CSSProperties = {
  width: '100%', height: '52px', boxSizing: 'border-box', padding: '0 14px',
  border: '1.5px dashed #B4897A', background: '#FFFDF8', outline: 'none',
  fontFamily: 'var(--font-body)', fontSize: '15px', color: '#4A2424',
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

        {/* Header: back circle; the present hangs centered on top */}
        <div style={{ height: '108px', boxSizing: 'border-box', paddingTop: '54px', flex: 'none', display: 'grid', gridTemplateColumns: '44px 1fr auto', alignItems: 'center', gap: '12px' }}>
          <button onClick={() => navigate(-1)} aria-label="Back" style={{
            flex: 'none', width: '44px', height: '44px', borderRadius: '50%', background: '#F7F0E3',
            border: 'none', cursor: 'pointer', color: '#4A2424', padding: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 1px 2px rgba(74,36,36,.3), 0 6px 12px rgba(74,36,36,.18)',
          }}>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 5l-7 7 7 7" /></svg>
          </button>
          <div style={{ display: 'flex', justifyContent: 'center' }} />
          <div style={{ minWidth: '44px' }} />
        </div>
        <img className="tn-obj" src="/tn/present.png" alt="" style={{ position: 'absolute', zIndex: 5, left: '50%', top: '81px', transform: 'translate(-50%, -50%)', width: '96px', height: 'auto' }} />

        <div style={{ height: '40px', flex: 'none' }} />
        <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '26px', lineHeight: 1.2, letterSpacing: '-0.01em', textAlign: 'center', color: '#4A2424' }}>
          Every 10 friends who join = a <span className="tn-scrap" style={{ backgroundColor: '#EEFC4E' }}>free card</span>.
        </h1>
        <div style={{ height: '8px', flex: 'none' }} />
        <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: '14px', lineHeight: 1.5, textAlign: 'center', color: '#4A2424' }}>
          They each get one too. No catch.
        </p>
        <div style={{ height: '20px', flex: 'none' }} />

        {/* The tally: two flat boxes side by side */}
        <div style={{ display: 'flex', gap: '14px' }}>
          <div style={{ flex: 1 }}>
            <div className="tn-flat" style={{ position: 'relative', padding: '12px 8px', boxShadow: '5px 5px 0 #495F68' }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}>
                <span style={{ fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '30px', lineHeight: 1.2, color: '#4A2424' }}>{joined}</span>
                <span style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: '#4A2424' }}>friends joined</span>
              </div>
            </div>
          </div>
          <div style={{ flex: 1 }}>
            <div className="tn-flat" style={{ position: 'relative', padding: '12px 8px', boxShadow: '5px 5px 0 #495F68' }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}>
                <span style={{ fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '30px', lineHeight: 1.2, color: '#4A2424' }}>{Math.floor(joined / 10)}</span>
                <span style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: '#4A2424' }}>free cards earned</span>
              </div>
            </div>
          </div>
        </div>

        {sentName && !composing && (
          <div className="tn-flat" style={{ marginTop: '14px', padding: '12px 14px', fontFamily: 'var(--font-body)', fontSize: '14px', color: '#4A2424' }}>
            Text sent. {sentName} gets a link to drop in their address, then your card can fly.
          </div>
        )}

        <div style={{ height: '26px', flex: 'none' }} />

        {/* What they get: the one full-bleed torn sheet */}
        <div style={{ position: 'relative', flex: 'none', margin: '0 -24px', filter: 'drop-shadow(0 1px 1px rgba(74,36,36,.22)) drop-shadow(0 9px 14px rgba(74,36,36,.22))' }}>
          <div aria-hidden="true" className="tn-u tn-ua" style={{ position: 'absolute', inset: '-2px 0' }} />
          <div className="tn-sheet tn-a" style={{ position: 'relative', padding: '24px 40px 26px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '12px' }}>
              <span style={{ alignSelf: 'flex-start', display: 'inline-flex', filter: 'drop-shadow(0 1px 1px rgba(74,36,36,.25))' }}>
                <span className="tn-tape" style={{ height: '26px', padding: '0 14px', backgroundColor: 'rgba(251,247,239,.95)', fontSize: '11px' }}>WHAT THEY GET</span>
              </span>
              <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '19px', lineHeight: 1.25, color: '#4A2424' }}>
                You've been invited to join QuteNote
              </h2>
              <img src="/tn/postmark-old.png" alt="" style={{ width: '200px', height: 'auto' }} />
              <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: '14px', lineHeight: 1.5, fontWeight: 700, color: '#4A2424' }}>
                Where birthdays are celebrated, hard times are acknowledged, and little surprises find their way to your mailbox.
              </p>
              <span style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: '#8C6A60' }}>qutenote.com/i/{user?.username ?? 'you'}</span>
            </div>
          </div>
        </div>

        {/* Bottom actions */}
        <div style={{ marginTop: 'auto', paddingTop: '18px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {composing ? (
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Their first name" required style={inviteInputStyle} />
              <input value={phone} onChange={(e) => setPhone(formatPhone(e.target.value))} placeholder="(555) 123-4567" inputMode="tel" required style={inviteInputStyle} />
              {error && <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: '13px', fontWeight: 700, color: 'var(--error)' }}>{error}</p>}
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                <button type="submit" disabled={loading} style={{
                  flex: 1, border: 0, background: 'transparent', padding: 0, display: 'flex', minHeight: '44px',
                  cursor: loading ? 'default' : 'pointer', opacity: loading ? 0.7 : 1,
                  filter: 'drop-shadow(0 2px 2px rgba(74,36,36,.28)) drop-shadow(0 6px 8px rgba(74,36,36,.14))',
                }}>
                  <span className="tn-tape" style={{ height: '56px', padding: '0 18px', backgroundColor: 'rgba(186,218,255,.95)', fontSize: '13px', flex: 1, fontFamily: 'var(--font-body)' }}>
                    {loading ? 'SENDING…' : 'SEND THE TEXT'}
                  </span>
                </button>
                <button type="button" onClick={() => setComposing(false)} style={{
                  flex: 1, border: 0, background: 'transparent', padding: 0, display: 'flex', minHeight: '44px', cursor: 'pointer',
                  filter: 'drop-shadow(0 2px 2px rgba(74,36,36,.28)) drop-shadow(0 6px 8px rgba(74,36,36,.14))',
                }}>
                  <span className="tn-tape" style={{ height: '56px', padding: '0 18px', backgroundColor: 'rgba(251,247,239,.95)', fontSize: '13px', flex: 1, fontFamily: 'var(--font-body)' }}>BACK</span>
                </button>
              </div>
            </form>
          ) : (
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
              <button onClick={async () => { try { await inviteByText(user?.displayName?.split(' ')[0]); api.get('/invites').then((r) => setInvites(r.data.data)).catch(() => {}) } catch { setComposing(true) } }} style={{
                flex: 1, border: 0, background: 'transparent', padding: 0, display: 'flex', minHeight: '44px', cursor: 'pointer',
                filter: 'drop-shadow(0 2px 2px rgba(74,36,36,.28)) drop-shadow(0 6px 8px rgba(74,36,36,.14))',
              }}>
                <span className="tn-tape" style={{ height: '56px', padding: '0 18px', backgroundColor: 'rgba(186,218,255,.95)', fontSize: '13px', flex: 1, fontFamily: 'var(--font-body)' }}>INVITE BY TEXT</span>
              </button>
              <button onClick={async () => {
                try {
                  const r = await api.post('/invites', {})
                  await navigator.clipboard?.writeText(r.data.data.link)
                  setCopied(true); setTimeout(() => setCopied(false), 2000)
                  api.get('/invites').then((res) => setInvites(res.data.data)).catch(() => {})
                } catch { /* clipboard or network said no — button just stays */ }
              }} style={{
                flex: 1, border: 0, background: 'transparent', padding: 0, display: 'flex', minHeight: '44px', cursor: 'pointer',
                filter: 'drop-shadow(0 2px 2px rgba(74,36,36,.28)) drop-shadow(0 6px 8px rgba(74,36,36,.14))',
              }}>
                <span className="tn-tape" style={{ height: '56px', padding: '0 18px', backgroundColor: 'rgba(251,247,239,.95)', fontSize: '13px', flex: 1, fontFamily: 'var(--font-body)' }}>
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
