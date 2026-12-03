import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import DragSheet from './DragSheet'

// A real, scannable QR code for adding someone in person — shared by Home
// and Profile so both "QR" entry points open the same sheet. Black and White,
// Dec 2 evening (bwpkg2 add-in-person.html): the lavender star gem turns
// slowly clockwise in the header (stops under prefers-reduced-motion), the
// code sits on a white polaroid held by a straight piece of baby blue tape,
// with the handle underneath and COPY LINK INSTEAD on the white 9-slice
// button at the bottom (text-width, centered). The DragSheet stays the
// container.
export default function QRCodeSheet({ username, onClose }: { username: string; onClose: () => void }) {
  const [dataUrl, setDataUrl] = useState('')
  const link = `https://qutenote.com/profile/${username}`

  useEffect(() => {
    // oxblood modules on the polaroid's own white, like the mockup draws it
    QRCode.toDataURL(link, { width: 480, margin: 1, color: { dark: '#111111', light: '#FFFFFF' } })
      .then(setDataUrl)
      .catch(() => setDataUrl(''))
  }, [link])

  return (
    <DragSheet onClose={onClose}>
      <div>
        {/* the slow clockwise turn, digits from add-in-person.html */}
        <style>{'@keyframes qnSpin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}.qn-spin{animation:qnSpin 6s linear infinite}@media (prefers-reduced-motion: reduce){.qn-spin{animation:none}}'}</style>
        <div style={{ position: 'relative', paddingRight: '60px' }}>
          <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '26px', lineHeight: 1.2, letterSpacing: '-0.01em', color: 'var(--ink)' }}>
            Add in <span className="tn-scrap" style={{ backgroundColor: 'var(--btn)' }}>person</span>.
          </h2>
          <p style={{ margin: '4px 0 0', fontFamily: 'var(--font-body)', fontSize: '15px', lineHeight: 1.5, color: 'var(--ink)' }}>
            Have them scan this with their camera.
          </p>
          <span aria-hidden style={{ position: 'absolute', right: '4px', top: '-14px', zIndex: 3, display: 'block', filter: 'drop-shadow(0 4px 6px rgba(17,17,17,.25))' }}>
            <img className="qn-spin" src="/tn/gem-star-lavender.png" alt="" style={{ display: 'block', width: '50px', height: 'auto' }} />
          </span>
        </div>

        {/* more breathing room (December 1): the exact spacers from the HTML */}
        <div style={{ height: '42px' }} />

        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <div className="tn-photo" style={{ position: 'relative', background: 'var(--card)', padding: '18px 18px 14px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <span aria-hidden className="tn-tape" style={{ position: 'absolute', top: '-11px', left: '50%', marginLeft: '-46px', width: '92px', height: '22px', backgroundColor: 'rgba(186,218,255,.95)' }} />
            {dataUrl ? (
              <img src={dataUrl} alt="Your QuteNote QR code" style={{ width: '210px', height: '210px', display: 'block' }} />
            ) : (
              <div style={{ width: '210px', height: '210px', background: 'var(--selected-fill)' }} />
            )}
            <span style={{ fontFamily: 'var(--font-body)', fontSize: '16px', fontWeight: 700, marginTop: '12px', color: 'var(--ink)' }}>@{username}</span>
          </div>
        </div>

        <p style={{ margin: '34px 0 0', fontFamily: 'var(--font-body)', fontSize: '14px', lineHeight: 1.5, textAlign: 'center', padding: '0 12px', color: 'var(--ink)' }}>
          They land on your profile and can add you as a QT in one tap.
        </p>

        <button onClick={() => { navigator.clipboard?.writeText(link); onClose() }} style={{
          display: 'flex', justifyContent: 'center', width: '100%', marginTop: '18px', minHeight: '44px', border: 0, background: 'none', padding: 0,
          cursor: 'pointer', filter: 'drop-shadow(0 2px 2px rgba(17,17,17,.28)) drop-shadow(0 6px 8px rgba(17,17,17,.14))',
        }}>
          {/* the white second-choice button, slices copied exactly from the HTML */}
          <span className="tn-pill" style={{
            height: '56px', padding: '0 6px', fontSize: '15px', flexShrink: 0,
            borderStyle: 'solid', borderColor: 'transparent',
            borderWidth: '0 28px',
            borderImage: 'url(/tn/button-white.png) 0 130 fill / 0 28px stretch',
            color: '#111111', textShadow: '0 1px 0 rgba(255,255,255,.6)',
            textTransform: 'uppercase', letterSpacing: '.12em', fontFamily: 'var(--font-body)',
          }}>COPY LINK INSTEAD</span>
        </button>
      </div>
    </DragSheet>
  )
}
