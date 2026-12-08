import { useNavigate } from 'react-router-dom'

// Application sent. Torn Paper round, December 1 revision: structure, spacing
// and copy come from QuteNote-TornPaper/screens/artist-applied.html (yellow
// caret, full-bleed sheet, iridescent blue pill). The design's
// "PREVIEW: YOU'RE APPROVED" link was prototype wiring only; the real app
// routes by application status.

const col: React.CSSProperties = {
  width: '100%', maxWidth: '480px', margin: '0 auto', padding: '0 16px 34px', boxSizing: 'border-box',
}
const sheetShadow = 'drop-shadow(0 6px 12px rgba(17,17,17,.10))'
const pillShadow = 'drop-shadow(0 2px 2px rgba(17,17,17,.28)) drop-shadow(0 6px 8px rgba(17,17,17,.14))'
const chipShadow = 'drop-shadow(0 1px 1px rgba(17,17,17,.25))'

export default function ArtistApplicationSentPage() {
  const navigate = useNavigate()

  const step = (n: string, text: string, last = false) => (
    <div key={n} style={{ display: 'flex', gap: '12px', padding: '10px 0', borderBottom: last ? 'none' : '1.5px dashed var(--outline)' }}>
      <span style={{ fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '22px', lineHeight: 1 }}>{n}</span>
      <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.5 }}>{text}</p>
    </div>
  )

  return (
    <div style={{ minHeight: '100vh', overflowX: 'clip', display: 'flex', flexDirection: 'column' }}>
      <div style={{ ...col, flex: 1, display: 'flex', flexDirection: 'column' }}>
        <div style={{
          minHeight: '108px', boxSizing: 'border-box', paddingTop: '54px',
          display: 'grid', gridTemplateColumns: '44px 1fr auto', alignItems: 'center', gap: '12px',
        }}>
          <button onClick={() => navigate('/settings')} aria-label="Back" style={{
            flex: 'none', width: '44px', height: '44px', marginLeft: '-10px', border: 'none', background: 'transparent',
            color: 'var(--ink)', cursor: 'pointer', padding: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <img src="/tn/back-caret.png" alt="" style={{ width: '16px', height: '23px', display: 'block', filter: 'drop-shadow(0 1px 2px rgba(17,17,17,.3))' }} />
          </button>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <span style={{ display: 'inline-flex', filter: chipShadow }}>
              <span className="tn-tape" style={{ height: '26px', padding: '0 14px', backgroundColor: 'rgba(186,218,255,.95)', fontSize: '11px' }}>
                STEP 1 OF 3
              </span>
            </span>
          </div>
          <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', minWidth: '44px' }} />
        </div>

        {/* The one torn sheet on this screen: what happens next, full bleed */}
        <div style={{ position: 'relative', marginTop: '18px' }}>
          <div style={{ position: 'relative', flex: 'none', margin: '0 -24px', filter: sheetShadow }}>
            <div className="tn-sheet tn-c" style={{ position: 'relative', padding: '20px 40px 22px' }}>
              <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '28px', lineHeight: 1.2, letterSpacing: '-0.01em' }}>
                Application <span className="tn-scrap" style={{ backgroundColor: '#EEFC4E' }}>sent</span>.
              </h1>
              <div style={{ height: '14px', flex: 'none' }} />
              <div style={{ display: 'flex', justifyContent: 'center' }}>
                <span style={{ display: 'inline-flex', filter: 'drop-shadow(0 2px 2px rgba(17,17,17,.25))' }}>
                  <span className="tn-a" style={{
                    display: 'flex', alignItems: 'center', height: '36px', padding: '0 22px',
                    backgroundColor: '#EEFC4E',
                    backgroundImage: 'repeating-linear-gradient(90deg, rgba(255,255,255,.14) 0 2px, transparent 2px 6px), url(/tn/paper-texture-gray.png)',
                    backgroundBlendMode: 'normal, multiply',
                    color: 'var(--ink)', fontSize: '12px', fontWeight: 700, letterSpacing: '.2em',
                  }}>
                    WHAT HAPPENS NEXT
                  </span>
                </span>
              </div>
              <div style={{ height: '6px', flex: 'none' }} />
              {step('1', 'We look over your work and your profile.')}
              {step('2', "If you're approved, you'll upload your three cards in full size.")}
              {step('3', 'Connect PayPal and you’ll earn every time someone sends one of your cards.', true)}
            </div>
          </div>
          <img className="tn-obj" src="/tn/mailbox-1.png" alt="" style={{ position: 'absolute', width: '76px', height: 'auto', zIndex: 3, right: '-4px', top: '-40px' }} />
        </div>

        <div style={{ height: '26px', flex: 'none' }} />
        <p style={{
          margin: 0, fontSize: '14px', lineHeight: 1.5, padding: '14px 16px', backgroundColor: '#FFFFFF',
          borderRadius: '16px', boxShadow: '0 1px 2px rgba(17,17,17,.18), 0 8px 22px rgba(17,17,17,.16)',
        }}>
          We&rsquo;ll send you a notification as soon as there&rsquo;s news.
        </p>

        <div style={{ marginTop: 'auto', paddingTop: '22px', display: 'flex', justifyContent: 'center' }}>
          <button
            onClick={() => navigate('/settings')}
            style={{
              border: 0, background: 'transparent', padding: 0, display: 'flex', minHeight: '44px',
              cursor: 'pointer', fontFamily: 'inherit', filter: pillShadow,
            }}
          >
            <span className="tn-pill" style={{
              height: '56px', padding: '0 6px', fontSize: '15px', flexShrink: 0,
              borderStyle: 'solid', borderColor: 'transparent', borderWidth: '0 28px',
              borderImage: 'url(/tn/button-white.png) 0 130 fill / 0 28px stretch',
              color: '#111111', textShadow: '0 1px 0 rgba(255,255,255,.6)',
              fontFamily: 'inherit', textTransform: 'uppercase', letterSpacing: '.12em',
            }}>
              BACK TO SETTINGS
            </span>
          </button>
        </div>
      </div>
    </div>
  )
}
