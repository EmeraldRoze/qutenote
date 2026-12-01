import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { enableReminders, remindersEnabled } from '../lib/push'
import { isNativeApp } from '../lib/native'

// Notifications — Torn Paper redesign (screens/notifications.html).
// The bell sits beside the scrap title, "Everything" lives in a flat
// slate-shadowed box, and the five switches share one full-bleed torn sheet.

interface Prefs {
  notifyBirthdays: boolean
  notifyFriendSentCard: boolean
  notifyFriendRequestAccepted: boolean
  notifyInviteUsed: boolean
  notifyFriendStatusUpdate: boolean
}

const ROWS: { key: keyof Prefs; label: string; detail: string }[] = [
  { key: 'notifyBirthdays', label: 'Birthday reminders', detail: "A nudge 7 days before someone's important date" },
  { key: 'notifyFriendSentCard', label: 'Someone sent you a card', detail: "The moment a friend's card is on its way" },
  { key: 'notifyFriendRequestAccepted', label: 'QT request accepted', detail: 'When someone accepts your request to connect' },
  { key: 'notifyInviteUsed', label: 'Invite link used', detail: 'When someone you invited shares their address' },
  { key: 'notifyFriendStatusUpdate', label: 'Friend status updates', detail: "When a QT shares what's new with them" },
]

function PaperSwitch({ on, onToggle, label }: { on: boolean; onToggle: () => void; label: string }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={onToggle}
      style={{
        flex: 'none', width: '52px', height: '32px', borderRadius: '16px',
        border: '1.5px solid #4A2424', background: on ? '#EEFC4E' : '#F7F0E3',
        position: 'relative', cursor: 'pointer', padding: 0, transition: 'background 0.15s',
      }}
    >
      <span style={{
        position: 'absolute', top: '3px', left: on ? '24px' : '3px',
        width: '24px', height: '24px', borderRadius: '50%', background: '#FFFDF8',
        boxShadow: '0 1px 2px rgba(74,36,36,.3)', transition: 'left 0.15s ease',
      }} />
    </button>
  )
}

export default function NotificationPreferencesPage() {
  const navigate = useNavigate()
  const [prefs, setPrefs] = useState<Prefs | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/users/me/notification-preferences').then((r) => setPrefs(r.data.data)).catch(() => setError("Couldn't load your preferences."))
  }, [])

  async function toggle(key: keyof Prefs) {
    if (!prefs) return
    const next = { ...prefs, [key]: !prefs[key] }
    setPrefs(next)
    try {
      await api.put('/users/me/notification-preferences', { [key]: next[key] })
      // Turning a preference ON should also register this phone for pushes —
      // the preferences mean nothing if the device never signed up for alerts.
      if (next[key] && isNativeApp && !remindersEnabled()) enableReminders().catch(() => {})
    } catch {
      setPrefs(prefs)
      setError("That didn't save. Try again.")
    }
  }

  // The "I wanna know about everything" switch: all five on, or all five off.
  const allOn = !!prefs && ROWS.every((r) => prefs[r.key])
  async function toggleAll() {
    if (!prefs) return
    const value = !allOn
    const next = Object.fromEntries(ROWS.map((r) => [r.key, value])) as unknown as Prefs
    setPrefs(next)
    try {
      await api.put('/users/me/notification-preferences', next)
      if (value && isNativeApp && !remindersEnabled()) enableReminders().catch(() => {})
    } catch {
      setPrefs(prefs)
      setError("That didn't save. Try again.")
    }
  }

  return (
    <div style={{ minHeight: '100vh', overflowX: 'clip', display: 'flex', flexDirection: 'column' }}>
      <div style={{ maxWidth: '480px', width: '100%', margin: '0 auto', boxSizing: 'border-box', padding: '0 16px 34px', display: 'flex', flexDirection: 'column', flex: 1 }}>

        {/* Header: back circle */}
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

        {/* Scrap title with the bell beside it */}
        <div style={{ position: 'relative', paddingRight: '60px' }}>
          <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '30px', lineHeight: 1.2, letterSpacing: '-0.01em', color: '#4A2424' }}>
            <span className="tn-scrap" style={{ backgroundColor: '#EEFC4E' }}>Notifications</span>
          </h1>
          <img className="tn-obj" src="/tn/bell.png" alt="" style={{ position: 'absolute', width: '52px', height: 'auto', zIndex: 3, right: '4px', top: '-12px' }} />
        </div>

        <div style={{ height: '22px', flex: 'none' }} />

        {error && <p style={{ margin: '0 0 14px', fontSize: '13px', fontFamily: 'var(--font-body)', fontWeight: 700, color: 'var(--error)' }}>{error}</p>}

        {!prefs ? (
          <p style={{ textAlign: 'center', fontFamily: 'var(--font-body)', color: '#8C6A60', fontSize: '14px', padding: '40px 0' }}>Loading…</p>
        ) : (
          <>
            {/* Master switch in its flat slate-shadowed box */}
            <div className="tn-flat" style={{ position: 'relative', flex: 'none', padding: '6px 18px', backgroundColor: '#FFFDF8', boxShadow: '5px 5px 0 #495F68' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minHeight: '64px', padding: '10px 0' }}>
                <span style={{ display: 'flex', flexDirection: 'column', gap: '2px', flex: 1 }}>
                  <b style={{ fontFamily: 'var(--font-body)', fontSize: '15px', color: '#4A2424' }}>Everything</b>
                  <span style={{ fontFamily: 'var(--font-body)', fontSize: '13px', lineHeight: 1.4, color: '#4A2424' }}>I wanna know about all of it</span>
                </span>
                <PaperSwitch on={allOn} onToggle={toggleAll} label={`Turn everything ${allOn ? 'off' : 'on'}`} />
              </div>
            </div>

            <div style={{ height: '22px', flex: 'none' }} />

            {/* The five switches on one full-bleed torn sheet */}
            <div style={{ position: 'relative', flex: 'none', margin: '0 -24px', filter: 'drop-shadow(0 1px 1px rgba(74,36,36,.22)) drop-shadow(0 9px 14px rgba(74,36,36,.22))' }}>
              <div aria-hidden="true" className="tn-u tn-ua" style={{ position: 'absolute', inset: '-2px 0' }} />
              <div className="tn-sheet tn-a" style={{ position: 'relative', padding: '12px 40px 14px' }}>
                {ROWS.map((row, i) => (
                  <div key={row.key} style={{
                    display: 'flex', alignItems: 'center', gap: '12px', minHeight: '64px', padding: '10px 0',
                    borderBottom: i < ROWS.length - 1 ? '1.5px dashed #B4897A' : 'none',
                  }}>
                    <span style={{ display: 'flex', flexDirection: 'column', gap: '2px', flex: 1 }}>
                      <b style={{ fontFamily: 'var(--font-body)', fontSize: '15px', color: '#4A2424' }}>{row.label}</b>
                      <span style={{ fontFamily: 'var(--font-body)', fontSize: '13px', lineHeight: 1.4, color: '#4A2424' }}>{row.detail}</span>
                    </span>
                    <PaperSwitch on={prefs[row.key]} onToggle={() => toggle(row.key)} label={`Turn ${row.label} ${prefs[row.key] ? 'off' : 'on'}`} />
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
