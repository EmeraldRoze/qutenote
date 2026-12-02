import { useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { inviteByText } from '../lib/inviteText'
import QEmoji from '../components/QEmoji'
import TabBar from '../components/TabBar'
import StatusBox from '../components/StatusBox'
import TwinklingCake from '../components/TwinklingCake'
import { type MyStatus } from '../components/Happenings'
import { fetchHandwritingProgress } from '../lib/handwriting/api'
import { remindersEnabled } from '../lib/push'
import { feelSnap } from '../lib/touchFeel'
import QRCodeSheet from '../components/QRCodeSheet'
import { PENDING_SCAN_KEY } from './CardScanPage'
import QIcon from '../components/QIcon'

// Home tab, restyled to the Torn Paper DECEMBER 1 design (QuteNote-TornPaper,
// home.html): search pill up top, the Hi card with the status row stitched in,
// polaroid offer cards held by tape with PILL buttons in the five finishes
// (buttons are only as wide as their text now, never full width), the GET SET
// torn sheet, and the quiet box as a floating shadow box.

// The two tape colors the polaroids alternate between (straight, never tilted)
const TAPE_YELLOW = 'rgba(238,252,78,.93)'
const TAPE_CREAM = 'rgba(255,255,255,.95)'

// The five pill finishes (December 1): each glossy button PNG is a 9-slice
// with its own cap widths. Slice values copied EXACTLY from the package's
// inline styles; border widths are per-height, also straight from the HTML.
// "Send a card" is ALWAYS the neon yellow pill.
export const PILL_ART = {
  yellow: { img: '/tn/button-neon-yellow.png', slice: '0 70 0 88' },
  glassLilac: { img: '/tn/button-glass-lilac.png', slice: '0 69 0 84' },
  glassBlue: { img: '/tn/button-glass-blue.png', slice: '0 82 0 83' },
  iridBlue: { img: '/tn/button-iridescent-blue.png', slice: '0 74 0 96' },
  iridLilac: { img: '/tn/button-iridescent-lilac.png', slice: '0 69 0 74' },
} as const
export type PillFinish = keyof typeof PILL_ART

// right/left cap widths — the order matches CSS border-width shorthand
// (0 right 0 left), exactly as the package writes it
export function pillStyle(finish: PillFinish, height: number, right: number, left: number, fontSize: number): React.CSSProperties {
  const { img, slice } = PILL_ART[finish]
  return {
    height: `${height}px`, padding: '0 10px', fontSize: `${fontSize}px`, flexShrink: 0,
    borderStyle: 'solid', borderColor: 'transparent',
    borderWidth: `0 ${right}px 0 ${left}px`,
    borderImage: `url(${img}) ${slice} fill / 0 ${right}px 0 ${left}px stretch`,
    textTransform: 'uppercase', letterSpacing: '.12em', fontFamily: 'var(--font-body)',
  }
}

// The floating-paper shadow (Emerald, Dec 1): no outline, square corners, a
// shadow that starts close and fades out gradually so the card pops off the
// background instead of sitting in a gray band. Canonical value in :root.
const FLOAT_SHADOW = 'var(--float-shadow)'

interface OfferCard {
  art?: string
  artW?: number
  artH?: number
  /* the dates card keeps her twinkling candles instead of a still image */
  cake?: boolean
  grad: string
  tape: string
  /* which glossy pill the CTA wears, with its exact cap widths at 40px tall */
  finish: PillFinish
  capR: number
  capL: number
  title: string
  cta: string
  onClick: (navigate: ReturnType<typeof useNavigate>) => void
}
// Copy, gradients, finishes and cap widths come straight from home.html. The
// handwriting and dates cards aren't in the design package but their features
// live on (Emerald's standing rule: nothing retires silently), dressed as the
// same polaroids in the two finishes the package doesn't use on Home.
// Invite + photo live forever; the others retire once done.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const ALL_OFFER_CARDS: (OfferCard & { key: string })[] = [
  { key: 'first-card', art: '/tn/hands-card-6.png', artW: 250, artH: 210, grad: 'linear-gradient(155deg, #EEFC4E 0%, #BADAFF 100%)', tape: TAPE_YELLOW, finish: 'yellow', capR: 17, capL: 21, title: 'Your first card is on us', cta: 'SEND A CARD', onClick: (nav) => nav('/send') },
  { key: 'invite', art: '/tn/qts-bunnies.png', artW: 190, artH: 190, grad: 'linear-gradient(155deg, #BADAFF 0%, #EEFC4E 100%)', tape: TAPE_CREAM, finish: 'glassLilac', capR: 17, capL: 20, title: 'Invite a friend. You both get a free card.', cta: 'INVITE', onClick: (nav) => nav('/invite') },
  { key: 'alerts', art: '/tn/mailbox-1.png', artW: 190, artH: 190, grad: 'linear-gradient(155deg, #111111 0%, #AE8FD1 50%, #BADAFF 100%)', tape: TAPE_YELLOW, finish: 'iridBlue', capR: 18, capL: 23, title: 'Know when something is in the mail', cta: 'TURN ON ALERTS', onClick: (nav) => nav('/settings/notifications') },
  { key: 'handwriting', art: '/tn/pen-2.png', artW: 190, artH: 190, grad: 'linear-gradient(155deg, #EEFC4E 0%, #FFFFFF 100%)', tape: TAPE_CREAM, finish: 'iridLilac', capR: 17, capL: 18, title: 'Make it look like YOU wrote it', cta: 'TEACH YOUR HANDWRITING', onClick: (nav) => nav('/handwriting') },
  { key: 'dates', cake: true, grad: 'linear-gradient(155deg, #BADAFF 0%, #AE8FD1 100%)', tape: TAPE_CREAM, finish: 'glassBlue', capR: 20, capL: 20, title: 'Remember the important things', cta: 'ADD A DATE', onClick: (nav) => nav('/dates/add') },
  { key: 'photo', art: '/tn/camera.png', artW: 190, artH: 190, grad: 'linear-gradient(155deg, #FFFFFF 0%, #EEFC4E 100%)', tape: TAPE_YELLOW, finish: 'yellow', capR: 17, capL: 21, title: 'Got a good photo? Mail it.', cta: 'UPLOAD A PHOTO', onClick: (nav) => nav('/send') },
]

function OfferCarousel({ hasSentCard, hasHandwriting }: { hasSentCard: boolean; hasHandwriting: boolean }) {
  const navigate = useNavigate()
  const trackRef = useRef<HTMLDivElement>(null)
  // A done nudge stops nudging; invite + photo never retire.
  const OFFER_CARDS = ALL_OFFER_CARDS.filter((c) => {
    if (c.key === 'first-card') return !hasSentCard
    if (c.key === 'alerts') return !remindersEnabled()
    if (c.key === 'handwriting') return !hasHandwriting
    return true
  })

  function scrollToCard(i: number) {
    const el = trackRef.current
    if (!el) return
    const step = (el.firstElementChild?.clientWidth ?? el.clientWidth) + 16
    el.scrollTo({ left: i * step, behavior: 'smooth' })
  }

  // the detent tick as a card snaps home (touch-feel round, Nov 29)
  const snapIdxRef = useRef(0)
  function onTrackScroll() {
    const el = trackRef.current
    if (!el) return
    const step = (el.firstElementChild?.clientWidth ?? el.clientWidth) + 16
    const i = Math.round(el.scrollLeft / step)
    if (i !== snapIdxRef.current) { snapIdxRef.current = i; feelSnap() }
  }

  return (
    // bleeds to the screen edges so the next polaroid peeks in from the right
    <div style={{ margin: '8px -20px 0', padding: '0 20px', boxSizing: 'border-box' }}>
      <div
        ref={trackRef}
        onScroll={onTrackScroll}
        style={{
          display: 'flex', gap: '16px', overflowX: 'auto',
          scrollSnapType: 'x mandatory', scrollPadding: '0 20px', scrollbarWidth: 'none',
        }}
        /* a scrolling strip has to be reachable and arrow-key scrollable by
           keyboard, not mouse-only (Emerald, Oct 30) */
        tabIndex={0}
        role="group"
        aria-label="Things you can do"
      >
        {OFFER_CARDS.map((c, i) => (
          /* Each card is a white polaroid held by a straight piece of tape;
             the whole card is still the tap target (Emerald, Nov 2), and the
             glossy pill CTA at the bottom is a real button besides. */
          <div key={c.key} style={{ flex: '0 0 calc(100% - 32px)', boxSizing: 'border-box', scrollSnapAlign: 'start', padding: '14px 0 18px' }}>
            <div className="tn-photo"
              onClick={() => c.onClick(navigate)}
              style={{
                cursor: 'pointer', position: 'relative', height: '100%', boxSizing: 'border-box',
                background: 'var(--card)', padding: '10px 10px 14px',
                display: 'flex', flexDirection: 'column',
              }}>
              <span aria-hidden className="tn-tape" style={{ position: 'absolute', top: '-10px', left: '50%', marginLeft: '-50px', width: '100px', height: '22px', backgroundColor: c.tape }} />
              <div style={{ height: '230px', background: c.grad, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {c.cake ? (
                  <TwinklingCake size={170} />
                ) : (
                  <img className="tn-obj" src={c.art} alt="" style={{ width: `${c.artW}px`, height: `${c.artH}px`, objectFit: 'contain' }} />
                )}
              </div>
              <p style={{ margin: '12px 2px 10px', flex: 1, fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '16px', lineHeight: 1.25, minHeight: '40px', color: 'var(--ink)' }}>
                {c.title}
              </p>
              {/* stopPropagation: the card is itself a tap target, so without
                  it the button's tap would fire the card's too (Emerald, Oct 25).
                  The CTA is a centered glossy pill, only as wide as its text. */}
              <button onClick={(e) => { e.stopPropagation(); c.onClick(navigate) }} style={{
                display: 'flex', justifyContent: 'center', width: '100%', border: 0, background: 'none', padding: 0,
                cursor: 'pointer', filter: 'drop-shadow(0 2px 2px rgba(17,17,17,.25))',
              }}>
                <span className="tn-pill" style={pillStyle(c.finish, 40, c.capR, c.capL, 12)}>{c.cta}</span>
              </button>
              {i > 0 && (
                <button aria-label="Previous card" onClick={(e) => { e.stopPropagation(); scrollToCard(i - 1) }} style={{
                  position: 'absolute', left: '2px', top: '115px', transform: 'translateY(-50%)',
                  background: 'none', border: 'none', cursor: 'pointer', padding: '8px', opacity: 0.45, color: 'var(--ink)',
                }}>
                  <QIcon name="chevron-left" size={18} />
                </button>
              )}
              {i < OFFER_CARDS.length - 1 && (
                <button aria-label="Next card" onClick={(e) => { e.stopPropagation(); scrollToCard(i + 1) }} style={{
                  position: 'absolute', right: '2px', top: '115px', transform: 'translateY(-50%)',
                  background: 'none', border: 'none', cursor: 'pointer', padding: '8px', opacity: 0.45, color: 'var(--ink)',
                }}>
                  <QIcon name="chevron-right" size={14} />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

interface SetupTask { key: string; art: string; label: string; done: boolean; onClick: (navigate: ReturnType<typeof useNavigate>) => void }

// "Get set": the full-bleed torn cream sheet. Done rows stay and get struck
// through (home.html); the sheet retires only when all five are done.
function SetupChecklist({ tasks }: { tasks: SetupTask[] }) {
  const navigate = useNavigate()
  const done = tasks.filter((t) => t.done).length
  const total = tasks.length
  if (done >= total) return null
  return (
    // One real torn sheet (December 1): .tn-sheet is the 9-slice of the new
    // torn-paper-sheet.png and bleeds itself; no underlay behind it any more.
    <div style={{ position: 'relative', margin: '26px -28px 0', filter: 'drop-shadow(0 6px 12px rgba(17,17,17,.10))' }}>
      <div className="tn-sheet tn-b" style={{ position: 'relative', padding: '24px 40px 26px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ alignSelf: 'flex-start', display: 'inline-flex', filter: 'drop-shadow(0 1px 1px rgba(17,17,17,.25))' }}>
            <span className="tn-tape" style={{ height: '26px', padding: '0 14px', backgroundColor: TAPE_YELLOW, fontSize: '12px' }}>GET SET</span>
          </span>
          <span style={{ fontSize: '13px', fontWeight: 700, fontFamily: 'var(--font-body)', color: 'var(--ink)' }}>{done} of {total} done</span>
        </div>
        <div aria-hidden style={{ margin: '12px 0 4px', display: 'grid', gridTemplateColumns: `repeat(${total}, 1fr)`, gap: '4px' }}>
          {tasks.map((_, i) => (
            <span key={i} style={{ height: '5px', background: i < done ? 'var(--btn)' : 'rgba(17,17,17,.14)', outline: i < done ? '1px solid rgba(17,17,17,.2)' : 'none' }} />
          ))}
        </div>
        {tasks.map((t, i) => (
          <button key={t.key} className="qn-row" onClick={() => t.onClick(navigate)} style={{
            display: 'flex', alignItems: 'center', gap: '12px', width: '100%', minHeight: '54px',
            padding: '6px 0', border: 0,
            borderBottom: i === tasks.length - 1 ? 'none' : '1.5px dashed var(--outline)',
            background: 'none', cursor: 'pointer', textAlign: 'left',
            color: 'var(--ink)', fontFamily: 'var(--font-body)',
            textTransform: 'none', letterSpacing: 0, fontWeight: 400,
          }}>
            <img src={t.art} alt="" style={{ width: '34px', height: '34px', objectFit: 'contain', flex: 'none' }} />
            <span style={{ fontSize: '15px', textDecoration: t.done ? 'line-through' : 'none', opacity: t.done ? 0.55 : 1 }}>{t.label}</span>
            <span style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#111111" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 5l7 7-7 7" /></svg>
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}

interface FeedUser { id: string; username: string; displayName: string; avatarUrl: string | null }
interface FeedItem {
  kind: 'status' | 'note'
  id: string
  createdAt: string
  hearts: number
  heartedByMe: boolean
  emoji?: string | null
  text?: string
  user?: FeedUser
  occasionType?: string
  sender?: FeedUser
  recipient?: FeedUser
}
interface ImportantDate { id: string; connectionName: string; label: string; month: number; day: number }

const OCCASION_ART: Record<string, string> = {
  BIRTHDAY: 'cake', ANNIVERSARY: 'hearteyes', CONGRATULATIONS: 'popper',
  HOLIDAY: 'star', CONSOLATION: 'rainbow', JUST_BECAUSE: 'envelope',
  INVITATION: 'plane', CUSTOM: 'envelope',
}

// Said out loud, for the feed (Emerald, Oct 27: she wants to know WHEN a
// status was posted, not decode "3h").
function whenPosted(d: string) {
  const mins = Math.floor((Date.now() - +new Date(d)) / 60000)
  if (mins < 2) return 'just now'
  if (mins < 60) return `${mins} minutes ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`
  const weeks = Math.floor(days / 7)
  if (weeks < 5) return `${weeks} week${weeks === 1 ? '' : 's'} ago`
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function daysUntil(month: number, day: number) {
  const now = new Date()
  const year = now.getFullYear()
  let next = new Date(year, month - 1, day)
  const today = new Date(year, now.getMonth(), now.getDate())
  if (next < today) next = new Date(year + 1, month - 1, day)
  return Math.round((+next - +today) / 86400000)
}

// Instagram-style people search on Home (Emerald, Oct 24): type a name and
// matching QuteNote users populate underneath; if nobody matches, the panel
// offers to text them an invite instead.
interface FoundUser { id: string; username: string; displayName: string; avatarUrl: string | null }

function useUserSearch(query: string) {
  const [results, setResults] = useState<FoundUser[]>([])
  const [searching, setSearching] = useState(false)
  useEffect(() => {
    const q = query.trim()
    if (q.length < 2) { setResults([]); setSearching(false); return }
    setSearching(true)
    const t = setTimeout(() => {
      api.get(`/users?q=${encodeURIComponent(q)}`)
        .then((res) => setResults(res.data.data))
        .catch(() => setResults([]))
        .finally(() => setSearching(false))
    }, 220)
    return () => clearTimeout(t)
  }, [query])
  return { results, searching }
}

export default function HomePage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [feed, setFeed] = useState<FeedItem[]>([])
  const [dates, setDates] = useState<ImportantDate[]>([])
  const [myStatus, setMyStatus] = useState<MyStatus | null>(null)
  const [hasAddress, setHasAddress] = useState<boolean | null>(null)
  const [friendCount, setFriendCount] = useState<number | null>(null)
  const [hasHandwriting, setHasHandwriting] = useState(false)
  const [showQR, setShowQR] = useState(false)
  const [inviting, setInviting] = useState(false)
  const [lastSeen] = useState(() => Number(localStorage.getItem('qn_feed_seen') ?? 0))
  const [search, setSearch] = useState('')
  const { results: foundUsers, searching } = useUserSearch(search)
  const statusBoxRef = useRef<HTMLDivElement>(null)

  // A card scanned before signing in waits here — open it now (1-hour window)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(PENDING_SCAN_KEY)
      if (!raw) return
      localStorage.removeItem(PENDING_SCAN_KEY)
      const { code, at } = JSON.parse(raw)
      if (code && Date.now() - at < 60 * 60 * 1000) navigate(`/card/${code}`)
    } catch { /* a malformed entry just gets dropped */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    api.get('/statuses/home-feed').then((r) => setFeed(r.data.data)).catch(() => {})
    api.get('/important-dates').then((r) => setDates(r.data.data)).catch(() => {})
    api.get('/statuses/mine').then((r) => setMyStatus(r.data.data)).catch(() => {})
    api.get('/address/me').then((r) => setHasAddress(!!r.data.data)).catch(() => setHasAddress(null))
    api.get('/connections').then((r) => setFriendCount(r.data.data.length)).catch(() => setFriendCount(null))
    fetchHandwritingProgress().then((r) => setHasHandwriting(r.hasFont)).catch(() => {})
    localStorage.setItem('qn_feed_seen', String(Date.now()))
  }, [])

  const firstName = user?.displayName?.split(' ')[0] ?? ''

  function focusStatusBox() {
    statusBoxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    const input = statusBoxRef.current?.querySelector('input') as HTMLInputElement | null
    input?.focus({ preventScroll: true })
  }

  // Five tasks; the address one counts as done at sign-up.
  // Each one leads with its 3D object from the design package.
  const setupTasks: SetupTask[] = [
    { key: 'address', art: '/tn/house-airstream.png', label: 'Add your address', done: hasAddress !== false, onClick: (nav) => nav('/address') },
    { key: 'friends', art: '/tn/qts-bunnies-small.png', label: 'Find your people', done: !!friendCount && friendCount > 0, onClick: (nav) => nav('/connections') },
    { key: 'birthday', art: '/tn/cake-3.png', label: 'Add your birthday. Get Qute Notes.', done: !!user?.birthday, onClick: (nav) => nav('/signup/birthday') },
    { key: 'status', art: '/tn/cloud.png', label: 'Set your status', done: !!myStatus, onClick: () => focusStatusBox() },
    { key: 'handwriting', art: '/tn/pen-1.png', label: 'Teach us your handwriting', done: hasHandwriting, onClick: (nav) => nav('/handwriting') },
  ]
  const setupDone = setupTasks.filter((t) => t.done).length >= setupTasks.length

  const nudge = useMemo(() => {
    const upcoming = dates
      .map((d) => ({ ...d, days: daysUntil(d.month, d.day) }))
      .filter((d) => d.days <= 45)
      .sort((a, b) => a.days - b.days)[0]
    return upcoming ?? null
  }, [dates])

  async function toggleHeart(item: FeedItem) {
    const targetType = item.kind === 'status' ? 'STATUS' : 'NOTE'
    setFeed((f) => f.map((i) => i === item
      ? { ...i, heartedByMe: !i.heartedByMe, hearts: i.hearts + (i.heartedByMe ? -1 : 1) }
      : i))
    try { await api.post('/statuses/heart', { targetType, targetId: item.id }) } catch { /* refreshed on next load */ }
  }

  // the design's floating white pill (search) shadow
  const pillShadow = '0 1px 2px rgba(17,17,17,.25), 0 6px 12px rgba(17,17,17,.14)'

  return (
    <div style={{ minHeight: '100vh', paddingBottom: '128px' }}>

      <div style={{ maxWidth: '480px', margin: '0 auto', padding: '12px 20px 0' }}>

        {/* Search + QR row — the floating white pill from the design; the QR
            button isn't in the HTML but its feature stays, dressed to match. */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', position: 'relative' }}>
          <label style={{ flex: 1, height: '46px', borderRadius: '23px', background: 'var(--card)', boxShadow: pillShadow, display: 'flex', alignItems: 'center', gap: '10px', padding: '0 16px' }}>
            <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#111111" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && search.trim()) navigate(`/connections?q=${encodeURIComponent(search.trim())}`) }}
              placeholder="Find a QT"
              aria-label="Find a QT"
              style={{ border: 0, outline: 'none', background: 'transparent', fontFamily: 'var(--font-body)', fontSize: '15px', color: 'var(--ink)', width: '100%', height: '100%', minWidth: 0 }}
            />
          </label>
          <button onClick={() => setShowQR(true)} aria-label="Your QR code" style={{
            width: '46px', height: '46px', borderRadius: '50%', border: 'none', background: 'var(--card)', boxShadow: pillShadow,
            display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--ink)', cursor: 'pointer', flexShrink: 0,
          }}>
            <QIcon name="qr" size={22} />
          </button>
          {/* Matches drop in under the bar as you type */}
          {search.trim().length >= 2 && (
            <div style={{
              position: 'absolute', left: 0, right: 0, top: 'calc(100% + 8px)', zIndex: 40,
              background: 'var(--card)', boxShadow: FLOAT_SHADOW, overflow: 'hidden',
            }}>
              {foundUsers.length > 0 ? (
                foundUsers.map((u, i) => (
                  <button key={u.id} onClick={() => { setSearch(''); navigate(`/profile/${u.username}`) }} style={{
                    display: 'flex', alignItems: 'center', gap: '12px', width: '100%', padding: '12px 14px',
                    background: 'none', border: 0, borderTop: i === 0 ? 'none' : '1.5px dashed var(--outline)',
                    cursor: 'pointer', textAlign: 'left', fontFamily: 'var(--font-body)',
                    textTransform: 'none', letterSpacing: 0, fontWeight: 400,
                  }}>
                    {u.avatarUrl
                      ? <img src={u.avatarUrl} alt="" style={{ width: '36px', height: '36px', borderRadius: '18px', objectFit: 'cover', flex: 'none' }} />
                      : <img src="/tn/heart-3.png" alt="" style={{ width: '34px', height: '34px', objectFit: 'contain', flex: 'none' }} />}
                    <span style={{ minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontSize: '15px', fontWeight: 700, color: 'var(--ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{u.displayName}</span>
                      <span style={{ fontSize: '13px', color: 'var(--ink-mid)' }}>@{u.username}</span>
                    </span>
                  </button>
                ))
              ) : searching ? (
                <p style={{ margin: 0, padding: '14px', fontFamily: 'var(--font-body)', fontSize: '14px', color: 'var(--ink-mid)' }}>Looking…</p>
              ) : (
                <div style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: '14px', color: 'var(--ink)' }}>
                    No one on QuteNote by that name.
                  </p>
                  <button disabled={inviting} onClick={async () => {
                    setInviting(true)
                    try { await inviteByText() } finally { setInviting(false) }
                  }} style={{
                    display: 'flex', justifyContent: 'center', width: '100%', border: 0, background: 'none', padding: 0,
                    cursor: 'pointer', opacity: inviting ? 0.6 : 1,
                    filter: 'drop-shadow(0 2px 2px rgba(17,17,17,.25))',
                  }}>
                    <span className="tn-pill" style={pillStyle('yellow', 44, 19, 23, 12)}>INVITE THEM BY TEXT</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* The Hi card: square floating paper (Emerald, Dec 1 — outline gone,
            corners square, soft gradual shadow), the name on a neon yellow
            scrap, and the status row stitched in under a dashed line. */}
        <div style={{ marginTop: '10px', padding: '20px 20px 22px', background: 'var(--white)', boxShadow: FLOAT_SHADOW }}>
          <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '30px', lineHeight: 1.2, letterSpacing: '-0.01em', color: 'var(--ink)' }}>
            Hi, <span className="tn-scrap" style={{ backgroundColor: 'var(--btn)' }}>{firstName}</span>.
          </h1>
          <div ref={statusBoxRef} style={{ marginTop: '18px' }}>
            <StatusBox onPosted={(s) => setMyStatus(s)} />
          </div>
        </div>

        {/* The offer carousel lives on Home forever (Emerald, Oct 18) —
            individual cards retire themselves once their thing is done. */}
        <OfferCarousel hasSentCard={!!user?.notesUsed} hasHandwriting={hasHandwriting} />
        <SetupChecklist tasks={setupTasks} />

        {/* Date nudge — square floating paper like the Hi card (Emerald, Dec 1) */}
        {nudge && (
          <div style={{ marginTop: '26px', padding: '16px 18px', background: 'var(--white)', boxShadow: FLOAT_SHADOW, display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {/* the countdown pill sits on the right now (Emerald, Nov 2) */}
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
              <img src={/birth/i.test(nudge.label) ? '/tn/cake-3.png' : '/tn/calendar.png'} alt="" style={{ width: '44px', height: '44px', objectFit: 'contain', flex: 'none' }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontFamily: 'var(--font-body)', fontSize: '16px', fontWeight: 700, color: 'var(--ink)' }}>
                  {nudge.connectionName}'s {nudge.label.toLowerCase()}
                </div>
                {/* the actual date, so you know WHEN, not just how far off
                    (Emerald, Nov 2) */}
                <div style={{ fontFamily: 'var(--font-body)', fontSize: '13px', marginTop: '2px', color: 'var(--ink-mid)' }}>
                  {MONTHS[nudge.month - 1]} {nudge.day}
                </div>
              </div>
              <span style={{ display: 'inline-flex', flex: 'none', filter: 'drop-shadow(0 1px 1px rgba(17,17,17,.25))' }}>
                <span className="tn-tape" style={{ height: '26px', padding: '0 12px', backgroundColor: nudge.days <= 7 ? TAPE_YELLOW : TAPE_CREAM, fontSize: '11px' }}>
                  {nudge.days === 0 ? 'Today' : `In ${nudge.days} day${nudge.days === 1 ? '' : 's'}`}
                </span>
              </span>
            </div>
            <div style={{ fontSize: '14px', lineHeight: 1.5, fontFamily: 'var(--font-body)', color: 'var(--ink)' }}>
              Schedule it now.
            </div>
            <button onClick={() => navigate(`/send?toName=${encodeURIComponent(nudge.connectionName.split(' ')[0])}`)} style={{
              display: 'flex', justifyContent: 'center', width: '100%', border: 0, background: 'none', padding: 0,
              cursor: 'pointer', filter: 'drop-shadow(0 2px 2px rgba(17,17,17,.25))',
            }}>
              {/* writing to someone starts a send, so it wears the neon
                  yellow pill like every send button (December 1) */}
              <span className="tn-pill" style={{ ...pillStyle('yellow', 40, 17, 21, 12), gap: '8px' }}>
                Write to {nudge.connectionName.split(' ')[0]}
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14" /><path d="M13 6l6 6-6 6" /></svg>
              </span>
            </button>
          </div>
        )}

        {/* Address nudge: safety net once the checklist above is no longer showing it */}
        {setupDone && hasAddress === false && (
          <button onClick={() => navigate('/address')} style={{
            width: '100%', marginTop: '14px', padding: '12px 16px', borderRadius: '18px',
            border: '1.5px dashed var(--outline)', background: 'var(--selected-fill)', cursor: 'pointer',
            fontFamily: 'var(--font-body)', fontSize: '13px', color: 'var(--ink)', fontWeight: 700,
            textTransform: 'uppercase', letterSpacing: '0.12em',
          }}>
            Add your address so QTs can mail you back
          </button>
        )}

        {/* From your QTs */}
        {/* more breathing room between sections (December 1) */}
        <h2 style={{ margin: '34px 0 12px', fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '20px', color: 'var(--ink)' }}>From your QTs</h2>

        {feed.length === 0 && (
          /* The quiet box (December 1): plain white paper floating on the soft
             shadow — the oxblood frame and slate block are gone — with the
             SYNC CONTACTS pill in clear lilac glass (home.html). */
          <div style={{ position: 'relative', padding: '20px 20px 22px', background: 'var(--card)', boxShadow: 'var(--float-shadow)' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '10px' }}>
              <img src="/tn/mailbox-2.png" alt="" style={{ width: '70px', height: '70px', objectFit: 'contain', flex: 'none' }} />
              <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: '14px', lineHeight: 1.5, maxWidth: '280px', color: 'var(--ink)' }}>
                It’s quiet in here. Add friends to see birthdays, news and sends.
              </p>
              <button onClick={() => navigate('/connections?sync=1')} style={{
                alignSelf: 'center', display: 'flex', border: 0, background: 'none', padding: 0,
                cursor: 'pointer', filter: 'drop-shadow(0 2px 2px rgba(17,17,17,.25))',
              }}>
                <span className="tn-pill" style={pillStyle('glassLilac', 48, 20, 25, 13)}>SYNC CONTACTS</span>
              </button>
            </div>
          </div>
        )}

        {/* Every card here names a person, so the whole feed is marked and
            taps inside report what was tapped, not who (Emerald, Nov 18). */}
        {feed.map((item) => (
          item.kind === 'status' ? (
            /* One calm card per status (Emerald's pick, Oct 27): who and when
               in a quiet line, the status itself as the headline, and the wax
               heart on the right — no circle around it. */
            <div data-crumb-private="your feed" key={`${item.kind}-${item.id}`} style={{
              display: 'flex', alignItems: 'center', gap: '14px',
              background: 'var(--card)', boxShadow: FLOAT_SHADOW,
              padding: '16px 18px', marginBottom: '12px',
            }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: '12px', fontFamily: 'var(--font-body)', color: 'var(--ink-mid)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <QEmoji name={item.emoji || 'thought-bubble'} size={20} style={{ height: 'auto' }} />
                  <span>{item.user?.displayName} · {whenPosted(item.createdAt)}</span>
                  {+new Date(item.createdAt) > lastSeen && (
                    <span style={{ width: '9px', height: '9px', borderRadius: '5px', background: 'var(--highlight)', border: '1.5px solid var(--outline)' }} />
                  )}
                </div>
                <div style={{ fontFamily: 'var(--font-body)', fontSize: '17px', lineHeight: '22px', color: 'var(--ink)', margin: '6px 0 0' }}>
                  {item.text}
                </div>
              </div>
              <button
                aria-label={`Send ${item.user?.displayName.split(' ')[0] ?? 'them'} a little somethin'`}
                onClick={() => navigate(`/send?toName=${encodeURIComponent(item.user?.displayName.split(' ')[0] ?? '')}`)}
                style={{
                  flexShrink: 0, border: 'none', background: 'none', cursor: 'pointer', padding: 0,
                  display: 'flex', alignItems: 'center', gap: '3px',
                }}
              >
                <img src="/brand/wax_heart.png" alt="" style={{ width: '30px', height: 'auto' }} />
                <svg aria-hidden width="18" height="22" viewBox="0 0 16 20" fill="none" stroke="#111111" strokeWidth="1.8" strokeLinecap="round">
                  <path d="M1 4c2.4-1.6 4-1.6 6.4 0s4 1.6 6.4 0M1 10c2.4-1.6 4-1.6 6.4 0s4 1.6 6.4 0M1 16c2.4-1.6 4-1.6 6.4 0s4 1.6 6.4 0" />
                </svg>
              </button>
            </div>
          ) : (
            <div data-crumb-private="your feed" key={`${item.kind}-${item.id}`} style={{
              display: 'flex', alignItems: 'center', gap: '14px',
              background: 'var(--card)', boxShadow: FLOAT_SHADOW,
              padding: '16px 18px', marginBottom: '12px',
            }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: '12px', fontFamily: 'var(--font-body)', color: 'var(--ink-mid)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <QEmoji name={OCCASION_ART[item.occasionType ?? 'CUSTOM'] ?? 'envelope'} size={20} style={{ height: 'auto' }} />
                  <span>{whenPosted(item.createdAt)}</span>
                </div>
                <div style={{ fontFamily: 'var(--font-body)', fontSize: '17px', lineHeight: '22px', color: 'var(--ink)', margin: '6px 0 0' }}>
                  {item.sender?.displayName} sent a card
                </div>
              </div>
              <button onClick={() => toggleHeart(item)} style={{
                flexShrink: 0, display: 'flex', alignItems: 'center', gap: '5px', border: 'none',
                background: 'transparent', padding: 0, fontSize: '13px', cursor: 'pointer',
                color: 'var(--ink)', fontFamily: 'var(--font-body)',
                textTransform: 'none', letterSpacing: 0, fontWeight: item.heartedByMe ? 700 : 400,
              }}>
                <svg width="19" height="19" viewBox="0 0 24 24" fill={item.heartedByMe ? '#111111' : 'none'} stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></svg>
                {item.hearts}
              </button>
            </div>
          )
        ))}
      </div>

      {showQR && user?.username && <QRCodeSheet username={user.username} onClose={() => setShowQR(false)} />}

      <TabBar />
    </div>
  )
}
