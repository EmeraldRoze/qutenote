import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import QEmoji from './QEmoji'
import { STATUS_EMOJI } from './Happenings'

// Your status, Torn Paper (home.html / profile.html agree): a quiet row under
// a dashed rosy line — the 3D cloud, YOUR STATUS with the counter, the input.
// Home and Profile both tuck this row into their own paper card, so the box
// brings no card of its own any more. A status is a standing thing, not a
// post (Emerald, Oct 16): once set it shows as the row, and tapping it opens
// the editor (emoji picker + text).

interface Status { id?: string; emoji: string | null; text: string }

// The thought bubble wears the design's 3D cloud; every other pick keeps its
// own art from the brand kit.
function StatusArt({ name, size }: { name: string; size: number }) {
  if (name === 'thought-bubble') {
    return <img src="/tn/cloud.png" alt="" aria-hidden width={size} height={size} style={{ objectFit: 'contain', flexShrink: 0 }} />
  }
  return <QEmoji name={name} size={size} style={{ flexShrink: 0 }} />
}

export default function StatusBox({ onPosted }: { onPosted?: (s: any) => void }) {
  const [status, setStatus] = useState<Status | null>(null)
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState('')
  const [emoji, setEmoji] = useState('thought-bubble')
  const [pickerOpen, setPickerOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    api.get('/statuses/mine')
      .then((r) => {
        const s = r.data.data
        if (s?.text) { setStatus(s); setText(s.text); setEmoji(s.emoji ?? 'thought-bubble') }
      })
      .catch(() => {})
      .finally(() => setLoaded(true))
  }, [])

  async function save() {
    if (!text.trim() || saving) return
    setSaving(true)
    setError('')
    try {
      const r = await api.post('/statuses', { emoji, text: text.trim() })
      setStatus(r.data.data)
      setEditing(false)
      onPosted?.(r.data.data)
    } catch (err: any) {
      setError(err.response?.data?.error ?? "That didn't go through. Try again.")
    } finally {
      setSaving(false)
    }
  }

  // The dashed line above the row belongs to the design: the status sits at
  // the bottom of the card, cut off by rosy stitching.
  const row: React.CSSProperties = {
    borderTop: '1.5px dashed var(--outline)', paddingTop: '12px',
    display: 'flex', alignItems: 'center', gap: '10px',
  }
  const labelTop: React.CSSProperties = {
    display: 'flex', justifyContent: 'space-between',
    fontSize: '11px', fontWeight: 700, letterSpacing: '0.14em',
    fontFamily: 'var(--font-body)', color: 'var(--ink)',
  }

  // A status is set and we're not editing. The whole row is the tap target
  // (Emerald, Oct 27).
  if (loaded && status && !editing) {
    return (
      <div
        role="button"
        tabIndex={0}
        /* no aria-label: the spoken name is the words you can actually see,
           which is what voice control needs (Emerald, Oct 30) */
        onClick={() => setEditing(true)}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setEditing(true) }}
        style={{ ...row, cursor: 'pointer' }}
      >
        <StatusArt name={status.emoji ?? 'thought-bubble'} size={40} />
        <span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' }}>Edit</span>
        <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '2px' }}>
          <span style={labelTop}><span>YOUR STATUS</span></span>
          <span style={{ fontFamily: 'var(--font-body)', fontSize: '15px', color: 'var(--ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {status.text}
          </span>
        </span>
      </div>
    )
  }

  // No status yet, or editing: tap the cloud to pop up the picker
  // (Emerald's call: emojis hidden until you ask for them).
  return (
    // zIndex: the popup picker has to float over whatever card sits below
    // (Emerald, Oct 24); the tab bar still sits above at 50.
    <div style={{ ...row, position: 'relative', zIndex: 30, flexDirection: 'column', alignItems: 'stretch' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <button
          onClick={() => setPickerOpen((o) => !o)}
          aria-label="Pick your status emoji"
          style={{
            flexShrink: 0, width: '44px', height: '44px', border: 0, background: 'transparent',
            cursor: 'pointer', padding: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
        >
          <StatusArt name={emoji} size={40} />
        </button>
        <label style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '2px' }}>
          <span style={labelTop}>
            <span>YOUR STATUS</span>
            <span>{text.length}/60</span>
          </span>
          <input
            value={text}
            maxLength={60}
            autoFocus={editing}
            onChange={(e) => setText(e.target.value.slice(0, 60))}
            onKeyDown={(e) => { if (e.key === 'Enter') save() }}
            placeholder="What's going on this week?"
            style={{
              border: 0, outline: 'none', background: 'transparent', padding: '2px 0',
              fontFamily: 'var(--font-body)', fontSize: '15px', color: 'var(--ink)', width: '100%',
            }}
          />
        </label>
        {/* bye-bye pen (Emerald, Oct 28): the word posts it, and so does Enter */}
        <button
          onClick={save}
          disabled={!text.trim() || saving}
          aria-label="Post your status"
          style={{
            flexShrink: 0, border: 0, background: 'none', padding: 0, cursor: 'pointer',
            display: 'flex', opacity: !text.trim() || saving ? 0.4 : 1,
            filter: 'drop-shadow(0 1px 1px rgba(74,36,36,.25))',
          }}
        >
          <span className="tn-tape" style={{ height: '30px', padding: '0 12px', backgroundColor: 'rgba(238,252,78,.93)', fontSize: '11px', fontFamily: 'var(--font-body)' }}>POST</span>
        </button>
      </div>
      {/* The popup picker — only when the cloud is tapped. White paper box
          with the rosy outline; the chosen one sits on a neon yellow scrap. */}
      {pickerOpen && (
        <div style={{
          position: 'absolute', left: 0, right: 0, top: 'calc(100% + 12px)', zIndex: 40,
          background: 'var(--card)', border: '1.5px solid var(--outline)', borderRadius: '18px',
          boxShadow: '0 1px 2px rgba(74,36,36,.25), 0 10px 18px rgba(74,36,36,.25)', padding: '10px',
          display: 'flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'center',
        }}>
          {STATUS_EMOJI.map((e) => (
            <button key={e} onClick={() => { setEmoji(e); setPickerOpen(false) }} aria-label={`Status emoji ${e}`} style={{
              width: '44px', height: '44px', cursor: 'pointer',
              background: emoji === e ? 'var(--btn)' : 'transparent',
              border: emoji === e ? '1.5px solid var(--outline)' : '1.5px solid transparent',
              borderRadius: 0, /* everything sits perfectly straight and square */
              display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0,
            }}>
              <StatusArt name={e} size={28} />
            </button>
          ))}
        </div>
      )}
      {error && (
        <span style={{ fontSize: '12px', fontFamily: 'var(--font-body)', color: 'var(--error)', marginTop: '8px' }}>{error}</span>
      )}
    </div>
  )
}
