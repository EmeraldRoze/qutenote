import { useEffect, useState } from 'react'
import DragSheet from './DragSheet'
import { InkButton } from '../pages/send/SendFlow'

// Add a Spotify song to a card (Emerald, Dec 17). They hear it through the
// same QR code as the voice note. Paste a link from Spotify's Share button;
// Spotify's oEmbed (open to any page) gives us the title and the cover.

export interface Song { url: string; title?: string; art?: string }

const SPOTIFY = /^https:\/\/open\.spotify\.com\/(intl-[a-z-]+\/)?(track|album|playlist|episode)\/[A-Za-z0-9]+/

export function cleanSpotifyUrl(raw: string): string | null {
  const m = raw.trim().match(/https:\/\/open\.spotify\.com\/[^\s]+/)
  if (!m) return null
  const url = m[0].split('?')[0]
  return SPOTIFY.test(url) ? url : null
}

export default function SongSheet({ initial, onClose, onDone }: { initial?: Song; onClose: () => void; onDone: (s: Song | null) => void }) {
  const [text, setText] = useState(initial?.url ?? '')
  const [song, setSong] = useState<Song | null>(initial ?? null)
  const [state, setState] = useState<'idle' | 'looking' | 'bad'>('idle')

  useEffect(() => {
    const url = cleanSpotifyUrl(text)
    if (!text.trim()) { setSong(null); setState('idle'); return }
    if (!url) { setSong(null); setState('bad'); return }
    if (song?.url === url) return
    setState('looking')
    let live = true
    fetch(`https://open.spotify.com/oembed?url=${encodeURIComponent(url)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((j) => { if (live) { setSong({ url, title: j.title, art: j.thumbnail_url }); setState('idle') } })
      .catch(() => { if (live) { setSong({ url }); setState('idle') } })
    return () => { live = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text])

  async function paste() {
    try { setText(await navigator.clipboard.readText()) } catch { /* the field still takes a long-press paste */ }
  }

  return (
    <DragSheet onClose={onClose}>
      <div style={{ maxWidth: '480px', margin: '0 auto', textAlign: 'center' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '24px', lineHeight: 1.2, color: 'var(--ink)', margin: '0 0 6px' }}>
          Add a <span className="tn-scrap" style={{ backgroundColor: 'var(--btn)' }}>song</span>.
        </h2>
        <p style={{ fontFamily: 'var(--font-body)', fontSize: '15px', lineHeight: 1.5, color: 'var(--ink)', margin: '0 0 18px' }}>
          In Spotify, tap Share, then Copy link, and paste it here. They play it when they scan the card.
        </p>
        <div style={{ display: 'flex', gap: '8px' }}>
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="https://open.spotify.com/track/…" aria-label="Spotify link"
            style={{ flex: 1, minWidth: 0, height: '46px', borderRadius: '23px', border: '1.5px solid var(--ink)', padding: '0 16px', fontFamily: 'var(--font-body)', fontSize: '15px', background: '#fff', color: 'var(--ink)' }} />
          <InkButton chrome="white" h={46} fs={12} onClick={paste}>PASTE</InkButton>
        </div>
        {state === 'bad' && <p style={{ margin: '10px 0 0', fontFamily: 'var(--font-body)', fontSize: '14px', color: 'var(--ink)' }}>That isn’t a Spotify link. Copy it from Spotify’s Share button.</p>}
        {state === 'looking' && <p style={{ margin: '10px 0 0', fontFamily: 'var(--font-body)', fontSize: '14px', color: 'var(--ink)' }}>Finding it…</p>}
        {song && state === 'idle' && (
          <div style={{ marginTop: '16px', display: 'flex', alignItems: 'center', gap: '12px', background: '#fff', border: '1.5px dashed var(--outline)', borderRadius: '14px', padding: '10px', textAlign: 'left' }}>
            {song.art ? <img src={song.art} alt="" style={{ width: '56px', height: '56px', borderRadius: '6px' }} /> : <span style={{ fontSize: '30px', width: '56px', textAlign: 'center' }}>♫</span>}
            <b style={{ fontFamily: 'var(--font-body)', fontSize: '15px', color: 'var(--ink)' }}>{song.title ?? 'Your Spotify song'}</b>
          </div>
        )}
        <div style={{ marginTop: '22px', display: 'flex', gap: '12px', justifyContent: 'center' }}>
          {initial && <InkButton chrome="white" h={52} fs={13} onClick={() => onDone(null)}>REMOVE</InkButton>}
          <InkButton chrome="black" h={52} fs={13} disabled={!song || state !== 'idle'} onClick={() => song && onDone(song)}>ADD TO CARD</InkButton>
        </div>
      </div>
    </DragSheet>
  )
}
