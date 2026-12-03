import { useEffect, useState } from 'react'

// Keep the screen PUT when the iOS keyboard opens (Emerald, Dec 3: "it
// should just stay put when I type in the password").
//
// Without this, WKWebView pans the whole page to reveal the focused input —
// the frame, logo and buttons all lurch. The cure has two halves:
//  1. report the keyboard's height so the screen's scrollable middle can add
//     that much bottom room — WebKit then reveals the input by scrolling the
//     MIDDLE (contained, invisible at the frame level) instead of the page;
//  2. while the keyboard is up, pin the window scroll to 0 so any pan
//     WebKit still attempts is snapped straight back.
export function useSteadyKeyboard(): number {
  const [kb, setKb] = useState(0)

  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return
    const update = () => setKb(Math.max(0, window.innerHeight - vv.height))
    update()
    vv.addEventListener('resize', update)
    return () => vv.removeEventListener('resize', update)
  }, [])

  useEffect(() => {
    if (kb <= 0) return
    const pin = () => { if (window.scrollY !== 0) window.scrollTo(0, 0) }
    pin()
    window.addEventListener('scroll', pin, { passive: true })
    return () => window.removeEventListener('scroll', pin)
  }, [kb])

  return kb
}
