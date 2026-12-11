import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { api } from '../../lib/api'
import { TornChip, TornSheet, Tape, InkButton, RingButton, TAPE_BLUE, TAPE_YELLOW } from './SendFlow'
import { feelSnap } from '../../lib/touchFeel'
import { trackFeature } from '../../lib/analytics'

/* ── The map at the bottom of Send a card ───────────────────────────
   Emerald's answer 13 was "build the map with BOTH", so one map carries
   her artists AND "From the Archives" together: a pin is a town where
   something of either kind is waiting.

   The map is deliberately decorative, not geographic. The silhouette
   path and every pin position come verbatim from her own design
   (08-send-page-local-artists.html), repainted into the black and white
   era. A real map tile service would cost money, need a key, and tell
   her nothing her six cities don't already.

   Her other two answers live here too: answer 1, location-enabled
   "where I am now" PLUS typing any town by hand; answer 15, a town with
   no coverage offers to dig rather than dead-ending. */

type MapCity = {
  city: string
  state: string | null
  slug: string | null
  lat: number | null
  lon: number | null
  artists: number
  prints: number
}

export type ArchivalPrint = {
  id: string
  title: string
  year: number | null
  dateText: string | null
  collection: string | null
  creditLine: string
  previewUrl: string
  imageUrl: string | null
  // "left,top,right,bottom" insets that cut the black film edge off a raw scan
  cropBox: string | null
  width: number | null
  height: number | null
}

type Artist = {
  username: string
  displayName: string | null
  city: string
  cards: { id: string; title: string; uploadId: string }[]
}

// Dec 11: her paper map (public/tn/us-map-paper.jpg, source in
// design/refs/us-map-paper-dec11.png) replaces the hand-drawn silhouette.
// Pins are placed at each town's real spot on HER picture, measured in its
// own 1536x1024 pixels and scaled onto the 350-wide canvas. A city the map
// has no pin for still gets a chip, it just has no dot. `side` moves the
// name off the pin for the New Mexico cluster (Taos above, Santa Fe to the
// right, Las Cruces below) so the three never overlap.
const MAP_W = 350
const MAP_H = (350 * 1024) / 1536
const S = MAP_W / 1536
type Side = 'below' | 'above' | 'right'
const at = (x: number, y: number, w: number, side: Side = 'below') => ({ x: x * S, y: y * S, w, side })
const PINS: Record<string, { x: number; y: number; w: number; side: Side }> = {
  portland:      at(158, 194, 65.2),
  'los angeles': at(170, 588, 84.4),
  'santa fe':    at(506, 570, 65.2, 'right'),
  taos:          at(515, 549, 44, 'above'),
  'las cruces':  at(478, 675, 78),
  austin:        at(706, 792, 52.4),
  chicago:       at(1016, 374, 58.8),
  brooklyn:      at(1393, 350, 65.2),
}

// Same rule as the server: artists type their own town, so "Santa Fe, NM"
// must still find the Santa Fe pin. Dec 11: it did not, and with no pin
// matched the whole map hid itself.
const key = (c: string) =>
  c.trim().toLowerCase().replace(/[,\s]+(al|ak|az|ar|ca|co|ct|de|dc|fl|ga|hi|id|il|in|ia|ks|ky|la|me|md|ma|mi|mn|ms|mo|mt|ne|nv|nh|nj|nm|ny|nc|nd|oh|ok|or|pa|ri|sc|sd|tn|tx|ut|vt|va|wa|wv|wi|wy|pr)\.?$/, '').replace(/\s+/g, ' ').trim()

// A finished print has already had the black unexposed edge of the negative
// cut off by the printer. Only the raw preview still carries it, so the crop
// is applied only when falling back to that.
function cropStyle(cropBox: string | null): React.CSSProperties {
  if (!cropBox) return {}
  const n = cropBox.split(',').map(Number)
  if (n.length !== 4 || n.some((v) => !isFinite(v) || v < 0 || v > 0.5)) return {}
  const [l, t, r, b] = n.map((v) => (v * 100).toFixed(2) + '%')
  return { clipPath: `inset(${t} ${r} ${b} ${l})` }
}

/** Straight-line miles, for matching a phone's position to the nearest town. */
function milesBetween(aLat: number, aLon: number, bLat: number, bLon: number) {
  const toRad = (d: number) => (d * Math.PI) / 180
  const dLat = toRad(bLat - aLat)
  const dLon = toRad(bLon - aLon)
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLon / 2) ** 2
  return 7917.5 * Math.asin(Math.min(1, Math.sqrt(h)))
}

export default function LocalMap({ onPickPrint, onPickArtistCard }: {
  onPickPrint: (print: ArchivalPrint) => void
  onPickArtistCard: (cardId: string) => void
}) {
  // Her Dec 5 ruling: archival prints and local artists are TWO TABS, not one
  // mixed list. The tab picks what you are looking for, and everything under
  // it follows: which towns get a pin, what the counts on the chips mean, and
  // what the panel shows. One number on a chip, never a sum of two unlike
  // things.
  const [tab, setTab] = useState<'artists' | 'archives'>('artists')
  const [cities, setCities] = useState<MapCity[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [artists, setArtists] = useState<Artist[] | null>(null)
  const [prints, setPrints] = useState<ArchivalPrint[] | null>(null)
  const [loadingTown, setLoadingTown] = useState(false)

  // the manual search half of her answer 1
  const [search, setSearch] = useState('')
  const [missTown, setMissTown] = useState<string | null>(null)
  const [digState, setDigState] = useState<'idle' | 'asking' | 'asked'>('idle')

  // the location half
  const [locating, setLocating] = useState(false)
  const [locateNote, setLocateNote] = useState('')

  const seenRef = useRef(false)

  useEffect(() => {
    api.get('/archives/map')
      .then((r) => {
        const rows: MapCity[] = r.data?.data ?? []
        setCities(rows)
        // Open on a town that actually has artists, since that is the tab
        // this starts on.
        const first = rows.find((c) => c.artists > 0)
        if (first && !selected) setSelected(first.city)
      })
      .catch(() => setCities([]))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Loads one town's two halves. Either half may be empty and the panel
  // still reads correctly, which is what makes a half-curated town safe.
  const openTown = useCallback(async (city: string) => {
    setSelected(city)
    setMissTown(null)
    setDigState('idle')
    setLoadingTown(true)
    setArtists(null)
    setPrints(null)
    const row = cities.find((c) => key(c.city) === key(city))
    const jobs: Promise<unknown>[] = []
    jobs.push(
      api.get('/artists', { params: { city } })
        .then((r) => setArtists(r.data?.data ?? []))
        .catch(() => setArtists([])),
    )
    if (row?.slug) {
      jobs.push(
        api.get(`/archives/places/${row.slug}`)
          .then((r) => setPrints(r.data?.data?.prints ?? []))
          .catch(() => setPrints([])),
      )
    } else {
      setPrints([])
    }
    await Promise.all(jobs)
    setLoadingTown(false)
  }, [cities])

  useEffect(() => {
    if (!selected || seenRef.current || !cities.length) return
    seenRef.current = true
    openTown(selected)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, cities.length])

  function pick(city: string) {
    feelSnap()
    trackFeature('map_city_opened')
    openTown(city)
  }

  function runSearch(raw?: string) {
    const typed = (raw ?? search).trim()
    if (!typed) return
    // "Santa Fe, NM" and "santa fe" both find Santa Fe
    const bare = key(typed.replace(/,\s*[A-Za-z]{2}\.?$/, ''))
    const hit = shown.find((c) => key(c.city) === bare || key(c.city).startsWith(bare) || bare.startsWith(key(c.city)))
    if (hit) { pick(hit.city); setSearch(''); return }
    setMissTown(typed)
    setSelected(null)
    setDigState('idle')
    trackFeature('map_city_missing')
  }

  // Her answer 15: a dead end becomes a request.
  async function askUsToDig() {
    if (!missTown) return
    setDigState('asking')
    try {
      await api.post('/archives/request', { city: missTown })
      setDigState('asked')
      trackFeature('archives_dig_requested')
    } catch {
      setDigState('idle')
    }
  }

  function useMyLocation() {
    if (!navigator.geolocation) { setLocateNote('This phone will not share its location.'); return }
    setLocating(true)
    setLocateNote('')
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false)
        const withCoords = shown.filter((c) => c.lat != null && c.lon != null)
        if (!withCoords.length) { setLocateNote('No towns on the map yet.'); return }
        let best = withCoords[0]
        let bestMiles = Infinity
        for (const c of withCoords) {
          const d = milesBetween(coords.latitude, coords.longitude, c.lat!, c.lon!)
          if (d < bestMiles) { bestMiles = d; best = c }
        }
        trackFeature('map_used_location')
        if (bestMiles > 250) {
          // Nothing near them. Offer to dig their actual town instead of
          // pretending the closest pin 900 miles away is "local".
          setMissTown('my town')
          setSelected(null)
          setLocateNote(`Nothing near you yet. ${best.city} is the closest at about ${Math.round(bestMiles)} miles.`)
          return
        }
        setLocateNote(`Closest to you: ${best.city}.`)
        pick(best.city)
      },
      () => { setLocating(false); setLocateNote('Could not get your location.') },
      { timeout: 8000, maximumAge: 300000 },
    )
  }

  const row = useMemo(
    () => (selected ? cities.find((c) => key(c.city) === key(selected)) ?? null : null),
    [cities, selected],
  )

  // Only the towns that have something of the KIND you are looking at.
  const countOf = (c: MapCity) => (tab === 'artists' ? c.artists : c.prints)
  const shown = useMemo(() => cities.filter((c) => countOf(c) > 0), [cities, tab])

  // No pins yet is NOT a reason to hide the section: the search box and the
  // dig request are the whole point when there is no coverage.

  return (
    <>
      <div style={{ height: '32px' }} />
      <TornSheet tear="c" fullBleed pad="24px 40px 26px">
        <Tape bg={tab === 'artists' ? TAPE_BLUE : TAPE_YELLOW} h={26} fs={12}>
          {tab === 'artists' ? 'LOCAL ARTISTS' : 'FROM THE ARCHIVES'}
        </Tape>
        <div style={{ height: '10px' }} />
        <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.5, fontFamily: 'var(--font-body)', color: 'var(--ink)' }}>
          {tab === 'artists'
            ? 'Artists near you. Send their work, they get paid.'
            : 'Old prints of the place itself, free of copyright, credited on the back.'}
        </p>

        {/* The two tabs */}
        <div role="tablist" aria-label="What to look for" style={{ marginTop: '14px', display: 'flex', gap: '8px' }}>
          {(['artists', 'archives'] as const).map((t) => (
            <TornChip
              key={t}
              role="tab"
              aria-selected={tab === t}
              selected={tab === t}
              h={40}
              fs={12}
              pad={14}
              onClick={() => {
                if (t === tab) return
                feelSnap()
                trackFeature(t === 'archives' ? 'map_tab_archives' : 'map_tab_artists')
                setTab(t)
                // The town you were looking at may have nothing of the other
                // kind, so the panel reopens on a town that does.
                setMissTown(null)
                setLocateNote('')
                const keep = selected && cities.find((c) => key(c.city) === key(selected))
                const stillGood = keep && (t === 'artists' ? keep.artists : keep.prints) > 0
                const next = stillGood ? keep.city : cities.find((c) => (t === 'artists' ? c.artists : c.prints) > 0)?.city ?? null
                setSelected(next)
                if (next) openTown(next)
                else { setArtists(null); setPrints(null) }
              }}
            >
              {t === 'artists' ? 'ARTISTS' : 'ARCHIVES'}
            </TornChip>
          ))}
        </div>

        {/* The decorative map, her silhouette and her stamp pins */}
        {/* Dec 11: always shown, no outline round it (her note). */}
        <div style={{ marginTop: '16px' }}>
          <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} width="100%" role="img"
            aria-label="Map of QuteNote cities. Tap a city to see its artists and archive prints."
            style={{ display: 'block' }}>
            <image href="/tn/us-map-paper.jpg" x="0" y="0" width={MAP_W} height={MAP_H} preserveAspectRatio="xMidYMid slice" />
            {shown.map((c) => {
              const pin = PINS[key(c.city)]
              if (!pin) return null
              const on = !!selected && key(selected) === key(c.city)
              return (
                <g key={c.city} role="button" tabIndex={0} style={{ cursor: 'pointer' }}
                  onClick={() => pick(c.city)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') pick(c.city) }}>
                  <title>{tab === 'artists' ? `${c.city}: ${c.artists} artists` : `${c.city}: ${c.prints} prints`}</title>
                  <image href="/tn/send-stamp-heart.png" x={pin.x - 9} y={pin.y - 8} width="18" height="16" />
                  <rect x={pin.side === 'right' ? pin.x + 11 : pin.x - pin.w / 2}
                    y={pin.side === 'above' ? pin.y - 28 : pin.side === 'right' ? pin.y - 8.5 : pin.y + 10}
                    width={pin.w} height="17" rx="8.5"
                    fill={on ? 'var(--ink)' : 'var(--card)'} stroke="var(--outline)" strokeWidth="1" />
                  <text x={pin.side === 'right' ? pin.x + 11 + pin.w / 2 : pin.x}
                    y={pin.side === 'above' ? pin.y - 16 : pin.side === 'right' ? pin.y + 3.5 : pin.y + 22} textAnchor="middle" fontFamily="var(--font-body)"
                    fontSize="11" fontWeight="700" fill={on ? 'var(--card)' : 'var(--ink)'}>{c.city}</text>
                </g>
              )
            })}
          </svg>
        </div>

        {/* City chips, each with how much is waiting there. December 8: the
            gold ring, and the chosen town wears the package's double rim
            (cards.html: a cardstock gap then a black hairline). */}
        {!!shown.length && (
          <div style={{ marginTop: '12px', display: 'flex', gap: '8px', overflowX: 'auto', scrollbarWidth: 'none', padding: '4px 2px' }}>
            {shown.map((c) => {
              const on = !!selected && key(selected) === key(c.city)
              return (
                <RingButton key={c.city} h={40} fs={12} pad={20}
                  aria-pressed={on}
                  pillStyle={on ? { boxShadow: '0 0 0 2px #F5F0E3, 0 0 0 3.5px #111111' } : undefined}
                  onClick={() => pick(c.city)}>
                  {c.city} · {countOf(c)}
                </RingButton>
              )
            })}
          </div>
        )}

        {/* Find any town: her answer 1, both halves */}
        <div style={{ marginTop: '14px', display: 'flex', gap: '8px', alignItems: 'stretch' }}>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); runSearch() } }}
            placeholder="Find a town"
            aria-label="Find a town"
            style={{
              flex: 1, minWidth: 0, height: '44px', padding: '0 12px', boxSizing: 'border-box',
              border: '1.5px solid var(--outline)', background: 'var(--card)', color: 'var(--ink)',
              fontFamily: 'var(--font-body)', fontSize: '15px', borderRadius: 0,
            }}
          />
          <InkButton chrome="black" h={44} fs={12} pad="0 14px" onClick={() => runSearch()}>FIND</InkButton>
        </div>
        <div style={{ marginTop: '10px', display: 'flex', justifyContent: 'center' }}>
          <RingButton h={44} fs={12} pad={20} disabled={locating} onClick={useMyLocation}>
            {locating ? 'FINDING YOU…' : 'USE MY LOCATION'}
          </RingButton>
        </div>
        {locateNote && (
          <p style={{ margin: '8px 0 0', fontSize: '13px', fontFamily: 'var(--font-body)', color: 'var(--ink-mid)' }}>{locateNote}</p>
        )}

        {/* A town we have nothing for: offer to dig it */}
        {missTown && (
          <div style={{ marginTop: '16px', border: '1.5px dashed var(--outline)', padding: '14px', background: 'var(--card)' }}>
            {digState === 'asked' ? (
              <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.5, fontFamily: 'var(--font-body)', color: 'var(--ink)' }}>
                On the list. We are digging through the archives for {missTown} and will tell you when there is something to send.
              </p>
            ) : (
              <>
                <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.5, fontFamily: 'var(--font-body)', color: 'var(--ink)' }}>
                  Nothing from {missTown} yet. Want us to dig?
                </p>
                <div style={{ marginTop: '12px', display: 'flex', justifyContent: 'center' }}>
                  <InkButton chrome="black" h={44} fs={12} pad="0 16px"
                    disabled={digState === 'asking'} onClick={askUsToDig}>
                    {digState === 'asking' ? 'ADDING…' : 'YES, DIG FOR IT'}
                  </InkButton>
                </div>
              </>
            )}
          </div>
        )}

        {/* Nothing at all on this tab yet: say so plainly (Dec 11) */}
        {!shown.length && !missTown && (
          <p style={{ margin: '16px 0 0', fontSize: '14px', lineHeight: 1.5, fontFamily: 'var(--font-body)', color: 'var(--ink-mid)' }}>
            {tab === 'artists' ? 'No artists yet' : 'No archive prints yet'}
          </p>
        )}

        {/* The selected town */}
        {selected && (
          <div style={{ marginTop: '20px' }}>
            {loadingTown && (
              <p style={{ margin: 0, fontSize: '13px', fontFamily: 'var(--font-body)', color: 'var(--ink-mid)' }}>Looking…</p>
            )}

            {tab === 'artists' && !!artists?.length && (
              <>
                <p style={{ margin: '0 0 10px', fontSize: '15px', fontWeight: 700, fontFamily: 'var(--font-body)', color: 'var(--ink)' }}>
                  Artists in {selected}
                </p>
                {artists.map((a) => (
                  <div key={a.username} style={{ marginBottom: '14px' }}>
                    <p style={{ margin: '0 0 6px', fontSize: '14px', fontWeight: 700, fontFamily: 'var(--font-body)', color: 'var(--ink)' }}>
                      @{a.username}
                    </p>
                    <div style={{ margin: '0 -16px', display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '2px' }}>
                      {a.cards.map((c) => (
                        <button key={c.id} aria-label={`${c.title} by @${a.username}, write on it`}
                          onClick={() => onPickArtistCard(c.id)}
                          style={{ padding: 0, border: 0, background: 'transparent', cursor: 'pointer', display: 'block', width: '100%' }}>
                          <img src={c.uploadId} alt="" style={{ display: 'block', width: '100%', aspectRatio: '4 / 5', objectFit: 'cover' }} />
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </>
            )}

            {tab === 'archives' && !!prints?.length && (
              <>
                <p style={{ margin: '0 0 12px', fontSize: '15px', fontWeight: 700, fontFamily: 'var(--font-body)', color: 'var(--ink)' }}>
                  {selected} as it was
                </p>
                <div style={{ display: 'flex', gap: '10px', overflowX: 'auto', scrollbarWidth: 'none', paddingBottom: '4px' }}>
                  {prints.map((p) => (
                    <button key={p.id}
                      aria-label={`${p.title}${p.year ? `, ${p.year}` : ''}. Write on this one.`}
                      onClick={() => onPickPrint(p)}
                      style={{
                        flex: 'none', width: '150px', padding: 0, border: 0, background: 'transparent',
                        cursor: 'pointer', textAlign: 'left', fontFamily: 'var(--font-body)', color: 'var(--ink)',
                      }}>
                      {/* Her rule, answer 14: the whole picture, never cropped,
                          so it is contained. Dec 11: no box round it. */}
                      <span style={{
                        display: 'flex', width: '150px', height: '112px',
                        alignItems: 'center', justifyContent: 'center',
                      }}>
                        <img src={p.imageUrl ?? p.previewUrl} alt=""
                          style={{
                            maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', display: 'block',
                            ...(p.imageUrl ? {} : cropStyle(p.cropBox)),
                          }} />
                      </span>
                      <span style={{ display: 'block', marginTop: '6px', fontSize: '12px', fontWeight: 700, lineHeight: 1.35 }}>
                        {p.year ?? ''}
                      </span>
                      <span style={{
                        display: 'block', fontSize: '12px', lineHeight: 1.35, color: 'var(--ink-mid)',
                        overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                      }}>{p.title}</span>
                    </button>
                  ))}
                </div>
              </>
            )}

            {/* A pin with artists but no finished prints yet. Her answer 5:
                tell them it is being worked on rather than nothing at all. */}
            {!loadingTown && tab === 'archives' && prints?.length === 0 && row && row.prints === 0 && (
              <p style={{ margin: '16px 0 0', fontSize: '13px', lineHeight: 1.5, fontFamily: 'var(--font-body)', color: 'var(--ink-mid)' }}>
                Archive prints of {selected} are being worked on.
              </p>
            )}
            {!loadingTown && tab === 'artists' && artists?.length === 0 && (
              <p style={{ margin: '8px 0 0', fontSize: '13px', lineHeight: 1.5, fontFamily: 'var(--font-body)', color: 'var(--ink-mid)' }}>
                No artists yet
              </p>
            )}
          </div>
        )}
      </TornSheet>
    </>
  )
}
