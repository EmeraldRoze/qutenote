import { useEffect, useRef, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { api } from '../lib/api'
import FriendsRow from '../components/FriendsRow'
import { waxLetterSrc } from '../lib/wax'
import QEmoji from '../components/QEmoji'
import TabBar from '../components/TabBar'
import { STATUS_EMOJI } from '../components/Happenings'
import { CARD_LOOKUP } from '../lib/cards'
import QRCodeSheet from '../components/QRCodeSheet'
import { penStyle } from '../lib/pens'
import { encodeSecret, SECRET_FONT_FAMILY } from '../lib/secret'
import FlowerText from '../components/FlowerText'
import { trackFeature } from '../lib/analytics'
import QIcon from '../components/QIcon'
import { RING, ring } from '../lib/ring'

// Profile tab — Black & White, Dec 2 (QuteNote-BlackAndWhite/screens/
// profile.html + profile-public.html): the torn paper now runs off the TOP of
// the screen with its torn edge under the username, the black postmark runs
// off the right edge, the display name sits on a neon yellow scrap, status is
// OFF the profile (it lives on Home now), and Add friends / Handwriting are
// white rounded rectangles that fill the row (Dec 2 evening). Below: folder
// tabs with the photo grid, cards-left beside the SEND A CARD star button,
// the stamp collection on a second torn sheet (the one screen allowed two),
// and Your address in a white shadow box.

// One collectible stamp earned per postcard sent. Dec 17 law (Emerald):
// ONLY her black-and-white Forever stamps with the wax heart, never the old
// watercolour ones. She is drawing more variations; add them here. Zebra and
// Heart Echo exist only at 96px, so they sit last until bigger files arrive.
const STAMP_CYCLE = [
  { src: '/tn/stamp-forever-sunburst.png', alt: 'Sunburst Forever stamp' },
  { src: '/tn/stamp-forever-starry.png', alt: 'Starry Forever stamp' },
  { src: '/tn/stamp-forever-swirl.png', alt: 'Swirl Forever stamp' },
  { src: '/tn/stamp-forever-wavyheart.png', alt: 'Wavy heart Forever stamp' },
  { src: '/tn/stamp-forever-zebra.png', alt: 'Zebra Forever stamp' },
  { src: '/tn/stamp-forever-heartecho.png', alt: 'Heart echo Forever stamp' },
]

interface Badge { badgeType: string; earnedAt: string }
interface Profile {
  id: string
  username: string
  displayName: string
  avatarUrl: string | null
  bio: string | null
  points: number
  currentStreak: number
  longestStreak: number
  isPrivate: boolean
  badges: Badge[]
  connectionStatus: string | null
  isMe: boolean
  _count: { notesSent: number; notesReceived: number; followers: number; following: number }
}
interface NoteThumb {
  id: string
  occasionType: string
  cardDesignId?: string | null
  cardImageUrl?: string | null
  createdAt: string
  noteText?: string
  fontChoice?: string
  voiceUploadId?: string | null
  sender?: { displayName: string; username: string }
  recipient?: { displayName: string; username: string }
}

// Nothing uses this since the Dec 1 torn-paper redesign stopped putting
// occasion art on the shelf, but it is the only record of which art went with
// which occasion, so it is exported rather than deleted. The project build
// refuses to compile an unused local.
export const OCCASION_ART: Record<string, string> = {
  BIRTHDAY: 'cake', ANNIVERSARY: 'hearteyes', CONGRATULATIONS: 'popper', HOLIDAY: 'star',
  CONSOLATION: 'rainbow', JUST_BECAUSE: 'envelope', INVITATION: 'plane', CUSTOM: 'envelope',
}

// One letter for one-name people, first + last initial otherwise
function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0][0].toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

// Header circles (bell, settings, QR, back): paper buttons that float
// (the design's #FFFFFF circles)
const circleBtn: React.CSSProperties = {
  flex: 'none', width: '44px', height: '44px', borderRadius: '50%', border: 'none',
  background: '#FFFFFF', color: 'var(--ink)', cursor: 'pointer', padding: 0,
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  boxShadow: '0 1px 2px rgba(17,17,17,.3), 0 6px 12px rgba(17,17,17,.18)',
}
// SEND A CARD on Profile is the GOLD RING (December 8 package, profile.html:
// 56px tall, 13px text, 28px of padding). The star button is retired.

// The big postmark with her wax-letter initial pressed in. The Dec 2 B/W
// package's treatment (postmark-black-a.png, 214px strip, heart on the ring's
// center): straight, tall, waves running off the right edge, ink black. We
// keep the wax alphabet (lib/wax.ts) so everyone gets their own initial — the
// package's art has Emerald's A baked in, so we rebuild it from
// /tn/postmark-black-no-heart.png (same 610x367 canvas as the old plate).
// Geometry measured off the assets: at a 400px render the ring's center sits
// 109px in and 127px down, and the design's heart is 0.668 of the ring wide.
function Postmark({ displayName }: { displayName: string }) {
  const W = 400           // rendered width of postmark-no-heart.png (610x367 source)
  const RING_X = 109      // ring center within the rendered image
  const RING_Y = 127
  const HEART_W = 137     // 0.668 x the rendered ring diameter (205px)
  const TOP = -23         // lifts the image so the ring center sits at y=104, like the design
  return (
    <div role="img" aria-label="Your postmark, a wax heart seal" style={{ position: 'relative', alignSelf: 'stretch', height: '214px', margin: '-4px 0 8px', pointerEvents: 'none' }}>
      <div style={{ position: 'absolute', left: `calc(50% - ${RING_X}px)`, top: `${TOP}px`, width: `${W}px`, maxWidth: 'none' }}>
        <img src="/tn/postmark-black-no-heart.png" alt="" style={{ width: `${W}px`, maxWidth: 'none', height: 'auto', display: 'block' }} />
        <img src={waxLetterSrc(displayName)} alt={`Wax seal with the initial ${initialsOf(displayName)[0]}`} style={{
          position: 'absolute', left: `${RING_X}px`, top: `${RING_Y}px`,
          width: `${HEART_W}px`, maxWidth: 'none', transform: 'translate(-50%, -50%)',
          filter: 'drop-shadow(0 2px 2px rgba(17,17,17,.3))',
        }} />
      </div>
    </div>
  )
}

// The display name, whole thing highlighted on a neon yellow scrap (B/W
// package: <span class="tn-scrap" style="background-color: #EEFC4E">Emerald</span>)
function ScrapName({ name }: { name: string }) {
  return (
    <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '26px', lineHeight: 1.2, letterSpacing: '-0.01em', color: '#111111', textAlign: 'center' }}>
      <span className="tn-scrap" style={{ backgroundColor: '#EEFC4E' }}>{name.trim()}</span>
    </h1>
  )
}

// The torn paper that runs off the TOP of the screen, its torn edge landing
// under the username (profile.html: left/right -24, scaleY(-1) sheet). The
// package starts it at -40 in a 390x844 frame; the app overshoots the top
// further so the sheet also covers the status-bar safe area, and keeps the
// bottom torn edge at the same spot (~14px under the handle).
function TornHeaderSheet() {
  return (
    <div aria-hidden style={{ position: 'absolute', zIndex: -1, left: '-24px', right: '-24px', top: '-140px', height: '486px', filter: 'drop-shadow(0 6px 12px rgba(17,17,17,.10))' }}>
      <div className="tn-sheet tn-c" style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, transform: 'scaleY(-1)' }} />
    </div>
  )
}

// ADD FRIENDS / HANDWRITING (Dec 2 evening, profile.html): white ROUNDED
// RECTANGLES that FILL THE ROW, the one sanctioned exception to the
// buttons-only-as-wide-as-their-text law (the package README says so)
function PillLabel({ onClick, icon, iconStyle, children }: { onClick: () => void; icon: string; iconStyle: React.CSSProperties; children: React.ReactNode }) {
  return (
    <button onClick={onClick} style={{
      display: 'flex', justifyContent: 'center', width: '100%', border: 'none', background: 'none', padding: 0, cursor: 'pointer',
      fontFamily: 'inherit', // Dec 13: no shadow under ADD FRIENDS / HANDWRITING (her note)
    }}>
      <span style={{
        flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', height: '46px', padding: '0 12px',
        borderRadius: '10px', backgroundColor: '#FFFFFF',
        color: '#111111', fontFamily: 'var(--font-body)', fontSize: '12px', fontWeight: 700, letterSpacing: '.12em', whiteSpace: 'nowrap',
      }}>
        <img src={icon} alt="" style={{ objectFit: 'contain', flex: 'none', ...iconStyle }} />
        {' '}{children}
      </span>
    </button>
  )
}

// The stamp collection is one big stamp now (Emerald, Dec 17, layout A):
// the perforated edge is cut from her own Forever stamp and stretched round
// a cream album page. Earned stamps in full colour, the next ones faded so
// a new account can see what collecting looks like.
function StampAlbum({ title, earned, showAll, onToggle }: { title: string; earned: number; showAll?: boolean; onToggle?: () => void }) {
  const slots = Math.max(9, Math.ceil((earned + 1) / 3) * 3)
  const shown = showAll ? slots : 9
  return (
    <div style={{ position: 'relative', zIndex: 2, marginTop: '32px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '12px' }}>
        <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '17px', lineHeight: 1.2, color: 'var(--ink)' }}>{title}</h2>
        <span style={{ fontFamily: 'var(--font-body)', fontSize: '12px', fontWeight: 700, letterSpacing: '.08em', color: 'var(--ink)' }}>{earned} COLLECTED</span>
      </div>
      <div style={{
        border: '24px solid transparent', borderImage: "url('/tn/stamp-album-frame.png') 24 round",
        background: '#FAEAD3', backgroundClip: 'padding-box', padding: '10px',
        filter: 'drop-shadow(0 6px 10px rgba(17,17,17,.18))',
      }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '14px' }}>
          {Array.from({ length: shown }).map((_, i) => {
            const st = STAMP_CYCLE[i % STAMP_CYCLE.length]
            const have = i < earned
            return (
              <div key={i} style={{ aspectRatio: '6 / 5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <img src={st.src} alt={have ? st.alt : ''} style={{ ...stampImg, maxHeight: '100%', objectFit: 'contain', ...(have ? {} : { filter: 'grayscale(1)', opacity: 0.28 }) }} />
              </div>
            )
          })}
        </div>
      </div>
      {earned === 0 && (
        <p style={{ margin: '12px 2px 0', fontFamily: 'var(--font-body)', fontSize: '14px', lineHeight: 1.5, color: 'var(--ink)' }}>
          Every card you mail earns a stamp. Someone came to mind, didn’t they?
        </p>
      )}
      {onToggle && slots > 9 && (
        <button onClick={onToggle} style={{
          border: 'none', background: 'none', padding: 0, minHeight: '44px', display: 'flex', alignItems: 'center', margin: '0 auto',
          cursor: 'pointer', fontFamily: 'var(--font-body)', fontSize: '13px', fontWeight: 700, color: 'var(--ink)',
          textDecoration: 'underline', textUnderlineOffset: '3px',
        }}>{showAll ? 'Show fewer' : 'See the whole album'}</button>
      )}
    </div>
  )
}

const stampImg: React.CSSProperties = { width: '100%', height: 'auto', filter: 'drop-shadow(0 3px 4px rgba(17,17,17,.3))' }

// A received (or sent) card, opened from the grid. Secret-language cards
// show the cipher with a DECODE toggle, the message itself is the secret.
function CardSheet({ note, onClose }: { note: NoteThumb; onClose: () => void }) {
  const [decoded, setDecoded] = useState(false)
  const [playing, setPlaying] = useState(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  useEffect(() => () => { audioRef.current?.pause() }, [])
  function toggleVoice() {
    if (playing) { audioRef.current?.pause(); setPlaying(false); return }
    trackFeature('voice-listen')
    const a = new Audio(`${api.defaults.baseURL}/uploads/${note.voiceUploadId}`)
    audioRef.current = a
    a.onended = () => setPlaying(false)
    a.play().catch(() => setPlaying(false))
    setPlaying(true)
  }
  const design = CARD_LOOKUP[note.cardDesignId ?? '']
  const isSecret = note.fontChoice === 'SECRET'
  const isFlower = note.fontChoice === 'FLOWER'
  const text = note.noteText ?? ''
  const shown = isSecret && !decoded ? encodeSecret(text) : text
  const penFont = isSecret && !decoded ? { fontFamily: SECRET_FONT_FAMILY, fontSize: '20px' } : penStyle(note.fontChoice)
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 100, background: 'rgba(17,17,17,0.45)', display: 'flex', alignItems: 'flex-end' }} onClick={onClose}>
      <div style={{ width: '100%', maxHeight: '86vh', overflowY: 'auto', background: 'var(--cream)', borderRadius: '16px 16px 0 0', padding: '20px 20px calc(26px + env(safe-area-inset-bottom))' }} onClick={(e) => e.stopPropagation()}>
        <div style={{ maxWidth: '480px', margin: '0 auto' }}>
          <div className="tn-photo" style={{
            aspectRatio: '3 / 2', overflow: 'hidden',
            background: note.cardImageUrl
              ? `url(${note.cardImageUrl}) center/cover`
              : design?.art ? `url(${design.art}) center/cover` : design?.bg ?? 'var(--selected-fill)',
          }} />
          <div style={{ marginTop: '14px', background: 'var(--card)', boxShadow: 'var(--float-shadow)', padding: '16px' }}>
            {isFlower && !decoded ? (
              <FlowerText text={text} size={54} />
            ) : (
              <p style={{ margin: 0, ...penFont, lineHeight: '18px', color: 'var(--note-ink)', whiteSpace: 'pre-wrap', overflowWrap: 'break-word', filter: 'grayscale(1)' }}>
                {shown}
              </p>
            )}
          </div>
          {/* v2: buttons only as wide as their text, centered — DECODE on the
              neon yellow pill, the voice note on a dashed rosy pill */}
          {(isSecret || isFlower) && (
            <div style={{ marginTop: '12px', display: 'flex', justifyContent: 'center' }}>
              <button onClick={() => { if (!decoded) trackFeature('decode'); setDecoded((d) => !d) }} style={{
                display: 'flex', border: 'none', background: 'none', padding: 0, cursor: 'pointer', fontFamily: 'inherit',
              }}>
                {/* December 8: a button in the middle of a screen is the
                    gold ring. */}
                <span className={`tn-pill ${RING}`} style={{ ...ring(56, 15, 28), letterSpacing: '.08em' }}>
                  {decoded ? 'HIDE IT AGAIN 🤫' : 'DECODE THE SECRET'}
                </span>
              </button>
            </div>
          )}
          {note.voiceUploadId && (
            <div style={{ marginTop: '12px', display: 'flex', justifyContent: 'center' }}>
              <button onClick={toggleVoice} style={{
                minHeight: '56px', padding: '0 24px', borderRadius: '28px',
                border: '1.5px dashed var(--outline)',
                background: 'var(--card)', color: 'var(--ink)', cursor: 'pointer', boxSizing: 'border-box',
                fontFamily: 'var(--font-body)', fontWeight: 700, fontSize: '15px', letterSpacing: '0.08em',
              }}>
                {playing ? '❚❚ PAUSE' : '🎤 LISTEN TO VOICE NOTE'}
              </button>
            </div>
          )}
          <p style={{ margin: '12px 0 0', textAlign: 'center', fontFamily: 'var(--font-body)', fontSize: '13px', color: 'var(--ink-mid)' }}>
            {note.sender ? `From ${note.sender.displayName}` : note.recipient ? `To ${note.recipient.displayName}` : ''} · {new Date(note.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
          </p>
        </div>
      </div>
    </div>
  )
}

export default function ProfilePage() {
  const { username } = useParams()
  const navigate = useNavigate()
  const { user, refreshUser, logout } = useAuth()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<'sent' | 'received'>('sent')
  const [sent, setSent] = useState<NoteThumb[]>([])
  const [received, setReceived] = useState<NoteThumb[]>([])
  const [requested, setRequested] = useState(false)
  const [pickingAvatar, setPickingAvatar] = useState(false)
  const [showQR, setShowQR] = useState(false)
  const [showAllStamps, setShowAllStamps] = useState(false)

  const [openCard, setOpenCard] = useState<NoteThumb | null>(null)

  useEffect(() => {
    setLoading(true)
    api.get(`/users/${username}`)
      .then((res) => setProfile(res.data.data))
      .catch(() => setProfile(null))
      .finally(() => setLoading(false))
  }, [username])

  const isMe = profile?.isMe ?? (user?.username === username)

  useEffect(() => {
    if (!isMe) return
    api.get('/notes/sent').then((r) => setSent(r.data.data)).catch(() => {})
    api.get('/notes/received').then((r) => setReceived(r.data.data)).catch(() => {})
  }, [isMe])

  async function addQT() {
    if (!profile) return
    await api.post(`/connections/request/${profile.id}`)
    setRequested(true)
  }

  // Removing a QT: two taps so a stray touch can't end a friendship.
  const [removeArmed, setRemoveArmed] = useState(false)
  async function removeQT() {
    if (!profile) return
    if (!removeArmed) { setRemoveArmed(true); setTimeout(() => setRemoveArmed(false), 4000); return }
    await api.delete(`/connections/${profile.id}`)
    setRemoveArmed(false)
    setRequested(false)
    setProfile({ ...profile, connectionStatus: null })
  }

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p style={{ fontFamily: 'var(--font-body)', color: 'var(--ink-mid)' }}>One sec…</p>
        <TabBar />
      </div>
    )
  }
  if (!profile) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p style={{ fontFamily: 'var(--font-body)', color: 'var(--ink-mid)' }}>No one by that name here.</p>
        <TabBar />
      </div>
    )
  }

  const notes = tab === 'sent' ? sent : received
  const cardsLeft = user ? Math.max(0, (user.notesAllowance ?? 0) + (user.giftedCredits ?? 0) - (user.notesUsed ?? 0)) : 0
  const renewDate = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1)
  const renewLabel = `Renews ${renewDate.toLocaleDateString('en-US', { month: 'short' })} 1`
  const stampsEarned = sent.length

  function cardFace(n: NoteThumb): React.CSSProperties {
    const design = CARD_LOOKUP[n.cardDesignId ?? '']
    return {
      background: n.cardImageUrl
        ? `url(${n.cardImageUrl}) center/cover`
        : design?.art
          ? `url(${design.art}) center/cover`
          : design?.bg ?? 'var(--selected-fill)',
    }
  }

  // December 8: the nav is a SOLID black tray now, so there is nothing to fade
  // into — the old cardstock fade only showed as a haze band above it.
  const bottomFade = null

  if (isMe) {
    return (
      <div style={{ minHeight: '100vh', paddingBottom: '150px', overflowX: 'clip' }}>

        <div style={{ maxWidth: '480px', margin: '0 auto', boxSizing: 'border-box', padding: '14px 16px 0', position: 'relative', isolation: 'isolate' }}>

          {/* the torn paper running off the top, its edge under the username */}
          <TornHeaderSheet />

          {/* ── header circles, then the big postmark running off the right ── */}
          {/* Dec 13: zIndex + the postmark ignoring taps. The postmark image reaches 27px up over
              these buttons and was swallowing the QR and Settings taps (her report). */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', position: 'relative', zIndex: 5 }}>
            {/* QR sits with notifications and settings now (Emerald, Oct 24) */}
            <button onClick={() => setShowQR(true)} aria-label="Show my QR code" style={circleBtn}>
              <QIcon name="qr" size={22} />
            </button>
            {/* Dec 13: the bell moved to the nav bar (her pick: one bell only) */}
            <button onClick={() => navigate('/settings')} aria-label="Settings" style={circleBtn}>
              <QIcon name="gear" size={24} />
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
            <Postmark displayName={profile.displayName} />
            <ScrapName name={profile.displayName} />
            <p style={{ margin: '4px 0 0', fontFamily: 'var(--font-body)', fontSize: '14px', lineHeight: 1.5, color: 'var(--ink)' }}>@{profile.username}</p>
          </div>

          {/* Status is OFF the profile now, it lives on Home (Dec 2 B/W
              package). Two white rounded rectangles filling the row, side by
              side, never stacked (evening spacer 42px, gap 10px). */}
          <div style={{ marginTop: '42px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <PillLabel onClick={() => navigate('/invite')} icon="/tn/emoji-bunny-friends.png" iconStyle={{ width: '24px', height: '34px', margin: '-6px 0' }}>ADD FRIENDS</PillLabel>
            <PillLabel onClick={() => navigate('/handwriting')} icon="/tn/pen-1.png" iconStyle={{ width: '22px', height: '22px' }}>HANDWRITING</PillLabel>
          </div>

          {/* Dec 13: friends moved here from the QTs tab, after ADD FRIENDS / HANDWRITING */}
          <FriendsRow />

          {/* Sent / Received as solid manila folder tabs over the photo grid
              (v2: cream front, darker manila behind — slate folders out) */}
          <div style={{ marginTop: '32px' /* Dec 13: live drop-shadow filter left ghost rows on iPhone when the folder changed size; plain box-shadows now */ }}>
            <div role="tablist" aria-label="Your cards" style={{ display: 'flex', alignItems: 'flex-end', gap: '4px' }}>
              {([['sent', 'SENT'], ['received', 'RECEIVED']] as const).map(([key, text]) => {
                const on = tab === key
                return (
                  <button
                    key={key}
                    role="tab"
                    aria-selected={on}
                    onClick={() => setTab(key)}
                    style={{
                      border: 0, cursor: 'pointer', fontFamily: 'var(--font-body)', fontSize: '12px', fontWeight: 700,
                      letterSpacing: '.16em', color: on ? '#111111' : '#FFFFFF', padding: '0 16px', minWidth: '44px',
                      height: on ? '44px' : '38px', borderRadius: '9px 9px 0 0',
                      backgroundColor: on ? '#FFFFFF' : '#111111', boxShadow: '0 -1px 3px rgba(17,17,17,.14)',
                    }}
                  >
                    {text}
                  </button>
                )
              })}
            </div>
            <div style={{ backgroundColor: '#FFFFFF', borderRadius: '0 12px 12px 12px', position: 'relative', boxShadow: '0 2px 2px rgba(17,17,17,.18), 0 12px 18px rgba(17,17,17,.2)', overflow: 'hidden' }}>
              {notes.length === 0 ? (
                <p style={{ margin: 0, padding: '14px 16px', fontFamily: 'var(--font-body)', fontSize: '13px', textAlign: 'center', color: 'var(--ink)' }}>
                  {tab === 'sent' ? 'None sent yet.' : 'None received yet.'}
                </p>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '2px' }}>
                  {notes.map((n, i) => (
                    <button key={n.id} aria-label={`${tab === 'sent' ? 'Sent' : 'Received'} card ${i + 1}, open`} onClick={() => setOpenCard(n)} style={{
                      aspectRatio: '3 / 4', overflow: 'hidden', border: 'none', borderRadius: 0, padding: 0, cursor: 'pointer',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      ...cardFace(n),
                    }}>
                      {!n.cardImageUrl && !CARD_LOOKUP[n.cardDesignId ?? '']?.art && (
                        <img src="/tn/postcard-pearl.png" alt="" style={{ width: '64px', height: 'auto' }} />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Left this month, free mode: no prices. The count sits beside the
              SEND A CARD star button, side by side (Dec 2 evening). */}
          <div style={{ marginTop: '30px', padding: '20px 0 22px', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: '22px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '14px' }}>
              <span style={{ fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '44px', lineHeight: 1, color: 'var(--ink)' }}>{cardsLeft}</span>
              <span style={{ display: 'flex', flexDirection: 'column', textAlign: 'left' }}>
                <b style={{ fontSize: '15px', fontFamily: 'var(--font-body)', color: 'var(--ink)' }}>cards left&nbsp;</b>
                <span style={{ fontSize: '13px', fontFamily: 'var(--font-body)', color: 'var(--ink)' }}>{renewLabel}</span>
              </span>
            </div>
            <button onClick={() => navigate('/send')} style={{
              alignSelf: 'center', display: 'flex', border: 'none', background: 'none', padding: 0,
              cursor: 'pointer', fontFamily: 'inherit',
            }}>
              <span className={`tn-pill ${RING}`} style={ring(56, 13, 28)}>SEND A CARD</span>
            </button>
          </div>

          {/* Stamp collection: one big stamp album (Dec 17) */}
          <StampAlbum title="Your stamp collection" earned={stampsEarned} showAll={showAllStamps} onToggle={() => setShowAllStamps((x) => !x)} />

          {/* Dec 13: Your address lives in Settings only now (her note) */}

          {/* Log out, at the end of your own profile (Emerald, Oct 25) */}
          <button
            onClick={() => { logout(); navigate('/') }}
            style={{
              display: 'block', margin: '32px auto 0', padding: '0 14px', minHeight: '48px', border: 'none', background: 'none',
              cursor: 'pointer', fontFamily: 'var(--font-body)', fontSize: '15px', fontWeight: 700,
              color: 'var(--ink)', textDecoration: 'underline', textUnderlineOffset: '3px',
              textTransform: 'none', letterSpacing: 0,
            }}
          >
            Log out
          </button>
        </div>

        {showQR && <QRCodeSheet username={profile.username} onClose={() => setShowQR(false)} />}
        {openCard && <CardSheet note={openCard} onClose={() => setOpenCard(null)} />}

        {pickingAvatar && (
          <div style={{ position: 'fixed', inset: 0, zIndex: 100, background: 'rgba(17,17,17,0.45)', display: 'flex', alignItems: 'flex-end' }} onClick={() => setPickingAvatar(false)}>
            <div style={{ width: '100%', background: 'var(--cream)', borderRadius: '16px 16px 0 0', padding: '24px 24px calc(24px + env(safe-area-inset-bottom))' }} onClick={(e) => e.stopPropagation()}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', fontWeight: 300, marginBottom: '14px' }}>Pick your emoji</h2>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                {STATUS_EMOJI.map((e) => (
                  <button key={e} onClick={async () => {
                    await api.put('/users/me', { avatarUrl: `/emoji/${e}.png` })
                    setProfile((p) => (p ? { ...p, avatarUrl: `/emoji/${e}.png` } : p))
                    refreshUser?.()
                    setPickingAvatar(false)
                  }} style={{
                    width: '52px', height: '52px', borderRadius: '26px', cursor: 'pointer',
                    background: 'var(--card)', border: '1px solid rgba(17,17,17,.12)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    <QEmoji name={e} size={32} />
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {bottomFade}
        <TabBar />
      </div>
    )
  }

  // Someone else's profile: the same postmark header, Add/Remove QT, their
  // numbers in a flat box and their stamp collection on the torn sheet.
  const stampsTheyEarned = profile._count.notesSent

  return (
    <div style={{ minHeight: '100vh', paddingBottom: '150px', overflowX: 'clip' }}>
      <div style={{ maxWidth: '480px', margin: '0 auto', boxSizing: 'border-box', padding: '14px 16px 0', position: 'relative', isolation: 'isolate' }}>
        {/* the torn paper running off the top, same as your own profile */}
        <TornHeaderSheet />
        {/* Someone else's profile was a dead end — you could tap a QT and then
            had no way back except the tab bar (Emerald, Nov 18). */}
        <button onClick={() => navigate(-1)} aria-label="Back" style={{
          position: 'absolute', left: '10px', top: '14px', zIndex: 2, width: '44px', height: '44px',
          border: 'none', background: 'none', cursor: 'pointer', padding: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <img src="/tn/back-caret.png" alt="" style={{ width: '16px', height: '23px', display: 'block', filter: 'drop-shadow(0 1px 2px rgba(17,17,17,.3))' }} />
        </button>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', paddingTop: '44px' }}>
          <Postmark displayName={profile.displayName} />
          <ScrapName name={profile.displayName} />
          <p style={{ margin: '4px 0 0', fontFamily: 'var(--font-body)', fontSize: '14px', lineHeight: 1.5, color: 'var(--ink)' }}>@{profile.username}</p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          {profile.bio && <p style={{ fontFamily: 'var(--font-body)', fontSize: '14px', color: 'var(--ink-mid)', marginTop: '14px', textAlign: 'center' }}>{profile.bio}</p>}

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '16px' }}>
            {/* "Your QT ✓" is gone (Emerald, Nov 18). Add QT and Requested
                still show for people who are not your QT yet. */}
            {profile.connectionStatus !== 'ACCEPTED' && (
              <button
                onClick={addQT}
                disabled={requested || profile.connectionStatus === 'PENDING'}
                style={{
                  display: 'flex', border: 'none', background: 'none', padding: 0, cursor: 'pointer',
                  filter: 'drop-shadow(0 2px 2px rgba(17,17,17,.25))',
                  opacity: requested || profile.connectionStatus === 'PENDING' ? 0.6 : 1,
                }}
              >
                <span className={`tn-pill ${RING}`} style={ring(46, 13, 22)}>
                  {requested || profile.connectionStatus === 'PENDING' ? 'Requested' : 'Add QT'}
                </span>
              </button>
            )}
            {profile.connectionStatus === 'ACCEPTED' && (
              <button
                onClick={removeQT}
                style={{
                  minHeight: '44px', padding: '0 20px', borderRadius: '22px', cursor: 'pointer',
                  border: `1.5px dashed ${removeArmed ? 'var(--error)' : 'var(--outline)'}`, boxSizing: 'border-box',
                  background: removeArmed ? 'var(--error-pale)' : 'var(--card)',
                  color: removeArmed ? 'var(--error)' : 'var(--ink)',
                  fontFamily: 'var(--font-body)', fontWeight: 700, fontSize: '13px', letterSpacing: '0.1em',
                }}
              >
                {removeArmed ? 'Tap again to remove' : 'Remove QT'}
              </button>
            )}
          </div>

          {/* Stats, in the flat box with the hard ink shadow */}
          <div style={{
            display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', width: '100%', marginTop: '32px',
            background: '#FFFFFF', border: '1.5px solid #111111', boxSizing: 'border-box',
            boxShadow: '5px 5px 0 #111111', padding: '16px 0', textAlign: 'center',
          }}>
            <div><div style={{ fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '22px', color: 'var(--ink)' }}>{profile._count.notesSent}</div><div style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: 'var(--ink-mid)' }}>cards sent</div></div>
            <div><div style={{ fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '22px', color: 'var(--ink)' }}>{profile._count.notesReceived}</div><div style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: 'var(--ink-mid)' }}>cards received</div></div>
            <div><div style={{ fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '22px', color: 'var(--ink)' }}>{profile._count.following}</div><div style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: 'var(--ink-mid)' }}>QTs</div></div>
          </div>
        </div>

        {/* Their stamp collection, the same album (Dec 17) */}
        <StampAlbum title="Stamp collection" earned={stampsTheyEarned} />
      </div>
      {bottomFade}
      <TabBar />
    </div>
  )
}
