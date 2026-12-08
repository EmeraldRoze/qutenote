import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { api } from '../lib/api'
import { waxLetterSrc } from '../lib/wax'

// Account ("Deets"), Torn Paper v2 (Dec 1 package, screens/account.html +
// delete-account.html). The title scrap sits in the header beside the yellow
// caret; one full-bleed torn sheet holds your wax-heart postmark and the four
// fields with dashed rules. SAVE CHANGES is the iridescent blue pill.
// Every field is editable; username/email clashes come back as a 409 with a
// friendly message. Delete account is required by Apple, it asks the person
// to type DELETE before anything happens.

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

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0][0].toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export default function AccountSettingsPage() {
  const navigate = useNavigate()
  const { user, refreshUser, logout } = useAuth()
  const [displayName, setDisplayName] = useState(user?.displayName ?? '')
  const [username, setUsername] = useState(user?.username ?? '')
  const [email, setEmail] = useState(user?.email ?? '')
  const [birthday, setBirthday] = useState(user?.birthday ? user.birthday.slice(0, 10) : '')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [deleteText, setDeleteText] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  async function save() {
    setSaving(true)
    setError('')
    setSaved(false)
    try {
      const payload: Record<string, string> = { displayName: displayName.trim() }
      const cleanUsername = username.trim().toLowerCase().replace(/^@/, '')
      if (cleanUsername && cleanUsername !== user?.username) payload.username = cleanUsername
      const cleanEmail = email.trim()
      if (cleanEmail && cleanEmail !== user?.email) payload.email = cleanEmail
      if (birthday) payload.birthday = birthday
      await api.put('/users/me', payload)
      refreshUser?.()
      setSaved(true)
    } catch (err: any) {
      setError(err?.response?.data?.error ?? "That didn't save. Try again.")
    } finally {
      setSaving(false)
    }
  }

  async function deleteAccount() {
    if (deleteText.trim().toUpperCase() !== 'DELETE') return
    setDeleting(true)
    setDeleteError('')
    try {
      await api.delete('/account')
      logout()
      navigate('/welcome')
    } catch {
      setDeleteError("That didn't go through. Nothing was deleted, try again.")
      setDeleting(false)
    }
  }

  const canDelete = deleteText.trim().toUpperCase() === 'DELETE'

  return (
    <div style={{ minHeight: '100vh', overflowX: 'clip', display: 'flex', flexDirection: 'column' }}>
      <div style={{ maxWidth: '480px', width: '100%', margin: '0 auto', boxSizing: 'border-box', padding: '0 16px 34px', display: 'flex', flexDirection: 'column', flex: 1 }}>

        {/* Header: yellow glass caret, title inline with it */}
        <div style={{ minHeight: '108px', boxSizing: 'border-box', paddingTop: '54px', flex: 'none', display: 'grid', gridTemplateColumns: '44px 1fr auto', alignItems: 'center', gap: '12px' }}>
          <button onClick={() => navigate(-1)} aria-label="Back to Settings" style={{
            flex: 'none', width: '44px', height: '44px', marginLeft: '-10px', border: 'none', background: 'transparent',
            cursor: 'pointer', color: '#111111', padding: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <img src="/tn/back-caret.png" alt="" style={{ width: '16px', height: '23px', display: 'block', filter: 'drop-shadow(0 1px 2px rgba(17,17,17,.3))' }} />
          </button>
          <div style={{ display: 'flex', justifyContent: 'flex-start', minWidth: 0 }}>
            <h1 style={{ margin: 0, textAlign: 'left', fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '26px', lineHeight: 1.2, letterSpacing: '-0.01em', color: '#111111' }}>
              <span className="tn-scrap" style={{ backgroundColor: '#EEFC4E' }}>Deets</span>
            </h1>
          </div>
          <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', minWidth: '44px' }} />
        </div>
        <div style={{ height: '4px', flex: 'none' }} />
        <div style={{ height: '34px', flex: 'none' }} />

        {/* The one torn sheet, full bleed: your postmark, the fields */}
        <div style={{ position: 'relative', flex: 'none', margin: '0 -24px', filter: 'drop-shadow(0 6px 12px rgba(17,17,17,.10))' }}>
          <div className="tn-sheet tn-c" style={{ position: 'relative', padding: '20px 40px 22px' }}>

            {/* Your postmark: the BLACK plate (Dec 2 B/W package,
                postmark-black-a.png at 230px) rebuilt from the heartless
                black plate so everyone keeps their own wax initial. Ring
                geometry from the profile's measurements: at a 400px render
                the ring center sits at (109, 127) and the heart is 137 wide. */}
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <div style={{ position: 'relative', width: '230px' }} role="img" aria-label={`Your postmark, a wax heart seal with your initials, ${initialsOf(displayName || user?.username || '?')}`}>
                <img src="/tn/postmark-black-no-heart.png" alt="" style={{ width: '230px', height: 'auto', display: 'block' }} />
                <img src={waxLetterSrc(displayName || user?.username || '?')} alt="" style={{
                  position: 'absolute', left: `${230 * (109 / 400)}px`, top: `${230 * (127 / 400)}px`,
                  width: `${Math.round(230 * (137 / 400))}px`, transform: 'translate(-50%, -50%)',
                }} />
              </div>
            </div>

            <label style={rowStyle}>
              <span style={labelStyle}>Name</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '2px', fontSize: '17px' }}>
                <input value={displayName} onChange={(e) => { setDisplayName(e.target.value); setSaved(false) }} maxLength={50} autoComplete="name" style={fieldStyle} />
              </span>
            </label>
            <label style={rowStyle}>
              <span style={labelStyle}>Username</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '2px', fontSize: '17px' }}>
                <span style={{ fontFamily: 'var(--font-body)', color: '#111111', fontWeight: 700 }}>@</span>
                <input value={username} onChange={(e) => { setUsername(e.target.value); setSaved(false) }} maxLength={20} autoCapitalize="none" autoCorrect="off" autoComplete="username" style={fieldStyle} />
              </span>
            </label>
            <label style={rowStyle}>
              <span style={labelStyle}>Email</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '2px', fontSize: '17px' }}>
                <input type="email" value={email} onChange={(e) => { setEmail(e.target.value); setSaved(false) }} autoCapitalize="none" autoCorrect="off" autoComplete="email" style={fieldStyle} />
              </span>
            </label>
            <label style={{ ...rowStyle, borderBottom: 'none' }}>
              <span style={labelStyle}>Your birthday</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '2px', fontSize: '17px' }}>
                <input type="date" value={birthday} onChange={(e) => { setBirthday(e.target.value); setSaved(false) }} autoComplete="bday" style={fieldStyle} />
              </span>
            </label>
            <p style={{ margin: 0, marginTop: '6px', fontFamily: 'var(--font-body)', fontSize: '13px', lineHeight: 1.5, color: '#111111' }}>
              We'll send you a Qute Note when it rolls around.
            </p>
          </div>
        </div>

        {/* Bottom: status + save pill + delete link */}
        <div style={{ marginTop: 'auto', paddingTop: '32px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
          {error && (
            <p style={{ margin: 0, textAlign: 'center', fontFamily: 'var(--font-body)', fontSize: '14px', fontWeight: 700, color: 'var(--error)' }}>{error}</p>
          )}
          {saved && !error && (
            <p role="status" style={{ margin: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', fontFamily: 'var(--font-body)', fontSize: '14px', fontWeight: 700, color: '#111111' }}>
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9.5" /><path d="M8 12.5l2.7 2.7L16 9.5" /></svg>
              Saved
            </p>
          )}
          <button
            onClick={save}
            disabled={saving || !displayName.trim()}
            style={{
              border: 0, background: 'transparent', padding: 0, alignSelf: 'center',
              display: 'flex', minHeight: '44px', cursor: saving ? 'default' : 'pointer',
              opacity: saving || !displayName.trim() ? 0.6 : 1,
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
              {saving ? 'SAVING…' : 'SAVE CHANGES'}
            </span>
          </button>
          <button onClick={() => { setConfirmingDelete(true); setDeleteText(''); setDeleteError('') }} style={{
            minHeight: '44px', border: 0, background: 'transparent', cursor: 'pointer',
            display: 'flex', alignItems: 'center', fontFamily: 'var(--font-body)',
            fontSize: '14px', fontWeight: 700, color: '#111111',
            textTransform: 'none', letterSpacing: 0, textDecoration: 'underline',
          }}>
            Delete account
          </button>
        </div>
      </div>

      {/* The type-DELETE sheet: a torn-top cream sheet sliding over a dimmed page */}
      {confirmingDelete && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'flex', alignItems: 'flex-end' }}>
          <div aria-hidden="true" onClick={() => !deleting && setConfirmingDelete(false)} style={{ position: 'absolute', inset: 0, background: 'rgba(17,17,17,.38)' }} />
          <div role="dialog" aria-modal="true" aria-labelledby="del-h" style={{ position: 'relative', width: '100%', filter: 'drop-shadow(0 -6px 14px rgba(17,17,17,.25))' }}>
            <div className="tn-sheet tn-top" style={{ padding: '34px 20px calc(34px + env(safe-area-inset-bottom))', display: 'flex', flexDirection: 'column', gap: '14px', boxSizing: 'border-box' }}>
              <h2 id="del-h" style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '24px', lineHeight: 1.25, textAlign: 'center', color: '#111111' }}>Delete your account?</h2>
              <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: '14px', lineHeight: 1.5, textAlign: 'center', color: '#111111' }}>
                This erases your account, your cards and your address for good. There's no undo. Type DELETE below if you're sure.
              </p>
              <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <span style={{ position: 'absolute', width: '1px', height: '1px', overflow: 'hidden' }}>Type DELETE to confirm</span>
                <input
                  value={deleteText}
                  onChange={(e) => setDeleteText(e.target.value)}
                  placeholder="Type DELETE"
                  autoCapitalize="characters"
                  autoCorrect="off"
                  style={{
                    height: '52px', border: '1.5px dashed #111111', background: '#FFFFFF', outline: 'none',
                    padding: '0 14px', fontFamily: 'var(--font-body)', fontSize: '17px', color: '#111111',
                    textAlign: 'center', width: '100%', boxSizing: 'border-box',
                  }}
                />
              </label>
              {deleteError && (
                <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: '13px', textAlign: 'center', fontWeight: 700, color: 'var(--error)' }}>{deleteError}</p>
              )}
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center', justifyContent: 'center' }}>
                <button onClick={() => setConfirmingDelete(false)} disabled={deleting} style={{
                  border: 0, background: 'transparent', padding: 0, cursor: 'pointer',
                  display: 'flex', justifyContent: 'center', minHeight: '44px',
                  filter: 'drop-shadow(0 2px 2px rgba(17,17,17,.28)) drop-shadow(0 6px 8px rgba(17,17,17,.14))',
                }}>
                  <span className="tn-pill" style={{
                    height: '56px', padding: '0 6px', fontSize: '13px', flexShrink: 0,
                    fontFamily: 'var(--font-body)', textTransform: 'uppercase', letterSpacing: '.12em',
                    borderStyle: 'solid', borderColor: 'transparent', borderWidth: '0 28px',
                    borderImage: 'url(/tn/button-white.png) 0 130 fill / 0 28px stretch',
                    color: '#111111', textShadow: '0 1px 0 rgba(255,255,255,.6)',
                  }}>NEVER MIND</span>
                </button>
                <button
                  onClick={deleteAccount}
                  disabled={deleting || !canDelete}
                  style={{
                    border: 0, background: 'transparent', padding: 0,
                    cursor: deleting || !canDelete ? 'default' : 'pointer',
                    display: 'flex', justifyContent: 'center', minHeight: '44px', opacity: deleting || !canDelete ? 0.5 : 1,
                    filter: 'drop-shadow(0 2px 2px rgba(17,17,17,.28)) drop-shadow(0 6px 8px rgba(17,17,17,.14))',
                  }}
                >
                  <span className="tn-pill" style={{
                    height: '56px', padding: '0 6px', fontSize: '13px', flexShrink: 0,
                    fontFamily: 'var(--font-body)', textTransform: 'uppercase', letterSpacing: '.12em',
                    borderStyle: 'solid', borderColor: 'transparent', borderWidth: '0 28px',
                    borderImage: 'url(/tn/button-black.png) 0 160 fill / 0 28px stretch',
                    color: '#F5F0E3', textShadow: '0 1px 1px rgba(0,0,0,.7)',
                  }}>
                    {deleting ? 'DELETING…' : 'DELETE IT'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
