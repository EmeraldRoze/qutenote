import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'

// Scheduled cards (Settings → Scheduled cards): everything waiting to mail,
// editable or cancelable until the day it goes to print.
// Torn Paper v2, Dec 1 (QuteNote-TornPaper/screens/scheduled.html): yellow
// caret back with the title in line, the full-bleed torn sheet for the empty
// state, and SEND A CARD on the neon yellow pill.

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

// White paper card floating on the soft shadow (Emerald, Dec 1: no outline,
// square corners)
const paperCard: React.CSSProperties = {
  background: 'var(--card)',
  boxShadow: 'var(--float-shadow)',
}
// Dotted outline pill: white with the dashed rosy outline (v2 — no solid
// rose outlines anywhere)
const pill: React.CSSProperties = {
  flex: 1, minHeight: '44px', borderRadius: '22px', border: '1.5px dashed var(--outline)',
  background: 'var(--card)', color: 'var(--ink)', cursor: 'pointer', boxSizing: 'border-box',
  fontFamily: 'var(--font-body)', fontWeight: 700, fontSize: '13px', letterSpacing: '0.1em',
}
// SEND A CARD is the star button here (B/W package, Dec 2 evening) —
// geometry verbatim from scheduled.html: a fixed 141x96 star, white
// letters that wrap inside it.
const pillBtn: React.CSSProperties = {
  border: 0, padding: 0, background: 'transparent', display: 'flex', minHeight: '44px',
  cursor: 'pointer', fontFamily: 'inherit', justifyContent: 'center',
  filter: 'drop-shadow(0 2px 2px rgba(17,17,17,.28)) drop-shadow(0 6px 8px rgba(17,17,17,.14))',
}
// SEND A CARD here stays a keyboard button (December 8, scheduled.html keeps
// the black 9-slice: it is the one main action at the bottom of the screen).
// The star button is retired.
const blackButton: React.CSSProperties = {
  display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  height: '56px', padding: '0 6px', boxSizing: 'border-box', whiteSpace: 'nowrap', border: 0,
  borderStyle: 'solid', borderColor: 'transparent', borderWidth: '0 28px',
  borderImage: 'url(/tn/button-black.png) 0 160 fill / 0 28px stretch',
  color: '#F5F0E3', textShadow: '0 1px 1px rgba(0,0,0,.7)',
  fontFamily: 'var(--font-body)', fontWeight: 700, fontSize: '13px',
  letterSpacing: '.12em', textTransform: 'uppercase',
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

        {/* The yellow glass caret, no circle, with the title in line (v2) */}
        <div style={{ display: 'grid', gridTemplateColumns: '44px 1fr auto', alignItems: 'center', gap: '12px' }}>
          <button onClick={() => navigate(-1)} aria-label="Back" style={{
            flex: 'none', width: '44px', height: '44px', marginLeft: '-10px', border: 'none',
            background: 'none', color: 'var(--ink)', cursor: 'pointer', padding: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <img src="/tn/back-caret.png" alt="" style={{ width: '16px', height: '23px', display: 'block', filter: 'drop-shadow(0 1px 2px rgba(17,17,17,.3))' }} />
          </button>
          <div style={{ display: 'flex', justifyContent: 'flex-start', minWidth: 0 }}>
            <h1 style={{ margin: 0, textAlign: 'left', fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '26px', lineHeight: 1.2, letterSpacing: '-0.01em', color: 'var(--ink)' }}>
              Scheduled <span className="tn-scrap" style={{ backgroundColor: 'var(--btn)' }}>cards</span>
            </h1>
          </div>
        </div>

        <p style={{ margin: '26px 0 0', fontFamily: 'var(--font-body)', fontSize: '14px', lineHeight: 1.5, color: 'var(--ink)' }}>
          Cards waiting for their moment. We mail each one a few days ahead so it lands close to the date. You can edit it until it goes to print.
        </p>

        {error && <p style={{ margin: '14px 0 0', fontSize: '13px', fontFamily: 'var(--font-body)', color: 'var(--error)' }}>{error}</p>}

        {notes === null ? (
          <p style={{ textAlign: 'center', color: 'var(--ink-mid)', fontFamily: 'var(--font-body)', fontSize: '14px', padding: '30px 0' }}>One sec…</p>
        ) : notes.length === 0 ? (
          /* The one torn sheet on this screen — full bleed, both sides (v2) */
          <div style={{ position: 'relative', margin: '36px -24px 0', filter: 'drop-shadow(0 6px 12px rgba(17,17,17,.10))' }}>
            <div className="tn-sheet tn-c" style={{ position: 'relative', padding: '20px 40px 22px' }}>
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
            <div key={n.id} style={{ ...paperCard, padding: '14px 16px', marginTop: '32px' }}>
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
                  border: `1.5px dashed ${cancelArmed === n.id ? 'var(--error)' : 'var(--outline)'}`,
                  background: cancelArmed === n.id ? 'var(--error-pale)' : 'var(--card)',
                  color: cancelArmed === n.id ? 'var(--error)' : 'var(--ink-mid)',
                }}>
                  {cancelArmed === n.id ? 'Tap again to cancel' : 'Cancel card'}
                </button>
              </div>
            </div>
          ))
        )}

        {/* SEND A CARD on the star button, pinned to the bottom (Dec 2) */}
        <div style={{ marginTop: 'auto', paddingTop: '32px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <button onClick={() => navigate('/send')} style={pillBtn}>
            <span className="tn-pill" style={blackButton}>SEND A CARD</span>
          </button>
        </div>
      </div>
    </div>
  )
}
