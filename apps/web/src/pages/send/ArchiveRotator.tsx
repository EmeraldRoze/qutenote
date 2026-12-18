import { useEffect, useRef, useState } from 'react'
import { api } from '../../lib/api'
import type { ArchivalPrint } from './LocalMap'

/* ── The rotating archive card under the map (her Dec 17 spec) ──────
   One taped-up print, like the admin home's Old mail, that changes every
   few seconds through a town's top 10. Tap it to open it big (title, year,
   credit, SEND IT). SEE MORE opens a grid of the town, 10 at a time, with
   LOAD MORE.

   Which town: the one picked on the map (or found by USE MY LOCATION) if
   it has prints; until then, a mix from the towns with the most prints.

   Not here yet (needs the database, so it waits for a FIREFLY): likes and
   most-liked ordering, REPORT, Saved. */

const EVERY_MS = 6000
type Town = { city: string; slug: string | null; prints: number }

export default function ArchiveRotator({ towns, town, townPrints, cropStyle, onOpen }: {
  towns: Town[]
  /** the town picked on the map, if any */
  town: string | null
  /** that town's prints, once loaded (null while loading or none picked) */
  townPrints: ArchivalPrint[] | null
  cropStyle: (cropBox: string | null) => React.CSSProperties
  /** open the big viewer on this list at this spot */
  onOpen: (list: ArchivalPrint[], at: number) => void
}) {
  const [mix, setMix] = useState<ArchivalPrint[]>([])
  const [at, setAt] = useState(0)
  const [gridOpen, setGridOpen] = useState(false)
  const [gridShown, setGridShown] = useState(10)
  const timer = useRef<number | undefined>(undefined)

  // The everywhere mix: the three towns with the most prints, taken in turn
  useEffect(() => {
    const top = towns.filter((t) => t.slug && t.prints > 0).sort((a, b) => b.prints - a.prints).slice(0, 3)
    if (!top.length) return
    Promise.all(top.map((t) => api.get(`/archives/places/${t.slug}`).then((r) => (r.data?.data?.prints ?? []) as ArchivalPrint[]).catch(() => [] as ArchivalPrint[])))
      .then((lists) => {
        const out: ArchivalPrint[] = []
        for (let i = 0; out.length < 40 && lists.some((l) => i < l.length); i++) for (const l of lists) if (l[i]) out.push(l[i])
        setMix(out)
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [towns.length])

  const useTown = !!town && !!townPrints?.length
  const all = useTown ? townPrints! : mix
  const deck = all.slice(0, 10)
  const label = useTown ? town! : 'Around the country'

  useEffect(() => { setAt(0); setGridShown(10) }, [label])

  // Advance every few seconds, swapping only once the next picture has
  // loaded so it never flashes blank.
  useEffect(() => {
    if (deck.length < 2) return
    window.clearInterval(timer.current)
    timer.current = window.setInterval(() => {
      const n = (at + 1) % deck.length
      const p = deck[n]
      const img = new Image()
      img.onload = () => setAt(n)
      img.onerror = () => setAt(n)
      img.src = p.imageUrl ?? p.previewUrl
    }, EVERY_MS)
    return () => window.clearInterval(timer.current)
  }, [at, deck.length, label]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!deck.length) return null
  const p = deck[Math.min(at, deck.length - 1)]

  return (
    <div style={{ marginTop: '18px' }}>
      {/* Dec 18 night (Emerald): "From the archives, around the country" is gone */}
      {useTown && (
        <p style={{ margin: '0 0 16px', fontSize: '14px', fontWeight: 700, fontFamily: 'var(--font-body)', color: 'var(--ink)' }}>{label} as it was</p>
      )}
      <button onClick={() => onOpen(deck, at)} aria-label={`${p.title}${p.year ? `, ${p.year}` : ''}. Open it big.`} style={{
        display: 'block', width: '100%', maxWidth: '330px', margin: '0 auto', padding: 0, border: 0, background: 'transparent', cursor: 'pointer',
        textTransform: 'none', letterSpacing: 0, textAlign: 'left',
      }}>
        <span key={p.id} style={{
          position: 'relative', display: 'block', background: '#FFFFFF', padding: '12px 12px 0',
          boxShadow: '0 2px 3px rgba(17,17,17,.2), 0 14px 26px rgba(17,17,17,.22)',
          transform: `rotate(${at % 2 ? 1.2 : -1.4}deg)`, animation: 'qnCatIn .5s ease-out',
        }}>
          <span aria-hidden style={{ position: 'absolute', top: '-13px', left: '50%', transform: 'translateX(-50%) rotate(-3deg)', zIndex: 2, display: 'inline-flex', filter: 'drop-shadow(0 1px 1px rgba(17,17,17,.25))' }}>
            <span className="tn-tape" style={{ width: '104px', height: '28px', backgroundColor: 'rgba(186,218,255,.9)' }} />
          </span>
          {/* her answer 14: the whole picture, never cropped */}
          <span style={{ display: 'flex', aspectRatio: '5 / 4', alignItems: 'center', justifyContent: 'center', background: '#F2EFE8' }}>
            <img src={p.imageUrl ?? p.previewUrl} alt="" style={{
              maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', display: 'block',
              ...(p.imageUrl ? {} : cropStyle(p.cropBox)),
            }} />
          </span>
          <span style={{ display: 'block', padding: '10px 2px 14px', fontFamily: 'var(--font-body)', fontSize: '12px', lineHeight: 1.45, color: '#111111' }}>
            <b>{p.year ?? ''}</b>{p.year ? ' · ' : ''}{p.title.replace(/\.$/, '')}
          </span>
        </span>
      </button>
      <div aria-hidden style={{ display: 'flex', justifyContent: 'center', gap: '6px', marginTop: '14px' }}>
        {deck.map((_, i) => <span key={i} style={{ width: '6px', height: '6px', borderRadius: '50%', background: i === at ? 'var(--ink)' : 'rgba(17,17,17,.22)' }} />)}
      </div>
      {all.length > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: '10px' }}>
          <button onClick={() => setGridOpen(true)} style={{
            minHeight: '44px', padding: '0 8px', border: 0, background: 'none', cursor: 'pointer',
            fontFamily: 'var(--font-body)', fontSize: '13px', fontWeight: 700, letterSpacing: '.14em', color: 'var(--ink)',
            textDecoration: 'underline', textUnderlineOffset: '4px',
          }}>SEE MORE</button>
        </div>
      )}

      {gridOpen && (
        <div role="dialog" aria-label={`${label}, all prints`} style={{
          position: 'fixed', inset: 0, zIndex: 900, background: 'var(--paper, #FAF8F1)', overflowY: 'auto',
          padding: 'calc(env(safe-area-inset-top) + 14px) 16px calc(env(safe-area-inset-bottom) + 30px)', boxSizing: 'border-box',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button aria-label="Back" onClick={() => setGridOpen(false)} style={{ width: '44px', height: '44px', border: 0, background: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--ink)' }}>
              <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M15 5l-7 7 7 7" /></svg>
            </button>
            <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 400, fontSize: '26px', color: 'var(--ink)' }}>{useTown ? `${label} as it was` : 'From the archives'}</h2>
          </div>
          <div style={{ marginTop: '16px', display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '18px 12px' }}>
            {all.slice(0, gridShown).map((g, i) => (
              <button key={g.id} onClick={() => onOpen(all, i)} aria-label={`${g.title}${g.year ? `, ${g.year}` : ''}. Open it big.`} style={{
                padding: 0, border: 0, background: 'transparent', cursor: 'pointer', textAlign: 'left', fontFamily: 'var(--font-body)', color: 'var(--ink)',
                textTransform: 'none', letterSpacing: 0,
              }}>
                <span style={{ display: 'flex', aspectRatio: '5 / 4', alignItems: 'center', justifyContent: 'center', background: '#FFFFFF', padding: '6px', boxSizing: 'border-box', boxShadow: '0 1px 2px rgba(17,17,17,.18), 0 6px 14px rgba(17,17,17,.14)' }}>
                  <img src={g.imageUrl ?? g.previewUrl} alt="" loading="lazy" style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', display: 'block', ...(g.imageUrl ? {} : cropStyle(g.cropBox)) }} />
                </span>
                <span style={{ display: 'block', marginTop: '6px', fontSize: '12px', fontWeight: 700 }}>{g.year ?? ''}</span>
                <span style={{ display: 'block', fontSize: '12px', lineHeight: 1.35, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{g.title}</span>
              </button>
            ))}
          </div>
          {gridShown < all.length && (
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: '24px' }}>
              <button onClick={() => setGridShown((n) => n + 10)} style={{
                minHeight: '48px', padding: '0 26px', borderRadius: '24px', border: 0, background: '#111111', color: '#FFFFFF', cursor: 'pointer',
                fontFamily: 'var(--font-body)', fontSize: '12px', fontWeight: 700, letterSpacing: '.14em',
              }}>LOAD MORE</button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
