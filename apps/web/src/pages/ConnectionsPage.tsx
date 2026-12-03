import { useEffect, useMemo, useState } from 'react'
import { trackFeature } from '../lib/analytics'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import TabBar from '../components/TabBar'
import { inviteByText } from '../lib/inviteText'
import { contactsAvailable, readContacts, matchContactsToMembers, type MatchedMember } from '../lib/contacts'
import CountBadge from '../components/CountBadge'

// QTs tab, restyled to the BLACK AND WHITE era, Dec 2 evening (bwpkg2
// q-ts.html): "Your QTs" headline with the yellow scrap, the invite box on
// the screen's one torn sheet with the CLEAR OCTAGON GEM invite button, the
// floating search pill, then everyone in the flat white card (1.5px ink
// outline, hard 5px ink shadow) under a "Coming up" Unbounded headline,
// sorted by whose birthday is next, with the day counts on neon highlighter
// scraps. Dashed #111111 lines between rows.
// On the native app it can also sync the address book to find people already
// on QuteNote (opened with ?sync=1, or via the Sync contacts button).

const label: React.CSSProperties = { fontSize: '13px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--ink-mid)', fontFamily: 'var(--font-body)' }

// Black-and-white era (q-ts.html): every tape chip is baby blue now
const TAPE_BLUE = 'rgba(186,218,255,.95)'
// the 3D hearts rows lead with, cycled so the list sparkles like the mockup
const HEARTS = ['/tn/heart-3.png', '/tn/heart-2.png', '/tn/heart-4.png', '/tn/heart-1.png']

interface Connection {
  id: string
  username: string
  displayName: string
  avatarUrl: string | null
  hasAddress: boolean
  connectedAt: string
  birthdayMonth?: number | null
  birthdayDay?: number | null
}
interface SearchResult { id: string; username: string; displayName: string; avatarUrl: string | null }
interface PendingRequest { id: string; username: string; displayName: string; avatarUrl: string | null; requestId: string }
interface ImportantDate { id: string; connectionName: string; label: string; month: number; day: number }

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

function daysUntil(month: number, day: number): number {
  const now = new Date()
  const year = now.getFullYear()
  let next = new Date(year, month - 1, day)
  const today = new Date(year, now.getMonth(), now.getDate())
  if (next < today) next = new Date(year + 1, month - 1, day)
  return Math.round((+next - +today) / 86400000)
}

// Spoken the way the mockup speaks: Tomorrow, In 5 days, 19 days.
function chipText(days: number): string {
  if (days === 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  if (days <= 7) return `In ${days} days`
  return `${days} days`
}

export default function ConnectionsPage() {
  const navigate = useNavigate()
  const { user, refreshUser } = useAuth()
  const [connections, setConnections] = useState<Connection[]>([])
  const [pendingRequests, setPendingRequests] = useState<PendingRequest[]>([])
  const [dates, setDates] = useState<ImportantDate[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState(() => new URLSearchParams(window.location.search).get('q') ?? '')
  const [results, setResults] = useState<SearchResult[]>([])
  const [requested, setRequested] = useState<Set<string>>(new Set())
  // Requests used to be a block buried under the friends list, easy to miss
  // entirely (Emerald, Oct 27). They get their own tab now.
  const [tab, setTab] = useState<'qts' | 'requests'>('qts')
  const [sentRequests, setSentRequests] = useState<PendingRequest[]>([])

  // Contacts sync (native app only)
  // Synced once = the button never comes back, even after a restart
  // (Emerald, Oct 27).
  const SYNCED_KEY = 'qn_contacts_synced'
  // Two different things: syncedBefore is remembered forever and retires the
  // button, syncState is this visit only so the results stop following her
  // around the app (Emerald, Oct 28).
  const [syncedBefore, setSyncedBefore] = useState(
    (() => { try { return !!localStorage.getItem(SYNCED_KEY) } catch { return false } })()
  )
  const [syncState, setSyncState] = useState<'idle' | 'syncing' | 'done' | 'failed'>('idle')
  const [matches, setMatches] = useState<MatchedMember[]>([])
  const [syncChecked, setSyncChecked] = useState(0)
  const [syncError, setSyncError] = useState('')

  async function syncContacts() {
    if (!contactsAvailable || syncState === 'syncing') return
    setSyncState('syncing')
    setSyncError('')
    try {
      const contacts = await readContacts()
      if (!contacts) { setSyncError('Contacts permission was not granted.'); setSyncState('failed'); return }
      setSyncChecked(contacts.length)
      const matched = await matchContactsToMembers(contacts)
      setMatches(matched)
      setSyncState('done')
      setSyncedBefore(true)
      try { localStorage.setItem(SYNCED_KEY, new Date().toISOString()) } catch { /* private mode */ }
    } catch (err: any) {
      // Surface the real reason — a tester saying "it didn't work" should be
      // able to screenshot exactly what went wrong.
      setSyncError(String(err?.message ?? err ?? 'unknown error'))
      setSyncState('failed')
    }
  }

  useEffect(() => {
    Promise.all([
      api.get('/connections').then((res) => setConnections(res.data.data)),
      api.get('/connections/requests').then((res) => setPendingRequests(res.data.data)),
      api.get('/important-dates').then((res) => setDates(res.data.data)).catch(() => {}),
      // requests already sent render as "Requested" instead of a dead Add QT
      api.get('/connections/outgoing').then((res) => setRequested(new Set(res.data.data))).catch(() => {}),
      api.get('/connections/outgoing/details').then((res) => setSentRequests(res.data.data ?? [])).catch(() => {}),
    ]).finally(() => setLoading(false))
    // Opened as "/connections?sync=1" (e.g. from Home's SYNC CONTACTS button)
    if (new URLSearchParams(window.location.search).get('sync') === '1' && contactsAvailable) {
      syncContacts()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (query.length < 2) { setResults([]); return }
    const t = setTimeout(async () => {
      const res = await api.get(`/users?q=${encodeURIComponent(query)}`)
      setResults(res.data.data)
    }, 250)
    return () => clearTimeout(t)
  }, [query])

  async function sendRequest(userId: string) {
    trackFeature('add-qt')
    try {
      await api.post(`/connections/request/${userId}`)
    } catch (err: any) {
      // 409 = already sent — the button should settle into Requested, not sulk
      if (err.response?.status !== 409) return
    }
    setRequested(new Set([...requested, userId]))
  }
  async function acceptRequest(requestId: string) {
    await api.post(`/connections/accept/${requestId}`)
    setPendingRequests((p) => p.filter((r) => r.requestId !== requestId))
    api.get('/connections').then((res) => setConnections(res.data.data))
  }
  async function declineRequest(requestId: string) {
    await api.post(`/connections/decline/${requestId}`)
    setPendingRequests((p) => p.filter((r) => r.requestId !== requestId))
  }
  async function togglePrivacy() {
    await api.post('/connections/privacy', { isPrivate: !user?.isPrivate })
    refreshUser?.()
  }

  // Connection birthdays come from the important-dates API, matched by name.
  const dateFor = useMemo(() => {
    const map = new Map<string, ImportantDate>()
    for (const d of dates) {
      const key = d.connectionName.toLowerCase()
      if (!map.has(key)) map.set(key, d)
    }
    return (name: string) => map.get(name.toLowerCase())
  }, [dates])

  // A QT's countdown: their own birthday from their profile, otherwise an
  // Important date saved under their name (Emerald, Oct 24).
  const birthdayDays = (c: Connection): number => {
    if (c.birthdayMonth && c.birthdayDay) return daysUntil(c.birthdayMonth, c.birthdayDay)
    const d = dateFor(c.displayName)
    return d ? daysUntil(d.month, d.day) : Infinity
  }

  const shownConnections = useMemo(() => {
    const list = query.length >= 2
      ? connections.filter((c) => c.displayName.toLowerCase().includes(query.toLowerCase()) || c.username.toLowerCase().includes(query.toLowerCase()))
      : connections
    return [...list].sort((a, b) => birthdayDays(a) - birthdayDays(b))
  }, [connections, query, dateFor])

  // Contact matches worth suggesting: on QuteNote, not me, not already a QT.
  const suggestedMatches = matches.filter((m) => m.id !== user?.id && !connections.some((c) => c.id === m.id))

  const newResults = results.filter((r) => !connections.some((c) => c.id === r.id) && r.id !== user?.id)

  // People rows lead with the 3D hearts, cycled like the mockup's list.
  function avatar(i = 0, size = 40) {
    return <img src={HEARTS[i % HEARTS.length]} alt="" style={{ width: `${size}px`, height: `${size}px`, objectFit: 'contain', flexShrink: 0 }} />
  }

  // December 1: small secondary actions wear the dotted outline pill (white
  // with a dashed rose outline — no solid rose outlines anywhere).
  const addButton = (id: string) => (
    <button
      disabled={requested.has(id)}
      onClick={() => sendRequest(id)}
      style={{
        height: '34px', padding: '0 12px', borderRadius: '999px', cursor: 'pointer', flexShrink: 0,
        border: '1.5px dashed var(--outline)', background: requested.has(id) ? 'var(--selected-fill)' : 'var(--card)',
        color: 'var(--ink)', fontFamily: 'var(--font-body)', fontWeight: 700, fontSize: '12px', letterSpacing: '0.12em',
      }}
    >
      {requested.has(id) ? 'Requested' : 'Add QT'}
    </button>
  )

  // Everything under the tabs lives in the manila folder (December 1: folders
  // are solid manila #FFFFFF in front, #111111 behind — no outline, no slate
  // shadow block); the open tab is cut from the same manila, which is what
  // makes it read as a folder (Emerald, Oct 27).
  const sheet: React.CSSProperties = {
    // Black-and-white era (q-ts.html): the list lives in the flat white card —
    // 1.5px ink outline with the hard 5px ink shadow — the tabs stay on top.
    background: '#FFFFFF', border: '1.5px solid #111111',
    boxShadow: '5px 5px 0 #111111', padding: '20px 20px 22px', position: 'relative',
  }
  // the lists sit ON the sheet, so they bring no box of their own
  // Native only, and only until they've synced once.
  const needsSync = contactsAvailable && !syncedBefore && syncState !== 'done'

  const listCard: React.CSSProperties = { background: 'transparent', border: 0, borderRadius: 0, overflow: 'hidden' }
  const row = (last: boolean): React.CSSProperties => ({
    display: 'flex', alignItems: 'center', gap: '12px', padding: '6px 0', minHeight: '60px',
    borderBottom: last ? 'none' : '1.5px dashed var(--outline)',
  })

  // the day count sits on a neon highlighter scrap (Dec 2 q-ts.html)
  const chip = (days: number) => (
    <span style={{ display: 'inline-flex', flexShrink: 0 }}>
      <span className="tn-scrap" style={{
        backgroundColor: '#EEFC4E', fontSize: '11px', fontWeight: 700, letterSpacing: '.12em',
        textTransform: 'uppercase', lineHeight: 1.6, fontFamily: 'var(--font-body)', color: 'var(--ink)',
      }}>{chipText(days)}</span>
    </span>
  )

  return (
    <div style={{ minHeight: '100vh', paddingBottom: '128px' }}>

      <div style={{ maxWidth: '480px', margin: '0 auto', padding: '24px 20px 0' }}>

        <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '30px', lineHeight: 1.2, letterSpacing: '-0.01em', color: 'var(--ink)' }}>
          Your <span className="tn-scrap" style={{ backgroundColor: 'var(--btn)' }}>QTs</span>
        </h1>

        {/* The invite box on the screen's one torn sheet (Dec 2 q-ts.html):
            the bold line and INVITE as the clear octagon gem — black text
            with the white glow, digits straight from the package. Until
            contacts are synced once (native only), SYNC CONTACTS sits beside
            INVITE — side by side, never stacked. */}
        <div style={{ position: 'relative', margin: '22px -24px 0', filter: 'drop-shadow(0 6px 12px rgba(17,17,17,.10))' }}>
          <div className="tn-sheet tn-a" style={{ position: 'relative', padding: '26px 40px 28px' }}>
          {needsSync ? (
            <>
              <p style={{ margin: 0, fontSize: '15px', lineHeight: 1.5, fontWeight: 700, fontFamily: 'var(--font-body)', color: 'var(--ink)' }}>
                Invite friends. You both get free cards.
              </p>
              <div style={{ display: 'flex', gap: '10px', marginTop: '12px' }}>
                <button
                  onClick={() => inviteByText(user?.displayName?.split(' ')[0]).catch(() => navigate('/invite'))}
                  style={{ display: 'flex', minHeight: '44px', border: 0, background: 'none', padding: 0, cursor: 'pointer', filter: 'drop-shadow(0 2px 2px rgba(17,17,17,.28)) drop-shadow(0 6px 8px rgba(17,17,17,.14))' }}
                >
                  <span style={{
                    display: 'flex', alignItems: 'center', height: '50px', padding: '0 12px', boxSizing: 'border-box',
                    borderStyle: 'solid', borderColor: 'transparent', borderWidth: '0 16px',
                    borderImage: 'url(/tn/button-gem-clear-octagon.png) 42 fill / 16px stretch',
                    color: '#111111', fontSize: '13px', fontWeight: 700, letterSpacing: '.12em', whiteSpace: 'nowrap',
                    fontFamily: 'var(--font-body)',
                    textShadow: '0 0 2px #FFFFFF, 0 0 4px #FFFFFF, 0 0 8px rgba(255,255,255,.95), 0 0 14px rgba(255,255,255,.75)',
                  }}>INVITE</span>
                </button>
                <button
                  onClick={syncContacts}
                  disabled={syncState === 'syncing'}
                  aria-label="Sync your contacts"
                  style={{
                    flex: 1, display: 'flex', justifyContent: 'center', border: 0, background: 'none', padding: 0,
                    cursor: 'pointer', filter: 'drop-shadow(0 2px 2px rgba(17,17,17,.25))',
                    opacity: syncState === 'syncing' ? 0.6 : 1,
                  }}
                >
                  {/* second choice wears white (Dec 2 button system) */}
                  <span className="tn-pill" style={{
                    height: '44px', padding: '0 6px', fontSize: '12px', flexShrink: 0,
                    borderStyle: 'solid', borderColor: 'transparent',
                    borderWidth: '0 22px',
                    borderImage: 'url(/tn/button-white.png) 0 130 fill / 0 22px stretch',
                    color: '#111111', textShadow: '0 1px 0 rgba(255,255,255,.6)',
                    textTransform: 'uppercase', letterSpacing: '.12em', fontFamily: 'var(--font-body)',
                  }}>{syncState === 'syncing' ? 'CHECKING…' : 'SYNC CONTACTS'}</span>
                </button>
              </div>
              <div style={{ height: '10px' }} />
            </>
          ) : (
            <>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                <p style={{ margin: 0, fontSize: '15px', lineHeight: 1.5, fontWeight: 700, fontFamily: 'var(--font-body)', color: 'var(--ink)', width: '171px' }}>
                  Invite friends. You both get free cards.
                </p>
                <button
                  onClick={() => inviteByText(user?.displayName?.split(' ')[0]).catch(() => navigate('/invite'))}
                  style={{ display: 'flex', flex: 'none', minHeight: '44px', border: 0, background: 'none', padding: 0, cursor: 'pointer', filter: 'drop-shadow(0 2px 2px rgba(17,17,17,.28)) drop-shadow(0 6px 8px rgba(17,17,17,.14))' }}
                >
                  <span style={{
                    display: 'flex', alignItems: 'center', height: '50px', padding: '0 12px', boxSizing: 'border-box',
                    borderStyle: 'solid', borderColor: 'transparent', borderWidth: '0 16px',
                    borderImage: 'url(/tn/button-gem-clear-octagon.png) 42 fill / 16px stretch',
                    color: '#111111', fontSize: '13px', fontWeight: 700, letterSpacing: '.12em', whiteSpace: 'nowrap',
                    fontFamily: 'var(--font-body)',
                    textShadow: '0 0 2px #FFFFFF, 0 0 4px #FFFFFF, 0 0 8px rgba(255,255,255,.95), 0 0 14px rgba(255,255,255,.75)',
                  }}>INVITE</span>
                </button>
              </div>
              <div style={{ height: '10px' }} />
            </>
          )}
          </div>
        </div>

        {/* Search: the floating white pill (more breathing room, December 1) */}
        <label style={{ marginTop: '30px', height: '46px', borderRadius: '23px', background: 'var(--card)', boxShadow: '0 1px 2px rgba(17,17,17,.25), 0 6px 12px rgba(17,17,17,.14)', display: 'flex', alignItems: 'center', gap: '10px', padding: '0 16px' }}>
          <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#111111" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search your QTs"
            aria-label="Search your QTs"
            style={{ border: 0, outline: 'none', background: 'transparent', fontFamily: 'var(--font-body)', fontSize: '15px', color: 'var(--ink)', width: '100%', height: '100%', minWidth: 0 }}
          />
        </label>

        {/* Folder tabs, solid manila (December 1 — the exact recipe the
            package draws on every folder): the open one is tall #FFFFFF and
            becomes the folder body; the sleeping one is shorter #111111
            peeking from behind. The tabs feature stays (Emerald's pick,
            Oct 27), dressed as the design's folders. */}
        <div role="tablist" style={{ display: 'flex', alignItems: 'flex-end', gap: '4px', marginTop: '30px', position: 'relative', zIndex: 1 }}>
          {([['qts', 'YOUR QTS'], ['requests', 'REQUESTS']] as const).map(([key, text]) => {
            const on = tab === key
            return (
              <button
                key={key}
                role="tab"
                aria-selected={on}
                onClick={() => setTab(key)}
                style={{
                  border: 0, cursor: 'pointer',
                  fontFamily: 'var(--font-body)', fontSize: '12px', fontWeight: 700,
                  letterSpacing: '.16em', color: on ? 'var(--ink)' : '#FFFFFF',
                  padding: '0 16px', minWidth: '44px', height: on ? '44px' : '38px',
                  borderRadius: '9px 9px 0 0',
                  backgroundColor: on ? '#FFFFFF' : '#111111',
                  position: 'relative', overflow: 'visible',
                }}
              >
                {text}
                {/* the count stays until she accepts or clears it (Emerald, Oct 29) */}
                {key === 'requests' && (
                  <CountBadge count={pendingRequests.length} label="requests waiting" style={{ top: '-8px', right: '-7px', opacity: 1 }} />
                )}
              </button>
            )
          })}
        </div>

        <div style={sheet}>

        {syncState === 'failed' && (
          <p style={{ margin: '10px 0 0', fontFamily: 'var(--font-body)', fontSize: '14px', color: 'var(--ink-mid)' }}>
            We couldn't read your contacts{syncError ? ` (${syncError})` : ''}. Check Settings → QuteNote → Contacts, or invite friends by text instead.
          </p>
        )}

        {/* Contact matches: people already on QuteNote */}
        {syncState === 'done' && (
          <div style={{ marginTop: '10px' }}>
            <p style={{ ...label, margin: 0 }}>Already on QuteNote</p>
            <p style={{ margin: '6px 0 0', fontFamily: 'var(--font-body)', fontSize: '13px', color: 'var(--ink-muted)' }}>
              Checked {syncChecked} contact{syncChecked === 1 ? '' : 's'} · {suggestedMatches.length} on QuteNote
            </p>
            {suggestedMatches.length === 0 ? (
              <p style={{ margin: '8px 0 0', fontFamily: 'var(--font-body)', fontSize: '14px', color: 'var(--ink-mid)' }}>
                None of your contacts are on QuteNote yet. Invite them and you both get a free card.
              </p>
            ) : (
              <div data-crumb-private="contacts already on QuteNote" style={{ ...listCard, marginTop: '10px' }}>
                {suggestedMatches.map((m, i) => (
                  <div key={m.id} style={row(i === suggestedMatches.length - 1)}>
                    {avatar(i)}
                    <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '2px' }}>
                      <span style={{ fontFamily: 'var(--font-body)', fontSize: '16px', fontWeight: 700 }}>{m.displayName}</span>
                      <span style={{ fontFamily: 'var(--font-body)', fontSize: '14px', color: 'var(--ink-mid)' }}>@{m.username}</span>
                    </span>
                    {addButton(m.id)}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* People on QuteNote matching the search (not yet QTs) */}
        {newResults.length > 0 && (
          <div style={{ marginTop: '10px' }}>
            <p style={{ ...label, margin: '0 0 10px' }}>On QuteNote</p>
            <div data-crumb-private="search results" style={listCard}>
              {newResults.map((r, i) => (
                <div key={r.id} style={row(i === newResults.length - 1)}>
                  {avatar(i)}
                  <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    <span style={{ fontFamily: 'var(--font-body)', fontSize: '16px', fontWeight: 700 }}>{r.displayName}</span>
                    <span style={{ fontFamily: 'var(--font-body)', fontSize: '14px', color: 'var(--ink-mid)' }}>@{r.username}</span>
                  </span>
                  {addButton(r.id)}
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'requests' && (
          <>
            <p style={{ ...label, margin: '10px 0 10px' }}>Wants to be your QT</p>
            {pendingRequests.length === 0 ? (
              <p style={{ fontFamily: 'var(--font-body)', fontSize: '14px', marginBottom: '8px' }}>
                Nobody's asked yet.
              </p>
            ) : (
              <div data-crumb-private="QT requests" style={listCard}>
                {pendingRequests.map((r, i) => (
                  <div key={r.requestId} style={row(i === pendingRequests.length - 1)}>
                    {avatar(i)}
                    <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '2px' }}>
                      <span style={{ fontFamily: 'var(--font-body)', fontSize: '16px', fontWeight: 700 }}>{r.displayName}</span>
                      <span style={{ fontFamily: 'var(--font-body)', fontSize: '14px' }}>@{r.username}</span>
                    </span>
                    <button data-crumb="accept a QT request" onClick={() => acceptRequest(r.requestId)} style={{ display: 'flex', border: 0, background: 'none', padding: 0, cursor: 'pointer', flexShrink: 0, filter: 'drop-shadow(0 1px 1px rgba(17,17,17,.25))' }}>
                      <span className="tn-tape" style={{ height: '34px', padding: '0 14px', backgroundColor: TAPE_BLUE, fontSize: '12px' }}>Yes</span>
                    </button>
                    <button data-crumb="decline a QT request" onClick={() => declineRequest(r.requestId)} style={{ height: '34px', padding: '0 10px', borderRadius: '999px', border: '1.5px dashed var(--outline)', background: 'var(--card)', color: 'var(--ink)', fontFamily: 'var(--font-body)', fontWeight: 700, fontSize: '12px', letterSpacing: '0.12em', cursor: 'pointer', flexShrink: 0 }}>No</button>
                  </div>
                ))}
              </div>
            )}

            <p style={{ ...label, margin: '22px 0 10px' }}>Waiting on them</p>
            {sentRequests.length === 0 ? (
              <p style={{ fontFamily: 'var(--font-body)', fontSize: '14px', marginBottom: '8px' }}>
                You haven't asked anyone yet.
              </p>
            ) : (
              <div data-crumb-private="requests you sent" style={listCard}>
                {sentRequests.map((r, i) => (
                  <div key={r.requestId} style={row(i === sentRequests.length - 1)}>
                    {avatar(i)}
                    <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '2px' }}>
                      <span style={{ fontFamily: 'var(--font-body)', fontSize: '16px', fontWeight: 700 }}>{r.displayName}</span>
                      <span style={{ fontFamily: 'var(--font-body)', fontSize: '14px' }}>@{r.username}</span>
                    </span>
                    <span style={{ display: 'inline-flex', flexShrink: 0, filter: 'drop-shadow(0 1px 1px rgba(17,17,17,.2))' }}>
                      <span className="tn-tape" style={{ height: '26px', padding: '0 12px', backgroundColor: TAPE_BLUE, fontSize: '11px' }}>Asked</span>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* Friends under the "Coming up" Unbounded headline (Dec 2 q-ts.html),
            still sorted by whose birthday is next */}

        {tab === 'qts' && (loading ? (
          <p style={{ fontFamily: 'var(--font-body)', fontSize: '14px', padding: '20px 0' }}>Fetching your people…</p>
        ) : shownConnections.length === 0 ? (
          <p style={{ fontFamily: 'var(--font-body)', fontSize: '14px', color: 'var(--ink-muted)', padding: '20px 0' }}>
            {query.length >= 2 ? 'No QTs match that.' : 'No QTs yet. Search for someone above, or send an invite.'}
          </p>
        ) : (
          <>
            <p style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '20px', lineHeight: 1.2, letterSpacing: '-0.01em', color: '#111111' }}>Coming up</p>
            <div data-crumb-private="your QT list" style={{ ...listCard, marginTop: '8px' }}>
              {shownConnections.map((c, i) => {
                const d = dateFor(c.displayName)
                const bMonth = c.birthdayMonth ?? d?.month ?? null
                const bDay = c.birthdayDay ?? d?.day ?? null
                const days = bMonth && bDay ? daysUntil(bMonth, bDay) : null
                return (
                  /* two buttons side by side, not one inside the other: a
                     control nested in a control confuses screen readers and
                     fails WCAG 4.1.2 (Emerald, Oct 30) */
                  <div key={c.id} style={{ ...row(i === shownConnections.length - 1) }}>
                    <button
                      onClick={() => navigate(`/profile/${c.username}`)}
                      className="qn-row"
                      style={{
                        flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: '12px',
                        border: 'none', background: 'none', padding: 0, cursor: 'pointer', textAlign: 'left',
                        textTransform: 'none', letterSpacing: 0, fontWeight: 400,
                      }}
                    >
                      {avatar(i)}
                      <span style={{ minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                        <span style={{ fontFamily: 'var(--font-body)', fontSize: '16px', fontWeight: 700, color: 'var(--ink)' }}>{c.displayName}</span>
                        <span style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: 'var(--ink)' }}>
                          {bMonth && bDay ? `${MONTHS[bMonth - 1]} ${bDay}` : `@${c.username}`}
                        </span>
                      </span>
                    </button>
                    {days !== null && days !== Infinity && chip(days)}
                    <button
                      aria-label={`Send ${c.displayName.split(' ')[0]} a little somethin'`}
                      onClick={() => navigate(`/send?toId=${c.id}&toName=${encodeURIComponent(c.displayName)}`)}
                      style={{
                        flexShrink: 0, minWidth: '46px', height: '36px', display: 'flex',
                        alignItems: 'center', justifyContent: 'center', gap: '3px', cursor: 'pointer',
                        border: 'none', background: 'none', padding: 0,
                      }}
                    >
                      <img src="/brand/wax_heart.png" alt="" style={{ width: '26px', height: 'auto' }} />
                      <svg aria-hidden width="16" height="20" viewBox="0 0 16 20" fill="none" stroke="#111111" strokeWidth="1.8" strokeLinecap="round">
                        <path d="M1 4c2.4-1.6 4-1.6 6.4 0s4 1.6 6.4 0M1 10c2.4-1.6 4-1.6 6.4 0s4 1.6 6.4 0M1 16c2.4-1.6 4-1.6 6.4 0s4 1.6 6.4 0" />
                      </svg>
                    </button>
                  </div>
                )
              })}
            </div>
          </>
        ))}

        </div>

        {/* Privacy */}
        <div style={{ marginTop: '22px', padding: '14px 16px', background: 'var(--white)', boxShadow: 'var(--float-shadow)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
          <div>
            <div style={{ fontFamily: 'var(--font-body)', fontSize: '15px', fontWeight: 700 }}>Who sees your sends</div>
            <div style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: 'var(--ink-mid)' }}>
              {user?.isPrivate ? 'Private: your sends stay off feeds.' : 'Public: your sends show on QT feeds. Messages are never shown.'}
            </div>
          </div>
          <span style={{ display: 'flex', padding: '3px', borderRadius: '12px', border: '1.5px solid var(--outline)', background: 'var(--selected-fill)', flexShrink: 0 }}>
            <button onClick={() => user?.isPrivate || togglePrivacy()} style={{ height: '32px', padding: '0 12px', border: 'none', borderRadius: '9px', background: user?.isPrivate ? 'var(--btn)' : 'transparent', fontFamily: 'var(--font-body)', fontSize: '12px', fontWeight: 700, letterSpacing: '0.1em', color: 'var(--ink)', cursor: 'pointer' }}>Private</button>
            <button onClick={() => user?.isPrivate && togglePrivacy()} style={{ height: '32px', padding: '0 12px', border: 'none', borderRadius: '9px', background: user?.isPrivate ? 'transparent' : 'var(--btn)', fontFamily: 'var(--font-body)', fontSize: '12px', fontWeight: 700, letterSpacing: '0.1em', color: 'var(--ink)', cursor: 'pointer' }}>Public</button>
          </span>
        </div>
      </div>
      <TabBar />
    </div>
  )
}
