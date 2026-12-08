import { useNavigate } from 'react-router-dom'
import { WEB_BUILD } from '../lib/buildGuard'

// Welcome — Torn Paper v2 (Dec 1 2026, screens/welcome.html). The app's
// front door: baby-blue ticker tape up top, the DEBOSSED logo above it, one
// full-bleed torn sheet (real paper photo) with the headline, the postmark
// and the ANIMATED wax-heart press. LOG IN and SIGN UP are glass/iridescent
// pills side by side at the bottom — tape buttons are gone.

// The design's 54px status band, minus whatever the native shell already
// pads (env() is 0 in every browser, so web matches the design exactly).
const HEADER_PAD = 'max(calc(54px - env(safe-area-inset-top)), 0px)'

const col: React.CSSProperties = {
  width: '100%', maxWidth: '480px', margin: '0 auto', padding: '0 16px', boxSizing: 'border-box',
}

// Pill buttons: the photo finish comes from a border-image 9-slice; the
// wrapper button stays semantic for the global touch-feel.
const pillBtn: React.CSSProperties = {
  border: 0, padding: 0, background: 'transparent', display: 'flex', minHeight: '44px',
  cursor: 'pointer', fontFamily: 'inherit', alignSelf: 'center',
  filter: 'drop-shadow(0 2px 2px rgba(17,17,17,.28)) drop-shadow(0 6px 8px rgba(17,17,17,.14))',
}
const pillBase: React.CSSProperties = {
  height: '54px', padding: '0 10px', fontSize: '15px', flexShrink: 0,
  borderStyle: 'solid', borderColor: 'transparent',
  textTransform: 'uppercase', letterSpacing: '.12em',
}
const pillGlassLilac: React.CSSProperties = {
  ...pillBase,
  borderWidth: '0 27px',
  borderImage: 'url(/tn/button-black.png) 0 160 fill / 0 27px stretch',
  color: '#F5F0E3', textShadow: '0 1px 1px rgba(0,0,0,.7)',
}
const pillIridescentBlue: React.CSSProperties = {
  ...pillBase,
  borderWidth: '0 27px',
  borderImage: 'url(/tn/button-white.png) 0 130 fill / 0 27px stretch',
  color: '#111111', textShadow: '0 1px 0 rgba(255,255,255,.6)',
}

// Debossed logo: the logo png used as a mask over four layered gradients so
// the mark reads as pressed INTO the paper (Emerald, Dec 2 — paper colors,
// not the old pressed-metal blues).
const logoMask: React.CSSProperties = {
  position: 'absolute', inset: 0,
  WebkitMask: 'url(/tn/logo-qutenote.png) center / contain no-repeat',
  mask: 'url(/tn/logo-qutenote.png) center / contain no-repeat',
}

// Word-for-word from the design package's ticker tape. December 8: the final
// full stops are gone from every line (she took them out in welcome.html).
// "You could text them. Or…" keeps its inner stop, and the two-sentence lines
// keep theirs; only the one at the very end goes.
const TICKER = [
  'Put it in writing, babe',
  'Slide into their mailbox',
  'Make it weirdly personal',
  'You could text them. Or…',
  'Some things deserve paper',
  'Make someone’s whole day',
  'A little note goes a long way',
  'Bring back the butterflies',
  'From your heart to their mailbox',
  'Plot twist: it’s actual mail',
  'Yep, an actual postcard. In an actual mailbox',
  'Made with love. Sent by mail',
  'Little card. Big feels',
]

export default function WelcomePage() {
  const navigate = useNavigate()
  return (
    <div style={{
      height: 'calc(100vh - env(safe-area-inset-top) - env(safe-area-inset-bottom))',
      boxSizing: 'border-box', overflow: 'hidden', display: 'flex', flexDirection: 'column',
      position: 'relative', fontFamily: 'var(--font-body)', color: 'var(--ink)',
      padding: '0 16px 34px',
    }}>
      {/* The ticker tape runs off both edges of the screen */}
      <div aria-hidden="true" style={{
        position: 'absolute', left: '-20px', right: '-20px', top: `calc(${HEADER_PAD} + 72px)`,
        filter: 'drop-shadow(0 3px 4px rgba(17,17,17,.25))', zIndex: 4,
      }}>
        <div className="tn-tape" style={{
          height: '34px', justifyContent: 'flex-start', overflow: 'hidden',
          backgroundColor: '#111111', color: '#FFFFFF', fontSize: '12px',
        }}>
          {/* the list twice over, so the -50% loop is seamless */}
          <span className="tn-tick" style={{ animationDuration: '90s' }}>
            {[...TICKER, ...TICKER].map((t, i) => (
              <span key={i} style={{ display: 'inline-flex', alignItems: 'center' }}>
                <span style={{ padding: '0 18px' }}>{t}</span>
                <span aria-hidden="true">✦</span>
              </span>
            ))}
          </span>
        </div>
      </div>

      {/* The debossed logo, pressed into the cream paper (Emerald, Dec 2) */}
      <div style={{ paddingTop: `calc(${HEADER_PAD} + 26px)`, display: 'flex', justifyContent: 'center', flex: 'none' }}>
        {/* the B/W package's deboss recipe, digit for digit (welcome.html) */}
        <div role="img" aria-label="QuteNote" style={{ position: 'relative', width: '164px', height: '35px' }}>
          <span aria-hidden="true" style={{ ...logoMask, transform: 'translateY(1.5px)', background: '#FFFFFF', filter: 'blur(.4px)' }} />
          <span aria-hidden="true" style={{ ...logoMask, transform: 'translateY(-1.5px)', background: 'rgba(70,58,40,.75)', filter: 'blur(.7px)' }} />
          <span aria-hidden="true" style={{ ...logoMask, background: 'linear-gradient(180deg, #D3CAB6 0%, #DED6C5 55%, #E8E1D2 100%)' }} />
          <span aria-hidden="true" style={{ ...logoMask, background: 'linear-gradient(180deg, rgba(70,58,40,.32) 0%, rgba(70,58,40,0) 40%, rgba(255,255,255,0) 70%, rgba(255,255,255,.4) 100%)' }} />
        </div>
      </div>
      {/* the sheet sits lower so its torn top clears the ticker banner
          (Emerald, Dec 3: "it is crowding that banner") */}
      <div style={{ height: '86px', flex: 'none' }} />

      {/* The one torn sheet, full bleed — the package's fixed 402px with
          open cardstock beneath it, pills pinned at the bottom (her mock,
          Dec 3) */}
      <div style={{ ...col, position: 'relative', padding: 0, flex: 'none' }}>
        <div style={{
          position: 'relative', margin: '0 -24px',
          filter: 'drop-shadow(0 6px 12px rgba(17,17,17,.10))',
        }}>
          <div className="tn-sheet tn-a" style={{ position: 'relative', padding: '128px 40px 36px', height: '402px', boxSizing: 'border-box' }}>
            <h1 style={{
              margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '44px',
              letterSpacing: '-0.01em', lineHeight: 1.12, position: 'relative',
            }}>
              Send<br />something<br />
              <span className="tn-scrap" style={{ backgroundColor: '#EEFC4E' }}>real.</span>
            </h1>
            <div style={{ height: '18px', flex: 'none' }} />
            <p style={{ margin: 0, fontSize: '17px', lineHeight: 1.5, maxWidth: '260px' }}>
              Because sometimes a text isn&rsquo;t enough.
            </p>
            {/* The wax stamp: black ink postmark ring + cancellation lines,
                with the animated wax heart pressed inside (Emerald, Dec 2) */}
            <img
              src="/tn/postmark-black.png" alt=""
              style={{
                position: 'absolute', width: '188px', height: '114px', zIndex: 6, left: '160px', top: '45px',
                filter: 'drop-shadow(0 1px 1px rgba(17,17,17,.25))',
              }}
            />
            <img
              src="/tn/wax-heart-press-animated.png" alt="QuteNote wax heart being pressed onto the postmark"
              style={{
                position: 'absolute', width: '68px', height: 'auto', zIndex: 7, left: '174px', top: '74px',
                filter: 'drop-shadow(0 2px 3px rgba(17,17,17,.28))',
              }}
            />
          </div>
        </div>
      </div>

      {/* The pair sits side by side, never stacked; only as wide as the text */}
      <div style={{ marginTop: 'auto', display: 'flex', gap: '14px', justifyContent: 'center', flex: 'none' }}>
        <button onClick={() => navigate('/login')} style={pillBtn}>
          <span className="tn-pill" style={pillGlassLilac}>LOG IN</span>
        </button>
        <button onClick={() => navigate('/signup')} style={pillBtn}>
          <span className="tn-pill" style={pillIridescentBlue}>SIGN UP</span>
        </button>
      </div>
      <p style={{ textAlign: 'center', fontFamily: 'var(--font-body)', fontSize: '12px', color: 'var(--ink-mid)', margin: '10px 0 0', flex: 'none' }}>
        build {WEB_BUILD || 'dev'}
      </p>
    </div>
  )
}
