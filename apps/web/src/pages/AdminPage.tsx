import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { feelSnap, feelSuccess } from '../lib/touchFeel'

interface LaunchSignup { id: string; email: string; name: string | null; source: string | null; createdAt: string }

// The launch list as a spreadsheet file, built right in the browser —
// opens in Numbers, Excel, or Google Sheets.
function downloadLaunchSheet(rows: LaunchSignup[]) {
  const esc = (v: string | null) => '"' + String(v ?? '').replace(/"/g, '""') + '"'
  const csv = ['Name,Email,Signed up,Where from', ...rows.map((r) =>
    [esc(r.name), esc(r.email), esc(r.createdAt.slice(0, 10)), esc(r.source)].join(','),
  )].join('\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'qutenote-launch-list.csv'
  a.click()
  URL.revokeObjectURL(url)
}

// The printable card. This used to be a window.open with the login token
// pasted into the web address, which left a thirty-day admin session sitting
// in the address bar, the browser history and the logs of every machine in
// between. Fetching it the ordinary way sends the login in a header where
// nothing records it, and the file still lands in Downloads.
// kind 'card' = the 6 x 8 card (8 x 6 in, landscape on the sheet) from Ryan's template, centred on US Letter.
async function downloadNotePdf(noteId: string, kind: 'pdf' | 'card-pdf' = 'pdf', q = ''): Promise<void> {
  const res = await api.get(`/admin/notes/${noteId}/${kind}${q}`, { responseType: 'blob' })
  const url = URL.createObjectURL(res.data as Blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `qutenote-${kind === 'card-pdf' ? 'card-' : ''}${noteId.slice(0, 8)}.pdf`
  a.click()
  URL.revokeObjectURL(url)
}

// What Ryan prints on (Emerald, Dec 16): the sheet and how the back is made,
// remembered on this computer. 'roll' = 17 x 13 slices of his roll, 4 cards each.
type Sheet = 'letter' | 'card' | 'roll'
type Back = 'ink' | 'pen' | 'laser'
const SHEETS: [Sheet, string][] = [['letter', 'LETTER'], ['card', '8 x 6'], ['roll', '17 x 13 ROLL']]
const BACKS: [Back, string][] = [['ink', 'INK'], ['pen', 'PEN'], ['laser', 'LASER']]

// The ticked cards (or, with none ticked, every card waiting) as one PDF.
async function downloadSheets(ids: string[], sheet: Sheet, back: Back, side: 'front' | 'back'): Promise<boolean> {
  try {
    const res = await api.post('/admin/notes/print-sheets', { ids, sheet, back, side }, { responseType: 'blob' })
    const name = /filename="([^"]+)"/.exec(String(res.headers['content-disposition'] ?? ''))?.[1] ?? 'qutenote-cards.pdf'
    const url = URL.createObjectURL(res.data as Blob)
    const a = document.createElement('a')
    a.href = url
    a.download = name
    a.click()
    URL.revokeObjectURL(url)
    return true
  } catch (e: any) {
    let msg = "Those cards didn't come through. Try again."
    try { msg = JSON.parse(await (e?.response?.data as Blob).text()).error || msg } catch { /* keep default */ }
    alert(msg)
    return false
  }
}

const pill = (on: boolean): React.CSSProperties => ({
  padding: '7px 14px', borderRadius: '20px', fontSize: '12px', fontWeight: 700, letterSpacing: '.06em',
  border: '2px solid #111111', cursor: 'pointer', fontFamily: 'var(--font-body)',
  background: on ? '#111111' : '#FFFFFF', color: on ? '#FFFFFF' : '#111111',
})

interface NoteItem {
  id: string
  noteText: string
  occasionType: string
  fontChoice: string
  status: string
  lobNoteId: string | null
  createdAt: string
  sentAt: string | null
  sender: { id: string; displayName: string; username: string }
  recipient: { id: string; displayName: string; username: string }
}

const statusColors: Record<string, string> = {
  // her Dec 13 note: Admin is tan, black and paper white only
  PENDING: '#FFFFFF',
  PRINTED: '#F5F0E3',
  SENT: '#111111',
  FAILED: '#FFFFFF',
}

export default function AdminPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [notes, setNotes] = useState<NoteItem[]>([])
  const [signups, setSignups] = useState<LaunchSignup[]>([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState<string | null>(null)
  const [filter, setFilter] = useState<string>('ALL')
  const [sheet, setSheetState] = useState<Sheet>(() => (localStorage.getItem('qn.print.sheet') as Sheet) || 'letter')
  const [back, setBackState] = useState<Back>(() => (localStorage.getItem('qn.print.back') as Back) || 'ink')
  const [ticked, setTicked] = useState<string[]>([])
  const [printing, setPrinting] = useState<string | null>(null)
  // every press already shrinks + taps (installPressFeel); a pick adds the
  // detent "snap", a finished file the success buzz (her Dec 16: make it fun)
  const setSheet = (v: Sheet) => { feelSnap(); setSheetState(v); localStorage.setItem('qn.print.sheet', v) }
  const setBack = (v: Back) => { feelSnap(); setBackState(v); localStorage.setItem('qn.print.back', v) }
  const tick = (id: string) => { feelSnap(); setTicked((t) => (t.includes(id) ? t.filter((x) => x !== id) : [...t, id])) }
  async function printBatch(side: 'front' | 'back') {
    setPrinting(side)
    if (await downloadSheets(ticked, sheet, back, side)) feelSuccess()
    setPrinting(null)
  }

  useEffect(() => {
    if (user && !user.isAdmin) navigate('/home')
  }, [user, navigate])

  useEffect(() => {
    api.get('/admin/notes')
      .then((res) => setNotes(res.data.data))
      .catch(() => {})
      .finally(() => setLoading(false))
    api.get('/admin/early-access')
      .then((res) => setSignups(res.data.data))
      .catch(() => {})
  }, [])

  async function updateStatus(noteId: string, status: string) {
    setUpdating(noteId)
    try {
      const res = await api.patch(`/admin/notes/${noteId}/status`, { status })
      setNotes((prev) => prev.map((n) => n.id === noteId ? { ...n, ...res.data.data } : n))
    } catch {
      alert('Failed to update status.')
    }
    setUpdating(null)
  }

  const filtered = filter === 'ALL' ? notes : notes.filter((n) => n.status === filter)

  if (!user?.isAdmin) return null

  return (
    <div style={{ minHeight: '100vh', background: 'var(--paper)' }}>
      {/* Nav (her Dec 14 notes): black caret home + QuteAdmin on the left, the buttons top right */}
      <nav style={{ background: 'var(--white)', borderBottom: '1.5px solid #111111', padding: '14px 16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', minWidth: 0 }}>
            <button onClick={() => navigate('/home')} aria-label="Back to home" style={{
              flex: 'none', width: '36px', height: '44px', marginLeft: '-10px', border: 'none', background: 'transparent', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <img src="/tn/back-caret.png" alt="" style={{ width: '16px', height: '23px', display: 'block', filter: 'drop-shadow(0 1px 1px rgba(17,17,17,.22))' }} />
            </button>
            <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '21px', fontWeight: 300, color: 'var(--lavender-deep)', whiteSpace: 'nowrap' }}>
              QuteAdmin
            </h1>
          </div>
          {/* her Dec 14 notes: Pulse and Curate get the gold rim; all the buttons on the top line, Tinder View small with its words stacked, in the corner */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flex: 'none' }}>
            <button onClick={() => (window.location.href = '/admin/analytics')} className="qn-wrap qn-gold qn-thin" style={{ height: '34px', padding: '0 10px', cursor: 'pointer', border: 0, fontFamily: 'var(--font-body)', fontWeight: 700, fontSize: '10px', letterSpacing: '.04em', background: '#FFFFFF', color: '#111111' }}>PULSE</button>
            {/* her review desk, same screen the app uses (Emerald, Oct 26) */}
            <button onClick={() => (window.location.href = '/admin/artists')} className="qn-wrap qn-gold qn-thin" style={{ height: '34px', padding: '0 10px', cursor: 'pointer', border: 0, fontFamily: 'var(--font-body)', fontWeight: 700, fontSize: '10px', letterSpacing: '.04em', background: '#FFFFFF', color: '#111111' }}>CURATE</button>
            {/* the Tinder card review right from her Admin page, same as Bobby's (Dec 13) */}
            <button onClick={() => (window.location.href = '/admin/artists/swipe')} style={{ padding: '3px 10px', borderRadius: '999px', cursor: 'pointer', border: '2px solid #111111', fontFamily: 'var(--font-body)', fontWeight: 700, fontSize: '9px', letterSpacing: '.1em', lineHeight: 1.3, textAlign: 'center', background: '#111111', color: '#FFFFFF' }}>TINDER<br />VIEW</button>
          </div>
        </div>
      </nav>

      <div style={{ maxWidth: '800px', margin: '0 auto', padding: '32px 20px' }}>

        {/* Ryan's print desk (Emerald, Dec 16): what he prints on, how the back is
            made, then the ticked cards or every card waiting */}
        {/* her Dec 16 note: our torn paper, not a box */}
        <div className="tn-sheet tn-c tn-obj" style={{ position: 'relative', padding: '20px 26px 22px', marginBottom: '36px' }}>
          <p style={{ margin: '0 0 8px', fontSize: '11px', fontWeight: 700, letterSpacing: '.12em', color: 'var(--ink-muted)' }}>PRINTING ON</p>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '14px' }}>
            {SHEETS.map(([v, l]) => <button key={v} onClick={() => setSheet(v)} style={pill(sheet === v)}>{l}</button>)}
          </div>
          <p style={{ margin: '0 0 8px', fontSize: '11px', fontWeight: 700, letterSpacing: '.12em', color: 'var(--ink-muted)' }}>BACK</p>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '14px' }}>
            {BACKS.map(([v, l]) => <button key={v} onClick={() => setBack(v)} style={pill(back === v)}>{l}</button>)}
          </div>
          <p style={{ margin: '0 0 10px', fontSize: '13px', color: 'var(--ink)' }}>
            {ticked.length ? `${ticked.length} ticked card${ticked.length === 1 ? '' : 's'}` : 'All cards waiting to print'}
            {sheet === 'roll' ? ', 4 to a sheet. Backs are mirrored to line up when you flip the sheet.' : ', each front then back.'}
            {back !== 'ink' ? ' Message area left blank.' : ''}
          </p>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            {sheet === 'roll' ? (<>
              <button disabled={!!printing} onClick={() => printBatch('front')} style={pill(true)}>{printing === 'front' ? 'MAKING…' : 'PRINT FRONTS'}</button>
              <button disabled={!!printing} onClick={() => printBatch('back')} style={pill(true)}>{printing === 'back' ? 'MAKING…' : 'PRINT BACKS'}</button>
            </>) : (
              <button disabled={!!printing} onClick={() => printBatch('front')} style={pill(true)}>{printing ? 'MAKING…' : ticked.length ? 'PRINT TICKED' : 'PRINT ALL WAITING'}</button>
            )}
            {ticked.length > 0 && <button onClick={() => setTicked([])} style={pill(false)}>CLEAR TICKS</button>}
          </div>
        </div>

        {/* Filter tabs */}
        <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', flexWrap: 'wrap' }}>
          {['ALL', 'PENDING', 'PRINTED', 'SENT', 'FAILED'].map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              style={{
                padding: '8px 16px', borderRadius: '20px', fontSize: '13px', fontWeight: 500,
                border: filter === s ? '2px solid #111111' : '1.5px solid var(--border-default)',
                background: filter === s ? '#111111' : 'var(--white)',
                color: filter === s ? '#FFFFFF' : 'var(--ink-muted)',
                cursor: 'pointer', fontFamily: 'var(--font-body)',
              }}
            >
              {s} {s !== 'ALL' && `(${notes.filter((n) => n.status === s).length})`}
              {s === 'ALL' && `(${notes.length})`}
            </button>
          ))}
        </div>

        {loading && (
          <p style={{ textAlign: 'center', color: 'var(--ink-muted)', padding: '40px 0' }}>Loading notes...</p>
        )}

        {!loading && filtered.length === 0 && (
          <p style={{ textAlign: 'center', color: 'var(--ink-muted)', padding: '40px 0', fontFamily: 'var(--font-handwriting)', fontSize: '13px' }}>
            No notes here yet.
          </p>
        )}

        {filtered.map((note) => (
          <div key={note.id} style={{
            background: 'var(--white)',
            borderRadius: '16px',
            border: '1px solid var(--border-default)',
            boxShadow: 'var(--shadow-card)',
            padding: '20px',
            marginBottom: '12px',
          }}>
            {/* Header row */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              {note.status === 'PENDING' && (
                // the neon yellow check, same as picking a person in Send (her Dec 16 note);
                // a button, so it gets the press + haptic like everything else
                <button type="button" role="checkbox" aria-checked={ticked.includes(note.id)} aria-label="Tick to print" onClick={() => tick(note.id)}
                  style={{
                    width: '28px', height: '28px', flex: 'none', padding: 0, borderRadius: '50%', cursor: 'pointer', boxSizing: 'border-box',
                    border: '1.5px solid var(--ink)', background: ticked.includes(note.id) ? 'var(--btn)' : '#FFFFFF',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                  {ticked.includes(note.id) && (
                    <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                  )}
                </button>
              )}
              <div>
                <p style={{ fontSize: '14px', fontWeight: 600, color: 'var(--ink)' }}>
                  {note.sender.displayName} → {note.recipient.displayName}
                </p>
                <p style={{ fontSize: '12px', color: 'var(--ink-muted)', marginTop: '2px' }}>
                  {note.occasionType.replace('_', ' ')} · {new Date(note.createdAt).toLocaleDateString()}
                </p>
              </div>
              </div>
              <span style={{
                padding: '4px 12px', borderRadius: '12px', fontSize: '12px', fontWeight: 600,
                background: statusColors[note.status] ?? '#FFFFFF',
                color: note.status === 'SENT' ? '#FFFFFF' : '#111111', border: '1.5px solid #111111',
              }}>
                {note.status}
              </span>
            </div>

            {/* Note text */}
            <p style={{
              fontSize: '14px', color: 'var(--ink)', lineHeight: '1.5',
              fontFamily: 'var(--font-handwriting)',
              padding: '12px 16px',
              background: 'var(--paper)',
              borderRadius: '12px',
              marginBottom: '12px',
            }}>
              {note.noteText}
            </p>

            {/* Meta */}
            <div style={{ fontSize: '12px', color: 'var(--ink-muted)', marginBottom: '12px' }}>
              Font: {note.fontChoice}
              {note.lobNoteId && <> · Lob: {note.lobNoteId}</>}
              {note.sentAt && <> · Sent: {new Date(note.sentAt).toLocaleDateString()}</>}
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                onClick={() => {
                  downloadNotePdf(note.id).catch(() =>
                    alert("That card's PDF didn't come through. Try again."),
                  )
                }}
                style={{
                  padding: '8px 20px', borderRadius: '20px', fontSize: '13px', fontWeight: 500,
                  border: '2px solid #111111', cursor: 'pointer', fontFamily: 'var(--font-body)',
                  background: '#FFFFFF', color: '#111111',
                }}
              >
                Download PDF
              </button>
              <button
                onClick={() => {
                  downloadNotePdf(note.id, 'card-pdf', `?sheet=${sheet === 'card' ? 'card' : 'letter'}&back=${back}`).catch(() =>
                    alert("That card didn't come through. Try again."),
                  )
                }}
                style={{
                  padding: '8px 20px', borderRadius: '20px', fontSize: '13px', fontWeight: 500,
                  border: '2px solid #111111', cursor: 'pointer', fontFamily: 'var(--font-body)',
                  background: '#111111', color: '#FFFFFF',
                }}
              >
                Print this card
              </button>
              {note.status === 'PENDING' && (
                <button
                  onClick={() => updateStatus(note.id, 'PRINTED')}
                  disabled={updating === note.id}
                  style={{
                    padding: '8px 20px', borderRadius: '20px', fontSize: '13px', fontWeight: 500,
                    border: '2px solid #111111', cursor: 'pointer', fontFamily: 'var(--font-body)',
                    background: '#FFFFFF', color: '#111111',
                    opacity: updating === note.id ? 0.6 : 1,
                  }}
                >
                  Mark Printed
                </button>
              )}
              {(note.status === 'PENDING' || note.status === 'PRINTED') && (
                <button
                  onClick={() => updateStatus(note.id, 'SENT')}
                  disabled={updating === note.id}
                  style={{
                    padding: '8px 20px', borderRadius: '20px', fontSize: '13px', fontWeight: 500,
                    border: '2px solid #111111', cursor: 'pointer', fontFamily: 'var(--font-body)',
                    background: '#111111', color: '#FFFFFF',
                    opacity: updating === note.id ? 0.6 : 1,
                  }}
                >
                  Mark Sent
                </button>
              )}
              {note.status === 'PENDING' && (
                <button
                  onClick={() => updateStatus(note.id, 'FAILED')}
                  disabled={updating === note.id}
                  style={{
                    padding: '8px 20px', borderRadius: '20px', fontSize: '13px', fontWeight: 500,
                    border: '1.5px solid var(--error)', cursor: 'pointer', fontFamily: 'var(--font-body)',
                    background: '#FFFFFF', color: 'var(--error)',
                    opacity: updating === note.id ? 0.6 : 1,
                  }}
                >
                  Mark Failed
                </button>
              )}
            </div>
          </div>
        ))}

        {/* Launch list */}
        <div style={{ marginTop: '48px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '20px', fontWeight: 300, color: 'var(--ink)' }}>
              Launch list ({signups.length})
            </h2>
            <button
              onClick={() => downloadLaunchSheet(signups)}
              disabled={!signups.length}
              style={{
                padding: '10px 18px', borderRadius: '20px', fontSize: '13px', fontWeight: 700,
                border: '2px solid #111111', background: '#111111', color: '#FFFFFF',
                cursor: signups.length ? 'pointer' : 'default', fontFamily: 'var(--font-body)',
                opacity: signups.length ? 1 : 0.5,
              }}
            >
              Download spreadsheet
            </button>
          </div>
          {signups.length === 0 ? (
            <p style={{ color: 'var(--ink-muted)', fontFamily: 'var(--font-body)', fontSize: '14px' }}>
              Nobody on the list yet. Share qutenote.com and watch this fill up.
            </p>
          ) : (
            <div style={{ background: 'var(--card)', border: '1.5px solid var(--stone)', borderRadius: '12px', overflow: 'hidden' }}>
              {signups.map((s, i) => (
                <div key={s.id} style={{
                  display: 'flex', gap: '12px', alignItems: 'baseline', padding: '12px 16px',
                  borderTop: i ? '1px solid var(--divider)' : 'none',
                  fontFamily: 'var(--font-body)', fontSize: '14px',
                }}>
                  <span style={{ fontWeight: 700, minWidth: '120px', color: 'var(--ink)' }}>{s.name ?? '—'}</span>
                  <span style={{ flex: 1, color: 'var(--ink-mid)', overflowWrap: 'anywhere' }}>{s.email}</span>
                  <span style={{ fontSize: '12px', color: 'var(--ink-muted)', whiteSpace: 'nowrap' }}>{s.createdAt.slice(0, 10)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
