import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../lib/api'
import QIcon from '../../components/QIcon'
import { dpiOnCard, isTooSmall as isLowRes } from '../../lib/printSpec'
import { hapticTap, hapticSuccess, hapticWarn } from '../../lib/touchFeel'
import { cropStyle } from './AdminArchivesPage'

// Tinder view for artist cards (her Dec 13 ask, for Bobby). Swipe right =
// APPROVED. Swipe left = a little menu of reasons (her picks: Low resolution,
// Wrong dimensions, Community guidelines, Something else + a note), then SEND.
// The artist gets an email either way (her three approved drafts, sent by the
// API 45 seconds later, so UNDO really takes a decision back).

const col: React.CSSProperties = { width: '100%', maxWidth: '520px', margin: '0 auto', padding: '0 20px', boxSizing: 'border-box' }
const SWIPE_DISTANCE = 90
const REASONS: [string, string][] = [
  ['LOW_RES', 'Low resolution'],
  ['DIMENSIONS', 'Wrong dimensions'],
  ['NOT_FIT', 'Not a fit'],
  ['GUIDELINES', 'Community guidelines'],
  ['OTHER', 'Something else'],
]
const pill = (dark: boolean): React.CSSProperties => ({
  height: '52px', flex: 1, maxWidth: '170px', borderRadius: '26px', cursor: 'pointer',
  border: `2px solid ${dark ? 'var(--ink)' : 'var(--outline)'}`, background: dark ? 'var(--ink)' : 'transparent',
  color: dark ? 'var(--paper)' : 'var(--ink)', fontFamily: 'var(--font-body)', fontSize: '13px', fontWeight: 800, letterSpacing: '0.1em',
})

// her Dec 14 notes: NOPE / SKIP / YUP buttons 30% smaller (were 52px tall and about 110-135px wide; now 36px tall, 84px wide, SKIP 67px); text stays 13px
const BIG: React.CSSProperties = { height: '36px', flex: 'none', width: '84px', maxWidth: 'none', borderRadius: '18px' }

export default function AdminCardSwipePage() {
  const navigate = useNavigate()
  // her Dec 14 ask: the Archives deck lives here too, behind a switch at the top (option A)
  const [mode, setModeState] = useState<'artists' | 'archives'>(() => new URLSearchParams(window.location.search).get('deck') === 'archives' ? 'archives' : 'artists')
  const [adeck, setAdeck] = useState<any[]>([])
  const [aremaining, setAremaining] = useState<number | null>(null)
  const [ahistory, setAhistory] = useState<{ card: any; approve: boolean }[]>([])
  const [aloading, setAloading] = useState(false)
  const [anote, setAnote] = useState('')
  // her Dec 14 pick (option B): LIST | SWIPE toggle, the list shows whichever tab is on
  const [view, setViewState] = useState<'swipe' | 'list'>(() => new URLSearchParams(window.location.search).get('view') === 'list' ? 'list' : 'swipe')
  function setView(v: 'swipe' | 'list') {
    if (v === view) return
    hapticTap()
    setViewState(v)
    setDrag({ x: 0, y: 0, active: false })
    const u = new URL(window.location.href)
    if (v === 'list') u.searchParams.set('view', 'list'); else u.searchParams.delete('view')
    window.history.replaceState(null, '', u.toString())
  }
  const [deck, setDeck] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [history, setHistory] = useState<{ card: any; approve: boolean }[]>([])
  const [drag, setDrag] = useState({ x: 0, y: 0, active: false })
  const start = useRef({ x: 0, y: 0 })
  // the reason menu, open while a left swipe waits for its reasons
  const [asking, setAsking] = useState(false)
  const [picked, setPicked] = useState<string[]>([])
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  // Dec 13 (her note): a big APPROVED stamp flashes over the screen on every approve
  const [flash, setFlash] = useState(0)
  // pinch to zoom into the piece (her Dec 13 ask). Two fingers zoom; once
  // zoomed, one finger moves around the art instead of swiping; double-tap resets.
  const [zoom, setZoom] = useState({ s: 1, x: 0, y: 0 })
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const pinch = useRef<{ d: number; s: number; x: number; y: number; mx: number; my: number } | null>(null)
  const pan = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null)
  const lastTap = useRef(0)
  const moved = useRef(false)

  useEffect(() => {
    // ?card=ID: REJECT from the list lands here with that card on top and the reason menu open
    const want = new URLSearchParams(window.location.search).get('card')
    if (import.meta.env.DEV && want === 'preview') { setDeck(PREVIEW); setLoading(false); if (new URLSearchParams(window.location.search).get('flash')) setFlash(-1); const ask = new URLSearchParams(window.location.search).get('ask'); if (ask) { setPicked(ask === 'other' ? ['OTHER'] : ['LOW_RES']); setAsking(true); setDrag({ x: -140, y: 0, active: false }) } return }
    api.get('/admin/artists/cards?status=IN_REVIEW')
      .then((r) => {
        const rows = [...(r.data.data ?? [])].reverse() // oldest first
        // each artist sends several cards: keep an artist's cards together (artist who
        // submitted first goes first), oldest card first inside each artist
        const firstSeen = new Map<string, number>()
        rows.forEach((c: any, k: number) => { if (!firstSeen.has(c.artistId)) firstSeen.set(c.artistId, k) })
        rows.sort((a: any, b: any) => (firstSeen.get(a.artistId)! - firstSeen.get(b.artistId)!) || (+new Date(a.createdAt) - +new Date(b.createdAt)))
        const i = want ? rows.findIndex((c: any) => c.id === want) : -1
        if (i > 0) rows.unshift(rows.splice(i, 1)[0])
        setDeck(rows)
        if (i >= 0) { setPicked(isLowRes(rows[0].width, rows[0].height) ? ['LOW_RES'] : []); setAsking(true); setDrag({ x: -140, y: 0, active: false }) }
      })
      .catch((e) => setError(e?.response?.status === 403 ? 'This account is not an admin.' : "Couldn't load the cards."))
      .finally(() => setLoading(false))
  }, [])

  const loadArchives = () => {
    if (import.meta.env.DEV && new URLSearchParams(window.location.search).get('card') === 'preview') { setAdeck(PREVIEW_ARCHIVE); setAremaining(PREVIEW_ARCHIVE.length); return }
    setAloading(true)
    api.get('/admin/archives/deck?limit=60')
      .then((r) => { setAdeck(r.data.data?.prints ?? []); setAremaining(r.data.data?.remaining ?? 0) })
      .catch(() => setAremaining(0))
      .finally(() => setAloading(false))
  }
  useEffect(() => { loadArchives() }, [])
  // the archive deck arrives 60 at a time: fetch the next batch when this one runs out
  useEffect(() => { if (!aloading && adeck.length === 0 && (aremaining ?? 0) > 0) loadArchives() }, [adeck.length])

  function setMode(m: 'artists' | 'archives') {
    if (m === mode) return
    hapticTap()
    setModeState(m)
    setDrag({ x: 0, y: 0, active: false })
    setError(''); setAnote('')
    const u = new URL(window.location.href)
    if (m === 'archives') u.searchParams.set('deck', 'archives'); else u.searchParams.delete('deck')
    window.history.replaceState(null, '', u.toString())
  }

  const arch = mode === 'archives'
  const list = arch ? adeck : deck
  const top = list[0]
  useEffect(() => { setZoom({ s: 1, x: 0, y: 0 }) }, [top?.id])
  // each artist sends several cards: how many of THIS artist's are waiting, and which one this is
  const sameArtist = top && !arch ? deck.filter((c) => (c.artistId ?? c.artist?.id) === (top.artistId ?? top.artist?.id)) : []

  async function approve(card?: any) {
    const c = card ?? top
    if (!c || busy) return
    setBusy(true)
    try {
      await api.post(`/admin/artists/cards/${c.id}/decision`, { approve: true })
      hapticSuccess()
      setFlash(Date.now())
      setHistory((h) => [{ card: c, approve: true }, ...h])
      setDeck((d) => d.filter((x) => x.id !== c.id))
      setError('')
    } catch (e: any) {
      setError(e?.response?.data?.error ?? "That didn't save. Try again.")
    }
    setDrag({ x: 0, y: 0, active: false })
    setBusy(false)
  }

  // list view NOPE: that card goes to the top of the deck and the reasons menu opens for it
  function rejectRow(card: any) {
    hapticTap()
    setDeck((d) => [card, ...d.filter((x) => x.id !== card.id)])
    setPicked(isLowRes(card.width, card.height) ? ['LOW_RES'] : [])
    setNote('')
    setAsking(true)
  }

  function startReject() {
    if (!top) return
    hapticTap()
    setPicked(isLowRes(top.width, top.height) ? ['LOW_RES'] : [])
    setNote('')
    setAsking(true)
    setDrag({ x: -140, y: 0, active: false })
  }

  async function sendReject() {
    if (!top || busy) return
    if (!picked.length) return setError('Pick at least one reason.')
    if (picked.includes('OTHER') && !note.trim()) return setError('Write a short note for "Something else".')
    setBusy(true)
    try {
      await api.post(`/admin/artists/cards/${top.id}/decision`, { approve: false, reasons: picked, note: note.trim() || undefined })
      setHistory((h) => [{ card: top, approve: false }, ...h])
      setDeck((d) => d.slice(1))
      setAsking(false)
      setError('')
    } catch (e: any) {
      setError(e?.response?.data?.error ?? "That didn't save. Try again.")
    }
    setDrag({ x: 0, y: 0, active: false })
    setBusy(false)
  }

  function skip() {
    if (deck.length < 2) return
    hapticTap()
    setDeck((d) => [...d.slice(1), d[0]])
    setDrag({ x: 0, y: 0, active: false })
  }

  function cancelReject() {
    setAsking(false)
    setError('')
    setDrag({ x: 0, y: 0, active: false })
  }

  // Archives: right keeps, left bins, no reasons. Keeping runs the real rights
  // check on the server, so a kept print can still come back REJECTED (it says so).
  async function decideArchive(keep: boolean, row?: any) {
    const p = row ?? adeck[0]
    if (!p) return
    keep ? hapticSuccess() : hapticTap()
    if (keep) setFlash(Date.now())
    setAdeck((d) => d.filter((x) => x.id !== p.id))
    setAremaining((n) => Math.max(0, (n ?? 1) - 1))
    setAhistory((h) => [{ card: p, approve: keep }, ...h].slice(0, 50))
    setDrag({ x: 0, y: 0, active: false })
    setAnote('')
    try {
      const r = await api.post(`/admin/archives/prints/${p.id}/review`, { decision: keep ? 'APPROVED' : 'REJECTED' })
      const out = r.data?.data
      if (keep && out?.status === 'REJECTED') { hapticWarn(); setAnote(out.reason ?? 'The archive would not confirm this one is free to use, so it was left out.') }
      else if (out?.status === 'IN_REVIEW') setAnote(out.reason ?? 'The archive did not answer. That one will come back around.')
    } catch {
      setAnote('That swipe did not save. It will show up again next time.')
    }
  }
  function skipArchive() {
    if (adeck.length < 2) return
    hapticTap()
    setAdeck((d) => [...d.slice(1), d[0]])
    setDrag({ x: 0, y: 0, active: false })
  }
  async function undoArchive() {
    const last = ahistory[0]
    if (!last || busy) return
    setBusy(true)
    try {
      await api.post(`/admin/archives/prints/${last.card.id}/review`, { decision: 'IN_REVIEW' })
      hapticTap()
      setAhistory((h) => h.slice(1))
      setAdeck((d) => [last.card, ...d])
      setAremaining((n) => (n ?? 0) + 1)
      setAnote('')
    } catch {
      setAnote("Couldn't take that one back. Reload and it will show its real state.")
    }
    setBusy(false)
  }

  async function undo() {
    const last = history[0]
    if (!last || busy) return
    setBusy(true)
    try {
      await api.post(`/admin/artists/cards/${last.card.id}/decision`, { reset: true })
      hapticTap()
      setHistory((h) => h.slice(1))
      setDeck((d) => [last.card, ...d])
      setAsking(false)
    } catch {
      setError("Couldn't undo that one. Try again.")
    }
    setBusy(false)
  }

  const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y)
  function onDown(e: React.PointerEvent) {
    if (!top || asking) return
    ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    moved.current = false
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()]
      pinch.current = { d: dist(a, b), s: zoom.s, x: zoom.x, y: zoom.y, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }
      pan.current = null
      setDrag({ x: 0, y: 0, active: false })
      return
    }
    if (zoom.s > 1.02) { pan.current = { x: e.clientX, y: e.clientY, ox: zoom.x, oy: zoom.y }; return }
    start.current = { x: e.clientX, y: e.clientY }
    setDrag({ x: 0, y: 0, active: true })
  }
  function onMove(e: React.PointerEvent) {
    if (!pointers.current.has(e.pointerId)) return
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pinch.current && pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()]
      const p = pinch.current
      const sc = Math.max(1, Math.min(5, p.s * dist(a, b) / p.d))
      setZoom({ s: sc, x: p.x + ((a.x + b.x) / 2 - p.mx), y: p.y + ((a.y + b.y) / 2 - p.my) })
      moved.current = true
      return
    }
    if (pan.current) {
      const dx = e.clientX - pan.current.x, dy = e.clientY - pan.current.y
      if (Math.abs(dx) + Math.abs(dy) > 4) moved.current = true
      setZoom((z) => ({ ...z, x: pan.current!.ox + dx, y: pan.current!.oy + dy }))
      return
    }
    if (!drag.active) return
    if (Math.abs(e.clientX - start.current.x) > 4) moved.current = true
    setDrag({ x: e.clientX - start.current.x, y: e.clientY - start.current.y, active: true })
  }
  function onUp(e: React.PointerEvent) {
    pointers.current.delete(e.pointerId)
    if (pinch.current) {
      if (pointers.current.size < 2) { pinch.current = null; setZoom((z) => (z.s < 1.05 ? { s: 1, x: 0, y: 0 } : z)) }
      return
    }
    // double-tap: zoom in to 2.5x, or back out
    if (!moved.current) {
      const now = Date.now()
      if (now - lastTap.current < 300) { setZoom((z) => (z.s > 1.02 ? { s: 1, x: 0, y: 0 } : { s: 2.5, x: 0, y: 0 })); lastTap.current = 0; pan.current = null; setDrag({ x: 0, y: 0, active: false }); return }
      lastTap.current = now
    }
    if (pan.current) { pan.current = null; return }
    if (!drag.active) return
    if (drag.x > SWIPE_DISTANCE) { if (arch) decideArchive(true); else approve() }
    else if (drag.x < -SWIPE_DISTANCE) { if (arch) decideArchive(false); else startReject() }
    else setDrag({ x: 0, y: 0, active: false })
  }

  const lean = Math.max(-1, Math.min(1, drag.x / 160))
  const verdict = asking ? 'NOPE' : drag.x > 40 ? 'YUP' : drag.x < -40 ? 'NOPE' : null
  const dpi = top && !arch ? dpiOnCard(top.width, top.height) : 0

  return (
    <div style={{ minHeight: '100vh', background: 'var(--paper)', paddingBottom: '40px' }}>
      {flash !== 0 && (
        <div key={flash} aria-live="polite" onAnimationEnd={() => flash !== -1 && setFlash(0)} style={{
          position: 'fixed', inset: 0, zIndex: 50, pointerEvents: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center',
          animation: flash === -1 ? 'none' : 'qnApprovedFade 1100ms ease-out forwards',
        }}>
          <style>{`@keyframes qnApprovedPop{0%{transform:rotate(-12deg) scale(2.2);opacity:0}35%{transform:rotate(-12deg) scale(.94);opacity:1}50%{transform:rotate(-12deg) scale(1)}100%{transform:rotate(-12deg) scale(1)}}
@keyframes qnApprovedFade{0%,70%{opacity:1}100%{opacity:0}}`}</style>
          <div style={{
            border: '6px solid #111111', borderRadius: '16px', padding: '10px 26px', background: 'rgba(255,255,255,.92)',
            fontFamily: 'var(--font-body)', fontWeight: 800, fontSize: 'min(13vw, 64px)', letterSpacing: '0.08em', color: '#111111',
            boxShadow: '0 10px 30px rgba(17,17,17,.25)', animation: 'qnApprovedPop 420ms cubic-bezier(.2,.9,.3,1.2) forwards',
          }}>APPROVED</div>
        </div>
      )}
      <div style={{ ...col, paddingTop: 'calc(env(safe-area-inset-top) + 10px)' }}>
        {/* Dec 13: caret and title on one line (her note) */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', margin: '6px 0 2px' }}>
          <button onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/admin'))} aria-label="Back" style={{ background: 'none', border: 0, padding: '6px 4px 6px 0', cursor: 'pointer', flex: 'none' }}>
            <QIcon name="chevron-left" size={22} />
          </button>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '24px', margin: 0, whiteSpace: 'nowrap' }}>Card review</h1>
          <div style={{ marginLeft: 'auto', display: 'flex', gap: '5px', flex: 'none' }}>
            {(['list', 'swipe'] as const).map((v) => (
              <button key={v} onClick={() => setView(v)} aria-pressed={view === v} style={{
                height: '30px', padding: '0 10px', borderRadius: '15px', border: '2px solid #111111', cursor: 'pointer',
                fontFamily: 'var(--font-body)', fontWeight: 700, fontSize: '10px', letterSpacing: '.1em',
                background: view === v ? '#111111' : 'transparent', color: view === v ? '#FFFFFF' : '#111111',
              }}>{v.toUpperCase()}</button>
            ))}
          </div>
        </div>
        {/* her Dec 14 pick (option A): one switch, Artists | Archives; same NOPE / SKIP / YUP buttons on both (REJECT renamed NOPE, APPROVE renamed YUP, her Dec 14 notes) */}
        <div role="tablist" style={{ display: 'flex', margin: '10px 0 8px', border: '2px solid #111111', borderRadius: '999px', overflow: 'hidden' }}>
          {([['artists', `ARTISTS (${loading ? '…' : deck.length})`], ['archives', `ARCHIVES (${aremaining === null ? '…' : aremaining})`]] as const).map(([k, label]) => (
            <button key={k} role="tab" aria-selected={mode === k} onClick={() => setMode(k)} style={{
              flex: 1, height: '38px', border: 0, cursor: 'pointer', fontFamily: 'var(--font-body)', fontWeight: 700, fontSize: '12px', letterSpacing: '.12em',
              background: mode === k ? '#111111' : 'transparent', color: mode === k ? '#FFFFFF' : '#111111',
            }}>{label}</button>
          ))}
        </div>
        <p style={{ fontFamily: 'var(--font-body)', fontSize: '12px', margin: '0 0 8px' }}>
          {arch
            ? (aremaining === null || (aloading && !adeck.length) ? 'Loading...' : adeck.length ? `${aremaining} waiting.${view === 'swipe' ? ' Right for yup, left for nope, pinch to zoom.' : ''}` : 'All caught up. No prints waiting.')
            : (loading ? 'Loading...' : deck.length ? `${deck.length} waiting.${view === 'swipe' ? ' Right for yup, left for nope, pinch to zoom.' : ''}` : 'All caught up. No cards waiting.')}
        </p>
      </div>

      {/* her Dec 14 note: the image as big as possible, it is all about reviewing the image */}
      {view === 'swipe' && (
      <div style={{ position: 'relative', height: 'max(360px, calc(100dvh - env(safe-area-inset-top) - 236px))', margin: '0 auto 10px', maxWidth: '760px' }}>
        {list[1] && (
          <div style={{
            position: 'absolute', inset: '0 8px', background: 'var(--card)', border: '1.5px solid var(--outline)', borderRadius: '20px',
            transform: 'scale(0.955) translateY(12px)', opacity: 0.6,
          }} />
        )}
        {top && (
          <div
            onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
            style={{
              position: 'absolute', inset: '0 8px', background: 'var(--card)', border: '1.5px solid var(--outline)', borderRadius: '20px',
              boxShadow: 'var(--shadow-card)', overflow: 'hidden', touchAction: 'none', display: 'flex', flexDirection: 'column',
              userSelect: 'none', cursor: asking ? 'default' : 'grab',
              transform: `translate(${drag.x}px, ${drag.y * 0.25}px) rotate(${lean * 7}deg)`,
              transition: drag.active ? 'none' : 'transform 220ms cubic-bezier(0.2, 0.9, 0.3, 1)',
            }}
          >
            {verdict && (
              <div style={{
                position: 'absolute', top: '18px', left: verdict !== 'NOPE' ? '18px' : 'auto', right: verdict === 'NOPE' ? '18px' : 'auto', zIndex: 3,
                border: '3px solid #111111', color: '#111111',
                borderRadius: '10px', padding: '4px 10px', fontFamily: 'var(--font-body)', fontWeight: 800, letterSpacing: '0.1em', fontSize: '16px',
                transform: `rotate(${verdict !== 'NOPE' ? -12 : 12}deg)`, background: 'rgba(255,255,255,0.75)',
              }}>{verdict}</div>
            )}
            <div style={{ flex: 1, minHeight: 0, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '4px', overflow: 'hidden', position: 'relative' }}>
              {/* archive prints show with the black film edge already cut off, like the printed card */}
              {(() => {
                const crop = arch ? cropStyle(top.cropBox) : {}
                return <img src={arch ? top.previewUrl : top.uploadId} alt={top.title} draggable={false} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', pointerEvents: 'none', clipPath: crop.clipPath, transform: `translate(${zoom.x}px, ${zoom.y}px) scale(${zoom.s}) ${crop.transform ?? ''}`, transition: pinch.current || pan.current ? 'none' : 'transform 180ms ease-out', transformOrigin: 'center' }} />
              })()}
              {zoom.s > 1.02 && (
                <button onPointerDown={(e) => e.stopPropagation()} onClick={() => setZoom({ s: 1, x: 0, y: 0 })} style={{ position: 'absolute', right: '10px', bottom: '10px', height: '30px', padding: '0 12px', borderRadius: '15px', border: '1.5px solid #111111', background: '#FFFFFF', fontFamily: 'var(--font-body)', fontSize: '11px', fontWeight: 700, letterSpacing: '0.08em', cursor: 'pointer' }}>RESET ZOOM</button>
              )}
            </div>
            {arch ? (
            <div style={{ flex: 'none', padding: '8px 12px 10px', borderTop: '1.5px solid var(--outline)', fontFamily: 'var(--font-body)' }}>
              <div style={{ fontSize: '15px', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{top.title || 'Untitled'}</div>
              <div style={{ fontSize: '12px', marginTop: '4px' }}>
                {[top.place ? [top.place.city, top.place.state].filter(Boolean).join(', ') : null, top.dateText || top.year, top.collection].filter(Boolean).join(' · ')}
              </div>
              <div style={{ fontSize: '12px', marginTop: '4px', opacity: 0.75, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{top.creditLine}</div>
            </div>
            ) : (
            <div style={{ flex: 'none', padding: '8px 12px 10px', borderTop: '1.5px solid var(--outline)', fontFamily: 'var(--font-body)' }}>
              <div style={{ fontSize: '15px', fontWeight: 700 }}>{top.title || 'Untitled'}</div>
              <div style={{ fontSize: '12px', marginTop: '4px' }}>
                {top.artist?.artistName || top.artist?.user?.displayName}{top.artist?.user?.username ? ` · @${top.artist.user.username}` : ''}
                {sameArtist.length > 1 ? ` · ${sameArtist.length} of their cards waiting` : ''}
              </div>
              <div style={{ fontSize: '12px', marginTop: '4px', color: isLowRes(top.width, top.height) ? '#a3242b' : 'inherit' }}>
                {top.width && top.height ? `${top.width} x ${top.height} px · ${top.width > top.height ? 'horizontal' : 'vertical'} · ${dpi} dpi at 6 x 8${isLowRes(top.width, top.height) ? ' (below the artist minimum)' : ''}` : 'Size unknown'}
              </div>
            </div>
            )}
          </div>
        )}
      </div>
      )}

      {view === 'list' && (
        <div style={{ ...col, marginBottom: '16px' }}>
          {list.map((c) => {
            const crop = arch ? cropStyle(c.cropBox) : {}
            const sub = arch
              ? [c.place ? [c.place.city, c.place.state].filter(Boolean).join(', ') : null, c.dateText || c.year].filter(Boolean).join(' · ')
              : `${c.artist?.artistName || c.artist?.user?.displayName || ''}${c.width && c.height ? ` · ${c.width} x ${c.height}` : ''}`
            const small = (dark: boolean): React.CSSProperties => ({
              height: '30px', width: '64px', borderRadius: '15px', border: '2px solid #111111', cursor: 'pointer',
              fontFamily: 'var(--font-body)', fontWeight: 700, fontSize: '11px', letterSpacing: '.08em',
              background: dark ? '#111111' : 'transparent', color: dark ? '#FFFFFF' : '#111111',
            })
            return (
              <div key={c.id} style={{ display: 'flex', alignItems: 'center', gap: '12px', background: '#FFFFFF', borderRadius: '14px', boxShadow: '0 2px 8px rgba(17,17,17,.10)', padding: '10px', marginBottom: '10px' }}>
                <div style={{ width: '56px', height: '72px', flex: 'none', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#F7F5F0' }}>
                  <img src={arch ? c.previewUrl : c.uploadId} alt="" loading="lazy" style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', ...crop }} />
                </div>
                <div style={{ flex: 1, minWidth: 0, fontFamily: 'var(--font-body)' }}>
                  <div style={{ fontSize: '13px', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.title || 'Untitled'}</div>
                  <div style={{ fontSize: '11px', marginTop: '3px', opacity: 0.7, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{sub}</div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', flex: 'none' }}>
                  <button onClick={() => (arch ? decideArchive(false, c) : rejectRow(c))} style={small(false)}>NOPE</button>
                  <button onClick={() => (arch ? decideArchive(true, c) : approve(c))} disabled={busy} style={small(true)}>YUP</button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {arch && anote && <p role="status" style={{ ...col, color: '#a3242b', fontFamily: 'var(--font-body)', fontSize: '13px', margin: '0 auto 12px' }}>{anote}</p>}
      {error && !asking && !arch && <p role="alert" style={{ ...col, color: '#a3242b', fontFamily: 'var(--font-body)', fontSize: '13px', margin: '0 auto 12px' }}>{error}</p>}

      {/* the reason menu: why it got rejected, so the artist knows what to fix */}
      {/* her Dec 13 note: the reasons pop up in the CENTER of the screen, everything above the fold */}
      {asking && top && !arch && (
        <div role="dialog" aria-modal="true" aria-label="Why reject this card" style={{ position: 'fixed', inset: 0, zIndex: 100, background: 'rgba(17,17,17,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', boxSizing: 'border-box' }}>
          <div style={{ width: '100%', maxWidth: '420px', maxHeight: 'calc(100dvh - 40px)', overflowY: 'auto', boxSizing: 'border-box', background: 'var(--card)', border: '1.5px solid var(--outline)', borderRadius: '18px', padding: '14px 16px', fontFamily: 'var(--font-body)', boxShadow: '0 18px 40px rgba(17,17,17,.25)' }}>
            <p style={{ margin: '0 0 2px', fontSize: '14px', fontWeight: 700 }}>{top.title || 'Untitled'}</p>
            <p style={{ margin: '0 0 8px', fontSize: '12px', fontWeight: 800, letterSpacing: '0.1em' }}>WHY? (TAP ALL THAT APPLY)</p>
            {REASONS.map(([key, label]) => {
              const on = picked.includes(key)
              return (
                <button key={key} type="button" onClick={() => setPicked((p) => on ? p.filter((k) => k !== key) : [...p, key])} style={{
                  display: 'flex', alignItems: 'center', gap: '10px', width: '100%', minHeight: '44px', padding: '0', border: 0,
                  background: 'transparent', cursor: 'pointer', fontFamily: 'inherit', fontSize: '15px', color: 'var(--ink)', textAlign: 'left',
                }}>
                  <span style={{ width: '22px', height: '22px', flex: 'none', borderRadius: '4px', border: '1.5px solid var(--ink)', background: on ? '#111111' : '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {on && <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>}
                  </span>
                  {label}
                </button>
              )
            })}
            {(picked.includes('OTHER') || note) && (
              <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} rows={3}
                placeholder="What should the artist know? This goes in their email."
                style={{ width: '100%', boxSizing: 'border-box', marginTop: '6px', padding: '10px', border: '1.5px solid var(--outline)', borderRadius: '10px', fontFamily: 'inherit', fontSize: '14px', background: '#FFFFFF', color: 'var(--ink)' }} />
            )}
            <p style={{ margin: '8px 0 0', fontSize: '12px', lineHeight: 1.5 }}>
              {picked.includes('GUIDELINES')
                ? 'They get the short community guidelines email.'
                : picked.includes('NOT_FIT')
                ? 'They get the kind "not quite the right fit" email with an UPLOAD ANOTHER button.'
                : 'They get the "we\'d love to showcase your work" email with these reasons and an UPLOAD AGAIN button.'}
            </p>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', marginTop: '14px' }}>
              <button type="button" onClick={cancelReject} style={pill(false)}>CANCEL</button>
              <button type="button" onClick={sendReject} disabled={busy} style={{ ...pill(true), opacity: busy ? 0.6 : 1 }}>{busy ? 'ONE SEC...' : 'NOPE + SEND'}</button>
            </div>
            {error && <p role="alert" style={{ margin: '10px 0 0', color: '#a3242b', fontSize: '13px', textAlign: 'center' }}>{error}</p>}
          </div>
        </div>
      )}

      {arch && ahistory.length > 0 && (
        <div style={{ ...col, display: 'flex', justifyContent: 'center', marginBottom: '14px' }}>
          <button onClick={undoArchive} disabled={busy} style={{
            height: '38px', padding: '0 18px', borderRadius: '19px', cursor: 'pointer', opacity: busy ? 0.5 : 1,
            border: '1.5px solid var(--outline)', background: 'transparent', color: 'var(--ink)',
            fontFamily: 'var(--font-body)', fontSize: '12px', fontWeight: 700, letterSpacing: '0.06em',
          }}>
            &#8617; Undo {ahistory[0].approve ? 'yup' : 'nope'}: {(ahistory[0].card.title || 'Untitled').slice(0, 26)}
          </button>
        </div>
      )}

      {!arch && history.length > 0 && !asking && (
        <div style={{ ...col, display: 'flex', justifyContent: 'center', marginBottom: '14px' }}>
          <button onClick={undo} disabled={busy} style={{
            height: '38px', padding: '0 18px', borderRadius: '19px', cursor: 'pointer', opacity: busy ? 0.5 : 1,
            border: '1.5px solid var(--outline)', background: 'transparent', color: 'var(--ink)',
            fontFamily: 'var(--font-body)', fontSize: '12px', fontWeight: 700, letterSpacing: '0.06em',
          }}>
            &#8617; Undo {history[0].approve ? 'yup' : 'nope'}: {(history[0].card.title || 'Untitled').slice(0, 26)}
          </button>
        </div>
      )}

      {top && arch && view === 'swipe' && (
        <div style={{ ...col, display: 'flex', gap: '12px', justifyContent: 'center' }}>
          <button onClick={() => decideArchive(false)} style={{ ...pill(false), ...BIG }}>NOPE</button>
          <button onClick={skipArchive} disabled={adeck.length < 2} style={{ ...pill(false), ...BIG, width: '67px', opacity: adeck.length < 2 ? 0.4 : 1 }}>SKIP</button>
          <button onClick={() => decideArchive(true)} style={{ ...pill(true), ...BIG }}>YUP</button>
        </div>
      )}
      {top && !arch && !asking && view === 'swipe' && (
        <div style={{ ...col, display: 'flex', gap: '12px', justifyContent: 'center' }}>
          <button onClick={startReject} style={{ ...pill(false), ...BIG }}>NOPE</button>
          {/* her Dec 13 ask: SKIP for a card he isn't ready to judge; it goes to the back of the deck */}
          <button onClick={skip} disabled={deck.length < 2} style={{ ...pill(false), ...BIG, width: '67px', opacity: deck.length < 2 ? 0.4 : 1 }}>SKIP</button>
          <button onClick={() => approve()} disabled={busy} style={{ ...pill(true), ...BIG }}>YUP</button>
        </div>
      )}
      <p style={{ ...col, fontFamily: 'var(--font-body)', fontSize: '11px', lineHeight: 1.5, marginTop: '18px', opacity: 0.75 }}>
        {arch ? "A yup checks the print's rights with the archive first, so now and then one is left out. It says so when that happens." : <>The artist's email goes out about a minute after each decision, so Undo right away means no email.</>}
      </p>
    </div>
  )
}

// local-only sample deck (?card=preview), never in the live site
const PREVIEW = [
  { id: 'p1', title: 'Dancing in the desert', uploadId: '/brand/wax/A.png', width: 2400, height: 3200, artist: { artistName: 'Anthony Hurd', user: { username: 'anthonyhurd' } } },
  { id: 'p2', title: 'Car', uploadId: '/brand/wax/B.png', width: 900, height: 1200, artist: { artistName: 'Emerald', user: { username: 'emeraldroze' } } },
]

// local-only sample archive deck (?card=preview), never in the live site
const PREVIEW_ARCHIVE = [
  { id: 'a1', title: 'Pack Square, looking north', previewUrl: '/tn/card-3.jpg', cropBox: null, year: 1923, dateText: '1923', collection: 'Library of Congress', creditLine: 'Library of Congress, Prints & Photographs Division', place: { slug: 'asheville-nc', city: 'Asheville', state: 'NC' } },
  { id: 'a2', title: 'Biltmore Avenue', previewUrl: '/tn/card-4.jpg', cropBox: null, year: 1931, dateText: '1931', collection: 'Library of Congress', creditLine: 'Library of Congress', place: { slug: 'asheville-nc', city: 'Asheville', state: 'NC' } },
]
