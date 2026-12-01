import { useEffect, useRef, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { api } from '../lib/api'
import { waxLetterSrc, WAX_CENTER_X, WAX_CENTER_Y, WAX_WIDTH } from '../lib/wax'
import QEmoji from '../components/QEmoji'
import TabBar from '../components/TabBar'
import StatusBox from '../components/StatusBox'
import { STATUS_EMOJI } from '../components/Happenings'
import { CARD_LOOKUP } from '../lib/cards'
import QRCodeSheet from '../components/QRCodeSheet'
import { penStyle } from '../lib/pens'
import { encodeSecret, SECRET_FONT_FAMILY } from '../lib/secret'
import FlowerText from '../components/FlowerText'
import { trackFeature } from '../lib/analytics'
import QIcon from '../components/QIcon'
import CountBadge from '../components/CountBadge'

// Profile tab — Torn Paper restyle (QuteNote-TornPaper/screens/profile.html +
// profile-public.html): big straight postmark running off the right edge,
// scrap-highlighted name, torn-label buttons, slate folder tabs with the
// photo grid, centered cards-left with the hard-shadow SEND A CARD, and the
// stamp collection on the screen's one torn sheet (full bleed).

// One collectible stamp earned per postcard sent, cycling the four designs
// in the package's order. Everything sits perfectly straight now.
const STAMP_CYCLE = [
  { src: '/tn/stamp-cherries.png', alt: 'Cherries stamp' },
  { src: '/tn/stamp-disco.png', alt: 'Disco ball stamp' },
  { src: '/tn/stamp-butterflies.png', alt: 'Butterflies stamp' },
  { src: '/tn/stamp-rainbow.png', alt: 'Rainbow stamp' },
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

const OCCASION_ART: Record<string, string> = {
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

// Header circles (bell, settings, QR, back): cream paper buttons that float
const circleBtn: React.CSSProperties = {
  flex: 'none', width: '44px', height: '44px', borderRadius: '50%', border: 'none',
  background: 'var(--cream)', color: 'var(--ink)', cursor: 'pointer', padding: 0,
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  boxShadow: '0 1px 2px rgba(74,36,36,.3), 0 6px 12px rgba(74,36,36,.18)',
}

// The big postmark with her wax-letter initial pressed in. The design's
// treatment: straight (no tilt), tall, and the rings run off the right edge.
// We keep the wax alphabet (lib/wax.ts) so everyone gets their own initial —
// the package's stamp-wax-heart-A.png has Emerald's A baked in.
function Postmark({ displayName }: { displayName: string }) {
  const W = 390 // rendered postmark width; 1272x766 source → 235px tall
  return (
    <div role="img" aria-label="Your postmark, a wax heart seal" style={{ position: 'relative', alignSelf: 'stretch', height: '235px', margin: '-4px 0 8px' }}>
      <div style={{ position: 'absolute', left: 'calc(50% - 116px)', top: 0, width: `${W}px`, maxWidth: 'none' }}>
        <img src="/brand/postmark_stamp_heartless.png" alt="" style={{ width: `${W}px`, maxWidth: 'none', height: 'auto', display: 'block' }} />
        <img src={waxLetterSrc(displayName)} alt={`Wax seal with the initial ${initialsOf(displayName)[0]}`} style={{
          position: 'absolute', left: `${W * WAX_CENTER_X}px`, top: `${W * WAX_CENTER_Y}px`,
          width: `${Math.round(W * WAX_WIDTH)}px`, maxWidth: 'none', transform: 'translate(-50%, -50%)',
        }} />
      </div>
    </div>
  )
}

// "Emerald R." with the last word on a neon scrap
function ScrapName({ name }: { name: string }) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const last = parts.length > 1 ? parts.pop() : null
  return (
    <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '26px', lineHeight: 1.2, letterSpacing: '-0.01em', color: 'var(--ink)', textAlign: 'center' }}>
      {parts.join(' ')}{last ? <> <span className="tn-scrap" style={{ backgroundColor: 'var(--btn)' }}>{last}</span></> : null}
    </h1>
  )
}

// The torn-label button (ADD FRIENDS / HANDWRITING)
function TornLabel({ onClick, icon, children }: { onClick: () => void; icon: string; children: React.ReactNode }) {
  return (
    <button onClick={onClick} style={{
      display: 'flex', border: 'none', background: 'none', padding: 0, cursor: 'pointer',
      filter: 'drop-shadow(0 2px 2px rgba(74,36,36,.25))',
    }}>
      <span className="tn-a" style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 1, height: '48px', padding: '0 10px',
        backgroundColor: 'var(--selected-fill)',
        backgroundImage: 'repeating-linear-gradient(90deg, rgba(255,253,248,.14) 0 2px, transparent 2px 6px), url(/tn/paper-texture.png)',
        backgroundBlendMode: 'normal, multiply',
        color: 'var(--ink)', fontFamily: 'var(--font-body)', fontSize: '12px', fontWeight: 700, letterSpacing: '.18em', whiteSpace: 'nowrap',
      }}>
        <img src={icon} alt="" style={{ width: '26px', height: '26px', objectFit: 'contain', flex: 'none' }} />
        {' '}{children}
      </span>
    </button>
  )
}

// The full-bleed torn sheet the stamp collection sits on
function StampSheet({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ position: 'relative', zIndex: 2, margin: '18px -24px 0', filter: 'drop-shadow(0 1px 1px rgba(74,36,36,.22)) drop-shadow(0 9px 14px rgba(74,36,36,.22))' }}>
      <div aria-hidden className="tn-u tn-ua" style={{ position: 'absolute', inset: '-2px 0' }} />
      <div className="tn-sheet tn-a" style={{ position: 'relative', padding: '26px 40px 28px' }}>
        {children}
      </div>
    </div>
  )
}

const stampImg: React.CSSProperties = { width: '100%', height: 'auto', filter: 'drop-shadow(0 3px 4px rgba(74,36,36,.3))' }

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
    <div style={{ position: 'fixed', inset: 0, zIndex: 100, background: 'rgba(74,36,36,0.45)', display: 'flex', alignItems: 'flex-end' }} onClick={onClose}>
      <div style={{ width: '100%', maxHeight: '86vh', overflowY: 'auto', background: 'var(--cream)', borderRadius: '16px 16px 0 0', padding: '20px 20px calc(26px + env(safe-area-inset-bottom))' }} onClick={(e) => e.stopPropagation()}>
        <div style={{ maxWidth: '480px', margin: '0 auto' }}>
          <div className="tn-photo" style={{
            aspectRatio: '3 / 2', overflow: 'hidden',
            background: note.cardImageUrl
              ? `url(${note.cardImageUrl}) center/cover`
              : design?.art ? `url(${design.art}) center/cover` : design?.bg ?? 'var(--selected-fill)',
          }} />
          <div style={{ marginTop: '14px', background: 'var(--card)', border: '1px solid rgba(74,36,36,.12)', borderRadius: '14px', padding: '16px' }}>
            {isFlower && !decoded ? (
              <FlowerText text={text} size={54} />
            ) : (
              <p style={{ margin: 0, ...penFont, lineHeight: '18px', color: 'var(--note-ink)', whiteSpace: 'pre-wrap', overflowWrap: 'break-word', filter: 'grayscale(1)' }}>
                {shown}
              </p>
            )}
          </div>
          {(isSecret || isFlower) && (
            <button onClick={() => { if (!decoded) trackFeature('decode'); setDecoded((d) => !d) }} style={{
              width: '100%', marginTop: '12px', height: '56px', border: 'none',
              background: 'var(--btn)', boxShadow: '0 6px 0 var(--ink)', color: 'var(--ink)', cursor: 'pointer', boxSizing: 'border-box',
              fontFamily: 'var(--font-body)', fontWeight: 700, fontSize: '15px', letterSpacing: '0.08em',
            }}>
              {decoded ? 'HIDE IT AGAIN 🤫' : 'DECODE THE SECRET'}
            </button>
          )}
          {note.voiceUploadId && (
            <button onClick={toggleVoice} style={{
              width: '100%', marginTop: '12px', height: '56px', borderRadius: '28px',
              border: '1.5px solid var(--outline)',
              background: 'var(--card)', color: 'var(--ink)', cursor: 'pointer', boxSizing: 'border-box',
              fontFamily: 'var(--font-body)', fontWeight: 700, fontSize: '15px', letterSpacing: '0.08em',
            }}>
              {playing ? '❚❚ PAUSE' : '🎤 LISTEN TO VOICE NOTE'}
            </button>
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

  // the number on the bell: notifications she has not checked (Emerald, Oct 29)
  const [unread, setUnread] = useState(0)
  useEffect(() => {
    let alive = true
    const load = () => api.get('/notifications/unread-count')
      .then((r) => { if (alive) setUnread(r.data.data.count ?? 0) })
      .catch(() => {})
    load()
    window.addEventListener('qn-notifications-read', load)
    return () => { alive = false; window.removeEventListener('qn-notifications-read', load) }
  }, [])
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
  const stampsShown = showAllStamps ? stampsEarned : Math.min(stampsEarned, 4)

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

  // the paper fading out under the tab bar
  const bottomFade = (
    <div aria-hidden style={{
      position: 'fixed', left: 0, right: 0, bottom: 0, height: '132px', zIndex: 40, pointerEvents: 'none',
      background: 'linear-gradient(rgba(233,237,241,0), rgba(233,237,241,.94) 42%, #E9EDF1)',
    }} />
  )

  if (isMe) {
    return (
      <div style={{ minHeight: '100vh', paddingBottom: '150px', overflowX: 'clip' }}>

        <div style={{ maxWidth: '480px', margin: '0 auto', boxSizing: 'border-box', padding: '14px 16px 0' }}>

          {/* ── header circles, then the big postmark running off the right ── */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            {/* QR sits with notifications and settings now (Emerald, Oct 24) */}
            <button onClick={() => setShowQR(true)} aria-label="Show my QR code" style={circleBtn}>
              <QIcon name="qr" size={22} />
            </button>
            {/* the bell is the list of what happened; the switches moved to
                Settings (Emerald, Oct 29) */}
            <span style={{ position: 'relative', display: 'flex' }}>
              <button onClick={() => navigate('/notifications')} aria-label="Notifications" style={circleBtn}>
                <QIcon name="bell" size={24} />
              </button>
              <CountBadge count={unread} label="unread notifications" style={{ top: '-4px', right: '-5px' }} />
            </span>
            <button onClick={() => navigate('/settings')} aria-label="Settings" style={circleBtn}>
              <QIcon name="gear" size={24} />
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
            <Postmark displayName={profile.displayName} />
            <ScrapName name={profile.displayName} />
            <p style={{ margin: '4px 0 0', fontFamily: 'var(--font-body)', fontSize: '14px', lineHeight: 1.5, color: 'var(--ink)' }}>@{profile.username}</p>
          </div>

          {/* status under a dashed rule, like the design's YOUR STATUS row */}
          <div style={{ marginTop: '16px', borderTop: '1.5px dashed var(--outline)', paddingTop: '12px' }}>
            <StatusBox onPosted={() => refreshUser?.()} />
          </div>

          {/* two torn labels, side by side */}
          <div style={{ marginTop: '16px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <TornLabel onClick={() => navigate('/invite')} icon="/tn/qts-bunnies-small.png">ADD FRIENDS</TornLabel>
            <TornLabel onClick={() => navigate('/handwriting')} icon="/tn/pen-1.png">HANDWRITING</TornLabel>
          </div>

          {/* Sent / Received as slate folder tabs over the photo grid */}
          <div style={{ marginTop: '18px', filter: 'drop-shadow(0 2px 2px rgba(74,36,36,.18)) drop-shadow(0 12px 18px rgba(74,36,36,.2))' }}>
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
                      letterSpacing: '.16em', color: 'var(--cream-warm)', padding: '0 16px', minWidth: '44px',
                      height: on ? '44px' : '38px', borderRadius: '9px 9px 0 0',
                      backgroundColor: on ? 'var(--tn-slate)' : 'rgba(73,95,104,.6)',
                    }}
                  >
                    {text}
                  </button>
                )
              })}
            </div>
            <div style={{ backgroundColor: 'var(--tn-slate)', borderRadius: '0 12px 12px 12px', overflow: 'hidden' }}>
              {notes.length === 0 ? (
                <p style={{ margin: 0, padding: '14px 16px', fontFamily: 'var(--font-body)', fontSize: '13px', textAlign: 'center', color: 'var(--cream-warm)' }}>
                  {tab === 'sent' ? 'None sent yet.' : 'None received yet.'}
                </p>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '2px' }}>
                  {notes.map((n, i) => (
                    <button key={n.id} aria-label={`${tab === 'sent' ? 'Sent' : 'Received'} card ${i + 1}, open`} onClick={() => setOpenCard(n)} style={{
                      aspectRatio: '4 / 5', overflow: 'hidden', border: 'none', borderRadius: 0, padding: 0, cursor: 'pointer',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      ...cardFace(n),
                    }}>
                      {!n.cardImageUrl && !CARD_LOOKUP[n.cardDesignId ?? '']?.art && (
                        <QEmoji name={OCCASION_ART[n.occasionType] ?? 'envelope'} size={52} />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Left this month, free mode: no prices */}
          <div style={{ marginTop: '18px', padding: '20px 0 22px', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '14px' }}>
              <span style={{ fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '44px', lineHeight: 1, color: 'var(--ink)' }}>{cardsLeft}</span>
              <span style={{ display: 'flex', flexDirection: 'column', textAlign: 'left' }}>
                <b style={{ fontSize: '15px', fontFamily: 'var(--font-body)', color: 'var(--ink)' }}>cards left this month</b>
                <span style={{ fontSize: '13px', fontFamily: 'var(--font-body)', color: 'var(--ink)' }}>{renewLabel}</span>
              </span>
            </div>
            <div style={{ height: '12px' }} />
            {/* the yellow box button with the hard oxblood shadow */}
            <button onClick={() => navigate('/send')} style={{
              alignSelf: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center',
              height: '54px', padding: '0 30px', marginBottom: '6px', border: 'none',
              background: 'var(--btn)', boxShadow: '0 6px 0 var(--ink)', color: 'var(--ink)', cursor: 'pointer',
              fontFamily: 'var(--font-body)', fontSize: '14px', fontWeight: 700, letterSpacing: '.2em',
            }}>SEND A CARD</button>
          </div>

          {/* Stamp collection, one stamp per postcard sent — the one torn
              sheet on this screen, full bleed */}
          <StampSheet>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '17px', lineHeight: 1.2, color: 'var(--ink)' }}>Your stamp collection</h2>
              {stampsEarned > 0 && (
                <button onClick={() => setShowAllStamps((s) => !s)} style={{
                  border: 'none', background: 'none', padding: 0, minHeight: '44px', display: 'flex', alignItems: 'center',
                  cursor: 'pointer', fontFamily: 'var(--font-body)', fontSize: '13px', fontWeight: 700, color: 'var(--ink)',
                  textDecoration: 'underline', textUnderlineOffset: '3px', textTransform: 'none', letterSpacing: 0,
                }}>{showAllStamps ? 'Show fewer' : `See all ${stampsEarned}`}</button>
              )}
            </div>
            {stampsEarned === 0 ? (
              <p style={{ margin: '8px 0 0', fontFamily: 'var(--font-body)', fontSize: '14px', lineHeight: 1.5, color: 'var(--ink)' }}>
                Empty for now. Every card you mail earns a stamp, someone came to mind, didn’t they?
              </p>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '8px', marginTop: '6px' }}>
                {Array.from({ length: stampsShown }).map((_, i) => (
                  <img key={i} src={STAMP_CYCLE[i % 4].src} alt={STAMP_CYCLE[i % 4].alt} style={stampImg} />
                ))}
              </div>
            )}
          </StampSheet>

          {/* Your address, between dashed rules */}
          <div style={{ marginTop: '18px', padding: '0 4px', borderTop: '1.5px dashed var(--outline)', borderBottom: '1.5px dashed var(--outline)' }}>
            <button className="qn-row" onClick={() => navigate('/settings/address')} style={{
              width: '100%', display: 'flex', alignItems: 'center', gap: '12px', minHeight: '54px',
              padding: '6px 0', border: 'none', background: 'none', cursor: 'pointer', textAlign: 'left',
              textTransform: 'none', letterSpacing: 0,
            }}>
              <img src="/tn/house-airstream.png" alt="" style={{ width: '40px', height: '40px', objectFit: 'contain', flex: 'none' }} />
              <span style={{ display: 'flex', flexDirection: 'column' }}>
                <b style={{ fontSize: '15px', fontFamily: 'var(--font-body)', color: 'var(--ink)' }}>Your address</b>
                <span style={{ fontSize: '13px', fontFamily: 'var(--font-body)', color: 'var(--ink)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--stamp-center)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}>
                    <rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" />
                  </svg>
                  Hidden from senders
                </span>
              </span>
              <span style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--ink)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 5l7 7-7 7" /></svg>
              </span>
            </button>
          </div>

          {/* Log out, at the end of your own profile (Emerald, Oct 25) */}
          <button
            onClick={() => { logout(); navigate('/') }}
            style={{
              display: 'block', margin: '22px auto 0', padding: '0 14px', minHeight: '48px', border: 'none', background: 'none',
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
          <div style={{ position: 'fixed', inset: 0, zIndex: 100, background: 'rgba(74,36,36,0.45)', display: 'flex', alignItems: 'flex-end' }} onClick={() => setPickingAvatar(false)}>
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
                    background: 'var(--card)', border: '1px solid rgba(74,36,36,.12)',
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
      <div style={{ maxWidth: '480px', margin: '0 auto', boxSizing: 'border-box', padding: '14px 16px 0', position: 'relative' }}>
        {/* Someone else's profile was a dead end — you could tap a QT and then
            had no way back except the tab bar (Emerald, Nov 18). */}
        <button onClick={() => navigate(-1)} aria-label="Back" style={{ ...circleBtn, position: 'absolute', left: '16px', top: '14px', zIndex: 2 }}>
          <QIcon name="chevron-left" size={18} />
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
                  filter: 'drop-shadow(0 2px 2px rgba(74,36,36,.25))',
                  opacity: requested || profile.connectionStatus === 'PENDING' ? 0.6 : 1,
                }}
              >
                <span className="tn-tape" style={{ height: '46px', padding: '0 26px', backgroundColor: 'rgba(186,218,255,.95)', fontSize: '13px', fontFamily: 'var(--font-body)' }}>
                  {requested || profile.connectionStatus === 'PENDING' ? 'Requested' : 'Add QT'}
                </span>
              </button>
            )}
            {profile.connectionStatus === 'ACCEPTED' && (
              <button
                onClick={removeQT}
                style={{
                  minHeight: '44px', padding: '0 20px', borderRadius: '22px', cursor: 'pointer',
                  border: `1.5px solid ${removeArmed ? 'var(--error)' : 'var(--outline)'}`, boxSizing: 'border-box',
                  background: removeArmed ? 'var(--error-pale)' : 'var(--card)',
                  color: removeArmed ? 'var(--error)' : 'var(--ink)',
                  fontFamily: 'var(--font-body)', fontWeight: 700, fontSize: '13px', letterSpacing: '0.1em',
                }}
              >
                {removeArmed ? 'Tap again to remove' : 'Remove QT'}
              </button>
            )}
          </div>

          {/* Stats, in the flat box with the hard slate shadow */}
          <div style={{
            display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', width: '100%', marginTop: '20px',
            background: 'var(--card)', border: '1.5px solid var(--ink)', boxSizing: 'border-box',
            boxShadow: '5px 5px 0 var(--tn-slate)', padding: '16px 0', textAlign: 'center',
          }}>
            <div><div style={{ fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '22px', color: 'var(--ink)' }}>{profile._count.notesSent}</div><div style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: 'var(--ink-mid)' }}>cards sent</div></div>
            <div><div style={{ fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '22px', color: 'var(--ink)' }}>{profile._count.notesReceived}</div><div style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: 'var(--ink-mid)' }}>cards received</div></div>
            <div><div style={{ fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '22px', color: 'var(--ink)' }}>{profile._count.following}</div><div style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: 'var(--ink-mid)' }}>QTs</div></div>
          </div>
        </div>

        {/* Their stamp collection, one per card sent — this screen's torn sheet */}
        <StampSheet>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '17px', lineHeight: 1.2, color: 'var(--ink)' }}>Stamp collection</h2>
            <span style={{ fontFamily: 'var(--font-body)', fontSize: '13px', fontWeight: 700, color: 'var(--ink)' }}>{stampsTheyEarned} collected</span>
          </div>
          {stampsTheyEarned === 0 ? (
            <p style={{ margin: '8px 0 0', fontFamily: 'var(--font-body)', fontSize: '14px', lineHeight: 1.5, color: 'var(--ink)' }}>
              No stamps yet.
            </p>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '8px', marginTop: '6px' }}>
              {Array.from({ length: Math.min(stampsTheyEarned, 4) }).map((_, i) => (
                <img key={i} src={STAMP_CYCLE[i % 4].src} alt={STAMP_CYCLE[i % 4].alt} style={stampImg} />
              ))}
            </div>
          )}
        </StampSheet>
      </div>
      {bottomFade}
      <TabBar />
    </div>
  )
}
