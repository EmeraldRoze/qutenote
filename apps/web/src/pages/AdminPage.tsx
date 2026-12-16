import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

// QuteAdmin home (Emerald, Dec 16 2026): just a cat, a new one every few
// seconds (tap for the next), and the sections as stamps with our moving gold
// edge. The print console moved into Print, the launch list into Pulse.
// Cats come from cataas.com, a free public cat photo service (her pick); the
// request carries nothing about us or the admin.
const CAT_EVERY_MS = 8000
const catUrl = () => `https://cataas.com/cat?width=720&height=900&_=${Date.now()}${Math.random().toString(36).slice(2, 6)}`

const SECTIONS = [
  { label: 'PULSE', to: '/admin/analytics', art: '/tn/heart-1.png', panel: '#F6E6E9' },
  { label: 'CURATE', to: '/admin/artists', art: '/tn/paint-palette-cut.png', panel: '#EAF1F8' },
  { label: 'PRINT', to: '/admin/print', art: '/tn/postcard-pearl.png', panel: '#F4F1E6' },
]

function RotatingCat() {
  const [src, setSrc] = useState<string | null>(null)
  const loading = useRef(false)
  const next = () => {
    if (loading.current) return
    loading.current = true
    const url = catUrl()
    const img = new Image()
    // swap only once the next cat has fully loaded, so there's never a blank
    img.onload = () => { setSrc(url); loading.current = false }
    img.onerror = () => { loading.current = false }
    img.src = url
  }
  useEffect(() => {
    next()
    const t = setInterval(next, CAT_EVERY_MS)
    return () => clearInterval(t)
  }, [])
  return (
    <button onClick={next} aria-label="Next cat" style={{
      display: 'block', width: '100%', maxWidth: '360px', margin: '0 auto', padding: 0, border: 0, background: 'transparent', cursor: 'pointer',
    }}>
      <span className="tn-photo" style={{ display: 'block', aspectRatio: '4 / 5', background: '#E8E4DA', overflow: 'hidden', borderRadius: '4px' }}>
        {src && <img key={src} src={src} alt="A cat" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', animation: 'qnCatIn .5s ease-out' }} />}
      </span>
    </button>
  )
}

export default function AdminPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  useEffect(() => { if (user && !user.isAdmin) navigate('/home') }, [user, navigate])
  if (!user?.isAdmin) return null

  return (
    <div style={{ minHeight: '100vh', background: 'var(--paper)', paddingBottom: '50px' }}>
      <nav style={{ background: 'var(--white)', borderBottom: '1.5px solid #111111', padding: '14px 16px' }}>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <button onClick={() => navigate('/home')} aria-label="Back to home" style={{
            flex: 'none', width: '36px', height: '44px', marginLeft: '-10px', border: 'none', background: 'transparent', cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <img src="/tn/back-caret.png" alt="" style={{ width: '16px', height: '23px', display: 'block', filter: 'drop-shadow(0 1px 1px rgba(17,17,17,.22))' }} />
          </button>
          <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '21px', fontWeight: 300, color: 'var(--lavender-deep)', whiteSpace: 'nowrap' }}>QuteAdmin</h1>
        </div>
      </nav>

      <div style={{ maxWidth: '520px', margin: '0 auto', padding: '28px 20px 0' }}>
        <RotatingCat />

        <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', marginTop: '34px', flexWrap: 'wrap' }}>
          {SECTIONS.map((s) => (
            <button key={s.label} className="qn-stamp qn-stamp-tight qn-stamp-gold" onClick={() => navigate(s.to)} aria-label={s.label} style={{
              width: '112px', height: '138px', boxSizing: 'border-box', padding: 0, border: 'none',
              '--qn-panel': '#FAF8F1',
              display: 'flex', color: '#111111', cursor: 'pointer', background: 'transparent', fontFamily: 'var(--font-body)',
              filter: 'drop-shadow(0 0 1.5px rgba(17,17,17,.5)) drop-shadow(0 8px 12px rgba(17,17,17,.22))',
            } as React.CSSProperties}>
              <span style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '14px 14px 8px' }}>
                <span style={{ flex: 1, background: s.panel, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                  <img src={s.art} alt="" style={{ width: '78%', height: '78%', objectFit: 'contain', display: 'block', filter: 'drop-shadow(0 3px 4px rgba(17,17,17,.35))' }} />
                </span>
                <span style={{ height: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '11px', letterSpacing: '.12em' }}>{s.label}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
