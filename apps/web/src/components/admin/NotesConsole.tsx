import { useEffect, useState } from 'react'
import { api } from '../../lib/api'
import { savedBack, savedSheet } from '../../pages/admin/AdminPrintPage'

// Every card and its status (Emerald, Dec 16: the whole print console lives
// in Print now; it used to be the admin home page).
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

export default function NotesConsole() {
  const [notes, setNotes] = useState<NoteItem[]>([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState<string | null>(null)
  const [filter, setFilter] = useState<string>('ALL')

  useEffect(() => {
    api.get('/admin/notes')
      .then((res) => setNotes(res.data.data))
      .catch(() => {})
      .finally(() => setLoading(false))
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

  return (
    <>
        {/* her Dec 16 note: the status filters are manila-style folder tabs
            (same as Sent / Received on Profile): picked tab white and taller,
            the rest black */}
        <div role="tablist" aria-label="Cards by status" style={{ display: 'flex', alignItems: 'flex-end', gap: '3px', overflowX: 'auto' }}>
          {['ALL', 'PENDING', 'PRINTED', 'SENT', 'FAILED'].map((st) => {
            const on = filter === st
            const count = st === 'ALL' ? notes.length : notes.filter((n) => n.status === st).length
            return (
              <button key={st} role="tab" aria-selected={on} onClick={() => setFilter(st)} style={{
                border: 0, cursor: 'pointer', fontFamily: 'var(--font-body)', fontSize: '11px', fontWeight: 700,
                letterSpacing: '.1em', color: on ? '#111111' : '#FFFFFF', padding: '0 10px', flex: 'none',
                height: on ? '40px' : '34px', borderRadius: '9px 9px 0 0',
                backgroundColor: on ? '#FFFFFF' : '#111111', boxShadow: '0 -1px 3px rgba(17,17,17,.14)',
              }}>{st} {count}</button>
            )
          })}
        </div>
        <div style={{ backgroundColor: '#FFFFFF', borderRadius: '0 12px 12px 12px', boxShadow: '0 2px 2px rgba(17,17,17,.18), 0 12px 18px rgba(17,17,17,.2)', padding: '14px 12px 4px', marginBottom: '20px' }}>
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
                  downloadNotePdf(note.id, 'card-pdf', `?sheet=${savedSheet() === 'card' ? 'card' : 'letter'}&back=${savedBack()}`).catch(() =>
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
        </div>
    </>
  )
}
