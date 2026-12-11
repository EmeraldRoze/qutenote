import { useEffect, useState } from 'react'

// The opening beat (Emerald, Nov 18). Everything is on the screen the instant
// the app opens: her real inky postmark, with the lime wax blob already
// sitting in the ring. Nothing flies in, nothing scales up. The ONLY thing
// that happens is the heart being pressed into the wax.
//
// The press is her own artwork, frame for frame. /brand/wax_press.png is a
// 12-frame animated PNG of the wax being stamped, and her frame timings are
// the direction: frame 1 holds 700ms (the blob waiting), frames 2-9 run at
// 110ms (the press), frame 10 holds 2s (stamped). Frames 11-12 only exist to
// ease it back to a blob so the loop can repeat, which is exactly what a
// splash must NOT do — so the strip below is frames 1-10 and it stops on 10.
//
// Why a sprite strip rather than the animated PNG itself: an APNG plays and
// loops on its own terms with no way to stop it on a chosen frame. Laid out
// as a strip, the keyframes below reproduce her timings exactly and hold.
const FRAMES = 10
const PRESS_MS = 1580 // 700 + 8x110, i.e. her timings up to the stamped frame

// December 10: she asked for the lined paper off the opening screen and sent
// the board with "Black and white: loading" on it. That screen is this one,
// and the lines were the only ruled paper left anywhere in the app.
//
// Her layout, straight off that screen and measured on her 390-wide frame:
// a plain cream ground with one soft highlight in the top left, and a torn
// paper band 250px tall across the middle of the screen. The postmark sits
// 300x182 at 45,16 inside the band and the wax 108 wide at 67,62. Everything
// below is those numbers as percentages of the band, so her composition holds
// at any phone width.
const BAND = { w: 390, h: 250 }
const MARK = { left: 45, top: 16, width: 300 }
const WAX = { left: 67, top: 62, width: 108 }
const pc = (n: number, of: number) => `${((n / of) * 100).toFixed(3)}%`

const SHOWN_KEY = 'qn_splash_shown'

export default function SplashScreen() {
  const [state, setState] = useState<'hidden' | 'in' | 'out'>(() => {
    try { return sessionStorage.getItem(SHOWN_KEY) ? 'hidden' : 'in' } catch { return 'in' }
  })

  useEffect(() => {
    if (state !== 'in') return
    try { sessionStorage.setItem(SHOWN_KEY, '1') } catch { /* private mode */ }
    // Let the stamped heart sit for a beat before we leave, the way her
    // own 2-second hold on frame 10 intends.
    const leave = setTimeout(() => setState('out'), PRESS_MS + 620)
    const gone = setTimeout(() => setState('hidden'), PRESS_MS + 1120)
    return () => { clearTimeout(leave); clearTimeout(gone) }
  }, [state])

  if (state === 'hidden') return null

  // Each frame's start time as a percentage of the whole press, straight from
  // her durations, so the rhythm on screen is the rhythm she drew.
  const starts = [0, 700, 810, 920, 1030, 1140, 1250, 1360, 1470, 1580]
  const keyframes = starts
    .map((ms, i) => `${((ms / PRESS_MS) * 100).toFixed(3)}% { background-position-x: ${((i / (FRAMES - 1)) * 100).toFixed(3)}%; }`)
    .join('\n        ')

  return (
    <div
      aria-hidden
      style={{
        position: 'fixed', inset: 0, zIndex: 200,
        // No ruled lines and no paper texture on the ground any more: her
        // cream, with one soft highlight washed in from the top left.
        backgroundColor: 'var(--paper)',
        backgroundImage:
          'radial-gradient(ellipse 90% 60% at 30% 0%, rgba(255,255,255,.22), transparent 70%)',
        backgroundBlendMode: 'screen',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        pointerEvents: 'none',
        opacity: state === 'out' ? 0 : 1,
        transition: 'opacity 0.5s ease',
      }}
    >
      <style>{`
        @keyframes qn-press {
        ${keyframes}
        }
        .qn-press {
          animation: qn-press ${PRESS_MS}ms step-end forwards;
        }
        @media (prefers-reduced-motion: reduce) {
          /* no press — just show it already stamped */
          .qn-press { animation: none; background-position-x: 100%; }
        }
      `}</style>

      {/* The torn band, full width, sitting across the middle of the screen */}
      <div
        className="tn-sheet tn-a"
        style={{
          position: 'relative', width: '100%', aspectRatio: `${BAND.w} / ${BAND.h}`,
          filter: 'drop-shadow(0 6px 12px rgba(17,17,17,.10))',
        }}
      >
        {/* Her postmark. The BLACK one from the black-and-white package, not
            /brand/postmark_stamp_heartless.png, which is still the old brown
            and is what this screen had been drawing. Checked pixel for pixel
            against the art on her loading screen: identical. */}
        <img
          src="/tn/postmark-black-no-heart.png"
          alt=""
          style={{
            position: 'absolute',
            left: pc(MARK.left, BAND.w), top: pc(MARK.top, BAND.h),
            width: pc(MARK.width, BAND.w), height: 'auto',
            filter: 'drop-shadow(0 1px 1px rgba(17,17,17,.25))',
          }}
        />
        {/* the wax, already in the ring, waiting to be stamped */}
        <div
          className="qn-press"
          style={{
            position: 'absolute',
            left: pc(WAX.left, BAND.w), top: pc(WAX.top, BAND.h),
            width: pc(WAX.width, BAND.w),
            aspectRatio: '224 / 204',
            backgroundImage: 'url(/brand/wax_press_strip.png)',
            backgroundSize: `${FRAMES * 100}% 100%`,
            backgroundRepeat: 'no-repeat',
            backgroundPositionX: '0%',
            filter: 'drop-shadow(0 2px 3px rgba(17,17,17,.28))',
          }}
        />
      </div>
    </div>
  )
}
