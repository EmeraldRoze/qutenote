import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { feelSnap } from '../../lib/touchFeel'

// The QuteAdmin header (Emerald, Dec 16): black caret + title on the left, a
// hamburger on the right that opens the three sections.
export const ADMIN_SECTIONS: { label: string; to: string }[] = [
  { label: 'PULSE', to: '/admin/analytics' },
  { label: 'CURATE', to: '/admin/artists' },
  { label: 'PRINT', to: '/admin/print' },
]

export default function AdminHeader({ title, back }: { title: string; back: string }) {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const here = typeof window !== 'undefined' ? window.location.pathname : ''
  return (
    <nav style={{ position: 'relative', zIndex: 20, background: 'var(--white)', borderBottom: '1.5px solid #111111', padding: '14px 16px' }}>
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <button onClick={() => navigate(back)} aria-label="Back" style={{
          flex: 'none', width: '36px', height: '44px', marginLeft: '-10px', border: 'none', background: 'transparent', cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <img src="/tn/back-caret.png" alt="" style={{ width: '16px', height: '23px', display: 'block', filter: 'drop-shadow(0 1px 1px rgba(17,17,17,.22))' }} />
        </button>
        <h1 style={{ margin: 0, flex: 1, fontFamily: 'var(--font-display)', fontSize: '21px', fontWeight: 300, color: 'var(--ink)', whiteSpace: 'nowrap' }}>{title}</h1>
        <button onClick={() => { feelSnap(); setOpen((o) => !o) }} aria-label="Menu" aria-expanded={open} style={{
          flex: 'none', width: '44px', height: '44px', marginRight: '-8px', border: 'none', background: 'transparent', cursor: 'pointer',
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '5px',
        }}>
          {[0, 1, 2].map((i) => (
            <span key={i} style={{
              display: 'block', width: '22px', height: '2.5px', borderRadius: '2px', background: '#111111', transition: 'transform .2s, opacity .2s',
              transform: open ? (i === 0 ? 'translateY(7.5px) rotate(45deg)' : i === 2 ? 'translateY(-7.5px) rotate(-45deg)' : 'none') : 'none',
              opacity: open && i === 1 ? 0 : 1,
            }} />
          ))}
        </button>
      </div>
      {open && (
        <>
          <div onClick={() => setOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 0 }} />
          <div style={{
            position: 'absolute', right: '12px', top: 'calc(100% + 8px)', zIndex: 1, background: '#FFFFFF', borderRadius: '14px',
            boxShadow: '0 2px 3px rgba(17,17,17,.18), 0 14px 28px rgba(17,17,17,.22)', padding: '6px', minWidth: '170px',
          }}>
            {ADMIN_SECTIONS.map((s) => (
              <button key={s.to} onClick={() => { setOpen(false); navigate(s.to) }} style={{
                display: 'block', width: '100%', textAlign: 'left', border: 0, borderRadius: '10px', cursor: 'pointer',
                padding: '13px 14px', fontFamily: 'var(--font-body)', fontWeight: 700, fontSize: '13px', letterSpacing: '.12em',
                background: here === s.to ? '#F4F1E6' : 'transparent', color: '#111111',
              }}>{s.label}</button>
            ))}
          </div>
        </>
      )}
    </nav>
  )
}
