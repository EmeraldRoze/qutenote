import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'

// The bell on your profile: what actually happened, Torn Paper December 1
// (alerts.html): the back button is the small yellow glass caret (no circle),
// sitting in line with "What happened" and its yellow scrap; the 3D bell
// sits in the header row at the right end (December 2 evening, alerts.html),
// and every note sits on ONE full-bleed torn cream
// sheet with dashed rosy lines between them. The switches for what you want
// to hear about live in Settings (Emerald, Oct 29).

interface Note {
  id: string
  type: string
  title: string
  body: string
  isRead: boolean
  createdAt: string
}

// Each kind of note leads with its 3D object from the design package.
const NOTE_ART: Record<string, string> = {
  NOTE_SENT: '/tn/mailbox-1.png',
  NOTE_INCOMING: '/tn/mailbox-2.png',
  OCCASION_REMINDER: '/tn/cake-3.png',
  STREAK_NUDGE: '/tn/bell.png',
  BADGE_EARNED: '/tn/bell.png',
  PASS_IT_FORWARD_RECEIVED: '/tn/present.png',
  NEW_FOLLOWER: '/tn/emoji-bunny-friends.png',
  ARTIST_APPLICATION: '/tn/paint-palette.png',
  ARTIST_APPROVED: '/tn/paint-palette.png',
  ARTIST_CARD_APPROVED: '/tn/paint-palette.png',
  ARTIST_CARD_SENT: '/tn/paint-palette.png',
}

function whenPosted(iso: string): string {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (mins < 2) return 'just now'
  if (mins < 60) return `${mins} minutes ago`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`
  const days = Math.round(hours / 24)
  if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`
  const weeks = Math.round(days / 7)
  return `${weeks} week${weeks === 1 ? '' : 's'} ago`
}

export default function NotificationsPage() {
  const navigate = useNavigate()
  const [notes, setNotes] = useState<Note[] | null>(null)

  useEffect(() => {
    api.get('/notifications')
      .then((r) => {
        setNotes(r.data.data)
        // she is looking at them, so they are checked
        if (r.data.data.some((n: Note) => !n.isRead)) {
          api.post('/notifications/read')
            .then(() => window.dispatchEvent(new Event('qn-notifications-read')))
            .catch(() => {})
        }
      })
      .catch(() => setNotes([]))
  }, [])

  return (
    <div style={{ minHeight: '100vh', paddingBottom: '40px' }}>
      <div style={{ maxWidth: '480px', margin: '0 auto', padding: '14px 20px 0' }}>

        {/* The header row from alerts.html: the yellow glass caret (no circle)
            sitting in line with the title. */}
        <div style={{ display: 'grid', gridTemplateColumns: '44px 1fr auto', alignItems: 'center', gap: '12px' }}>
          <button onClick={() => navigate(-1)} aria-label="Back" style={{
            flex: 'none', width: '44px', height: '44px', marginLeft: '-10px',
            background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink)', padding: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <img src="/tn/back-caret-glass.png" alt="" style={{ width: '16px', height: '23px', display: 'block', filter: 'drop-shadow(0 1px 1px rgba(17,17,17,.22))' }} />
          </button>
          <div style={{ display: 'flex', justifyContent: 'flex-start', minWidth: 0 }}>
            <h1 style={{ margin: 0, textAlign: 'left', fontSize: '26px', fontFamily: 'var(--font-display)', fontWeight: 300, lineHeight: 1.2, letterSpacing: '-0.01em', color: 'var(--ink)' }}>
              What <span className="tn-scrap" style={{ backgroundColor: 'var(--btn)' }}>happened</span>
            </h1>
          </div>
          {/* December 2 evening (alerts.html): the 3D bell sits IN the header
              row, at the right end, not floating below it */}
          <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', alignItems: 'center', minWidth: '44px' }}>
            <img className="tn-obj" src="/tn/bell.png" alt="" style={{ display: 'block', width: '46px', height: 'auto' }} />
          </div>
        </div>

        {/* more breathing room before the sheet (December 1) */}
        <div style={{ height: '34px' }} />

        {notes === null ? (
          <p style={{ textAlign: 'center', color: 'var(--ink)', fontSize: '14px', padding: '40px 0', fontFamily: 'var(--font-body)' }}>Loading…</p>
        ) : notes.length === 0 ? (
          <p style={{ textAlign: 'center', color: 'var(--ink)', fontSize: '14px', padding: '40px 10px', fontFamily: 'var(--font-body)', lineHeight: 1.5 }}>
            Nothing yet. When a QT accepts you, a card lands, or a birthday is close, it shows up here.
          </p>
        ) : (
          /* ONE real torn cream sheet, full bleed off both sides (December 1);
             .tn-sheet self-bleeds, no underlay behind it any more */
          <div style={{ position: 'relative', margin: '0 -28px', filter: 'drop-shadow(0 6px 12px rgba(17,17,17,.10))' }}>
            <div className="tn-sheet tn-b" style={{ position: 'relative', padding: '6px 40px 8px' }}>
              {notes.map((n, i) => (
                <div key={n.id} style={{
                  display: 'flex', gap: '12px', padding: '14px 0',
                  borderBottom: i === notes.length - 1 ? 'none' : '1.5px dashed var(--outline)',
                }}>
                  <img src={NOTE_ART[n.type] ?? '/tn/bell.png'} alt="" style={{ width: '40px', height: '40px', objectFit: 'contain', flex: 'none' }} />
                  <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '3px' }}>
                    <b style={{ fontFamily: 'var(--font-body)', fontSize: '15px', color: 'var(--ink)' }}>{n.title}</b>
                    <span style={{ fontFamily: 'var(--font-body)', fontSize: '14px', lineHeight: 1.45, color: 'var(--ink)' }}>{n.body}</span>
                    <span style={{ fontFamily: 'var(--font-body)', fontSize: '12px', color: 'var(--ink-mid)' }}>{whenPosted(n.createdAt)}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
