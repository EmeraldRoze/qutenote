import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { api } from '../../lib/api'
import { feelSnap, feelSuccess } from '../../lib/touchFeel'
import NotesConsole from '../../components/admin/NotesConsole'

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
  mailAt: string | null
  sender: { displayName: string }
  recipient: { displayName: string }
}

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
  const [sheet, setSheetState] = useState<Sheet>(savedSheet)
  const [back, setBackState] = useState<Back>(savedBack)
  const [ticked, setTicked] = useState<string[]>([])
  const [printing, setPrinting] = useState<string | null>(null)

  useEffect(() => { if (user && !user.isAdmin) navigate('/home') }, [user, navigate])
  useEffect(() => {
    api.get('/admin/notes/print-queue').then((r) => setQueue(r.data.data)).catch(() => setQueue([]))
  }, [])

  const setSheet = (v: Sheet) => { feelSnap(); setSheetState(v); localStorage.setItem('qn.print.sheet', v) }
  const setBack = (v: Back) => { feelSnap(); setBackState(v); localStorage.setItem('qn.print.back', v) }
  const tick = (id: string) => { feelSnap(); setTicked((t) => (t.includes(id) ? t.filter((x) => x !== id) : [...t, id])) }
  const all = !!queue?.length && ticked.length === queue.length
  const tickAll = () => { feelSnap(); setTicked(all ? [] : (queue ?? []).map((n) => n.id)) }
  async function print(side: 'front' | 'back') {
    setPrinting(side)
    if (await downloadSheets(ticked, sheet, back, side)) feelSuccess()
    setPrinting(null)
  }

  if (!user?.isAdmin) return null
  const n = ticked.length
  const cards = `${n} card${n === 1 ? '' : 's'}`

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
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '14px' }}>
              {BACKS.map(([v, l]) => <button key={v} onClick={() => setBack(v)} style={pill(back === v)}>{l}</button>)}
            </div>
            <p style={{ margin: '0 0 12px', fontSize: '13px', lineHeight: 1.5, color: 'var(--ink)' }}>
              {n ? `${cards} ticked` : 'Tick the cards to print'}
              {sheet === 'roll' ? ', 4 to a sheet. Backs are mirrored to line up when you flip the sheet.' : ', each front then back.'}
              {back !== 'ink' ? ' Message area left blank.' : ''}
            </p>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {sheet === 'roll' ? (<>
                <button disabled={!n || !!printing} onClick={() => print('front')} style={{ ...pill(true), opacity: n ? 1 : 0.35 }}>{printing === 'front' ? 'MAKING…' : 'PRINT FRONTS'}</button>
                <button disabled={!n || !!printing} onClick={() => print('back')} style={{ ...pill(true), opacity: n ? 1 : 0.35 }}>{printing === 'back' ? 'MAKING…' : 'PRINT BACKS'}</button>
              </>) : (
                <button disabled={!n || !!printing} onClick={() => print('front')} style={{ ...pill(true), opacity: n ? 1 : 0.35 }}>{printing ? 'MAKING…' : n ? `PRINT ${cards.toUpperCase()}` : 'PRINT'}</button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: '800px', margin: '0 auto', padding: '30px 20px 0' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
          <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '20px', color: 'var(--ink)' }}>
            Waiting to print {queue?.length ? `(${queue.length})` : ''}
          </h2>
          {!!queue?.length && <button onClick={tickAll} style={pill(all)}>ALL</button>}
        </div>

        {queue === null && <p style={{ color: 'var(--ink-muted)', fontSize: '14px' }}>Loading…</p>}
        {queue?.length === 0 && <p style={{ color: 'var(--ink-muted)', fontSize: '14px' }}>Nothing waiting to print.</p>}

        {queue?.map((c) => {
          const on = ticked.includes(c.id)
          return (
            <button key={c.id} role="checkbox" aria-checked={on} onClick={() => tick(c.id)} style={{
              width: '100%', textAlign: 'left', display: 'flex', alignItems: 'center', gap: '14px',
              background: 'var(--white)', // her Dec 16 rule: only the checkbox goes yellow, never the whole row border: '1px solid var(--border-default)',
              borderRadius: '16px', boxShadow: 'var(--shadow-card)', padding: '14px 16px', marginBottom: '10px',
              cursor: 'pointer', fontFamily: 'var(--font-body)', color: 'var(--ink)', textTransform: 'none', letterSpacing: 0,
            }}>
              <Check on={on} />
              <span style={{ flex: 1, minWidth: 0 }}>
                <b style={{ display: 'block', fontSize: '14px' }}>{c.sender.displayName} → {c.recipient.displayName}</b>
                <span style={{ display: 'block', fontSize: '12px', color: 'var(--ink-muted)', marginTop: '2px' }}>
                  {c.occasionType.replace('_', ' ')} · {new Date(c.createdAt).toLocaleDateString()}
                </span>
                <span style={{ display: 'block', fontSize: '13px', marginTop: '6px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.noteText}</span>
              </span>
            </button>
          )
        })}

        {/* her Dec 16 note: the entire print console lives in Print */}
        <h2 style={{ margin: '40px 0 14px', fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '20px', color: 'var(--ink)' }}>All cards</h2>
        <NotesConsole />
      </div>
    </div>
  )
}
