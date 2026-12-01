import { useNavigate } from 'react-router-dom'
import QIcon from '../../components/QIcon'

// Application sent. Torn Paper round (Nov 30 2026): structure, spacing and
// copy come from QuteNote-TornPaper/screens/artist-applied.html. The design's
// "PREVIEW: YOU'RE APPROVED" link was prototype wiring only; the real app
// routes by application status.

const col: React.CSSProperties = {
  width: '100%', maxWidth: '480px', margin: '0 auto', padding: '0 16px', boxSizing: 'border-box',
}
const sheetShadow = 'drop-shadow(0 1px 1px rgba(74,36,36,.22)) drop-shadow(0 9px 14px rgba(74,36,36,.22))'
const tapeShadow = 'drop-shadow(0 2px 2px rgba(74,36,36,.28)) drop-shadow(0 6px 8px rgba(74,36,36,.14))'
const chipShadow = 'drop-shadow(0 1px 1px rgba(74,36,36,.25))'

export default function ArtistApplicationSentPage() {
  const navigate = useNavigate()

  const step = (n: string, text: string, last = false) => (
    <div key={n} style={{ display: 'flex', gap: '12px', padding: '10px 0', borderBottom: last ? 'none' : '1.5px dashed var(--outline)' }}>
      <span style={{ fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '22px', lineHeight: 1 }}>{n}</span>
      <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.5 }}>{text}</p>
    </div>
  )

  return (
    <div style={{ minHeight: '100vh', paddingBottom: '34px', display: 'flex', flexDirection: 'column' }}>
      <div style={{ ...col, flex: 1, display: 'flex', flexDirection: 'column' }}>
        <div style={{
          boxSizing: 'border-box', paddingTop: 'max(calc(40px - env(safe-area-inset-top)), 14px)',
          display: 'grid', gridTemplateColumns: '44px 1fr 44px', alignItems: 'center', gap: '12px',
        }}>
          <button onClick={() => navigate('/settings')} aria-label="Back" style={{
            flex: 'none', width: '44px', height: '44px', borderRadius: '50%', background: 'var(--cream)',
            color: 'var(--ink)', border: 'none', cursor: 'pointer', padding: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 1px 2px rgba(74,36,36,.3), 0 6px 12px rgba(74,36,36,.18)',
          }}>
            <QIcon name="chevron-left" size={20} />
          </button>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <span style={{ display: 'inline-flex', filter: chipShadow }}>
              <span className="tn-tape" style={{ height: '26px', padding: '0 14px', backgroundColor: 'rgba(238,252,78,.93)', fontSize: '11px' }}>
                STEP 1 OF 3
              </span>
            </span>
          </div>
          <span />
        </div>

        {/* The one torn sheet on this screen: what happens next */}
        <div style={{ position: 'relative', marginTop: '42px' }}>
          <div style={{ position: 'relative', flex: 'none', filter: sheetShadow }}>
            <div aria-hidden className="tn-u tn-uc" style={{ position: 'absolute', inset: '-2px' }} />
            <div className="tn-sheet tn-c" style={{ position: 'relative', padding: '20px 20px 22px' }}>
              <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '28px', lineHeight: 1.2, letterSpacing: '-0.01em' }}>
                Application <span className="tn-scrap" style={{ backgroundColor: '#EEFC4E' }}>sent</span>.
              </h1>
              <div style={{ height: '14px', flex: 'none' }} />
              <div style={{ display: 'flex', justifyContent: 'center' }}>
                <span style={{ display: 'inline-flex', filter: 'drop-shadow(0 2px 2px rgba(74,36,36,.25))' }}>
                  <span className="tn-a" style={{
                    display: 'flex', alignItems: 'center', height: '36px', padding: '0 22px',
                    backgroundColor: '#EEFC4E',
                    backgroundImage: 'repeating-linear-gradient(90deg, rgba(255,253,248,.14) 0 2px, transparent 2px 6px), url(/tn/paper-texture.png)',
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

        <div style={{ height: '14px', flex: 'none' }} />
        <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.5, padding: '6px 10px', background: 'rgba(255,253,248,.6)', alignSelf: 'flex-start' }}>
          We&rsquo;ll send you a notification as soon as there&rsquo;s news.
        </p>

        <div style={{ marginTop: 'auto', paddingTop: '18px', display: 'flex', justifyContent: 'center' }}>
          <button
            onClick={() => navigate('/settings')}
            style={{
              border: 0, background: 'transparent', padding: 0, display: 'flex', minHeight: '44px',
              cursor: 'pointer', fontFamily: 'inherit', filter: tapeShadow,
            }}
          >
            <span className="tn-tape" style={{ height: '56px', padding: '0 26px', backgroundColor: 'rgba(238,252,78,.93)', fontSize: '15px' }}>
              BACK TO SETTINGS
            </span>
          </button>
        </div>
      </div>
    </div>
  )
}
