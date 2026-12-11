// Tapping an artist on Home (Emerald, Dec 11): their card comes up big and
// morphs open into a carousel of every card that artist made (the Reading
// Morph Card she sent). WRITE ON THIS ONE opens Send with the showing card
// already picked.
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import ReadingMorphCard from './ui/reading-morph-card'
import type { Artist } from '../lib/cards'
import { feelSnap } from '../lib/touchFeel'

export default function ArtistCardSheet({ artist, onClose }: { artist: Artist; onClose: () => void }) {
  const navigate = useNavigate()
  const cards = artist.cards.filter((c) => c.art && !c.placeholder)
  // Arrive on the dark cover, then morph open on its own, so the opening IS
  // the animation and nobody has to tap twice.
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => { setOpen(true); feelSnap() }, 260)
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => { clearTimeout(t); window.removeEventListener('keydown', onKey) }
  }, [onClose])

  const month = new Date().toLocaleString('en-US', { month: 'long' })
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={`${artist.name}'s cards`} onClick={onClose} style={{
      position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(17,17,17,.62)',
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      padding: 'calc(env(safe-area-inset-top) + 56px) 16px calc(env(safe-area-inset-bottom) + 24px)',
    }}>
      <button onClick={onClose} aria-label="Close" style={{
        position: 'absolute', top: 'calc(env(safe-area-inset-top) + 12px)', right: '16px', width: '40px', height: '40px',
        borderRadius: '50%', border: 'none', background: '#FAF8F1', color: '#111111', fontSize: '18px', cursor: 'pointer',
      }}>✕</button>
      <div onClick={(e) => e.stopPropagation()}>
        <ReadingMorphCard
          className="qn-rmc"
          open={open}
          title={artist.name}
          author={artist.handle ?? `${month}'s artist`}
          synopsis={`Every card ${artist.name.split(' ')[0]} made for QuteNote. Use the arrows to look through them, then write on the one you love.`}
          scenes={cards.map((c) => ({ src: c.art!, alt: `${c.title} by ${artist.name}` }))}
          stats={[
            { value: String(cards.length), label: cards.length === 1 ? 'Card' : 'Cards' },
            { value: month, label: 'Featured' },
            { value: '7 x 5', label: 'Postcard' },
          ]}
          resumeLabel="WRITE ON THIS ONE"
          onResume={(i) => navigate(`/send?card=${encodeURIComponent(cards[i]?.id ?? cards[0].id)}`)}
          width="min(380px, calc(100vw - 32px))"
          height="min(560px, calc(100svh - 140px))"
        />
      </div>
    </div>,
    document.body,
  )
}
