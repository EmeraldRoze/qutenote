// The back of the card exactly as Ryan's 8 x 6 template prints it (Dec 15
// 2026, her note: "when people preview their cards they should look like the
// actual card"). The background is his own template back, rendered with the
// placeholders blanked (/tn/card-back.png); everything on top sits on the
// same points the card printer (apps/api/src/lib/cardPrint.ts) uses.
//
// The sender never sees the recipient's street address: line 1 shows the name,
// the other three lines stay as the printed rules.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import QRCode from 'qrcode'
import { penStyle } from '../lib/pens'

const CARD_W = 576, CARD_H = 432 // points
const MSG = { x0: 28.1, y0: 27.5, x1: 266.3, y1: 406.8 }

export interface CardBackInfo {
  title?: string
  year?: string
  artist?: string
  handle?: string
  edition?: string
}

export default function CardBackPreview({ message, fontChoice, info, recipientName, username, messageNode }: {
  message: string
  fontChoice?: string | null
  info: CardBackInfo
  recipientName?: string | null
  username?: string | null
  // for pens drawn with their own renderer (Flower)
  messageNode?: React.ReactNode
}) {
  const boxRef = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(340)
  useEffect(() => {
    const el = boxRef.current
    if (!el) return
    const ro = new ResizeObserver(() => setW(el.clientWidth))
    ro.observe(el)
    setW(el.clientWidth)
    return () => ro.disconnect()
  }, [])
  const s = w / CARD_W
  const pt = (v: number) => `${v * s}px`

  const [qr, setQr] = useState('')
  useEffect(() => { QRCode.toDataURL('https://qutenote.com', { margin: 0, width: 160 }).then(setQr).catch(() => {}) }, [])

  // The note fills its panel: biggest size (up to the printer's) that fits.
  const msgRef = useRef<HTMLParagraphElement>(null)
  const [fs, setFs] = useState(19)
  useLayoutEffect(() => {
    const el = msgRef.current
    if (!el) return
    let size = 19
    el.style.fontSize = pt(size)
    const maxH = (MSG.y1 - MSG.y0) * s
    while (size > 6 && el.scrollHeight > maxH) { size -= 0.5; el.style.fontSize = pt(size) }
    setFs(size)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [message, fontChoice, w])

  const text = (v: string | undefined, x: number, base: number, size: number, extra: React.CSSProperties = {}) => v ? (
    <div style={{
      position: 'absolute', left: pt(x), top: pt(base - size * 0.95), fontSize: pt(size), lineHeight: 1.15,
      whiteSpace: 'nowrap', overflow: 'hidden', maxWidth: pt(480 - x), color: '#000',
      fontFamily: 'Helvetica, Arial, sans-serif', ...extra,
    }}>{v}</div>
  ) : null

  return (
    <div ref={boxRef} role="img" aria-label="Back of the card as it will print" style={{
      position: 'relative', width: '100%', aspectRatio: `${CARD_W} / ${CARD_H}`, overflow: 'hidden',
      background: '#FFFFFF url(/tn/card-back.png) center / 100% 100% no-repeat',
    }}>
      {/* the note, in the left panel */}
      <div style={{ position: 'absolute', left: pt(MSG.x0), top: pt(MSG.y0), width: pt(MSG.x1 - MSG.x0), height: pt(MSG.y1 - MSG.y0), overflow: 'hidden', display: 'flex', alignItems: 'center' }}>
        {messageNode ?? (
          <p ref={msgRef} style={{
            margin: 0, width: '100%', ...penStyle(fontChoice), fontSize: pt(fs), lineHeight: 1.25,
            color: '#111111', whiteSpace: 'pre-wrap', overflowWrap: 'break-word', filter: 'grayscale(1)',
          }}>{message}</p>
        )}
      </div>

      {/* under REVERSE: */}
      {text(info.title, 312.6, 49, 12, { fontWeight: 700, fontStyle: 'italic' })}
      {text(info.year, 312.6, 61.5, 12, { fontStyle: 'italic' })}
      {text(info.artist, 312.6, 86.4, 11)}
      {text(info.handle, 312.6, 98.9, 11)}
      {text(info.edition, 312.6, 111.3, 11)}

      {/* address line 1: their name; the street lines stay private */}
      {recipientName ? (
        <div style={{
          position: 'absolute', left: pt(321.8), top: pt(209.1 - 15 * 0.95), fontSize: pt(15), lineHeight: 1.15,
          maxWidth: pt(557 - 321.8), whiteSpace: 'nowrap', overflow: 'hidden', color: '#000',
          fontFamily: "'Anonymous Pro', 'Andale Mono', ui-monospace, monospace",
        }}>{recipientName}</div>
      ) : null}

      {qr && <img src={qr} alt="" style={{ position: 'absolute', left: pt(329.5), top: pt(364.3), width: pt(48), height: pt(48) }} />}
      {text(username ?? undefined, 384, 391, 15, { maxWidth: pt(482 - 384) })}
    </div>
  )
}
