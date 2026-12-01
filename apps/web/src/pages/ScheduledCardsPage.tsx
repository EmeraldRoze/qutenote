import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import QIcon from '../components/QIcon'

// Scheduled cards (Settings → Scheduled cards): everything waiting to mail,
// editable or cancelable until the day it goes to print.
// Torn Paper restyle (QuteNote-TornPaper/screens/scheduled.html).

interface ScheduledNote {
  id: string
  noteText: string
  scheduledFor: string
  mailAt: string
  recipient: { id: string; displayName: string; username: string }
}

function pretty(d: string) {
  return new Date(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

// White paper card (the design package's .c-card)
const paperCard: React.CSSProperties = {
  background: 'var(--card)', border: '1px solid rgba(74,36,36,.12)', borderRadius: '20px',
  boxShadow: '0 1px 2px rgba(74,36,36,.05), 0 10px 24px rgba(74,36,36,.06)',
}
// White pill with a rosy brown outline (the design package's pill button)
const pill: React.CSSProperties = {
  flex: 1, minHeight: '44px', borderRadius: '22px', border: '1.5px solid var(--outline)',
  background: 'var(--card)', color: 'var(--ink)', cursor: 'pointer', boxSizing: 'border-box',
  fontFamily: 'var(--font-body)', fontWeight: 700, fontSize: '13px', letterSpacing: '0.1em',
}

export default function ScheduledCardsPage() {
  const navigate = useNavigate()
  const [notes, setNotes] = useState<ScheduledNote[] | null>(null)
  const [cancelArmed, setCancelArmed] = useState<string | null>(null)
  const [error, setError] = useState('')

  function load() {
    api.get('/notes/scheduled').then((r) => setNotes(r.data.data)).catch(() => setNotes([]))
  }
  useEffect(load, [])

  async function cancel(id: string) {
    if (cancelArmed !== id) {
      setCancelArmed(id)
      setTimeout(() => setCancelArmed((c) => (c === id ? null : c)), 4000)
      return
    }
    try {
      await api.delete(`/notes/${id}`)
      setCancelArmed(null)
      load()
    } catch (err: any) {
      setError(err.response?.data?.error ?? "That didn't work. Try again.")
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <div style={{ flex: 1, width: '100%', maxWidth: '480px', margin: '0 auto', boxSizing: 'border-box', padding: '14px 16px 34px', display: 'flex', flexDirection: 'column' }}>

        {/* Back button floats on the paper — no nav bar in the torn paper world */}
        <div style={{ display: 'grid', gridTemplateColumns: '44px 1fr auto', alignItems: 'center', gap: '12px' }}>
          <button onClick={() => navigate(-1)} aria-label="Back" style={{
            flex: 'none', width: '44px', height: '44px', borderRadius: '50%', border: 'none',
            background: 'var(--cream)', color: 'var(--ink)', cursor: 'pointer', padding: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 1px 2px rgba(74,36,36,.3), 0 6px 12px rgba(74,36,36,.18)',
          }}>
            <QIcon name="chevron-left" size={18} />
          </button>
        </div>

        <h1 style={{ margin: '18px 0 0', fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '30px', lineHeight: 1.2, letterSpacing: '-0.01em', color: 'var(--ink)' }}>
          Scheduled <span className="tn-scrap" style={{ backgroundColor: 'var(--btn)' }}>cards</span>
        </h1>

        <p style={{ margin: '14px 0 0', fontFamily: 'var(--font-body)', fontSize: '14px', lineHeight: 1.5, color: 'var(--ink)' }}>
          Cards waiting for their moment. We mail each one a few days ahead so it lands close to the date. You can edit it until it goes to print.
        </p>

        {error && <p style={{ margin: '14px 0 0', fontSize: '13px', fontFamily: 'var(--font-body)', color: 'var(--error)' }}>{error}</p>}

        {notes === null ? (
          <p style={{ textAlign: 'center', color: 'var(--ink-mid)', fontFamily: 'var(--font-body)', fontSize: '14px', padding: '30px 0' }}>One sec…</p>
        ) : notes.length === 0 ? (
          /* The one torn sheet on this screen */
          <div style={{ position: 'relative', marginTop: '24px', filter: 'drop-shadow(0 1px 1px rgba(74,36,36,.22)) drop-shadow(0 9px 14px rgba(74,36,36,.22))' }}>
            <div aria-hidden className="tn-u tn-uc" style={{ position: 'absolute', inset: '-2px' }} />
            <div className="tn-sheet tn-c" style={{ position: 'relative', padding: '20px 20px 22px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '12px', padding: '6px 0' }}>
                <img className="tn-obj" src="/tn/calendar.png" alt="" style={{ width: '96px', height: 'auto' }} />
                <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '20px', lineHeight: 1.25, color: 'var(--ink)' }}>Nothing scheduled yet.</h2>
                <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: '14px', lineHeight: 1.5, color: 'var(--ink)' }}>
                  When you send a card, pick “Schedule it” and we’ll hold it for the big day.
                </p>
              </div>
            </div>
          </div>
        ) : (
          notes.map((n) => (
            <div key={n.id} style={{ ...paperCard, padding: '14px 16px', marginTop: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '10px' }}>
                <span style={{ fontFamily: 'var(--font-body)', fontSize: '16px', fontWeight: 700, color: 'var(--ink)' }}>
                  To {n.recipient.displayName}
                </span>
                <span className="tn-scrap" style={{ backgroundColor: 'var(--btn)', fontFamily: 'var(--font-body)', fontSize: '13px', fontWeight: 700, whiteSpace: 'nowrap', color: 'var(--ink)' }}>
                  {pretty(n.scheduledFor)}
                </span>
              </div>
              <p style={{ margin: '6px 0 2px', fontFamily: 'var(--font-body)', fontSize: '14px', color: 'var(--ink-mid)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                “{n.noteText}”
              </p>
              <p style={{ margin: '0 0 10px', fontFamily: 'var(--font-body)', fontSize: '12px', color: 'var(--ink-mid)' }}>
                Mails around {pretty(n.mailAt)}
              </p>
              {/* two buttons, side by side, never stacked */}
              <div style={{ display: 'flex', gap: '10px' }}>
                <button onClick={() => navigate(`/send?edit=${n.id}`)} style={pill}>
                  Edit
                </button>
                <button onClick={() => cancel(n.id)} style={{
                  ...pill,
                  border: `1.5px solid ${cancelArmed === n.id ? 'var(--error)' : 'var(--outline)'}`,
                  background: cancelArmed === n.id ? 'var(--error-pale)' : 'var(--card)',
                  color: cancelArmed === n.id ? 'var(--error)' : 'var(--ink-mid)',
                }}>
                  {cancelArmed === n.id ? 'Tap again to cancel' : 'Cancel card'}
                </button>
              </div>
            </div>
          ))
        )}

        {/* SEND A CARD tape, pinned to the bottom of the page like the design */}
        <div style={{ marginTop: 'auto', paddingTop: '18px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <button onClick={() => navigate('/send')} style={{
            display: 'flex', minHeight: '44px', border: 'none', background: 'none', padding: 0, cursor: 'pointer',
            filter: 'drop-shadow(0 2px 2px rgba(74,36,36,.28)) drop-shadow(0 6px 8px rgba(74,36,36,.14))',
          }}>
            <span className="tn-tape" style={{ height: '56px', padding: '0 18px', backgroundColor: 'rgba(186,218,255,.95)', fontSize: '15px', flex: 1, fontFamily: 'var(--font-body)' }}>
              SEND A CARD
            </span>
          </button>
        </div>
      </div>
    </div>
  )
}
