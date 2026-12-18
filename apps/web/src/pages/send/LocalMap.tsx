import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { api } from '../../lib/api'
import { TornChip, TornSheet, Tape, InkButton, RingButton, TAPE_BLUE, TAPE_YELLOW } from './SendFlow'
import { feelSnap } from '../../lib/touchFeel'
import { trackFeature } from '../../lib/analytics'
// Static, never dynamic: lazy chunks can silently fail in the phone bundle.
import { Capacitor } from '@capacitor/core'
import { Geolocation } from '@capacitor/geolocation'
import PrintViewer from './PrintViewer'
import ArchiveRotator from './ArchiveRotator'
import CardArt from '../../components/CardArt'
import ArtistCardSheet from '../../components/ArtistCardSheet'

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

// Dec 11: her paper map, CUT OUT of its paper (public/tn/us-map-cut.webp,
// source design/refs/us-map-paper-dec11.png), so only the country sits on
// the page. Each town is just a heart (her note: no names on the map, no
// chips under it); tapping a heart opens what is there. Positions are
// measured on her original 1536x1024 picture; the cutout starts at (24, 63)
// and is 1480 wide, so that is subtracted and scaled onto the 350 canvas.
const MAP_W = 350
const MAP_H = (350 * 741) / 1200
const S = MAP_W / 1480
const at = (x: number, y: number) => ({ x: (x - 24) * S, y: (y - 63) * S })
const PINS: Record<string, { x: number; y: number }> = {
  portland:      at(158, 194),
  'los angeles': at(170, 588),
  'santa fe':    at(506, 570),
  taos:          at(515, 549),
  'las cruces':  at(478, 675),
  austin:        at(706, 792),
  chicago:       at(1016, 374),
  brooklyn:      at(1393, 350),
}

// Dec 18 (Emerald): "every time you search a city it adds a new heart to
// your map and then you can just click that heart". Every US town of 500+
// people, already placed on HER map (scripts/map/build-us-towns.py, from
// GeoNames). Rows are [name, state, x, y, population], biggest first.
// Loaded once, only when the map is on screen; nothing leaves the phone.
type Town = [string, string, number, number, number]
type Heart = { name: string; state: string; x: number; y: number }
let townsP: Promise<Town[]> | null = null
const loadTowns = () => (townsP ??= fetch('/data/us-towns.json').then((r) => r.json()).catch(() => { townsP = null; return [] }))
const HEARTS_KEY = 'qn.mapHearts'
const readHearts = (): Heart[] => { try { return JSON.parse(localStorage.getItem(HEARTS_KEY) || '[]') } catch { return [] } }
const ST = /[,\s]+(al|ak|az|ar|ca|co|ct|de|dc|fl|ga|hi|id|il|in|ia|ks|ky|la|me|md|ma|mi|mn|ms|mo|mt|ne|nv|nh|nj|nm|ny|nc|nd|oh|ok|or|pa|ri|sc|sd|tn|tx|ut|vt|va|wa|wv|wi|wy)\.?$/i
/** "Boise", "boise, id" or "Boise ID" -> the biggest matching town */
function findTown(towns: Town[], typed: string, state?: string | null): Town | null {
  const m = typed.trim().match(ST)
  const st = (state || (m ? m[1] : '') || '').toUpperCase()
  const name = key(typed)
  return towns.find((t) => key(t[0]) === name && (!st || t[1] === st))
    ?? (st ? null : towns.find((t) => key(t[0]).startsWith(name) && name.length >= 4) ?? null)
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

function Wrap({ bare, children }: { bare: boolean; children: React.ReactNode }) {
  return bare ? <>{children}</> : <TornSheet tear="c" fullBleed pad="24px 40px 26px">{children}</TornSheet>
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

export default function LocalMap({ onPickPrint, onPickArtistCard, view }: {
  onPickPrint: (print: ArchivalPrint) => void
  onPickArtistCard: (cardId: string) => void
  /** Dec 18 evening, her pick A: the Send page's one sheet has tabs, and
   *  this draws just one of them with no sheet of its own. NEAR YOU = the
   *  map, town search and a tapped town's artists. ARCHIVES = town search
   *  and the rotating print. */
  view?: 'near' | 'archives'
}) {
  // Her Dec 5 ruling: archival prints and local artists are TWO TABS, not one
  // mixed list. The tab picks what you are looking for, and everything under
  // it follows: which towns get a pin, what the counts on the chips mean, and
  // what the panel shows. One number on a chip, never a sum of two unlike
  // things.
  const [tabState, setTab] = useState<'artists' | 'archives'>('artists')
  const tab = view ? (view === 'near' ? 'artists' : 'archives') : tabState
  const [cities, setCities] = useState<MapCity[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [artists, setArtists] = useState<Artist[] | null>(null)
  // tapping a town artist's card opens it big, swipe for their others (like Home)
  const [bigCard, setBigCard] = useState<{ artist: Artist; cardId: string } | null>(null)
  const [prints, setPrints] = useState<ArchivalPrint[] | null>(null)
  const [loadingTown, setLoadingTown] = useState(false)

  // the manual search half of her answer 1
  const [search, setSearch] = useState('')
  const [missTown, setMissTown] = useState<string | null>(null)
  // Dec 18 (Emerald): no digging. A searched town is pulled automatically;
  // until its prints are ready the nearest town's show, and she is told.
  const [pending, setPending] = useState<{ label: string; slug: string; nearby: string | null } | null>(null)
  const [towns, setTowns] = useState<Town[]>([])
  const [hearts, setHearts] = useState<Heart[]>(readHearts)
  useEffect(() => { loadTowns().then(setTowns) }, [])
  function addHeart(t: Town) {
    setHearts((h) => {
      if (h.some((x) => key(x.name) === key(t[0]) && x.state === t[1])) return h
      const next = [...h, { name: t[0], state: t[1], x: t[2], y: t[3] }].slice(-60)
      try { localStorage.setItem(HEARTS_KEY, JSON.stringify(next)) } catch { /* private mode */ }
      return next
    })
  }
  /** her hand-placed spot first, else the town list's */
  const pinFor = (c: MapCity) => {
    const hand = PINS[key(c.city)]
    if (hand) return hand
    const t = findTown(towns, c.city, c.state)
    return t ? { x: t[2], y: t[3] } : null
  }

  // the location half
  const [locating, setLocating] = useState(false)
  const [locateNote, setLocateNote] = useState('')

  const seenRef = useRef(false)
  // Dec 11: tapping a print opens it big (PrintViewer); null = closed
  const [viewAt, setViewAt] = useState<number | null>(null)
  // the rotating archive card / SEE MORE grid open their own list big
  const [rotView, setRotView] = useState<{ list: ArchivalPrint[]; at: number } | null>(null)

  useEffect(() => {
    api.get('/archives/map')
      .then((r) => {
        const rows: MapCity[] = r.data?.data ?? []
        setCities(rows)
        // Dec 18 evening (Emerald): nothing opens by itself. A town's
        // artists show only once you tap its heart.
      })
      .catch(() => setCities([]))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Loads one town's two halves. Either half may be empty and the panel
  // still reads correctly, which is what makes a half-curated town safe.
  const openTown = useCallback(async (city: string, slugOverride?: string) => {
    setSelected(city)
    setMissTown(null)
    setLoadingTown(true)
    setArtists(null)
    setPrints(null)
    const found = cities.find((c) => key(c.city) === key(city))
    const row = slugOverride ? { slug: slugOverride } : found
    const jobs: Promise<unknown>[] = []
    jobs.push(
      api.get('/artists', { params: { city } })
        // Dec 18 night: the server tucks the username inside .user, which
        // left Bobby showing a bare "@" (her report). Flatten it here.
        .then((r) => setArtists((r.data?.data ?? []).map((a: any) => ({
          ...a,
          username: a.username ?? a.user?.username ?? '',
          displayName: a.artistName || a.user?.displayName || a.displayName || null,
        }))))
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

  /** the closest town on the map that has prints, to show while one loads */
  function nearestWithPrints(x: number, y: number): MapCity | null {
    let best: MapCity | null = null, bd = Infinity
    for (const c of cities) {
      if (!c.prints) continue
      const p = pinFor(c)
      if (!p) continue
      const d = (p.x - x) ** 2 + (p.y - y) ** 2
      if (d < bd) { bd = d; best = c }
    }
    return best
  }

  /** Archives: any town. Ask the server for it (it pulls the town if it is
   *  new), show its prints if they exist, else the nearest town's. */
  async function findArchives(t: Town, quiet = false) {
    const label = `${t[0]}, ${t[1]}`
    try {
      const r = await api.post('/archives/find', { city: t[0], state: t[1] })
      const d = r.data?.data
      if (d?.ready > 0) { setPending(null); openTown(t[0], d.slug); return }
      const near = nearestWithPrints(t[2], t[3])
      setPending({ label, slug: d.slug, nearby: near?.city ?? null })
      if (near) openTown(near.city)
      if (!quiet) trackFeature('archives_town_pulling')
    } catch {
      const near = nearestWithPrints(t[2], t[3])
      if (near) openTown(near.city)
    }
  }

  // while a town is being pulled, look again every 20 seconds (10 minutes
  // at most; after that the notification does the telling)
  useEffect(() => {
    if (!pending) return
    let tries = 0
    const id = setInterval(async () => {
      if (++tries > 30) { clearInterval(id); return }
      try {
        const r = await api.get(`/archives/places/${pending.slug}`)
        const got: ArchivalPrint[] = r.data?.data?.prints ?? []
        if (got.length) {
          clearInterval(id)
          const city = r.data.data.place.city as string
          setPending(null)
          api.get('/archives/map').then((m) => setCities(m.data?.data ?? [])).catch(() => {})
          setSelected(city); setPrints(got); setArtists(null)
        }
      } catch { /* try again next tick */ }
    }, 20_000)
    return () => clearInterval(id)
  }, [pending])

  // Dec 18 (Emerald): the archives open on the town in your own address,
  // or the closest one with prints while yours is pulled.
  const homeRef = useRef(false)
  useEffect(() => {
    if (tab !== 'archives' || homeRef.current || selected || !towns.length || !cities.length) return
    homeRef.current = true
    api.get('/address/me').then((r) => {
      const a = r.data?.data
      if (!a?.city) return
      const t = findTown(towns, a.city, a.state)
      if (t) findArchives(t, true)
    }).catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, towns.length, cities.length])

  function runSearch(raw?: string) {
    const typed = (raw ?? search).trim()
    if (!typed) return
    // drop the keyboard so the answer under the map can be seen
    ;(document.activeElement as HTMLElement | null)?.blur?.()
    // "Santa Fe, NM" and "santa fe" both find Santa Fe
    const bare = key(typed.replace(/,\s*[A-Za-z]{2}\.?$/, ''))
    const hit = shown.find((c) => key(c.city) === bare || key(c.city).startsWith(bare) || bare.startsWith(key(c.city)))
    const town = findTown(towns, typed, hit?.state)
    if (town) addHeart(town)
    setSearch('')
    if (tab === 'archives' && town) { setMissTown(null); findArchives(town); return }
    if (hit) { pick(hit.city); return }
    setPending(null)
    setMissTown(town ? `${town[0]}, ${town[1]}` : typed)
    setSelected(null)
    trackFeature('map_city_missing')
  }

  // Dec 11: on the phone this asks iOS itself (the Geolocation plugin), not
  // the web page. The web page route only works from a secure origin, so in
  // Qute Dev (served over plain http from the mini) it always said "Could
  // not get your location". The website still uses the browser's own.
  async function getCoords(): Promise<{ latitude: number; longitude: number }> {
    if (Capacitor.isNativePlatform()) {
      const perm = await Geolocation.requestPermissions({ permissions: ['location'] })
      if (perm.location === 'denied') throw Object.assign(new Error('denied'), { code: 1 })
      const pos = await Geolocation.getCurrentPosition({ enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 })
      return pos.coords
    }
    if (!navigator.geolocation) throw new Error('none')
    return new Promise((ok, no) => navigator.geolocation.getCurrentPosition(
      (p) => ok(p.coords), no, { timeout: 10000, maximumAge: 300000 }))
  }

  async function useMyLocation() {
    setLocating(true)
    setLocateNote('')
    let coords: { latitude: number; longitude: number }
    try {
      coords = await getCoords()
    } catch (e: any) {
      setLocating(false)
      setLocateNote(e?.code === 1 || /denied/i.test(String(e?.message))
        ? 'Location is off for QuteNote. Turn it on in Settings, or type your town.'
        : 'Could not get your location. Try typing your town.')
      return
    }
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
      setSelected(null)
      setLocateNote(`Nothing near you yet. ${best.city} is the closest at about ${Math.round(bestMiles)} miles.`)
      return
    }
    setLocateNote(`Closest to you: ${best.city}.`)
    pick(best.city)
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

  const rotator = (
    <ArchiveRotator towns={cities} town={selected} townPrints={prints} cropStyle={cropStyle}
      onOpen={(list, at) => { trackFeature('archive_rotator_opened'); setRotView({ list, at }) }} />
  )

  return (
    <>
      {!view && <div style={{ height: '32px' }} />}
      <Wrap bare={!!view}>
        {!view && <>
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
                const next = stillGood ? keep.city : null
                setSelected(next)
                if (next) openTown(next)
                else { setArtists(null); setPrints(null) }
              }}
            >
              {t === 'artists' ? 'ARTISTS' : 'ARCHIVES'}
            </TornChip>
          ))}
        </div>
        </>}

        {view !== 'archives' && <>
        {/* The decorative map, her silhouette and her stamp pins */}
        {/* Dec 11: always shown, no outline round it (her note). */}
        <div style={{ marginTop: '16px' }}>
          <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} width="100%" role="img"
            aria-label="Map of QuteNote cities. Tap a city to see its artists and archive prints."
            style={{ display: 'block', overflow: 'visible' }}>
            <image href="/tn/us-map-cut.webp" x="0" y="0" width={MAP_W} height={MAP_H} />
            {/* hearts from her searches: tap one to go back to that town */}
            {hearts.filter((h) => !shown.some((c) => key(c.city) === key(h.name))).map((h) => {
              const label = `${h.name}, ${h.state}`
              const on = missTown === label
              const open = () => { feelSnap(); trackFeature('map_search_heart_opened'); setSelected(null); setArtists(null); setPrints(null); setMissTown(label) }
              return (
                <g key={label} role="button" tabIndex={0} style={{ cursor: 'pointer' }} aria-label={label} aria-pressed={on}
                  onClick={open} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') open() }}>
                  <title>{label}</title>
                  <circle cx={h.x} cy={h.y} r="14" fill="transparent" />
                  <image href="/tn/send-stamp-heart.png"
                    x={h.x - (on ? 12 : 9)} y={h.y - (on ? 11 : 8)} width={on ? 24 : 18} height={on ? 21 : 16}
                    style={{ filter: on ? 'drop-shadow(0 2px 2px rgba(17,17,17,.45))' : 'drop-shadow(0 1px 1px rgba(17,17,17,.3))' }} />
                </g>
              )
            })}
            {shown.map((c) => {
              const pin = pinFor(c)
              if (!pin) return null
              const on = !!selected && key(selected) === key(c.city)
              return (
                <g key={c.city} role="button" tabIndex={0} style={{ cursor: 'pointer' }}
                  aria-label={tab === 'artists' ? `${c.city}: ${c.artists} artists` : `${c.city}: ${c.prints} prints`}
                  aria-pressed={on}
                  onClick={() => pick(c.city)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') pick(c.city) }}>
                  <title>{c.city}</title>
                  {/* a bigger invisible finger target than the heart itself */}
                  <circle cx={pin.x} cy={pin.y} r="14" fill="transparent" />
                  <image href="/tn/send-stamp-heart.png"
                    x={pin.x - (on ? 12 : 9)} y={pin.y - (on ? 11 : 8)}
                    width={on ? 24 : 18} height={on ? 21 : 16}
                    style={{ filter: on ? 'drop-shadow(0 2px 2px rgba(17,17,17,.45))' : 'drop-shadow(0 1px 1px rgba(17,17,17,.3))' }} />
                </g>
              )
            })}
          </svg>
        </div>
        </>}

        {/* Dec 18 night (Emerald): on ARCHIVES the rotating print is the
            first thing, the search sits under it */}
        {view === 'archives' && rotator}

        {/* Find any town: her answer 1, both halves. Dec 18 night: the box is
            a pill, FIND is a black magnifying-glass circle and USE MY
            LOCATION is a gold-ring location-pin circle right beside it. */}
        <div style={{ marginTop: view === 'archives' ? '18px' : '14px', display: 'flex', gap: '8px', alignItems: 'center' }}>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); runSearch() } }}
            placeholder="Find a town"
            aria-label="Find a town"
            enterKeyHint="search"
            style={{
              flex: 1, minWidth: 0, height: '48px', padding: '0 18px', boxSizing: 'border-box',
              border: '1.5px solid var(--outline)', background: 'var(--card)', color: 'var(--ink)',
              fontFamily: 'var(--font-body)', fontSize: '16px', borderRadius: '999px', outline: 'none',
            }}
          />
          <InkButton chrome="black" h={48} pad="0" aria-label="Find" onClick={() => runSearch()} pillStyle={{ width: '48px', padding: 0 }}>
            <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" style={{ flex: 'none', margin: '0 -10px' }} fill="none" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round"><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5L21 21" /></svg>
          </InkButton>
          <RingButton h={48} pad={0} disabled={locating} aria-label="Use my location" onClick={useMyLocation} pillStyle={{ width: '48px', padding: 0 }}>
            <svg aria-hidden width="20" height="22" viewBox="0 0 24 26" fill="none" stroke="#111111" strokeWidth="2.4" strokeLinejoin="round" className={locating ? 'qn-pulse' : undefined}><path d="M12 24s-7.5-7.2-7.5-13a7.5 7.5 0 0115 0c0 5.8-7.5 13-7.5 13z" /><circle cx="12" cy="11" r="2.8" fill="#111111" stroke="none" /></svg>
          </RingButton>
        </div>
        {locating && (
          <p style={{ margin: '8px 0 0', fontSize: '13px', fontFamily: 'var(--font-body)', color: 'var(--ink-mid)' }}>Finding you…</p>
        )}
        {locateNote && (
          <p style={{ margin: '8px 0 0', fontSize: '13px', fontFamily: 'var(--font-body)', color: 'var(--ink-mid)' }}>{locateNote}</p>
        )}

        {/* Dec 18 (Emerald): no digging. A town still being pulled says so,
            with the nearest town's prints showing meanwhile. */}
        {pending && tab === 'archives' && (
          <p style={{ margin: '14px 0 0', fontSize: '14px', lineHeight: 1.5, fontFamily: 'var(--font-body)', color: 'var(--ink)' }}>
            Finding {pending.label.split(',')[0]}’s archives. We’ll let you know when they’re ready{pending.nearby ? `. Meanwhile, here’s ${pending.nearby}.` : '.'}
          </p>
        )}
        {missTown && tab === 'artists' && <RecommendArtist key={missTown} town={missTown} />}
        {missTown && tab !== 'artists' && (
          <p style={{ margin: '14px 0 0', fontSize: '14px', lineHeight: 1.5, fontFamily: 'var(--font-body)', color: 'var(--ink)' }}>
            We couldn’t find a town called {missTown}.
          </p>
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
                    {/* Dec 18 night (hers): in from the edge, lined up with the @name */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '4px' }}>
                      {a.cards.map((c) => (
                        <button key={c.id} aria-label={`${c.title} by @${a.username}, write on it`}
                          onClick={() => { feelSnap(); setBigCard({ artist: a, cardId: c.id }) }}
                          style={{ padding: 0, border: 0, background: 'transparent', cursor: 'pointer', display: 'block', width: '100%' }}>
                          <CardArt src={c.uploadId} />
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
                {bigCard && (
                  <ArtistCardSheet
                    artist={{
                      key: bigCard.artist.username, name: bigCard.artist.displayName || `@${bigCard.artist.username}`,
                      handle: bigCard.artist.username ? `@${bigCard.artist.username}` : undefined,
                      cards: bigCard.artist.cards.map((c) => ({ id: c.id, title: c.title, art: c.uploadId, bg: '#FFFFFF' })),
                    }}
                    startCardId={bigCard.cardId}
                    onClose={() => setBigCard(null)}
                    onPick={(id) => { setBigCard(null); onPickArtistCard(id) }} />
                )}
              </>
            )}

            {tab === 'archives' && !view && !!prints?.length && (
              <>
                <p style={{ margin: '0 0 12px', fontSize: '15px', fontWeight: 700, fontFamily: 'var(--font-body)', color: 'var(--ink)' }}>
                  {selected} as it was
                </p>
                <div style={{ display: 'flex', gap: '10px', overflowX: 'auto', scrollbarWidth: 'none', paddingBottom: '4px' }}>
                  {prints.map((p, i) => (
                    <button key={p.id}
                      aria-label={`${p.title}${p.year ? `, ${p.year}` : ''}. Open it big.`}
                      onClick={() => setViewAt(i)}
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
      </Wrap>
      {rotView && (
        <PrintViewer prints={rotView.list} start={Math.min(rotView.at, rotView.list.length - 1)} cropStyle={cropStyle}
          onClose={() => setRotView(null)}
          onPick={(p) => { setRotView(null); onPickPrint(p) }} />
      )}
      {viewAt !== null && prints && prints.length > 0 && (
        <PrintViewer prints={prints} start={Math.min(viewAt, prints.length - 1)} cropStyle={cropStyle}
          onClose={() => setViewAt(null)}
          onPick={(p) => { setViewAt(null); onPickPrint(p) }} />
      )}
    </>
  )
}

// A town with no artists (Emerald, Dec 18 night): say so plainly, and let
// them name one. They type the artist's Instagram; we reach out.
function RecommendArtist({ town }: { town: string }) {
  const [city, state] = town.split(',').map((x) => x.trim())
  const [handle, setHandle] = useState('')
  const [state2, setState2] = useState<'idle' | 'busy' | 'done'>('idle')
  const [err, setErr] = useState('')
  // the message sits under the map: bring it into view so a search never
  // looks like nothing happened (her Albuquerque report)
  const boxRef = useRef<HTMLDivElement>(null)
  useEffect(() => { const t = window.setTimeout(() => boxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 120); return () => window.clearTimeout(t) }, [])
  async function send() {
    const h = handle.trim().replace(/^@+/, '')
    if (!h) return
    setState2('busy'); setErr('')
    try {
      await api.post('/artists/recommend', { handle: h, city, state: state || null })
      trackFeature('artist_recommended'); feelSnap(); setState2('done')
    } catch (e: any) { setErr(e?.response?.data?.error ?? 'That didn’t send. Try again.'); setState2('idle') }
  }
  return (
    <div ref={boxRef} style={{ marginTop: '18px', fontFamily: 'var(--font-body)', color: 'var(--ink)' }}>
      <p style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}>No artists in {city} yet.</p>
      {state2 === 'done' ? (
        <p style={{ margin: '6px 0 0', fontSize: '14px', lineHeight: 1.5 }}>Thank you! We’ll reach out to @{handle.trim().replace(/^@+/, '')}.</p>
      ) : (
        <>
          <p style={{ margin: '6px 0 12px', fontSize: '14px', lineHeight: 1.5 }}>Know one? Add their Instagram and we’ll reach out.</p>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <div style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', height: '48px', padding: '0 18px', boxSizing: 'border-box', border: '1.5px solid var(--outline)', borderRadius: '999px', background: 'var(--card)' }}>
              <span aria-hidden style={{ fontSize: '16px', fontWeight: 700, marginRight: '2px' }}>@</span>
              <input value={handle} onChange={(e) => setHandle(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); send() } }}
                placeholder="their.instagram" aria-label="Artist's Instagram handle" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="send"
                style={{ flex: 1, minWidth: 0, border: 0, outline: 'none', background: 'transparent', fontFamily: 'var(--font-body)', fontSize: '16px', color: 'var(--ink)', padding: 0 }} />
            </div>
            <InkButton chrome="black" h={48} fs={12} pad="0 18px" disabled={!handle.trim() || state2 === 'busy'} onClick={send}>
              {state2 === 'busy' ? 'SENDING…' : 'SEND'}
            </InkButton>
          </div>
          {err && <p style={{ margin: '8px 0 0', fontSize: '13px', color: 'var(--error)' }}>{err}</p>}
        </>
      )}
    </div>
  )
}
