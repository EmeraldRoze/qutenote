// Tapping an artist on Home: their cards come up big. Dec 14 (her yes): the
// same plain carousel as Send (full-size picture, "1 of 3", name and handle,
// gold ring button) replaced the Reading Morph Card, whose button jumped up
// over the picture. WRITE ON THIS ONE opens Send with the showing card picked.
import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import ArtistCarousel from './ArtistCarousel'
import { RingButton } from '../pages/send/SendFlow'
import type { Artist } from '../lib/cards'
import { feelSnap } from '../lib/touchFeel'

export default function ArtistCardSheet({ artist, onClose }: { artist: Artist; onClose: () => void }) {
  const navigate = useNavigate()
  const cards = artist.cards.filter((c) => c.art && !c.placeholder)
  useEffect(() => {
    feelSnap()
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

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
        <ArtistCarousel
          name={artist.name}
          handle={artist.handle}
          scenes={cards.map((c) => ({ src: c.art!, alt: `${c.title} by ${artist.name}` }))}
          width="min(360px, calc(100vw - 32px), calc((100svh - 330px) * 0.75))"
          button={(i) => (
            <RingButton h={56} fs={13} pad={28} pillStyle={{ background: '#FAF8F1' }} onClick={() => navigate(`/send?card=${encodeURIComponent(cards[i]?.id ?? cards[0].id)}`)}>
              <span>WRITE ON THIS ONE</span>
            </RingButton>
          )}
        />
      </div>
    </div>,
    document.body,
  )
}
