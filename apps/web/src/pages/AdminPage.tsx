import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { api } from '../lib/api'
import AdminHeader from '../components/admin/AdminHeader'
import { PANEL_SPARKLES, PANEL_ZEBRA } from '../lib/stampPanels'

// QuteAdmin home (Emerald, Dec 16 2026): one vintage mail photo at a time,
// a new one every few seconds (tap for the next), and the sections as our
// black-and-white wax-heart stamps with a glowing gold edge. Cats were the
// first try; she swapped them for "Old mail from the Archives" (on brand,
// black and white): public-domain post office and mailbox photos from the
// Library of Congress plus the mail photos in our own From the Archives.
const EVERY_MS = 8000
const QUIPS = [
  'Ryan, on a slow day.', 'The print queue, 1939.', 'Bobby, checking for new artists.', 'Mail call.',
  'Every one of these is somebody’s birthday card.', 'QuteNote HQ, before the Wi-Fi.', 'Still faster than a group chat.',
  'They would have loved a neon yellow stamp.', 'Waiting on the printer to warm up.', 'Same job, fewer wax hearts.',
]
interface OldMail { title: string; year: number | null; url: string }
const shuffle = <T,>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j]!, b[i]!] } return b }

function OldMailPrint() {
  const [deck, setDeck] = useState<OldMail[]>([])
  const [shown, setShown] = useState<{ item: OldMail; quip: string; tilt: number } | null>(null)
  const at = useRef(0)
  const loading = useRef(false)
  const next = (d = deck) => {
    if (!d.length || loading.current) return
    loading.current = true
    const item = d[at.current++ % d.length]!
    const img = new Image()
    // swap only once the next photo has loaded, so there's never a blank
    img.onload = () => { setShown({ item, quip: QUIPS[Math.floor(Math.random() * QUIPS.length)]!, tilt: Math.random() * 4 - 2 }); loading.current = false }
    img.onerror = () => { loading.current = false; next(d) }
    img.src = item.url
  }
  useEffect(() => {
    api.get('/admin/old-mail').then((r) => { const d = shuffle(r.data.data as OldMail[]); setDeck(d); next(d) }).catch(() => {})
  }, [])
  useEffect(() => {
    if (!deck.length) return
    const t = setInterval(() => next(), EVERY_MS)
    return () => clearInterval(t)
  }, [deck])
  return (
    <button onClick={() => next()} aria-label="Next photo" style={{
      display: 'block', width: '100%', maxWidth: '360px', margin: '0 auto', padding: 0, border: 0, background: 'transparent', cursor: 'pointer',
      textTransform: 'none', letterSpacing: 0, textAlign: 'left',
    }}>
      <span key={shown?.item.url} style={{
        position: 'relative', display: 'block', background: '#FFFFFF', padding: '12px 12px 0', boxShadow: '0 2px 3px rgba(17,17,17,.2), 0 14px 26px rgba(17,17,17,.22)',
        transform: `rotate(${shown?.tilt ?? -1.5}deg)`, animation: 'qnCatIn .5s ease-out',
      }}>
        {/* her Dec 16 note: our blue tape across the top centre, like it's taped up */}
        <span aria-hidden style={{ position: 'absolute', top: '-13px', left: '50%', transform: 'translateX(-50%) rotate(-3deg)', zIndex: 2, display: 'inline-flex', filter: 'drop-shadow(0 1px 1px rgba(17,17,17,.25))' }}>
          <span className="tn-tape" style={{ width: '104px', height: '28px', backgroundColor: 'rgba(186,218,255,.9)' }} />
        </span>
        <span style={{ display: 'block', aspectRatio: '5 / 4', background: '#E8E4DA', overflow: 'hidden' }}>
          {shown && <img src={shown.item.url} alt={shown.item.title} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', filter: 'grayscale(1) contrast(1.05)',
            // the old negatives carry a black film edge; zoom past it
            transform: 'scale(1.12)' }} />}
        </span>
        <span style={{ display: 'block', padding: '10px 2px 14px', fontFamily: 'var(--font-body)', fontSize: '12px', lineHeight: 1.45, color: '#111111', minHeight: '36px' }}>
          {shown ? <>{shown.item.title.replace(/\.$/, '')}{shown.item.year ? `, ${shown.item.year}` : ''}. <b>{shown.quip}</b></> : ' '}
        </span>
      </span>
    </button>
  )
}

// her Dec 16 notes: the app's black-and-white stamp papers, one each: the
// fine lines (kept), the star field, and the zebra
const LINES = 'repeating-conic-gradient(from 0deg at 50% 50%, #111111 0deg 7deg, #FAF8F1 7deg 15deg)'
const SECTIONS = [
  { label: 'PULSE', to: '/admin/analytics', paper: LINES },
  { label: 'CURATE', to: '/admin/artists', paper: PANEL_SPARKLES },
  { label: 'PRINT', to: '/admin/print', paper: PANEL_ZEBRA },
]

export default function AdminPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  useEffect(() => { if (user && !user.isAdmin) navigate('/home') }, [user, navigate])
  if (!user?.isAdmin) return null

  return (
    <div style={{ minHeight: '100vh', background: 'var(--paper)', paddingBottom: '50px' }}>
      <AdminHeader title="QuteAdmin" back="/home" />

      <div style={{ maxWidth: '520px', margin: '0 auto', padding: '30px 20px 0' }}>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', marginBottom: '34px', flexWrap: 'wrap' }}>
          {SECTIONS.map((s) => (
            // her Dec 16 note: our black-and-white FOREVER stamp (sunburst, wax
            // heart pressed in the middle), the section name on the ledge, and
            // the perforated edge in glowing gold foil like our buttons
            <button key={s.label} className="qn-stamp qn-stamp-tight qn-stamp-gold" onClick={() => navigate(s.to)} aria-label={s.label} style={{
              width: '116px', height: '144px', boxSizing: 'border-box', padding: 0, border: 'none',
              '--qn-panel': '#FAF8F1', // her note: the pure white read too white; our cream
              display: 'flex', color: '#111111', cursor: 'pointer', background: 'transparent', fontFamily: 'var(--font-body)',
              filter: 'drop-shadow(0 0 1.5px rgba(17,17,17,.45)) drop-shadow(0 0 7px rgba(233,197,106,.85)) drop-shadow(0 8px 12px rgba(17,17,17,.2))',
            } as React.CSSProperties}>
              <span style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '14px 14px 6px', gap: '4px' }}>
                <span style={{
                  flex: 1, position: 'relative', overflow: 'hidden',
                  background: s.paper,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <img src="/tn/wax-heart-press-animated.png" alt="" style={{ width: '58px', height: 'auto', display: 'block', filter: 'drop-shadow(0 2px 3px rgba(17,17,17,.35))' }} />
                </span>
                {/* her note: 50% bigger, centred up and down in the cream ledge */}
                <span style={{ height: '26px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '16.5px', letterSpacing: '.1em', lineHeight: 1, color: '#111111' }}>{s.label}</span>
              </span>
            </button>
          ))}
        </div>
        <OldMailPrint />
      </div>
    </div>
  )
}
