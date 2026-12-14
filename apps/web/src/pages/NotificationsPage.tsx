import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { gemForMonth } from '../lib/hearts'
import TabBar from '../components/TabBar'

// The bell on your profile: what actually happened, Torn Paper December 1
// (alerts.html): the back button is the small yellow glass caret (no circle),
// sitting in line with "What happened" and its yellow scrap; the 3D bell
// sits in the header row at the right end (December 2 evening, alerts.html),
// and every note sits on ONE full-bleed torn cream
// sheet with dashed rosy lines between them. The switches for what you want
// to hear about live in Settings (Emerald, Oct 29). Dec 13: dividers are the ruled-paper line (1px #CFCFCF), not dashes.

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
  FRIEND_STATUS: '/tn/emoji-bunny-friends.png',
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
  // Dec 13: the bell is a nav tab now and holds EVERYTHING (her four picks):
  // friend requests with accept/decline, birthdays coming up, and the feed below
  const [requests, setRequests] = useState<{ requestId: string; username: string; displayName: string }[]>([])
  const [bdays, setBdays] = useState<{ id: string; username: string; displayName: string; month: number; days: number }[]>([])
  useEffect(() => {
    api.get('/connections/requests').then((r) => setRequests(r.data.data ?? [])).catch(() => {})
    api.get('/connections').then((r) => {
      const now = new Date(); const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
      const soon = (r.data.data ?? []).filter((c: any) => c.birthdayMonth && c.birthdayDay).map((c: any) => {
        let next = new Date(now.getFullYear(), c.birthdayMonth - 1, c.birthdayDay)
        if (next < today) next = new Date(now.getFullYear() + 1, c.birthdayMonth - 1, c.birthdayDay)
        return { id: c.id, username: c.username, displayName: c.displayName, month: c.birthdayMonth, days: Math.round((+next - +today) / 86400000) }
      }).filter((c: any) => c.days <= 14).sort((a: any, b: any) => a.days - b.days)
      setBdays(soon)
    }).catch(() => {})
  }, [])
  async function answer(requestId: string, yes: boolean) {
    setRequests((rs) => rs.filter((r) => r.requestId !== requestId))
    await api.post(`/connections/${yes ? 'accept' : 'decline'}/${requestId}`).catch(() => {})
  }
  const pill = (dark: boolean): React.CSSProperties => ({
    height: '34px', padding: '0 14px', borderRadius: '17px', border: '1.5px solid #111111', cursor: 'pointer',
    background: dark ? '#111111' : '#FFFFFF', color: dark ? '#FFFFFF' : '#111111',
    fontFamily: 'var(--font-body)', fontSize: '12px', fontWeight: 700, letterSpacing: '0.08em',
  })
  const sectionTitle: React.CSSProperties = { margin: '0 0 10px', fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '18px', color: 'var(--ink)' }
  const rowStyle: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 0', borderBottom: '1px solid #CFCFCF' }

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
    <div style={{ minHeight: '100vh', paddingBottom: '140px' }}>
      <div style={{ maxWidth: '480px', margin: '0 auto', padding: '14px 20px 0' }}>

        {/* The header row from alerts.html: the yellow glass caret (no circle)
            sitting in line with the title. */}
        <div style={{ display: 'grid', gridTemplateColumns: '44px 1fr auto', alignItems: 'center', gap: '12px' }}>
          <button onClick={() => navigate(-1)} aria-label="Back" style={{ visibility: 'hidden',
            flex: 'none', width: '44px', height: '44px', marginLeft: '-10px',
            background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink)', padding: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <img src="/tn/back-caret.png" alt="" style={{ width: '16px', height: '23px', display: 'block', filter: 'drop-shadow(0 1px 2px rgba(17,17,17,.3))' }} />
          </button>
          <div style={{ display: 'flex', justifyContent: 'flex-start', minWidth: 0 }}>
            <h1 style={{ margin: 0, textAlign: 'left', fontSize: '26px', fontFamily: 'var(--font-display)', fontWeight: 300, lineHeight: 1.2, letterSpacing: '-0.01em', color: 'var(--ink)' }}>
              {/* her Dec 13 rename */}<span className="tn-scrap" style={{ backgroundColor: 'var(--btn)' }}>Happenings</span>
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

        {requests.length > 0 && (
          <section style={{ marginBottom: '26px' }}>
            <h2 style={sectionTitle}>Friend requests</h2>
            {requests.map((r) => (
              <div key={r.requestId} style={rowStyle}>
                <button onClick={() => navigate(`/profile/${r.username}`)} style={{ flex: 1, minWidth: 0, border: 0, background: 'none', padding: 0, textAlign: 'left', cursor: 'pointer', fontFamily: 'var(--font-body)', fontSize: '15px', fontWeight: 700, color: 'var(--ink)' }}>{r.displayName}</button>
                <button onClick={() => answer(r.requestId, false)} style={pill(false)}>DECLINE</button>
                <button onClick={() => answer(r.requestId, true)} style={pill(true)}>ACCEPT</button>
              </div>
            ))}
          </section>
        )}

        {bdays.length > 0 && (
          <section style={{ marginBottom: '26px' }}>
            <h2 style={sectionTitle}>Birthdays coming up</h2>
            {bdays.map((b) => (
              <div key={b.id} style={rowStyle}>
                <img src={gemForMonth(b.month)} alt="" style={{ width: '40px', height: '40px', objectFit: 'contain', flex: 'none' }} />
                <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                  <b style={{ fontFamily: 'var(--font-body)', fontSize: '15px', color: 'var(--ink)' }}>{b.displayName}</b>
                  <span style={{ fontFamily: 'var(--font-body)', fontSize: '12px', color: 'var(--ink-mid)' }}>{b.days === 0 ? 'Bday today!' : b.days === 1 ? 'Bday tomorrow' : `Bday in ${b.days} days`}</span>
                </span>
                <button onClick={() => navigate(`/send?toId=${b.id}&toName=${encodeURIComponent(b.displayName)}`)} style={pill(true)}>SEND A CARD</button>
              </div>
            ))}
          </section>
        )}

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
                  borderBottom: i === notes.length - 1 ? 'none' : '1px solid #CFCFCF',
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
      <TabBar />
    </div>
  )
}
