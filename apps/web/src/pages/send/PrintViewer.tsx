import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { InkButton } from './SendFlow'
import { feelSnap } from '../../lib/touchFeel'
import type { ArchivalPrint } from './LocalMap'

/* ── The big print viewer (Emerald, Dec 11) ──────────────────────────
   Tap a print in the Archives row and it opens big. Swipe sideways
   through every print in the town, X to close, or pick the one you are
   on. The whole picture shows, never cropped (her answer 14).

   Portalled to <body>: the torn sheet it is opened from carries a
   filter, and a filter (like a transform) turns position: fixed into
   "fixed to the sheet", so without the portal it would open inside the
   sheet instead of over the screen. */

export default function PrintViewer({ prints, start, cropStyle, onClose, onPick }: {
  prints: ArchivalPrint[]
  start: number
  cropStyle: (cropBox: string | null) => React.CSSProperties
  onClose: () => void
  onPick: (p: ArchivalPrint) => void
}) {
  const rail = useRef<HTMLDivElement>(null)
  const [at, setAt] = useState(start)

  // open on the print that was tapped, without an animated slide there
  useEffect(() => {
    const r = rail.current
    if (r) r.scrollLeft = start * r.clientWidth
  }, [start])

  // no page scrolling underneath while it is open; Escape closes on the web
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') go(at + 1)
      if (e.key === 'ArrowLeft') go(at - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey) }
  })

  function go(i: number) {
    const r = rail.current
    if (!r || i < 0 || i >= prints.length) return
    r.scrollTo({ left: i * r.clientWidth, behavior: 'smooth' })
  }

  function onScroll() {
    const r = rail.current
    if (!r) return
    const i = Math.round(r.scrollLeft / r.clientWidth)
    if (i !== at) { setAt(i); feelSnap() }
  }

  const p = prints[at]

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Archive prints"
      style={{
        position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(17,17,17,.94)',
        display: 'flex', flexDirection: 'column',
        paddingTop: 'env(safe-area-inset-top)', paddingBottom: 'env(safe-area-inset-bottom)',
      }}>
      {/* top: count + X */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px' }}>
        <span style={{ color: '#F5F0E3', fontFamily: 'var(--font-body)', fontSize: '13px', letterSpacing: '.12em' }}>
          {at + 1} / {prints.length}
        </span>
        <button onClick={onClose} aria-label="Close"
          style={{
            width: '44px', height: '44px', borderRadius: '50%', border: '1.5px solid #F5F0E3',
            background: 'transparent', color: '#F5F0E3', fontSize: '22px', lineHeight: 1, cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0,
          }}>✕</button>
      </div>

      {/* the prints, one screen wide each, snapping */}
      <div ref={rail} onScroll={onScroll}
        style={{
          flex: 1, minHeight: 0, display: 'flex', overflowX: 'auto', overflowY: 'hidden',
          scrollSnapType: 'x mandatory', scrollbarWidth: 'none', WebkitOverflowScrolling: 'touch',
        }}>
        {prints.map((q, i) => (
          <div key={q.id} style={{
            flex: '0 0 100%', scrollSnapAlign: 'center', scrollSnapStop: 'always',
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '8px 16px', boxSizing: 'border-box',
          }}>
            <img src={q.imageUrl ?? q.previewUrl} alt={q.title}
              loading={Math.abs(i - at) <= 1 ? 'eager' : 'lazy'}
              style={{
                maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', display: 'block',
                ...(q.imageUrl ? {} : cropStyle(q.cropBox)),
              }} />
          </div>
        ))}
      </div>

      {/* caption + the pick button */}
      <div style={{ padding: '12px 20px 16px', textAlign: 'center' }}>
        <p style={{ margin: 0, color: '#F5F0E3', fontFamily: 'var(--font-body)', fontSize: '14px', fontWeight: 700 }}>
          {p?.year ?? ''}
        </p>
        <p style={{
          margin: '2px 0 14px', color: 'rgba(245,240,227,.75)', fontFamily: 'var(--font-body)', fontSize: '13px',
          lineHeight: 1.4, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
        }}>{p?.title}</p>
        {/* the ten built-in pictures can't be mailed until they're in the database */}
        {!p?.id.startsWith('starter-') && <div style={{ display: 'flex', justifyContent: 'center' }}>
          <InkButton chrome="white" h={52} fs={13} pad="0 28px" onClick={() => p && onPick(p)}>
            SEND IT
          </InkButton>
        </div>}
      </div>
    </div>,
    document.body,
  )
}
