import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { api } from '../../lib/api'
import { feelSnap, feelSuccess } from '../../lib/touchFeel'

// Print (Emerald, Dec 16 2026): Ryan's print desk, its own admin section like
// Pulse and Curate. He picks what he's printing on and how the back is made
// (remembered on his computer), ticks cards (ALL ticks every one), and gets
// the PDF. 'roll' = 17 x 13 slices of his roll, 4 cards each, fronts and
// backs as two files, backs mirrored to line up when the sheet is flipped.
// Every button already shrinks + taps (installPressFeel); picks add the detent
// snap and a finished file the success buzz, so the backend is fun too.
export type Sheet = 'letter' | 'card' | 'roll'
export type Back = 'ink' | 'pen' | 'laser'
const SHEETS: [Sheet, string][] = [['letter', 'LETTER'], ['card', '8 x 6'], ['roll', '17 x 13 ROLL']]
const BACKS: [Back, string][] = [['ink', 'INK'], ['pen', 'PEN'], ['laser', 'LASER']]
export const savedSheet = (): Sheet => (localStorage.getItem('qn.print.sheet') as Sheet) || 'letter'
export const savedBack = (): Back => (localStorage.getItem('qn.print.back') as Back) || 'ink'

interface QueueItem {
  id: string
  noteText: string
  occasionType: string
  createdAt: string
  sentAt?: string | null
  status?: string
  sender: { displayName: string }
  recipient: { displayName: string }
}
type Folder = 'waiting' | 'printed' | 'sent'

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
const label: React.CSSProperties = { margin: '0 0 8px', fontSize: '11px', fontWeight: 700, letterSpacing: '.12em', color: 'var(--ink-muted)' }

function Check({ on }: { on: boolean }) {
  // the neon yellow check, same as picking a person in Send
  return (
    <span aria-hidden style={{
      width: '28px', height: '28px', flex: 'none', borderRadius: '50%', boxSizing: 'border-box',
      border: '1.5px solid var(--ink)', background: on ? 'var(--btn)' : '#FFFFFF',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      {on && <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>}
    </span>
  )
}

export default function AdminPrintPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [queue, setQueue] = useState<QueueItem[] | null>(null)
  const [all, setAll] = useState<QueueItem[]>([])
  const [folder, setFolder] = useState<Folder>('waiting')
  const [sheet, setSheetState] = useState<Sheet>(savedSheet)
  const [back, setBackState] = useState<Back>(savedBack)
  const [ticked, setTicked] = useState<string[]>([])
  const [busy, setBusy] = useState<string | null>(null)

  useEffect(() => { if (user && !user.isAdmin) navigate('/home') }, [user, navigate])
  const load = () => {
    api.get('/admin/notes/print-queue').then((r) => setQueue(r.data.data)).catch(() => setQueue([]))
    api.get('/admin/notes').then((r) => setAll(r.data.data)).catch(() => {})
  }
  useEffect(load, [])

  const printed = all.filter((n) => n.status === 'PRINTED')
  const sent = all.filter((n) => n.status === 'SENT').sort((a, b) => String(b.sentAt).localeCompare(String(a.sentAt)))
  const list = folder === 'waiting' ? (queue ?? []) : folder === 'printed' ? printed : sent

  const setSheet = (v: Sheet) => { feelSnap(); setSheetState(v); localStorage.setItem('qn.print.sheet', v) }
  const setBack = (v: Back) => { feelSnap(); setBackState(v); localStorage.setItem('qn.print.back', v) }
  const openFolder = (f: Folder) => { feelSnap(); setFolder(f); setTicked([]) }
  const tick = (id: string) => { feelSnap(); setTicked((t) => (t.includes(id) ? t.filter((x) => x !== id) : [...t, id])) }
  const allOn = !!list.length && ticked.length === list.length
  const tickAll = () => { feelSnap(); setTicked(allOn ? [] : list.map((n) => n.id)) }

  async function mark(ids: string[], status: 'PRINTED' | 'SENT') {
    await api.post('/admin/notes/mark', { ids, status })
    setTicked([])
    load()
  }
  // Printing moves the cards to Printed (her pick A). On the roll the fronts
  // and backs are two files, so they move once the backs are made.
  async function print(side: 'front' | 'back') {
    setBusy(side)
    if (await downloadSheets(ticked, sheet, back, side)) {
      feelSuccess()
      if (sheet !== 'roll' || side === 'back') await mark(ticked, 'PRINTED').catch(() => alert("Printed, but they didn't move to Printed. Try again."))
    }
    setBusy(null)
  }
  async function markSent() {
    setBusy('sent')
    try { await mark(ticked, 'SENT'); feelSuccess() } catch { alert("Those didn't save. Try again.") }
    setBusy(null)
  }

  if (!user?.isAdmin) return null
  const n = ticked.length
  const off = { opacity: n ? 1 : 0.35 }
  const FOLDERS: [Folder, string, number][] = [['waiting', 'WAITING', queue?.length ?? 0], ['printed', 'PRINTED', printed.length], ['sent', 'SENT', sent.length]]

  return (
    <div style={{ minHeight: '100vh', background: 'var(--paper)', overflowX: 'hidden', paddingBottom: '60px' }}>
      <nav style={{ background: 'var(--white)', borderBottom: '1.5px solid #111111', padding: '14px 16px' }}>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <button onClick={() => navigate('/admin')} aria-label="Back to admin" style={{
            flex: 'none', width: '36px', height: '44px', marginLeft: '-10px', border: 'none', background: 'transparent', cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <img src="/tn/back-caret.png" alt="" style={{ width: '16px', height: '23px', display: 'block', filter: 'drop-shadow(0 1px 1px rgba(17,17,17,.22))' }} />
          </button>
          <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '21px', fontWeight: 300, color: 'var(--ink)' }}>Print</h1>
        </div>
      </nav>

      {/* her Dec 16 note: torn paper full bleed left to right, only the top
          and bottom edges show (the side edges sit off screen) */}
      <div style={{ position: 'relative', margin: '28px -14px 0', filter: 'drop-shadow(0 6px 12px rgba(17,17,17,.10))' }}>
        <div className="tn-sheet tn-c" style={{ position: 'relative', padding: '22px 34px 24px' }}>
          <div style={{ maxWidth: '760px', margin: '0 auto' }}>
            <p style={label}>PRINTING ON</p>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '14px' }}>
              {SHEETS.map(([v, l]) => <button key={v} onClick={() => setSheet(v)} style={pill(sheet === v)}>{l}</button>)}
            </div>
            <p style={label}>BACK</p>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {BACKS.map(([v, l]) => <button key={v} onClick={() => setBack(v)} style={pill(back === v)}>{l}</button>)}
            </div>
          </div>
        </div>
      </div>

      {/* Her Dec 16 picks: folder tabs (A: Waiting -> Printed -> Sent), and
          option 3: just ticks and names, with ALL and the ONE action for that
          folder right under the list. No per-card buttons. */}
      <div style={{ maxWidth: '800px', margin: '0 auto', padding: '30px 20px 0' }}>
        <div role="tablist" aria-label="Cards" style={{ display: 'flex', alignItems: 'flex-end', gap: '3px' }}>
          {FOLDERS.map(([f, l, c]) => {
            const on = folder === f
            return (
              <button key={f} role="tab" aria-selected={on} onClick={() => openFolder(f)} style={{
                border: 0, cursor: 'pointer', fontFamily: 'var(--font-body)', fontSize: '11px', fontWeight: 700,
                letterSpacing: '.1em', color: on ? '#111111' : '#FFFFFF', padding: '0 12px', flex: 'none',
                height: on ? '40px' : '34px', borderRadius: '9px 9px 0 0',
                backgroundColor: on ? '#FFFFFF' : '#111111', boxShadow: '0 -1px 3px rgba(17,17,17,.14)',
              }}>{l} {c}</button>
            )
          })}
        </div>
        <div style={{ backgroundColor: '#FFFFFF', borderRadius: '0 12px 12px 12px', boxShadow: '0 2px 2px rgba(17,17,17,.18), 0 12px 18px rgba(17,17,17,.2)', padding: '14px 12px 14px' }}>
          <p style={{ margin: '2px 4px 12px', fontSize: '13px', lineHeight: 1.5, color: 'var(--ink)' }}>
            {folder === 'waiting' && (sheet === 'roll'
              ? 'Tick cards, then print the fronts and the backs (4 to a sheet, backs mirrored to line up when you flip it). They move to Printed once the backs are made.'
              : 'Tick cards, then print. They move to Printed.')}
            {folder === 'printed' && "Once they're in the mail, tap ALL, then MARK SENT."}
            {folder === 'sent' && 'Mailed. The sender has been told, and the artist is paid.'}
          </p>

          {queue === null && folder === 'waiting' && <p style={{ margin: '0 4px 8px', color: 'var(--ink-muted)', fontSize: '14px' }}>Loading…</p>}
          {queue !== null && !list.length && <p style={{ margin: '0 4px 8px', color: 'var(--ink-muted)', fontSize: '14px' }}>Nothing here.</p>}

          {list.map((c) => {
            const on = ticked.includes(c.id)
            const canTick = folder !== 'sent'
            const Row = canTick ? 'button' : 'div'
            return (
              <Row key={c.id} {...(canTick ? { role: 'checkbox', 'aria-checked': on, onClick: () => tick(c.id) } : {})} style={{
                width: '100%', boxSizing: 'border-box', textAlign: 'left', display: 'flex', alignItems: 'center', gap: '14px',
                // her Dec 16 rule: only the checkbox goes yellow, never the whole row
                background: '#FFFFFF', border: '1px solid var(--border-default)', borderRadius: '14px', padding: '12px 14px', marginBottom: '8px',
                cursor: canTick ? 'pointer' : 'default', fontFamily: 'var(--font-body)', color: 'var(--ink)', textTransform: 'none', letterSpacing: 0,
              }}>
                {canTick && <Check on={on} />}
                <span style={{ flex: 1, minWidth: 0 }}>
                  <b style={{ display: 'block', fontSize: '14px' }}>{c.sender.displayName} → {c.recipient.displayName}</b>
                  <span style={{ display: 'block', fontSize: '12px', color: 'var(--ink-muted)', marginTop: '2px' }}>
                    {folder === 'sent' && c.sentAt ? `Mailed ${new Date(c.sentAt).toLocaleDateString()}` : `${c.occasionType.replace('_', ' ').toLowerCase()} · ${new Date(c.createdAt).toLocaleDateString()}`}
                  </span>
                </span>
              </Row>
            )
          })}

          {folder !== 'sent' && !!list.length && (
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', margin: '6px 2px 0' }}>
              <button onClick={tickAll} style={pill(false)}>{allOn ? 'NONE' : 'ALL'}</button>
              {folder === 'waiting' && (sheet === 'roll' ? (<>
                <button disabled={!n || !!busy} onClick={() => print('front')} style={{ ...pill(true), ...off }}>{busy === 'front' ? 'MAKING…' : 'PRINT FRONTS'}</button>
                <button disabled={!n || !!busy} onClick={() => print('back')} style={{ ...pill(true), ...off }}>{busy === 'back' ? 'MAKING…' : 'PRINT BACKS'}</button>
              </>) : (
                <button disabled={!n || !!busy} onClick={() => print('front')} style={{ ...pill(true), ...off }}>{busy ? 'MAKING…' : n ? `PRINT ${n}` : 'PRINT'}</button>
              ))}
              {folder === 'printed' && (
                <button disabled={!n || !!busy} onClick={markSent} style={{ ...pill(true), ...off }}>{busy ? 'SAVING…' : n ? `MARK ${n} SENT` : 'MARK SENT'}</button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
