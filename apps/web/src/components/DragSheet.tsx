import { useEffect, useRef, useState, type ReactNode } from 'react'
import { hapticTap } from '../lib/touchFeel'

// A bottom sheet that behaves like a real drawer (touch-feel round, Nov 29).
// The physics rules it follows, all from the same playbook:
//  - it springs up on open and never just appears
//  - a finger on it tracks 1:1, honouring where you grabbed it
//  - release hands the finger's exact speed to the spring, so there is no
//    visible seam between dragging and animating
//  - a flick is PROJECTED: we animate to where the gesture was going, so a
//    quick downward flick dismisses even from near the top
//  - it is interruptible: catch it mid-close and it follows your finger back
//  - dragging it above its resting spot rubber-bands, it resists, never walls
//  - reduced motion swaps the slide for a quiet fade

const DAMPING = 0.85 // a touch of bounce: the gesture that opens/throws it carries momentum
const RESPONSE = 0.34 // seconds-ish; smaller = snappier

function prefersReducedMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}

// Apple's momentum projection: where would this velocity coast to?
function project(velocity: number, decelerationRate = 0.998): number {
  return ((velocity / 1000) * decelerationRate) / (1 - decelerationRate)
}

export default function DragSheet({ onClose, children, fit }: {
  onClose: () => void
  children: ReactNode
  /** never taller than the visible screen (keyboard included); the content
      gets a flex column so one part of it can scroll and the rest stays put */
  fit?: boolean
}) {
  // The iOS keyboard shrinks the VISUAL viewport but not the layout one, so
  // a bottom-anchored fixed sheet ends up behind the keys (or shoved out of
  // sight when focus scrolls the page — Emerald, Dec 3: "it moves up and I
  // can't see it"). Pin the container to the visual viewport instead: when
  // the keyboard opens, the sheet rides up and sits right on top of it.
  const [vp, setVp] = useState<{ top: number; height: number } | null>(null)
  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return
    const update = () => setVp({ top: vv.offsetTop, height: vv.height })
    update()
    vv.addEventListener('resize', update)
    vv.addEventListener('scroll', update)
    return () => { vv.removeEventListener('resize', update); vv.removeEventListener('scroll', update) }
  }, [])
  // Callback ref, not a plain useRef: if this sheet is ever rendered through
  // a Portal it mounts after hydration, a plain ref is still null when the
  // effect runs, and the enter animation silently never starts (found on
  // Dreambound's twin of this component, Nov 29).
  const sheetRef = useRef<HTMLDivElement | null>(null)
  const [sheetEl, setSheetEl] = useState<HTMLDivElement | null>(null)
  const scrimRef = useRef<HTMLDivElement>(null)
  const closingRef = useRef(false)

  // One continuously-running spring owns the sheet's position. Pointer input
  // retargets or pauses it; it always starts from the CURRENT on-screen value.
  const state = useRef({
    y: 0, // current offset from rest (0 = fully open), px
    v: 0, // px/s
    target: 0,
    dragging: false,
    grabY: 0, // finger position when grabbed, relative to current y
    height: 400,
    raf: 0,
    last: 0,
    // short history for release velocity
    samples: [] as { t: number; y: number }[],
    onSettle: null as (() => void) | null,
  })

  useEffect(() => {
    const el = sheetEl
    if (!el) return
    const s = state.current
    s.height = el.offsetHeight

    const paint = () => {
      el.style.transform = `translateY(${s.y}px)`
      if (scrimRef.current) {
        scrimRef.current.style.opacity = String(Math.max(0, Math.min(1, 1 - s.y / s.height)))
      }
    }

    const step = (now: number) => {
      const dt = Math.min(0.032, (now - s.last) / 1000 || 0.016)
      s.last = now
      if (!s.dragging) {
        // critically-tuned spring, semi-implicit Euler
        const omega = (2 * Math.PI) / RESPONSE
        const k = omega * omega
        const c = 2 * DAMPING * omega
        const a = -k * (s.y - s.target) - c * s.v
        s.v += a * dt
        s.y += s.v * dt
        if (Math.abs(s.y - s.target) < 0.5 && Math.abs(s.v) < 20) {
          s.y = s.target
          s.v = 0
          paint()
          if (s.onSettle) { const f = s.onSettle; s.onSettle = null; f() }
          s.raf = requestAnimationFrame(step)
          return
        }
      }
      paint()
      s.raf = requestAnimationFrame(step)
    }

    if (prefersReducedMotion()) {
      // quiet fade in place of the slide
      s.y = 0
      el.style.transform = 'none'
      el.style.transition = 'opacity 200ms ease'
      el.style.opacity = '0'
      requestAnimationFrame(() => { el.style.opacity = '1' })
      if (scrimRef.current) scrimRef.current.style.opacity = '1'
      return () => {}
    }

    // enter: from fully off-screen up to rest
    s.y = s.height
    s.target = 0
    s.last = performance.now()
    paint()
    s.raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(s.raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sheetEl])

  function dismiss() {
    if (closingRef.current) return
    closingRef.current = true
    const s = state.current
    if (prefersReducedMotion()) { onClose(); return }
    s.target = s.height + 40
    s.onSettle = onClose
    // a close with no gesture behind it still leaves with intent
    if (s.v < 300) s.v = 300
  }

  // A tap and a drag start the same way; ~8px of movement is the moment we
  // know it's a drag. Before that, buttons get their taps untouched. After
  // it, the sheet owns the pointer and the tap is cancelled.
  const pendingRef = useRef<{ id: number; startY: number } | null>(null)
  const draggedRef = useRef(false)

  function onPointerDown(e: React.PointerEvent) {
    // never fight surfaces with their own pointer story: a drawing canvas
    // keeps its strokes, a text field keeps its cursor drag
    if ((e.target as HTMLElement).closest?.('canvas, input, textarea, [data-no-drag]')) return
    pendingRef.current = { id: e.pointerId, startY: e.clientY }
    draggedRef.current = false
  }

  function beginDrag(e: React.PointerEvent) {
    const s = state.current
    // grab it wherever it is, even mid-flight — that's interruption
    closingRef.current = false
    s.onSettle = null
    s.dragging = true
    s.grabY = e.clientY - s.y
    s.v = 0
    s.samples = [{ t: performance.now(), y: s.y }]
    draggedRef.current = true
    sheetRef.current?.setPointerCapture(e.pointerId)
  }

  function onPointerMove(e: React.PointerEvent) {
    const s = state.current
    if (!s.dragging) {
      const p = pendingRef.current
      if (!p || e.pointerId !== p.id) return
      if (Math.abs(e.clientY - p.startY) < 8) return
      beginDrag(e)
    }
    let y = e.clientY - s.grabY
    // above rest: rubber-band, the further you pull the less it follows
    if (y < 0) {
      const over = -y
      y = -(over * s.height * 0.55) / (s.height + 0.55 * over)
    }
    s.y = y
    const now = performance.now()
    s.samples.push({ t: now, y })
    while (s.samples.length > 2 && now - s.samples[0].t > 90) s.samples.shift()
  }

  function onPointerUp() {
    pendingRef.current = null
    const s = state.current
    if (!s.dragging) return
    s.dragging = false
    // finger velocity from the recent history — but a finger that PAUSED
    // before lifting has no fresh moves, and reading the old ones replays a
    // flick that already ended (drag, hold still, release used to dismiss).
    // A release more than 80ms after the last move means the finger was still.
    const a = s.samples[0]
    const b = s.samples[s.samples.length - 1]
    const dt = (b.t - a.t) / 1000
    const stale = performance.now() - b.t > 80
    s.v = !stale && dt > 0 ? (b.y - a.y) / dt : 0
    s.last = performance.now()
    // momentum projection decides: where was this drag GOING?
    const destination = s.y + project(s.v)
    if (destination > s.height * 0.4) {
      closingRef.current = true
      s.target = s.height + 40
      s.onSettle = onClose
      hapticTap() // the drawer slipping off your finger
    } else {
      s.target = 0
    }
  }

  return (
    <div style={{
      position: 'fixed', left: 0, right: 0, zIndex: 100, display: 'flex', alignItems: 'flex-end',
      top: vp ? `${vp.top}px` : 0, height: vp ? `${vp.height}px` : '100%',
    }}>
      <div
        ref={scrimRef}
        onClick={dismiss}
        style={{ position: 'absolute', inset: 0, background: 'rgba(17,17,17,0.45)', opacity: 0 }}
      />
      <div
        ref={(el) => { sheetRef.current = el; setSheetEl(el) }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onClickCapture={(e) => {
          // a real drag must not land as a tap on whatever the finger crossed
          if (draggedRef.current) { e.preventDefault(); e.stopPropagation() }
        }}
        style={{
          position: 'relative', width: '100%',
          background: 'var(--cream)', borderTop: '2px solid var(--outline)',
          borderRadius: '16px 16px 0 0',
          padding: '10px 24px calc(28px + env(safe-area-inset-bottom))',
          touchAction: 'none', willChange: 'transform',
          ...(fit ? { maxHeight: 'calc(100% - 24px)', display: 'flex', flexDirection: 'column', boxSizing: 'border-box' } : {}),
        }}
      >
        {/* the little handle says "I'm a drawer, pull me" */}
        <div aria-hidden style={{ width: '44px', height: '4px', borderRadius: '2px', background: 'var(--outline)', margin: '0 auto 14px', flex: 'none' }} />
        {fit ? <div style={{ flex: '1 1 auto', minHeight: 0, display: 'flex', flexDirection: 'column' }}>{children}</div> : children}
      </div>
    </div>
  )
}
