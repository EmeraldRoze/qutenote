// One artist's cards, big (Emerald, Dec 14): replaces the Reading Morph Card,
// whose button jumped back up over the picture when tapped. The card is the
// whole picture at full size (never cropped, cards are 6 x 8), then just the
// artist's name and Instagram handle, then the style-guide button under it.
// Arrows are the black caret (Dec 13 law); a sideways swipe also flips.
import { useRef, useState, type ReactNode } from 'react'
import { feelSnap } from '../lib/touchFeel'

export default function ArtistCarousel({ name, handle, scenes, button, width = 'min(360px, calc(100vw - 32px))' }: {
  name: string
  handle?: string | null
  scenes: { src: string; alt: string }[]
  /** Rendered under the card; gets the index of the card that is showing. */
  button: (index: number) => ReactNode
  width?: string
}) {
  const [i, setI] = useState(0)
  const n = Math.max(scenes.length, 1)
  const go = (d: number) => { setI((v) => (v + d + n) % n); feelSnap() }
  const startX = useRef<number | null>(null)

  const caretBtn = (dir: -1 | 1) => (
    <button type="button" aria-label={dir < 0 ? 'Previous card' : 'Next card'} onClick={() => go(dir)} style={{
      position: 'absolute', top: '50%', [dir < 0 ? 'left' : 'right']: '10px', transform: 'translateY(-50%)',
      width: '38px', height: '38px', borderRadius: '50%', border: 'none', padding: 0, cursor: 'pointer',
      background: 'rgba(250,248,241,.92)', boxShadow: '0 2px 8px rgba(17,17,17,.18)',
      display: 'grid', placeItems: 'center',
    }}>
      <img src="/tn/back-caret.png" alt="" style={{ width: '11px', height: '16px', display: 'block', transform: dir > 0 ? 'scaleX(-1)' : undefined }} />
    </button>
  )

  return (
    <div style={{ width, maxWidth: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div style={{ width: '100%', background: '#FFFFFF', borderRadius: '22px', overflow: 'hidden', boxShadow: '0 22px 48px -24px rgba(0,0,0,.4), 0 0 0 1px rgba(0,0,0,.06)' }}>
        {/* "1 of 3" on a tan strip above the picture, changing as you flip (her Dec 14 ask; it replaced the dots) */}
        {n > 1 && (
          <div aria-live="polite" style={{ background: '#F3F0E8', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-body)', fontSize: '12px', fontWeight: 700, letterSpacing: '.12em', color: '#111111' }}>
            {i + 1} OF {n}
          </div>
        )}
        <div
          style={{ position: 'relative', width: '100%', aspectRatio: '3 / 4', background: '#F3F0E8', overflow: 'hidden', touchAction: 'pan-y' }}
          onPointerDown={(e) => { startX.current = e.clientX }}
          onPointerUp={(e) => {
            if (startX.current === null) return
            const dx = e.clientX - startX.current
            startX.current = null
            if (Math.abs(dx) > 40 && n > 1) go(dx < 0 ? 1 : -1)
          }}
        >
          {scenes.map((s, j) => (
            <img key={s.src + j} src={s.src} alt={j === i ? s.alt : ''} aria-hidden={j === i ? undefined : true} draggable={false} style={{
              position: 'absolute', inset: 0, width: '100%', height: '100%', maxWidth: 'none', objectFit: 'contain',
              opacity: j === i ? 1 : 0, transition: 'opacity .28s ease', userSelect: 'none',
            }} />
          ))}
          {n > 1 && caretBtn(-1)}
          {n > 1 && caretBtn(1)}
        </div>
        <div style={{ padding: '14px 18px 16px' }}>
          <div style={{ fontFamily: 'var(--font-body)', fontSize: '26px', lineHeight: 1.15, color: '#111111', letterSpacing: '-.02em' }}>{name}</div>
          {handle && <div style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: '#2a2a2d', marginTop: '4px' }}>{handle}</div>}
        </div>
      </div>
      <div style={{ marginTop: '16px', display: 'flex', justifyContent: 'center' }}>{button(i)}</div>
    </div>
  )
}
