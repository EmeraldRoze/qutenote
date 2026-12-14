import { useEffect, useRef, useState } from 'react'
// Shared pieces for the website artist pages (Emerald's Dec 11-12 mockups,
// built from her QuteNote-ArtistApplication and QuteNote-ArtistProfile packs:
// design/refs/artist-application-dec11, design/refs/artist-profile-dec12).

/** Six cards per artist (her Dec 12 ruling; was five). The API enforces it too. */
export const MAX_CARDS = 6

/** Our ruled line: the same 1px line the notes are written on (her Dec 12
 *  pick for the artist form, replacing the dotted rules). */
export const RULED = '1px solid #CFCFCF'

export const H1: React.CSSProperties = {
  margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '26px', lineHeight: 1.2, letterSpacing: '-0.01em',
}
export const frame: React.CSSProperties = {
  width: '100%', maxWidth: '430px', margin: '0 auto', minHeight: '100vh', boxSizing: 'border-box',
  padding: '0 16px 40px', display: 'flex', flexDirection: 'column',
  fontFamily: 'var(--font-body)', color: '#111111', position: 'relative', isolation: 'isolate',
}
export const fieldRow: React.CSSProperties = {
  display: 'flex', flexDirection: 'column', gap: '3px', padding: '11px 0', borderBottom: RULED,
}
export const fieldLabel: React.CSSProperties = {
  fontSize: '11px', fontWeight: 700, letterSpacing: '.14em', textTransform: 'uppercase',
}
export const fieldInput: React.CSSProperties = {
  width: '100%', minWidth: 0, boxSizing: 'border-box', border: 0, outline: 'none', background: 'transparent',
  padding: '2px 0', fontFamily: 'inherit', fontSize: '17px', color: '#111111',
}

/** Back caret + the blue STEP tape (her header). */
const TAPE_DROP = 44
export function StepHeader({ step, onBack }: { step?: number; onBack?: () => void }) {
  return (
    <div style={{ height: '108px', boxSizing: 'border-box', paddingTop: '54px', flex: 'none', position: 'relative', zIndex: 4, display: 'grid', gridTemplateColumns: '44px 1fr 44px', alignItems: 'center', gap: '12px' }}>
      <button type="button" aria-label="Back" onClick={onBack ?? (() => { window.location.href = '/' })} style={{
        width: '44px', height: '44px', marginLeft: '-10px', border: 0, background: 'transparent', padding: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
      }}>
        <img src="/tn/back-caret.png" alt="" style={{ width: '16px', height: '23px', display: 'block', filter: 'drop-shadow(0 1px 2px rgba(17,17,17,.3))' }} />
      </button>
      {/* her Dec 13 note: on steps 1 to 3 the paper starts right under the header, so the tape
          drops down onto the sheet's top edge, as if it were taping the paper. Moved, not
          re-laid-out, so nothing below shifts. Step 4 has no sheet there, so it stays put. */}
      <div style={{ display: 'flex', justifyContent: 'center', position: 'relative', zIndex: 4,
        transform: step && step < 4 ? `translateY(${TAPE_DROP}px)` : undefined }}>
        {step ? <Tape>STEP {step} OF 4</Tape> : null}
      </div>
      <div />
    </div>
  )
}

export function Tape({ children, lime }: { children: React.ReactNode; lime?: boolean }) {
  return (
    <span style={{ display: 'inline-flex', filter: 'drop-shadow(0 1px 1px rgba(17,17,17,.25))' }}>
      <span className="tn-tape" style={{ height: lime === undefined ? '26px' : '24px', padding: '0 13px', backgroundColor: lime ? '#EEFC4E' : 'rgba(186,218,255,.95)', fontSize: lime === undefined ? '11px' : '10px' }}>{children}</span>
    </span>
  )
}

/** The full-bleed torn sheet with an object riding its top-right corner. */
// lined: ruled lines printed right on the torn sheet, one every 32px, lined
// up with text set at lineHeight 32px (her Dec 12 letter: "give the lined
// paper the ripped edges", no second paper behind it)
// flat: no CSS drop-shadow on the object. Safari draws that shadow on the
// picture's whole rectangle and leaves a box with lines around it (her Dec 12
// note on the palette); flat objects are cut tight to their edge instead.
// bleed: the sheet runs past both screen edges, so its torn sides are off-screen (her Dec 12 profile note)
export function Sheet({ tear, obj, objW = 78, objNode, lined, flat, bleed, children }: { tear: 'a' | 'b' | 'c'; obj?: string; objW?: number; objNode?: React.ReactNode; lined?: boolean; flat?: boolean; bleed?: boolean; children: React.ReactNode }) {
  return (
    <div style={{ position: 'relative', marginTop: '18px' }}>
      <div style={{ position: 'relative', margin: bleed ? '0 calc(50% - 50vw - 16px)' : '0 -24px', filter: 'drop-shadow(0 6px 12px rgba(17,17,17,.10))' }}>
        <div className={`tn-sheet tn-${tear}`} style={{ position: 'relative', padding: bleed ? '20px calc(50vw - 50% + 40px) 22px' : '20px 40px 22px' }}>
          {lined && <div aria-hidden="true" style={{
            position: 'absolute', inset: 0, pointerEvents: 'none',
            backgroundImage: 'repeating-linear-gradient(transparent, transparent 31px, #CFCFCF 31px, #CFCFCF 32px)', backgroundPosition: '0 20px',
          }} />}
          <div style={{ position: 'relative' }}>{children}</div>
        </div>
      </div>
      {obj && <img className={flat ? undefined : 'tn-obj'} src={obj} alt="" style={{ position: 'absolute', width: `${objW}px`, height: 'auto', zIndex: 3, right: '-6px', top: '-42px' }} />}
      {objNode && <div className={flat ? undefined : 'tn-obj'} style={{ position: 'absolute', width: `${objW}px`, zIndex: 3, right: '-6px', top: '-42px' }}>{objNode}</div>}
    </div>
  )
}

/** Her standard torn white sheet (/tn/torn-paper-sheet-white.png) for pages too long to stretch it over
 *  (Dec 13, the Artist Partner Agreement). The sheet is cut in three: its torn top and bottom stay at their
 *  real size, and the middle band repeats (every other copy flipped, so there's no seam) instead of
 *  stretching into streaks. The three pieces are cut straight from her file, nothing redrawn. */
export function LongSheet({ children }: { children: React.ReactNode }) {
  const piece: React.CSSProperties = { display: 'block', width: '100%', height: 'auto', flex: 'none' }
  return (
    <div style={{ position: 'relative', margin: '18px -24px 0' }}>
      <div aria-hidden="true" style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', pointerEvents: 'none' }}>
        <img src="/tn/torn-paper-long-top.webp" alt="" style={piece} />
        <div style={{ flex: 1, backgroundImage: 'url(/tn/torn-paper-long-middle.webp)', backgroundSize: '100% auto', backgroundRepeat: 'repeat-y', backgroundPosition: '0 0' }} />
        <img src="/tn/torn-paper-long-bottom.webp" alt="" style={piece} />
      </div>
      <div style={{ position: 'relative', padding: '28px 40px 32px' }}>{children}</div>
    </div>
  )
}

/** Black (or white) keyboard button pinned to the bottom of the screen. */
export function BottomPill({ children, onClick, white, disabled, type = 'button' }: {
  children: React.ReactNode; onClick?: () => void; white?: boolean; disabled?: boolean; type?: 'button' | 'submit'
}) {
  // sits right under the last thing on the page (her Dec 12 note: no big gap above the button)
  return (
    <div style={{ paddingTop: '28px', display: 'flex', justifyContent: 'center' }}>
      <button type={type} onClick={onClick} disabled={disabled} style={{
        border: 0, padding: 0, background: 'transparent', cursor: disabled ? 'default' : 'pointer', display: 'flex', minHeight: '44px',
        fontFamily: 'inherit', opacity: disabled ? 0.6 : 1,
        filter: 'drop-shadow(0 2px 2px rgba(17,17,17,.28)) drop-shadow(0 6px 8px rgba(17,17,17,.14))',
      }}>
        <span className="tn-pill" style={{
          fontSize: '15px', textTransform: 'uppercase', letterSpacing: '.12em', height: '56px', padding: '0 6px',
          borderStyle: 'solid', borderColor: 'transparent', borderWidth: '0 28px', boxSizing: 'border-box',
          borderImage: white ? 'url(/tn/button-white.png) 0 130 fill / 0 28px stretch' : 'url(/tn/button-black.png) 0 160 fill / 0 28px stretch',
          color: white ? '#111111' : '#F5F0E3', textShadow: white ? '0 1px 0 rgba(255,255,255,.6)' : '0 1px 1px rgba(0,0,0,.7)',
        }}>{children}</span>
      </button>
    </div>
  )
}

export function StatusTag({ status }: { status: string }) {
  if (status === 'APPROVED') return <Tape lime>APPROVED</Tape>
  if (status === 'REJECTED') return <Tape lime={false}>NOT THIS TIME</Tape>
  return <Tape lime={false}>IN REVIEW</Tape>
}

// Her Dec 12 note on the Submitted letter: the mail flies in all the way from
// the left edge of the screen. The mailbox art (mailbox-letter-animated.png)
// is split in two: the mailbox frames (closed, open, then the envelope going
// in and the flag going up) and the envelope cut out of frame 10, which flies
// across the screen on its own and lands exactly where frame 10 had it.
const MB_FRAMES = 7 // 0 closed, 1 open, 2..6 = original frames 11..15
const MB_HOLD = [600, 350, 160, 160, 220, 250, 2600]
const LETTER = { x: 3, y: 70, w: 89 } // the envelope's spot in the 200px art
export function MailboxFlight({ width }: { width: number }) {
  const box = useRef<HTMLDivElement>(null)
  const letter = useRef<HTMLImageElement>(null)
  const still = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const [f, setF] = useState(still ? MB_FRAMES - 1 : 0)
  const [flying, setFlying] = useState(false)
  const k = width / 200
  useEffect(() => {
    if (still) return
    let t: number | undefined, anim: Animation | undefined, dead = false
    const show = (i: number) => {
      if (dead) return
      setF(i)
      if (i === 1) { t = window.setTimeout(fly, MB_HOLD[1]); return }
      t = window.setTimeout(() => show(i === MB_FRAMES - 1 ? 0 : i + 1), MB_HOLD[i])
    }
    const fly = () => {
      const el = letter.current, b = box.current
      if (!el || !b || dead) return
      setFlying(true)
      // start fully off the left edge of the screen, whatever the screen width
      const dx = -(b.getBoundingClientRect().left + (LETTER.x + LETTER.w) * k + 12)
      anim = el.animate([
        { transform: `translate(${dx}px, -34px) rotate(-14deg)` },
        { transform: `translate(${dx * 0.45}px, -46px) rotate(-6deg)`, offset: 0.45 },
        { transform: 'translate(0, 0) rotate(0deg)' },
      ], { duration: 1150 * (import.meta.env.DEV ? Number(new URLSearchParams(location.search).get('slow') || 1) : 1), easing: 'cubic-bezier(.25,.6,.35,1)' })
      anim.onfinish = () => { setFlying(false); show(2) }
    }
    show(0)
    return () => { dead = true; window.clearTimeout(t); anim?.cancel() }
  }, [still, k])
  return (
    <div ref={box} style={{ position: 'relative', width: `${width}px`, height: `${width * 202 / 200}px` }}>
      <div style={{ position: 'absolute', inset: 0, backgroundImage: 'url(/tn/mailflight/mailbox-frames.png)', backgroundSize: `${MB_FRAMES * 100}% 100%`, backgroundPosition: `${(f / (MB_FRAMES - 1)) * 100}% 0` }} />
      <img ref={letter} src="/tn/mailflight/letter.png" alt="" style={{ position: 'absolute', left: `${LETTER.x * k}px`, top: `${LETTER.y * k}px`, width: `${LETTER.w * k}px`, height: 'auto', visibility: flying ? 'visible' : 'hidden' }} />
    </div>
  )
}
