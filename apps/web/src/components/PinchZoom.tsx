import { useRef, useState, type ReactNode, type CSSProperties } from 'react'

// Pinch to zoom into a card (Emerald, Dec 18 night: "on the Looking good
// page you should be able to pinch zoom so you can see the detail").
// Two fingers zoom (up to 4x) around the spot between them; once zoomed,
// one finger moves around; double tap jumps to 2.5x and back. Letting go
// below 1.05x springs back to normal. The page still scrolls when not zoomed.
export default function PinchZoom({ children, style, max = 4 }: { children: ReactNode; style?: CSSProperties; max?: number }) {
  const box = useRef<HTMLDivElement>(null)
  const pts = useRef(new Map<number, { x: number; y: number }>())
  const pinch = useRef<{ d: number; s: number; x: number; y: number; mx: number; my: number } | null>(null)
  const pan = useRef<{ px: number; py: number; x: number; y: number } | null>(null)
  const lastTap = useRef(0)
  const [z, setZ] = useState({ s: 1, x: 0, y: 0 })
  const [live, setLive] = useState(false)

  const clamp = (s: number, x: number, y: number) => {
    const el = box.current
    if (!el || s <= 1) return { s: Math.max(1, s), x: 0, y: 0 }
    const w = el.clientWidth, h = el.clientHeight
    const mx = (w * (s - 1)) / 2, my = (h * (s - 1)) / 2
    return { s, x: Math.min(mx, Math.max(-mx, x)), y: Math.min(my, Math.max(-my, y)) }
  }
  const local = (e: React.PointerEvent) => {
    const r = box.current!.getBoundingClientRect()
    return { x: e.clientX - r.left - r.width / 2, y: e.clientY - r.top - r.height / 2 }
  }

  return (
    <div ref={box} style={{ position: 'relative', overflow: z.s > 1 || live ? 'hidden' : 'visible', touchAction: z.s > 1 ? 'none' : 'pan-y', ...style }}
      onPointerDown={(e) => {
        pts.current.set(e.pointerId, local(e))
        if (pts.current.size === 2) {
          const [a, b] = [...pts.current.values()]
          pinch.current = { d: Math.hypot(a.x - b.x, a.y - b.y), s: z.s, x: z.x, y: z.y, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }
          pan.current = null; setLive(true)
        } else if (pts.current.size === 1) {
          const now = Date.now()
          if (now - lastTap.current < 280) {
            const p = local(e)
            setZ(z.s > 1 ? { s: 1, x: 0, y: 0 } : clamp(2.5, -p.x * 1.5, -p.y * 1.5))
            lastTap.current = 0
          } else lastTap.current = now
          if (z.s > 1) { const p = local(e); pan.current = { px: p.x, py: p.y, x: z.x, y: z.y }; setLive(true); (e.target as Element).setPointerCapture?.(e.pointerId) }
        }
      }}
      onPointerMove={(e) => {
        if (!pts.current.has(e.pointerId)) return
        pts.current.set(e.pointerId, local(e))
        if (pinch.current && pts.current.size >= 2) {
          const [a, b] = [...pts.current.values()]
          const p = pinch.current
          const s = Math.min(max, Math.max(0.8, (p.s * Math.hypot(a.x - b.x, a.y - b.y)) / (p.d || 1)))
          const k = s / p.s
          // keep the spot under the fingers under the fingers
          const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2
          const x = mx - (p.mx - p.x) * k, y = my - (p.my - p.y) * k
          setZ(s < 1 ? { s, x: 0, y: 0 } : clamp(s, x, y))
        } else if (pan.current) {
          const p = local(e)
          setZ((cur) => clamp(cur.s, pan.current!.x + p.x - pan.current!.px, pan.current!.y + p.y - pan.current!.py))
        }
      }}
      onPointerUp={(e) => end(e.pointerId)}
      onPointerCancel={(e) => end(e.pointerId)}
    >
      <div style={{
        transform: `translate(${z.x}px, ${z.y}px) scale(${z.s})`, transformOrigin: 'center',
        transition: live ? 'none' : 'transform 200ms ease-out', willChange: 'transform',
      }}>{children}</div>
    </div>
  )

  function end(id: number) {
    pts.current.delete(id)
    if (pts.current.size < 2) pinch.current = null
    if (pts.current.size === 0) { pan.current = null; setLive(false); setZ((cur) => (cur.s < 1.05 ? { s: 1, x: 0, y: 0 } : cur)) }
  }
}
