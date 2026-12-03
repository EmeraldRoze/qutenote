import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { hapticTap } from '../lib/touchFeel'

// Swipe back from the left edge, everywhere (Emerald, Dec 3: "a general rule
// all across the app so you can easily navigate backwards"). iOS convention:
// the gesture only STARTS within the left edge, so carousels, the QTs list
// and drawing surfaces never fight it — their touches begin further in.
const EDGE = 28 // px from the left edge where the gesture may begin
const DISTANCE = 70 // how far right the finger must travel
const SLOP = 60 // max vertical wobble before it's a scroll, not a swipe

// Tab roots have nowhere sensible to go "back" to
const ROOTS = new Set(['/', '/home', '/welcome'])

export default function SwipeBack() {
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    let startX = 0
    let startY = 0
    let live = false

    function onStart(e: TouchEvent) {
      const t = e.touches[0]
      live = t.clientX <= EDGE && !ROOTS.has(location.pathname)
      startX = t.clientX
      startY = t.clientY
    }
    function onEnd(e: TouchEvent) {
      if (!live) return
      live = false
      const t = e.changedTouches[0]
      const dx = t.clientX - startX
      const dy = Math.abs(t.clientY - startY)
      // only when there's real history to pop — otherwise a swipe on a
      // freshly opened deep link would do nothing useful anyway
      const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0
      if (dx > DISTANCE && dy < SLOP && idx > 0) {
        hapticTap()
        navigate(-1)
      }
    }
    window.addEventListener('touchstart', onStart, { passive: true })
    window.addEventListener('touchend', onEnd, { passive: true })
    return () => {
      window.removeEventListener('touchstart', onStart)
      window.removeEventListener('touchend', onEnd)
    }
  }, [location.pathname, navigate])

  return null
}
