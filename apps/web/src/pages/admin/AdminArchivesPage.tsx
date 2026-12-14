import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../lib/api'
import QIcon from '../../components/QIcon'
import { hapticTap, hapticSuccess, hapticWarn } from '../../lib/touchFeel'

// "From the Archives" review deck (Emerald, Dec 4 2026).
//
// She picked a swipe deck on her phone over a grid on a laptop, because she is
// the bottleneck and this is the part she has to do on the couch. So: one
// print at a time, big, drag right to keep and left to bin. The buttons do the
// same thing for anyone who would rather tap.
//
// Approving is a real rights check on the server, not a flag flip, so a card
// can come back REJECTED even though she swiped right. That is deliberate and
// it says so on screen when it happens.

const col: React.CSSProperties = {
  width: '100%', maxWidth: '640px', margin: '0 auto', padding: '0 20px', boxSizing: 'border-box',
}

const chip = (on: boolean): React.CSSProperties => ({
  height: '34px', padding: '0 14px', borderRadius: '17px', border: '1.5px solid var(--outline)',
  background: on ? 'var(--ink)' : 'transparent', color: on ? 'var(--paper)' : 'var(--ink)',
  fontFamily: 'var(--font-body)', fontSize: '12px', fontWeight: 700, letterSpacing: '0.06em',
  cursor: 'pointer', whiteSpace: 'nowrap', flex: 'none',
})

type Print = {
  id: string
  title: string
  year: number | null
  dateText: string | null
  collection: string | null
  creditLine: string
  previewUrl: string
  // "left,top,right,bottom" insets that cut the black film edge off the scan
  cropBox: string | null
  sourceUrl: string
  place?: { slug: string; city: string; state: string | null }
}

// The printer cuts the black unexposed edge of the negative off every card.
// The deck used to show the raw scan with that frame still on it, so she was
// judging a picture that looked nothing like the card it becomes (Dec 5: 240
// of 312 prints carry one). The same cut is applied here.
export function cropStyle(cropBox: string | null): React.CSSProperties {
  if (!cropBox) return {}
  const n = cropBox.split(',').map(Number)
  if (n.length !== 4 || n.some((v) => !isFinite(v) || v < 0 || v > 0.5)) return {}
  const [l, t, r, b] = n.map((v) => (v * 100).toFixed(2) + '%')
  // Scaled up by the amount cut away, so the picture still fills its frame.
  const sx = 1 / (1 - n[0] - n[2])
  const sy = 1 / (1 - n[1] - n[3])
  return {
    clipPath: `inset(${t} ${r} ${b} ${l})`,
    transform: `scale(${Math.min(sx, sy).toFixed(4)})`,
  }
}

type Place = {
  id: string; slug: string; city: string; state: string | null; status: string
  requestCount: number
  counts: { inReview: number; approved: number; ready: number; rejected: number; needed: number }
}

const SWIPE_DISTANCE = 90 // how far a drag has to travel to count as a decision

// Real two-letter state codes, so a town whose last word happens to be two
// letters is not mistaken for one.
const US_STATES = new Set([
  'AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA','HI','ID','IL','IN','IA','KS','KY','LA','ME','MD',
  'MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ','NM','NY','NC','ND','OH','OK','OR','PA','RI','SC',
  'SD','TN','TX','UT','VT','VA','WA','WV','WI','WY','DC','PR',
])

export default function AdminArchivesPage() {
  const navigate = useNavigate()
  const [places, setPlaces] = useState<Place[]>([])
  const [active, setActive] = useState<string | null>(null)
  const [deck, setDeck] = useState<Print[]>([])
  const [remaining, setRemaining] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [note, setNote] = useState('')
  const [tally, setTally] = useState({ kept: 0, binned: 0 })
  // Every swipe she has made this sitting, newest first, so any of them can be
  // taken back. A swipe is a fast gesture on a small screen and the wrong one
  // used to be permanent.
  const [history, setHistory] = useState<{ print: Print; approve: boolean }[]>([])
  const [undoing, setUndoing] = useState(false)
  // The town being renamed, and what she has typed so far.
  const [editing, setEditing] = useState<{ id: string; city: string; state: string } | null>(null)
  const [savingName, setSavingName] = useState(false)
  const [search, setSearch] = useState('')
  const [searching, setSearching] = useState(false)
  const [blocked, setBlocked] = useState(false)

  // drag state for the top card
  const [drag, setDrag] = useState({ x: 0, y: 0, active: false })
  const start = useRef({ x: 0, y: 0 })

  const loadPlaces = useCallback(async () => {
    try {
      const r = await api.get('/admin/archives/places')
      setPlaces(r.data.data ?? [])
      setBlocked(false)
      setError('')
    } catch (err: any) {
      const code = err?.response?.status
      setError(
        code === 403 || code === 401
          ? 'WRONG ACCOUNT — this one is not an admin. Sign out and sign back in as emma@final.co (@emeraldroze).'
        : code === 503 ? 'NOT SWITCHED ON YET — the archive tables have not been added to the database.'
        : "Couldn't load the places.",
      )
      setBlocked(code === 403 || code === 401)
    }
  }, [])

  const loadDeck = useCallback(async (slug: string | null) => {
    setLoading(true)
    try {
      const r = await api.get(`/admin/archives/deck${slug ? `?place=${encodeURIComponent(slug)}` : ''}`)
      setDeck(r.data.data?.prints ?? [])
      setRemaining(r.data.data?.remaining ?? 0)
      setError('')
    } catch (err: any) {
      const code = err?.response?.status
      if (code === 403 || code === 401) setBlocked(true)
      // Never paper over the real reason with a vaguer one: a refused account
      // showed up as "Couldn't load the deck", which sent her hunting for a
      // bug that was not there.
      else if (code !== 503) setError((prev) => prev || "Couldn't load the deck.")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadPlaces() }, [loadPlaces])
  useEffect(() => { loadDeck(active) }, [active, loadDeck])

  const top = deck[0]

  // The next town that still has pictures waiting, starting after whichever
  // one she is on and wrapping round. She should never have to scroll back up
  // and hunt for a chip just because a deck ran out.
  const nextTown = useMemo(() => {
    const withWork = places.filter((p) => p.counts.inReview > 0 && p.slug !== active)
    if (!withWork.length) return null
    if (active === null) return withWork[0]
    const order = places.filter((p) => p.counts.inReview > 0)
    const here = order.findIndex((p) => p.slug === active)
    if (here === -1) return withWork[0]
    // Carry on round the list from where she is, not back to the top.
    for (let i = 1; i <= order.length; i++) {
      const cand = order[(here + i) % order.length]
      if (cand.slug !== active) return cand
    }
    return withWork[0]
  }, [places, active])

  // The deck arrives thirty at a time, so running out of CARDS is not the same
  // as running out of PICTURES. Chicago holds over a hundred; without this she
  // would hit an empty deck after thirty swipes and be offered another town
  // while seventy were still waiting. Fetch the next batch instead.
  const refills = useRef(0)
  useEffect(() => { refills.current = 0 }, [active])
  useEffect(() => {
    if (loading || deck.length > 0 || remaining <= 0) return
    // If the server keeps saying there are more but hands back none, stop,
    // rather than spinning against it forever.
    if (refills.current >= 3) return
    refills.current += 1
    loadDeck(active)
  }, [deck.length, remaining, loading, active, loadDeck])

  async function decide(approve: boolean) {
    if (!top) return
    approve ? hapticSuccess() : hapticTap()
    const id = top.id
    // Move on straight away. Waiting on the server between cards is what makes
    // a review deck feel like work.
    setDeck((d) => d.slice(1))
    setRemaining((n) => Math.max(0, n - 1))
    setTally((t) => (approve ? { ...t, kept: t.kept + 1 } : { ...t, binned: t.binned + 1 }))
    setHistory((h) => [{ print: top, approve }, ...h].slice(0, 50))
    setDrag({ x: 0, y: 0, active: false })

    try {
      const r = await api.post(`/admin/archives/prints/${id}/review`, {
        decision: approve ? 'APPROVED' : 'REJECTED',
      })
      const out = r.data?.data
      if (approve && out?.status === 'REJECTED') {
        hapticWarn()
        setNote(out.reason ?? 'The archive would not confirm this one is free to use, so it was left out.')
        setTally((t) => ({ kept: Math.max(0, t.kept - 1), binned: t.binned + 1 }))
      } else if (out?.status === 'IN_REVIEW') {
        setNote(out.reason ?? 'The archive did not answer. That one will come back around.')
      }
      loadPlaces()
    } catch {
      setNote('That swipe did not save. It will show up again next time you open the deck.')
    }
  }

  // ── dragging the top card ──────────────────────────────────────────────────
  function onDown(e: React.PointerEvent) {
    if (!top) return
    start.current = { x: e.clientX, y: e.clientY }
    setDrag({ x: 0, y: 0, active: true })
  }
  function onMove(e: React.PointerEvent) {
    if (!drag.active) return
    setDrag({ x: e.clientX - start.current.x, y: e.clientY - start.current.y, active: true })
  }
  // Put the last picture back. The server is told IN_REVIEW, which is the same
  // state it was in before she touched it, so it simply reappears in the deck.
  async function undo() {
    const last = history[0]
    if (!last || undoing) return
    setUndoing(true)
    hapticTap()
    setNote('')
    try {
      await api.post(`/admin/archives/prints/${last.print.id}/review`, { decision: 'IN_REVIEW' })
      setHistory((h) => h.slice(1))
      setDeck((d) => [last.print, ...d])
      setRemaining((n) => n + 1)
      setTally((t) => (last.approve
        ? { ...t, kept: Math.max(0, t.kept - 1) }
        : { ...t, binned: Math.max(0, t.binned - 1) }))
      setDrag({ x: 0, y: 0, active: false })
      loadPlaces()
    } catch {
      // Say nothing false: if the server refused, the card is still decided.
      setNote('Could not take that one back. Reload and it will show its real state.')
    } finally {
      setUndoing(false)
    }
  }

  // Fix a town typed wrong. The harvester searches the Library of Congress by
  // this exact name, so "toas" quietly finds nothing and the town looks empty
  // rather than misspelled. Renaming re-digs, because the first dig searched
  // for a place that does not exist.
  async function saveName() {
    if (!editing || savingName) return
    const city = editing.city.trim()
    if (!city) return
    setSavingName(true)
    setNote('')
    try {
      const r = await api.patch(`/admin/archives/places/${editing.id}`, {
        city,
        state: editing.state.trim() || null,
      })
      const fixed = r.data?.data
      setEditing(null)
      await loadPlaces()
      if (fixed) {
        setNote(`Renamed to ${fixed.city}${fixed.state ? ', ' + fixed.state : ''}. Digging again, since the first search was for a town that does not exist.`)
        await api.post(`/admin/archives/places/${fixed.id}/harvest`).catch(() => {})
        loadPlaces()
      }
    } catch (err: any) {
      setNote(err?.response?.data?.error ?? 'Could not rename that town.')
    } finally {
      setSavingName(false)
    }
  }

  async function removePlace(p: Place) {
    setNote('')
    try {
      await api.delete(`/admin/archives/places/${p.id}`)
      setEditing(null)
      if (active === p.slug) setActive(null)
      loadPlaces()
    } catch (err: any) {
      setNote(err?.response?.data?.error ?? 'Could not remove that town.')
    }
  }

  function onUp() {
    if (!drag.active) return
    if (drag.x > SWIPE_DISTANCE) decide(true)
    else if (drag.x < -SWIPE_DISTANCE) decide(false)
    else setDrag({ x: 0, y: 0, active: false })
  }

  const lean = Math.max(-1, Math.min(1, drag.x / 160))
  const verdict = drag.x > 40 ? 'KEEP' : drag.x < -40 ? 'NOPE' : null

  async function harvest(place: Place) {
    hapticTap()
    try {
      const r = await api.post(`/admin/archives/places/${place.id}/harvest`)
      if (r.data?.data?.alreadyRunning) {
        setNote(`Already digging for ${place.city}. Leave it be and check back.`)
        return
      }
      setNote(
        `Digging for ${place.city}. Every picture has its rights checked before it reaches you, ` +
        `so this can take a while — the archive is slow. Close this and come back later; ` +
        `the count on the town will go up as prints clear.`,
      )
      loadPlaces()
    } catch {
      setNote(`Could not reach the archive for ${place.city}. Worth trying again.`)
    }
  }

  /**
   * Type a town, get a deck. If we already have it she jumps straight to its
   * cards; if we do not, it is created and a dig starts, which is what she
   * asked for: "I wanna be able to search the city and then swipe images like
   * Tinder and as I approve them, they go into that cities archive."
   */
  async function searchCity(e: React.FormEvent) {
    e.preventDefault()
    const raw = search.trim()
    if (!raw || searching) return
    hapticTap()
    setSearching(true)

    // "Santa Fe, NM" and "Santa Fe NM" both work — but only if the last two
    // letters are a REAL state. Matching any two letters turned "SANTA FE"
    // into the town of Santa in the state of Fe (Emerald hit this straight
    // away), and the same trap waits in Los Alamos NM, Cedar Key FL and every
    // other place whose last word is two letters.
    const m = raw.match(/^(.*?)[,\s]+([A-Za-z]{2})$/)
    const maybeState = m ? m[2].toUpperCase() : null
    const isState = !!maybeState && US_STATES.has(maybeState)
    const city = (isState ? m![1] : raw).trim()
    const state = isState ? maybeState : null

    try {
      const existing = places.find(
        (p) => p.city.toLowerCase() === city.toLowerCase() && (!state || (p.state ?? '').toUpperCase() === state),
      )
      if (existing) {
        setActive(existing.slug)
        setNote(
          existing.counts.inReview > 0
            ? `${existing.city}: ${existing.counts.inReview} waiting for you.`
            : `${existing.city} has nothing waiting. Press DIG below to go looking.`,
        )
        setSearch('')
        return
      }

      const r = await api.post('/admin/archives/places', { city, state })
      const place = r.data?.data
      await loadPlaces()
      setActive(place?.slug ?? null)
      setSearch('')
      await api.post(`/admin/archives/places/${place.id}/harvest`)
      setNote(
        `Added ${city} and started digging. Every picture has its rights checked before it reaches you, ` +
        `so this takes a while. Come back and the count will have gone up.`,
      )
      loadPlaces()
    } catch {
      setNote(`Could not add ${city}. Worth trying again.`)
    } finally {
      setSearching(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--paper)', paddingBottom: '40px' }}>
      <div style={{ ...col, paddingTop: 'calc(env(safe-area-inset-top) + 16px)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', margin: '6px 0 2px' }}>
          <button onClick={() => navigate(-1)} aria-label="Back" style={{ background: 'none', border: 0, padding: '6px 4px 6px 0', cursor: 'pointer', flex: 'none' }}>
            <QIcon name="chevron-left" size={22} />
          </button>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '26px', margin: 0 }}>
            From the Archives
          </h1>
        </div>
        <p style={{ fontFamily: 'var(--font-body)', fontSize: '13px', opacity: 0.7, margin: '0 0 18px' }}>
          Swipe right to keep it, left to bin it. {remaining} waiting. Everything here is already cleared for rights and big enough to print, so this is purely taste.
          {tally.kept + tally.binned > 0 && ` Kept ${tally.kept}, binned ${tally.binned} today.`}
        </p>

        {error && (
          <p style={{
            color: blocked ? 'var(--paper)' : 'var(--danger, #b00)',
            background: blocked ? '#a3242b' : 'transparent',
            borderRadius: blocked ? '14px' : 0,
            padding: blocked ? '12px 14px' : 0,
            fontFamily: 'var(--font-body)', fontSize: '13px', lineHeight: 1.5, fontWeight: blocked ? 700 : 400,
          }}>{error}</p>
        )}

        {/* search a town */}
        <form onSubmit={searchCity} style={{ display: 'flex', gap: '8px', marginBottom: '14px' }}>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search a town, e.g. Taos NM"
            autoCapitalize="words"
            autoCorrect="off"
            style={{
              flex: 1, minWidth: 0, height: '44px', padding: '0 14px', borderRadius: '22px',
              border: '1.5px solid var(--outline)', background: 'var(--card)', color: 'var(--ink)',
              fontFamily: 'var(--font-body)', fontSize: '14px',
            }}
          />
          <button
            type="submit"
            disabled={searching || !search.trim()}
            style={{
              flex: 'none', height: '44px', padding: '0 18px', borderRadius: '22px', cursor: 'pointer',
              border: '1.5px solid var(--ink)', background: 'var(--ink)', color: 'var(--paper)',
              fontFamily: 'var(--font-body)', fontSize: '12px', fontWeight: 800, letterSpacing: '0.08em',
              opacity: searching || !search.trim() ? 0.45 : 1,
            }}
          >{searching ? '…' : 'DIG'}</button>
        </form>

        {/* towns */}
        <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '10px', marginBottom: '18px' }}>
          <button style={chip(active === null)} onClick={() => { hapticTap(); setActive(null) }}>EVERYWHERE</button>
          {places.map((p) => (
            <button key={p.id} style={chip(active === p.slug)} onClick={() => { hapticTap(); setActive(p.slug) }}>
              {p.city.toUpperCase()} · {p.counts.inReview}
            </button>
          ))}
        </div>

        {note && (
          <p style={{
            fontFamily: 'var(--font-body)', fontSize: '12.5px', lineHeight: 1.5,
            background: 'var(--card)', border: '1.5px solid var(--outline)', borderRadius: '14px',
            padding: '10px 12px', marginBottom: '16px',
          }}>{note}</p>
        )}
      </div>

      {/* the deck */}
      <div style={{ ...col, position: 'relative', height: '58vh', minHeight: '380px', marginBottom: '22px' }}>
        {loading && <p style={{ fontFamily: 'var(--font-body)', fontSize: '13px', opacity: 0.6 }}>Loading…</p>}

        {!loading && !top && (
          <div style={{
            border: '1.5px dashed var(--outline)', borderRadius: '18px', padding: '28px',
            textAlign: 'center', fontFamily: 'var(--font-body)', fontSize: '13.5px', lineHeight: 1.6,
          }}>
            <b>Deck empty.</b><br />
            {nextTown
              ? 'Nothing left to judge here.'
              : 'Nothing left to judge anywhere. Dig up more below.'}
            {nextTown && (
              <div style={{ marginTop: '16px' }}>
                <button
                  onClick={() => { hapticTap(); setActive(nextTown.slug) }}
                  style={{
                    height: '46px', padding: '0 22px', borderRadius: '23px', cursor: 'pointer',
                    border: '2px solid var(--ink)', background: 'var(--ink)', color: 'var(--paper)',
                    fontFamily: 'var(--font-body)', fontSize: '12.5px', fontWeight: 800, letterSpacing: '0.09em',
                  }}
                >NEXT: {nextTown.city.toUpperCase()} · {nextTown.counts.inReview}</button>
              </div>
            )}
          </div>
        )}

        {/* the next card peeking out underneath */}
        {deck[1] && (
          <div style={{
            position: 'absolute', inset: '0 20px', background: 'var(--card)',
            border: '1.5px solid var(--outline)', borderRadius: '20px',
            transform: 'scale(0.955) translateY(12px)', opacity: 0.6,
          }} />
        )}

        {top && (
          <div
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            style={{
              position: 'absolute', inset: '0 20px', background: 'var(--card)',
              border: '1.5px solid var(--outline)', borderRadius: '20px',
              boxShadow: 'var(--shadow-card)', overflow: 'hidden', touchAction: 'pan-y',
              display: 'flex', flexDirection: 'column', userSelect: 'none', cursor: 'grab',
              transform: `translate(${drag.x}px, ${drag.y * 0.25}px) rotate(${lean * 7}deg)`,
              transition: drag.active ? 'none' : 'transform 220ms cubic-bezier(0.2, 0.9, 0.3, 1)',
            }}
          >
            {verdict && (
              <div style={{
                position: 'absolute', top: '18px', left: verdict === 'KEEP' ? '18px' : 'auto',
                right: verdict === 'NOPE' ? '18px' : 'auto', zIndex: 3,
                border: '3px solid #111111',
                color: '#111111',
                borderRadius: '10px', padding: '4px 10px', fontFamily: 'var(--font-body)',
                fontWeight: 800, letterSpacing: '0.1em', fontSize: '16px',
                transform: `rotate(${verdict === 'KEEP' ? -12 : 12}deg)`, background: 'rgba(255,255,255,0.75)',
              }}>{verdict}</div>
            )}

            <div style={{
              flex: 1, minHeight: 0, background: '#fff', display: 'flex',
              alignItems: 'center', justifyContent: 'center', padding: '14px',
            }}>
              <img
                src={top.previewUrl}
                alt={top.title}
                draggable={false}
                style={{
                  maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', pointerEvents: 'none',
                  ...cropStyle(top.cropBox),
                }}
              />
            </div>

            <div style={{ flex: 'none', padding: '12px 16px 16px', borderTop: '1.5px solid var(--outline)' }}>
              <div style={{ fontFamily: 'var(--font-body)', fontSize: '14px', fontWeight: 700, lineHeight: 1.35 }}>
                {top.title}
              </div>
              <div style={{ fontFamily: 'var(--font-body)', fontSize: '12px', opacity: 0.7, marginTop: '4px' }}>
                {[top.year ?? top.dateText, top.place?.city, top.collection].filter(Boolean).join(' · ')}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Take back the last swipe. Outside the {top && ...} guard on purpose, so
          she can still undo the final card of a town after the deck empties. */}
      {history.length > 0 && (
        <div style={{ ...col, display: 'flex', justifyContent: 'center', marginBottom: '14px' }}>
          <button
            onClick={undo}
            disabled={undoing}
            style={{
              height: '38px', padding: '0 18px', borderRadius: '19px',
              cursor: undoing ? 'default' : 'pointer', opacity: undoing ? 0.5 : 1,
              border: '1.5px solid var(--outline)', background: 'transparent', color: 'var(--ink)',
              fontFamily: 'var(--font-body)', fontSize: '12px', fontWeight: 700, letterSpacing: '0.06em',
              display: 'flex', alignItems: 'center', gap: '8px',
            }}
          >
            <span style={{ fontSize: '15px', lineHeight: 1 }}>&#8617;</span>
            {undoing
              ? 'Putting it back'
              : `Undo ${history[0].approve ? 'keep' : 'nope'}: ${history[0].print.title.slice(0, 26)}${history[0].print.title.length > 26 ? '…' : ''}`}
          </button>
        </div>
      )}

      {/* buttons, for anyone who would rather tap than swipe */}
      {top && (
        <div style={{ ...col, display: 'flex', gap: '12px', justifyContent: 'center', marginBottom: '26px' }}>
          <button
            onClick={() => decide(false)}
            style={{
              height: '52px', flex: 1, maxWidth: '170px', borderRadius: '26px', cursor: 'pointer',
              border: '2px solid var(--outline)', background: 'transparent', color: 'var(--ink)',
              fontFamily: 'var(--font-body)', fontSize: '13px', fontWeight: 800, letterSpacing: '0.1em',
            }}
          >NOPE</button>
          <button
            onClick={() => decide(true)}
            style={{
              height: '52px', flex: 1, maxWidth: '170px', borderRadius: '26px', cursor: 'pointer',
              border: '2px solid var(--ink)', background: 'var(--ink)', color: 'var(--paper)',
              fontFamily: 'var(--font-body)', fontSize: '13px', fontWeight: 800, letterSpacing: '0.1em',
            }}
          >KEEP</button>
        </div>
      )}

      {/* towns and their progress */}
      <div style={col}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '17px', margin: '0 0 10px' }}>Towns</h2>
        {places.map((p) => (
          editing?.id === p.id ? (
            <div key={p.id} style={{
              background: 'var(--card)', border: '1.5px solid var(--ink)', borderRadius: '16px',
              padding: '12px 14px', marginBottom: '10px',
            }}>
              <div style={{ fontFamily: 'var(--font-body)', fontSize: '11.5px', opacity: 0.68, marginBottom: '8px' }}>
                The Library of Congress is searched by this exact name.
              </div>
              <div style={{ display: 'flex', gap: '8px', marginBottom: '10px' }}>
                <input
                  value={editing.city}
                  onChange={(e) => setEditing({ ...editing, city: e.target.value })}
                  onKeyDown={(e) => { if (e.key === 'Enter') saveName(); if (e.key === 'Escape') setEditing(null) }}
                  autoFocus
                  placeholder="Town"
                  style={{
                    flex: 1, minWidth: 0, height: '40px', borderRadius: '12px', padding: '0 12px',
                    border: '1.5px solid var(--outline)', background: 'var(--paper)', color: 'var(--ink)',
                    fontFamily: 'var(--font-body)', fontSize: '14px',
                  }}
                />
                <input
                  value={editing.state}
                  onChange={(e) => setEditing({ ...editing, state: e.target.value })}
                  onKeyDown={(e) => { if (e.key === 'Enter') saveName(); if (e.key === 'Escape') setEditing(null) }}
                  placeholder="ST"
                  maxLength={2}
                  style={{
                    flex: 'none', width: '62px', height: '40px', borderRadius: '12px', padding: '0 10px',
                    border: '1.5px solid var(--outline)', background: 'var(--paper)', color: 'var(--ink)',
                    fontFamily: 'var(--font-body)', fontSize: '14px', textTransform: 'uppercase',
                  }}
                />
              </div>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <button
                  onClick={saveName}
                  disabled={savingName || !editing.city.trim()}
                  style={{
                    height: '38px', padding: '0 16px', borderRadius: '19px',
                    cursor: savingName ? 'default' : 'pointer', opacity: savingName ? 0.5 : 1,
                    border: '1.5px solid var(--ink)', background: 'var(--ink)', color: 'var(--paper)',
                    fontFamily: 'var(--font-body)', fontSize: '12px', fontWeight: 700, letterSpacing: '0.06em',
                  }}
                >{savingName ? 'SAVING' : 'SAVE'}</button>
                <button
                  onClick={() => setEditing(null)}
                  style={{
                    height: '38px', padding: '0 16px', borderRadius: '19px', cursor: 'pointer',
                    border: '1.5px solid var(--outline)', background: 'transparent', color: 'var(--ink)',
                    fontFamily: 'var(--font-body)', fontSize: '12px', fontWeight: 700, letterSpacing: '0.06em',
                  }}
                >CANCEL</button>
                {/* Removing is only offered while the town is still empty, so a
                    wrong tap can never bin pictures she has already judged. */}
                {p.counts.inReview + p.counts.approved + p.counts.rejected === 0 && (
                  <button
                    onClick={() => removePlace(p)}
                    style={{
                      marginLeft: 'auto', height: '38px', padding: '0 14px', borderRadius: '19px', cursor: 'pointer',
                      border: 'none', background: 'transparent', color: 'var(--ink)', opacity: 0.6,
                      fontFamily: 'var(--font-body)', fontSize: '11.5px', fontWeight: 700,
                    }}
                  >REMOVE TOWN</button>
                )}
              </div>
            </div>
          ) : (
          <div key={p.id} style={{
            background: 'var(--card)', border: '1.5px solid var(--outline)', borderRadius: '16px',
            padding: '12px 14px', marginBottom: '10px',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px',
          }}>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontFamily: 'var(--font-body)', fontSize: '13.5px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '7px' }}>
                {p.city}{p.state ? `, ${p.state}` : ''}
                {p.status === 'LIVE' && <span style={{ fontSize: '11px', opacity: 0.7 }}>LIVE</span>}
              </div>
              <div style={{ fontFamily: 'var(--font-body)', fontSize: '11.5px', opacity: 0.68, marginTop: '3px' }}>
                {p.counts.ready} ready of {p.counts.needed} needed · {p.counts.inReview} to judge · {p.counts.rejected} binned
                {p.requestCount > 0 && ` · ${p.requestCount} asked for it`}
              </div>
            </div>
            <div style={{ flex: 'none', display: 'flex', gap: '8px' }}>
              {/* A real tap target. This started as a 12px pencil glyph beside
                  the name and she could not find it at all, which is fair:
                  it was too small to see and too small to hit. */}
              <button
                onClick={() => setEditing({ id: p.id, city: p.city, state: p.state ?? '' })}
                style={{
                  height: '36px', padding: '0 14px', borderRadius: '18px', cursor: 'pointer',
                  border: '1.5px solid var(--outline)', background: 'transparent', color: 'var(--ink)',
                  fontFamily: 'var(--font-body)', fontSize: '11.5px', fontWeight: 700, letterSpacing: '0.07em',
                }}
              >EDIT</button>
              <button
                onClick={() => harvest(p)}
                style={{
                  height: '36px', padding: '0 14px', borderRadius: '18px', cursor: 'pointer',
                  border: '1.5px solid var(--ink)', background: 'transparent', color: 'var(--ink)',
                  fontFamily: 'var(--font-body)', fontSize: '11.5px', fontWeight: 700, letterSpacing: '0.07em',
                }}
              >DIG</button>
            </div>
          </div>
          )
        ))}
      </div>
    </div>
  )
}
