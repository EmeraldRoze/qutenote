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

export default function ArtistCardSheet({ artist, onClose, startCardId, onPick }: {
  artist: Artist
  onClose: () => void
  /** open on this card (Send's grid, Dec 18) */
  startCardId?: string
  /** Send picks the card in place; Home opens Send with it */
  onPick?: (cardId: string) => void
}) {
  const navigate = useNavigate()
  const cards = artist.cards.filter((c) => c.art && !c.placeholder)
  const start = Math.max(0, cards.findIndex((c) => c.id === startCardId))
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
      padding: 'calc(env(safe-area-inset-top) + 24px) 16px calc(env(safe-area-inset-bottom) + 24px)',
    }}>
      <div onClick={(e) => e.stopPropagation()} style={{ width: 'min(360px, calc(100vw - 48px), calc((100svh - 260px) * 0.75))' }}>
        <ArtistCarousel
          name={artist.name}
          handle={artist.handle}
          scenes={cards.map((c) => ({ src: c.art!, alt: `${c.title} by ${artist.name}` }))}
          width="100%"
          start={start}
          onClose={onClose}
          button={(i) => (
            <RingButton h={44} fs={12} pad={18} pillStyle={{ background: '#FAF8F1' }} onClick={() => { const id = cards[i]?.id ?? cards[0].id; if (onPick) onPick(id); else navigate(`/send?card=${encodeURIComponent(id)}`) }}>
              <span>SEND IT</span>
            </RingButton>
          )}
        />
      </div>
    </div>,
    document.body,
  )
}
