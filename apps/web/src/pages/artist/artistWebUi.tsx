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
export function StepHeader({ step, onBack }: { step?: number; onBack?: () => void }) {
  return (
    <div style={{ height: '108px', boxSizing: 'border-box', paddingTop: '54px', flex: 'none', display: 'grid', gridTemplateColumns: '44px 1fr 44px', alignItems: 'center', gap: '12px' }}>
      <button type="button" aria-label="Back" onClick={onBack ?? (() => { window.location.href = '/' })} style={{
        width: '44px', height: '44px', marginLeft: '-10px', border: 0, background: 'transparent', padding: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
      }}>
        <img src="/tn/back-caret.png" alt="" style={{ width: '16px', height: '23px', display: 'block', filter: 'drop-shadow(0 1px 2px rgba(17,17,17,.3))' }} />
      </button>
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        {step ? <Tape>STEP {step} OF 3</Tape> : null}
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
export function Sheet({ tear, obj, objW = 78, lined, flat, children }: { tear: 'a' | 'b' | 'c'; obj?: string; objW?: number; lined?: boolean; flat?: boolean; children: React.ReactNode }) {
  return (
    <div style={{ position: 'relative', marginTop: '18px' }}>
      <div style={{ position: 'relative', margin: '0 -24px', filter: 'drop-shadow(0 6px 12px rgba(17,17,17,.10))' }}>
        <div className={`tn-sheet tn-${tear}`} style={{ position: 'relative', padding: '20px 40px 22px' }}>
          {lined && <div aria-hidden="true" style={{
            position: 'absolute', inset: 0, pointerEvents: 'none',
            backgroundImage: 'repeating-linear-gradient(transparent, transparent 31px, #CFCFCF 31px, #CFCFCF 32px)', backgroundPosition: '0 20px',
          }} />}
          <div style={{ position: 'relative' }}>{children}</div>
        </div>
      </div>
      {obj && <img className={flat ? undefined : 'tn-obj'} src={obj} alt="" style={{ position: 'absolute', width: `${objW}px`, height: 'auto', zIndex: 3, right: '-6px', top: '-42px' }} />}
    </div>
  )
}

/** Black (or white) keyboard button pinned to the bottom of the screen. */
// pinned: her Dec 12 law, buttons never sit below the fold on a short screen.
// The pill rides the bottom of the phone screen until the page ends, so it is
// always in view without scrolling. Long forms (Artist Info) leave it unpinned.
export function BottomPill({ children, onClick, white, disabled, type = 'button', pinned }: {
  children: React.ReactNode; onClick?: () => void; white?: boolean; disabled?: boolean; type?: 'button' | 'submit'; pinned?: boolean
}) {
  // (fixed, not sticky: the page's overflow clip stops sticky from holding)
  const wrap: React.CSSProperties = pinned
    ? { position: 'fixed', left: 0, right: 0, bottom: 'max(16px, env(safe-area-inset-bottom))', zIndex: 20, display: 'flex', justifyContent: 'center', pointerEvents: 'none' }
    : { marginTop: 'auto', paddingTop: '28px', display: 'flex', justifyContent: 'center' }
  return (
    <>{pinned && <div aria-hidden="true" style={{ marginTop: 'auto', flex: 'none', height: '96px' }} />}
    <div style={wrap}>
      <button type={type} onClick={onClick} disabled={disabled} style={{
        border: 0, padding: 0, background: 'transparent', cursor: disabled ? 'default' : 'pointer', display: 'flex', minHeight: '44px', pointerEvents: 'auto',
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
    </div></>
  )
}

export function StatusTag({ status }: { status: string }) {
  if (status === 'APPROVED') return <Tape lime>APPROVED</Tape>
  if (status === 'REJECTED') return <Tape lime={false}>NOT THIS TIME</Tape>
  return <Tape lime={false}>IN REVIEW</Tape>
}
