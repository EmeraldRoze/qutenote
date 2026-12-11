import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import QEmoji from './QEmoji'
import { createPortal } from 'react-dom'
import { STATUS_EMOJI } from './Happenings'

// Your status (Emerald, Dec 3): the row on the Hi sheet is QUIET — just the
// emoji and the words (or the invitation to write some). No input, no POST
// button. Tapping it opens the drawer, where you write the status and pick
// the emoji, and one black button sets it.

interface Status { id?: string; emoji: string | null; text: string }

// The thought bubble wears the design's soft cloud; every other pick keeps
// its own art from the brand kit.
function StatusArt({ name, size }: { name: string; size: number }) {
  if (name === 'thought-bubble') {
    return <img src="/tn/emoji-cloud.png" alt="" aria-hidden width={size} height={size} style={{ objectFit: 'contain', flexShrink: 0 }} />
  }
  return <QEmoji name={name} size={size} style={{ flexShrink: 0 }} />
}

// The main-action black button (the evening package system)
const SAVE_PILL: React.CSSProperties = {
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  whiteSpace: 'nowrap', fontSize: '13px', flexShrink: 0, textTransform: 'uppercase', letterSpacing: '.12em',
  height: '48px', padding: '0 6px',
  borderStyle: 'solid', borderColor: 'transparent', borderWidth: '0 24px',
  borderImage: 'url(/tn/button-black.png) 0 160 fill / 0 24px stretch',
  color: '#F5F0E3', textShadow: '0 1px 1px rgba(0,0,0,.7)',
  fontFamily: 'var(--font-body)', fontWeight: 700,
}

// look 'facebook' (Emerald, Dec 11): Home's composer row, laid out like
// Facebook's: your round picture, a long rounded "What's on your mind" pill,
// and the status emoji on the right where Facebook keeps its photo button.
export default function StatusBox({ onPosted, look, firstName }: {
  onPosted?: (s: any) => void
  look?: 'facebook'
  firstName?: string
}) {
  const [status, setStatus] = useState<Status | null>(null)
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [emoji, setEmoji] = useState('thought-bubble')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/statuses/mine')
      .then((r) => {
        const s = r.data.data
        if (s?.text) setStatus(s)
      })
      .catch(() => {})
  }, [])

  function openEditor() {
    setText(status?.text ?? '')
    setEmoji(status?.emoji ?? 'thought-bubble')
    setError('')
    setOpen(true)
  }

  async function save() {
    if (!text.trim() || saving) return
    setSaving(true)
    setError('')
    try {
      const r = await api.post('/statuses', { emoji, text: text.trim() })
      setStatus(r.data.data)
      setOpen(false)
      onPosted?.(r.data.data)
    } catch (err: any) {
      setError(err.response?.data?.error ?? "That didn't go through. Try again.")
    } finally {
      setSaving(false)
    }
  }

  // The dashed line above the row belongs to the design: the status sits at
  // the bottom of the card, cut off by ink stitching.
  const row: React.CSSProperties = {
    borderTop: '1.5px dashed var(--outline)', paddingTop: '12px',
    display: 'flex', alignItems: 'center', gap: '10px',
  }

  const fbRow = look === 'facebook' ? (
    <div role="button" tabIndex={0} onClick={openEditor}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') openEditor() }}
      style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }}>
      {/* Dec 11: her status emoji leads on the left; the profile picture is gone */}
      <StatusArt name={status?.emoji ?? 'thought-bubble'} size={40} />
      <span style={{
        flex: 1, minWidth: 0, height: '42px', borderRadius: '21px', border: '1.5px solid rgba(17,17,17,.18)', background: '#FFFFFF',
        display: 'flex', alignItems: 'center', padding: '0 16px', boxSizing: 'border-box',
        fontFamily: 'var(--font-body)', fontSize: '16px', color: status ? 'var(--ink)' : 'var(--ink-mid)',
        overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
      }}>
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{status?.text ?? `What's on your mind${firstName ? `, ${firstName}` : ''}?`}</span>
      </span>
    </div>
  ) : null

  return (
    <>
      {fbRow ?? <div
        role="button"
        tabIndex={0}
        /* no aria-label: the spoken name is the words you can actually see,
           which is what voice control needs (Emerald, Oct 30) */
        onClick={openEditor}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') openEditor() }}
        style={{ ...row, cursor: 'pointer' }}
      >
        <StatusArt name={status?.emoji ?? 'thought-bubble'} size={40} />
        <span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' }}>Edit your status</span>
        <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '2px' }}>
          <span style={{
            fontSize: '11px', fontWeight: 700, letterSpacing: '0.14em',
            fontFamily: 'var(--font-body)', color: 'var(--ink)',
          }}>YOUR STATUS</span>
          <span style={{
            fontFamily: 'var(--font-body)', fontSize: '15px',
            color: status ? 'var(--ink)' : 'var(--ink-mid)',
            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
          }}>
            {status?.text ?? "What's going on this week?"}
          </span>
        </span>
      </div>}

      {/* A centered card now, not a bottom drawer (Emerald, Dec 11: the
          drawer slid under the nav bar and SET STATUS couldn't be tapped).
          It sits in the upper middle so the keyboard never covers it. */}
      {open && createPortal(
        <div role="dialog" aria-modal="true" aria-label="Your status" onClick={() => setOpen(false)} style={{
          position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(17,17,17,.45)',
          display: 'flex', alignItems: 'flex-start', justifyContent: 'center',
          padding: 'max(14vh, calc(env(safe-area-inset-top) + 24px)) 16px 16px',
        }}>
          <div onClick={(e) => e.stopPropagation()} style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontFamily: 'var(--font-body)', color: 'var(--ink)',
            width: '100%', maxWidth: '420px', boxSizing: 'border-box', background: '#FFFFFF', borderRadius: '20px', padding: '20px 20px 22px',
            boxShadow: '0 20px 50px rgba(17,17,17,.35)' }}>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
              <span style={{ fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '20px' }}>Your status</span>
              <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '.14em' }}>{text.length}/60</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', borderBottom: '1.5px dashed var(--outline)', paddingBottom: '10px' }}>
              <StatusArt name={emoji} size={40} />
              <input
                value={text}
                maxLength={60}
                autoFocus
                onChange={(e) => setText(e.target.value.slice(0, 60))}
                onKeyDown={(e) => { if (e.key === 'Enter') save() }}
                placeholder="What's going on this week?"
                style={{
                  flex: 1, minWidth: 0, border: 0, outline: 'none', background: 'transparent', padding: '2px 0',
                  fontFamily: 'var(--font-body)', fontSize: '16px', color: 'var(--ink)',
                }}
              />
            </div>
            {/* pick the emoji — the chosen one sits on a neon scrap */}
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'center' }}>
              {STATUS_EMOJI.map((e) => (
                <button key={e} onClick={() => setEmoji(e)} aria-label={`Status emoji ${e}`}
                  className={emoji === e ? 'tn-scrap' : undefined}
                  style={{
                    width: '44px', height: '44px', cursor: 'pointer',
                    background: emoji === e ? 'var(--btn)' : 'transparent',
                    border: 0, padding: 0, borderRadius: 0, margin: 0,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                  <StatusArt name={e} size={28} />
                </button>
              ))}
            </div>
            {error && <span style={{ fontSize: '12px', color: 'var(--error)' }}>{error}</span>}
            <button
              onClick={save}
              disabled={!text.trim() || saving}
              style={{
                alignSelf: 'center', display: 'flex', border: 0, background: 'none', padding: 0,
                cursor: 'pointer', opacity: !text.trim() || saving ? 0.4 : 1,
                filter: 'drop-shadow(0 2px 2px rgba(17,17,17,.25))',
              }}
            >
              <span className="tn-pill" style={SAVE_PILL}>{saving ? 'SETTING…' : 'SET STATUS'}</span>
            </button>
          </div>
        </div>,
        document.body,
      )}
    </>
  )
}
