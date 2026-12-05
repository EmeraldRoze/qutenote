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

// Home tab, restyled to the BLACK AND WHITE era design (QuteNote-BlackAndWhite,
// home.html): search pill up top, the Hi sheet (white torn paper) with the
// status row stitched in, polaroid offer cards held by baby blue tape with
// PILL buttons (text-width, never full width), the GET SET 2x2 tile grid with
// the neon progress bar, and the quiet box as a floating shadow box.

// Every tape chip on Home is baby blue now (the B/W era law)
const TAPE_BLUE = 'rgba(186,218,255,.95)'

// The five pill finishes (December 1): each glossy button PNG is a 9-slice
// with its own cap widths. Slice values copied EXACTLY from the package's
// inline styles; border widths are per-height, also straight from the HTML.
// Dec 2 evening: Home's carousel moved off these finishes (gem + white +
// black below), but SendFlow still imports them, so they stay exported.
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

// ── Dec 2 EVENING package buttons (home.html, values digit-for-digit) ──
// The first free card's Send a card is the pastel lavender gem: black text
// with a white glow so it reads on the stone.
const GEM_LAVENDER: React.CSSProperties = {
  flexShrink: 0, textTransform: 'uppercase',
  color: '#111111', textShadow: '0 0 4px rgba(255,255,255,.95), 0 0 8px rgba(255,255,255,.8)',
  height: '52px', padding: '0 10px', fontSize: '13px', letterSpacing: '.12em', whiteSpace: 'nowrap',
  borderStyle: 'solid', borderColor: 'transparent', borderWidth: '0 17px',
  borderImage: 'url(/tn/button-gem-lavender.png) 0 46 fill / 0 17px stretch',
  fontFamily: 'var(--font-body)',
}
// The clear octagon gem (recipe from q-ts.html, same as the QTs INVITE)
const GEM_OCTAGON: React.CSSProperties = {
  flexShrink: 0, textTransform: 'uppercase', display: 'flex', alignItems: 'center',
  height: '50px', padding: '0 12px', boxSizing: 'border-box',
  borderStyle: 'solid', borderColor: 'transparent', borderWidth: '0 16px',
  borderImage: 'url(/tn/button-gem-clear-octagon.png) 42 fill / 16px stretch',
  color: '#111111', fontSize: '13px', fontWeight: 700, letterSpacing: '.12em', whiteSpace: 'nowrap',
  fontFamily: 'var(--font-body)',
  textShadow: '0 0 2px #FFFFFF, 0 0 4px #FFFFFF, 0 0 8px rgba(255,255,255,.95), 0 0 14px rgba(255,255,255,.75)',
}
// Every top-card CTA is a gemstone now, a VARIETY of them (Emerald, Dec 3):
// the lavender gem hue-shifted makes the other stones — black text and the
// white glow don't rotate, so only the crystal changes colour.
function gemStyle(gem: OfferCard['gem']): React.CSSProperties {
  if (gem === 'octagon') return GEM_OCTAGON
  if (typeof gem === 'number') return { ...GEM_LAVENDER, filter: `hue-rotate(${gem}deg) saturate(1.05)` }
  return GEM_LAVENDER
}
// Every other carousel CTA is the white 9-slice (the second-choice button).
// Nothing on this screen uses it since the Dec 2 black-and-white package, but
// it is the recipe for the second-choice pill, so it is exported rather than
// deleted. The project build refuses to compile an unused local.
export function whitePill(fontSize: number): React.CSSProperties {
  return {
    fontSize: `${fontSize}px`, flexShrink: 0, textTransform: 'uppercase', letterSpacing: '.12em',
    height: '40px', padding: '0 6px',
    borderStyle: 'solid', borderColor: 'transparent', borderWidth: '0 20px',
    borderImage: 'url(/tn/button-white.png) 0 130 fill / 0 20px stretch',
    color: '#111111', textShadow: '0 1px 0 rgba(255,255,255,.6)',
    fontFamily: 'var(--font-body)',
  }
}
// SYNC CONTACTS in the quiet box is the black button (the main action)
const BLACK_PILL: React.CSSProperties = {
  whiteSpace: 'nowrap', fontSize: '13px', flexShrink: 0, textTransform: 'uppercase', letterSpacing: '.12em',
  height: '48px', padding: '0 6px',
  borderStyle: 'solid', borderColor: 'transparent', borderWidth: '0 24px',
  borderImage: 'url(/tn/button-black.png) 0 160 fill / 0 24px stretch',
  color: '#F5F0E3', textShadow: '0 1px 1px rgba(0,0,0,.7)',
  fontFamily: 'var(--font-body)',
}

interface OfferCard {
  art?: string
  artW?: number
  artH?: number
  /* the dates card keeps her twinkling candles instead of a still image */
  cake?: boolean
  grad: string
  tape: string
  /* every top card wears a gemstone: 'lavender', 'octagon', or a hue shift */
  gem?: 'lavender' | 'octagon' | number
  /* the package gives INVITE 14px; the rest sit at 12px */
  ctaSize?: number
  title: string
  cta: string
  onClick: (navigate: ReturnType<typeof useNavigate>) => void
}
// Copy, gradients and buttons come straight from home.html (Dec 2 evening:
// the animated hands + mailbox, the lavender gem, white 9-slice CTAs). The
// handwriting and dates cards aren't in the design package but their features
// live on (Emerald's standing rule: nothing retires silently), dressed as the
// same polaroids with the same white button.
// Invite + photo live forever; the others retire once done.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const ALL_OFFER_CARDS: (OfferCard & { key: string })[] = [
  { key: 'first-card', art: '/tn/hands-heart-animated.png', artW: 250, artH: 210, grad: 'linear-gradient(155deg, #EEFC4E 0%, #BADAFF 100%)', tape: TAPE_BLUE, gem: 'lavender', title: 'Your first card is on us', cta: 'SEND A CARD', onClick: (nav) => nav('/send') },
  { key: 'invite', art: '/tn/emoji-bunny-friends.png', artW: 190, artH: 190, grad: 'linear-gradient(155deg, #BADAFF 0%, #EEFC4E 100%)', tape: TAPE_BLUE, gem: 'octagon', ctaSize: 14, title: 'Invite a friend. You both get a free card.', cta: 'INVITE', onClick: (nav) => nav('/invite') },
  { key: 'alerts', art: '/tn/mailbox-letter-animated.png', artW: 190, artH: 190, grad: 'linear-gradient(155deg, #111111 0%, #AE8FD1 50%, #BADAFF 100%)', tape: TAPE_BLUE, gem: 95, title: 'Know when something is in the mail', cta: 'TURN ON ALERTS', onClick: (nav) => nav('/settings/notifications') },
  { key: 'handwriting', art: '/tn/pen-2.png', artW: 190, artH: 190, grad: 'linear-gradient(155deg, #EEFC4E 0%, #FFFFFF 100%)', tape: TAPE_BLUE, gem: 165, title: 'Make it look like YOU wrote it', cta: 'TEACH YOUR HANDWRITING', onClick: (nav) => nav('/handwriting') },
  { key: 'dates', cake: true, grad: 'linear-gradient(155deg, #BADAFF 0%, #AE8FD1 100%)', tape: TAPE_BLUE, gem: 55, title: 'Remember the important things', cta: 'ADD A DATE', onClick: (nav) => nav('/dates/add') },
  { key: 'photo', art: '/tn/camera.png', artW: 190, artH: 190, grad: 'linear-gradient(155deg, #FFFFFF 0%, #EEFC4E 100%)', tape: TAPE_BLUE, gem: 230, title: 'Got a good photo? Mail it.', cta: 'UPLOAD A PHOTO', onClick: (nav) => nav('/send') },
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
    <div style={{ margin: '24px -20px -26px', padding: '0 20px', boxSizing: 'border-box' }}>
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
          <div key={c.key} style={{ flex: '0 0 calc(100% - 32px)', boxSizing: 'border-box', scrollSnapAlign: 'start', padding: '14px 0 46px' }}>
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
              <p style={{ margin: '12px 2px 10px', flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '16px', lineHeight: 1.25, minHeight: '40px', color: 'var(--ink)' }}>
                {c.title}
              </p>
              {/* stopPropagation: the card is itself a tap target, so without
                  it the button's tap would fire the card's too (Emerald, Oct 25).
                  The CTA is centered and only as wide as its text: the lavender
                  gem on the first free card, the white button on the rest. */}
              <button onClick={(e) => { e.stopPropagation(); c.onClick(navigate) }} style={{
                display: 'flex', justifyContent: 'center', width: '100%', border: 0, background: 'none', padding: 0,
                cursor: 'pointer', filter: 'drop-shadow(0 2px 2px rgba(17,17,17,.25))',
              }}>
                <span className="tn-pill" style={gemStyle(c.gem)}>{c.cta}</span>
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

interface SetupTask { key: string; art: string; panel: string; label: string; aria: string; done: boolean; onClick: (navigate: ReturnType<typeof useNavigate>) => void }

// The Get set tiles' art panels (Dec 2 evening, home.html digit-for-digit):
// each perforated stamp frames its object on its own printed paper — the
// sparkle field, the diagonal stripes, the sunburst, and the zebra. The zebra
// sits shifted right (calc(50% + 16px)) so the WHOLE pen nib lands on white.
const PANEL_SPARKLES = `url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 120 122%22 preserveAspectRatio=%22none%22%3E%3Crect width=%22120%22 height=%22122%22 fill=%22%23FAF8F1%22/%3E%3Cg fill=%22%23111111%22%3E%3Cpath d=%22M16 3 Q17.17 14.83 29 16 Q17.17 17.17 16 29 Q14.83 17.17 3 16 Q14.83 14.83 16 3Z%22/%3E%3Cpath d=%22M60 3 Q60.54 8.46 66 9 Q60.54 9.54 60 15 Q59.46 9.54 54 9 Q59.46 8.46 60 3Z%22/%3E%3Cpath d=%22M100 8 Q100.9 17.1 110 18 Q100.9 18.9 100 28 Q99.1 18.9 90 18 Q99.1 17.1 100 8Z%22/%3E%3Cpath d=%22M108 51 Q108.63 57.37 115 58 Q108.63 58.63 108 65 Q107.37 58.63 101 58 Q107.37 57.37 108 51Z%22/%3E%3Cpath d=%22M10 56 Q10.54 61.46 16 62 Q10.54 62.54 10 68 Q9.46 62.54 4 62 Q9.46 61.46 10 56Z%22/%3E%3Cpath d=%22M18 94 Q18.9 103.1 28 104 Q18.9 104.9 18 114 Q17.1 104.9 8 104 Q17.1 103.1 18 94Z%22/%3E%3Cpath d=%22M62 108 Q62.45 112.55 67 113 Q62.45 113.45 62 118 Q61.55 113.45 57 113 Q61.55 112.55 62 108Z%22/%3E%3Cpath d=%22M104 90 Q105.26 102.74 118 104 Q105.26 105.26 104 118 Q102.74 105.26 90 104 Q102.74 102.74 104 90Z%22/%3E%3Cpath d=%22M38 32 Q38.36 35.64 42 36 Q38.36 36.36 38 40 Q37.64 36.36 34 36 Q37.64 35.64 38 32Z%22/%3E%3Cpath d=%22M84 78 Q84.36 81.64 88 82 Q84.36 82.36 84 86 Q83.64 82.36 80 82 Q83.64 81.64 84 78Z%22/%3E%3Cpath d=%22M88 36.5 Q88.315 39.685 91.5 40 Q88.315 40.315 88 43.5 Q87.685 40.315 84.5 40 Q87.685 39.685 88 36.5Z%22/%3E%3Cpath d=%22M34 82.5 Q34.315 85.685 37.5 86 Q34.315 86.315 34 89.5 Q33.685 86.315 30.5 86 Q33.685 85.685 34 82.5Z%22/%3E%3C/g%3E%3C/svg%3E') center / 100% 100% no-repeat`
const PANEL_STRIPES = 'repeating-linear-gradient(45deg, #111111 0 9px, #FAF8F1 9px 18px)'
const PANEL_SUNBURST = `url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 120 122%22 preserveAspectRatio=%22none%22%3E%3Cdefs%3E%3CradialGradient id=%22g%22 cx=%220.5%22 cy=%220.48%22 r=%220.5%22%3E%3Cstop offset=%220%22 stop-color=%22%23FAF8F1%22 stop-opacity=%221%22/%3E%3Cstop offset=%220.35%22 stop-color=%22%23FAF8F1%22 stop-opacity=%220.95%22/%3E%3Cstop offset=%220.75%22 stop-color=%22%23FAF8F1%22 stop-opacity=%220%22/%3E%3C/radialGradient%3E%3C/defs%3E%3Crect width=%22120%22 height=%22122%22 fill=%22%23FAF8F1%22/%3E%3Cg fill=%22%23111111%22%3E%3Cpath d=%22M60 58 L180.0 58.0 L177.5 82.6Z%22/%3E%3Cpath d=%22M60 58 L170.9 103.9 L159.1 125.6Z%22/%3E%3Cpath d=%22M60 58 L144.9 142.9 L125.7 158.4Z%22/%3E%3Cpath d=%22M60 58 L105.9 168.9 L82.3 175.9Z%22/%3E%3Cpath d=%22M60 58 L60.0 178.0 L35.4 175.5Z%22/%3E%3Cpath d=%22M60 58 L14.1 168.9 L-7.6 157.1Z%22/%3E%3Cpath d=%22M60 58 L-24.9 142.9 L-40.4 123.7Z%22/%3E%3Cpath d=%22M60 58 L-50.9 103.9 L-57.9 80.3Z%22/%3E%3Cpath d=%22M60 58 L-60.0 58.0 L-57.5 33.4Z%22/%3E%3Cpath d=%22M60 58 L-50.9 12.1 L-39.1 -9.6Z%22/%3E%3Cpath d=%22M60 58 L-24.9 -26.9 L-5.7 -42.4Z%22/%3E%3Cpath d=%22M60 58 L14.1 -52.9 L37.7 -59.9Z%22/%3E%3Cpath d=%22M60 58 L60.0 -62.0 L84.6 -59.5Z%22/%3E%3Cpath d=%22M60 58 L105.9 -52.9 L127.6 -41.1Z%22/%3E%3Cpath d=%22M60 58 L144.9 -26.9 L160.4 -7.7Z%22/%3E%3Cpath d=%22M60 58 L170.9 12.1 L177.9 35.7Z%22/%3E%3C/g%3E%3Crect width=%22120%22 height=%22122%22 fill=%22url%28%23g%29%22/%3E%3C/svg%3E') center / 100% 100% no-repeat`
const PANEL_ZEBRA = 'url(/tn/zebra-print.png) calc(50% + 16px) 50% / 135% auto no-repeat'
const PANEL_PLAIN = '#FAF8F1'

// "Get set" (Dec 2 evening, home.html): a plain header with the count, the
// neon yellow progress bar, then a 2x2 grid of perforated STAMP tiles — one
// per task still to do (done ones leave the grid but keep counting).
// Retires when all done.
function SetupChecklist({ tasks }: { tasks: SetupTask[] }) {
  const navigate = useNavigate()
  const done = tasks.filter((t) => t.done).length
  const total = tasks.length
  if (done >= total) return null
  const todo = tasks.filter((t) => !t.done)
  return (
    <div style={{ marginTop: '26px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '20px', color: 'var(--ink)' }}>Get set</h2>
        <span style={{ fontSize: '14px', fontFamily: 'var(--font-body)', color: 'var(--ink)' }}>{done} of {total} done</span>
      </div>
      <div aria-hidden style={{ marginTop: '10px', height: '8px', borderRadius: '4px', background: 'rgba(17,17,17,.12)' }}>
        <div style={{ width: `${Math.round((done / total) * 100)}%`, height: '8px', borderRadius: '4px', background: '#EEFC4E', boxShadow: 'inset 0 0 0 1px rgba(17,17,17,.15)' }} />
      </div>
      <div style={{ marginTop: '18px', display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '18px 12px', justifyItems: 'center' }}>
        {todo.map((t) => (
          <button key={t.key} className="qn-stamp qn-stamp-tight" aria-label={t.aria} onClick={() => t.onClick(navigate)} style={{
            width: '150px', height: '182px', boxSizing: 'border-box', padding: 0, border: 'none',
            '--qn-panel': '#FAF8F1',
            display: 'flex', color: '#111111', cursor: 'pointer', background: 'transparent',
            fontFamily: 'var(--font-body)',
            filter: 'drop-shadow(0 0 1.5px rgba(17,17,17,.5)) drop-shadow(0 8px 12px rgba(17,17,17,.22))',
          } as React.CSSProperties}>
            <span style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '16px 16px 12px', gap: 0 }}>
              <span style={{ flex: 1, position: 'relative', overflow: 'hidden', background: t.panel, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <img src={t.art} alt="" style={{ width: '92%', height: '92%', objectFit: 'contain', display: 'block', filter: 'drop-shadow(0 3px 4px rgba(17,17,17,.35))' }} />
              </span>
              <span style={{ height: '26px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '12px', letterSpacing: '.12em', lineHeight: 1, color: '#111111', whiteSpace: 'nowrap', textTransform: 'uppercase' }}>{t.label}</span>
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
    // the status row opens its editor drawer on tap now (Dec 3) — scroll to
    // it and tap it for her
    statusBoxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    const rowBtn = statusBoxRef.current?.querySelector('[role="button"]') as HTMLElement | null
    rowBtn?.click()
  }

  // Five tasks; the address one counts as done at sign-up. Four of the stamp
  // tiles come straight from the package (art + printed panel + label); the
  // address tile is app-only (nothing retires silently) and wears the plain
  // stamp paper so it doesn't invent a new print.
  const setupTasks: SetupTask[] = [
    { key: 'address', art: '/tn/house-airstream.png', panel: PANEL_PLAIN, label: 'ADDRESS', aria: 'Add your address', done: hasAddress !== false, onClick: (nav) => nav('/address') },
    { key: 'friends', art: '/tn/emoji-bunny-friends.png', panel: PANEL_SPARKLES, label: 'FIND QTS', aria: 'Find QTs', done: !!friendCount && friendCount > 0, onClick: (nav) => nav('/connections') },
    { key: 'birthday', art: '/tn/cake-3.png', panel: PANEL_STRIPES, label: 'ADD B-DAY', aria: 'Add B-Day', done: !!user?.birthday, onClick: (nav) => nav('/signup/birthday') },
    { key: 'status', art: '/tn/emoji-cloud-2.png', panel: PANEL_SUNBURST, label: 'STATUS', aria: 'Status', done: !!myStatus, onClick: () => focusStatusBox() },
    { key: 'handwriting', art: '/tn/pen-handwriting.png', panel: PANEL_ZEBRA, label: 'HANDWRITING', aria: 'Handwriting', done: hasHandwriting, onClick: (nav) => nav('/handwriting') },
  ]
  const setupDone = setupTasks.filter((t) => t.done).length >= setupTasks.length

  // Up to FIVE upcoming dates now, each its own big cake card (Emerald,
  // Dec 3: "give those friends 5 bdays … bigger with the animated candles")
  const nudges = useMemo(() => dates
    .map((d) => ({ ...d, days: daysUntil(d.month, d.day) }))
    .filter((d) => d.days <= 90)
    .sort((a, b) => a.days - b.days)
    .slice(0, 10), [dates])

  // Birthdays live INSIDE the feed now (Emerald, Dec 3): the nearest one up
  // top, then another after every two QT items until they run out.
  type FeedRow = { t: 'bday'; n: (typeof nudges)[number]; k: number } | { t: 'item'; i: FeedItem }
  const feedRows = useMemo<FeedRow[]>(() => {
    // The feed is dated (newest first, older as you scroll — the API's
    // order). Birthdays WITHIN A WEEK pin to the very top, nearest first,
    // and sit there all week; farther-off ones scatter through the feed on
    // a stable hash so the order holds still between refreshes (Dec 3).
    const hash = (str: string) => { let h = 0; for (const ch of str) h = (h * 31 + ch.charCodeAt(0)) | 0; return Math.abs(h) }
    const scattered = nudges.filter((n) => n.days > 7)
    const rows: FeedRow[] = feed.map((i) => ({ t: 'item' as const, i }))
    scattered.forEach((n, k) => {
      const pos = rows.length ? hash(String(n.id ?? k)) % (rows.length + 1) : 0
      rows.splice(pos, 0, { t: 'bday', n, k: nudges.indexOf(n) })
    })
    return rows
  }, [feed, nudges])

  // Week-of birthdays live in their own UPCOMING BDAYS section above the
  // feed, arriving 7 days out and holding the spot until the day (Dec 3)
  const upcoming = useMemo(() => nudges.filter((n) => n.days <= 7), [nudges])

  // One birthday card, used by both the Upcoming Bdays section and the
  // scattered feed appearances (Dec 3)
  function renderBdayCard(n: (typeof nudges)[number], k: number) {
    return (
            <div
              key={`bday-${n.id ?? `${n.connectionName}-${n.month}-${n.day}`}`}
              role="button" tabIndex={0}
              onClick={() => navigate(`/send?toName=${encodeURIComponent(n.connectionName.split(' ')[0])}`)}
              onKeyDown={(e) => { if (e.key === 'Enter') navigate(`/send?toName=${encodeURIComponent(n.connectionName.split(' ')[0])}`) }}
              style={{ cursor: 'pointer', padding: '22px 20px', background: 'var(--white)', borderRadius: '14px', boxShadow: FLOAT_SHADOW, marginBottom: '18px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                {/* back at full size (Emerald, Dec 3: "go back to how you had
                    it"); the four cakes rotate, flavor one keeps her candles */}
                {!/birth/i.test(n.label)
                  ? <img src="/tn/calendar.png" alt="" style={{ width: '88px', height: '88px', objectFit: 'contain', flex: 'none' }} />
                  : k % 4 === 0
                    ? <TwinklingCake size={104} />
                    : <img src={`/tn/cake-${(k % 4) + 1}.png`} alt="" style={{ width: '96px', height: '96px', objectFit: 'contain', flex: 'none' }} />}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '21px', lineHeight: 1.15, color: 'var(--ink)' }}>
                    {n.connectionName}'s {n.label.toLowerCase()}
                  </div>
                  <div style={{ fontFamily: 'var(--font-body)', fontSize: '14px', marginTop: '6px', color: 'var(--ink-mid)' }}>
                    {MONTHS[n.month - 1]} {n.day}
                  </div>
                </div>
                {/* the when-chip stays on the far right (her earlier note) */}
                <span style={{ display: 'inline-flex', flex: 'none', filter: 'drop-shadow(0 1px 1px rgba(17,17,17,.2))' }}>
                  <span className="tn-scrap" style={{ backgroundColor: '#EEFC4E', fontFamily: 'var(--font-body)', fontWeight: 700, fontSize: '13px', letterSpacing: '.08em', textTransform: 'uppercase' }}>
                    {n.days === 0 ? 'Today' : `In ${n.days} day${n.days === 1 ? '' : 's'}`}
                  </span>
                </span>
              </div>
            </div>
    )
  }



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

        {/* The Hi sheet (B/W era, home.html): the white torn paper sheet,
            full bleed, the name on a neon yellow scrap, and the status row
            stitched in under a dashed line. zIndex: the filter makes this a
            stacking context, so without it the status emoji picker would
            hide under the polaroids below (the search dropdown at 40 in the
            root context still floats above everything). */}
        <div style={{ position: 'relative', zIndex: 30, margin: '22px -28px 0', filter: 'drop-shadow(0 6px 12px rgba(17,17,17,.10))' }}>
          <div className="tn-sheet tn-a" style={{ position: 'relative', padding: '26px 40px 26px' }}>
            <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '30px', lineHeight: 1.2, letterSpacing: '-0.01em', color: 'var(--ink)' }}>
              Hi, <span className="tn-scrap" style={{ backgroundColor: '#EEFC4E' }}>{firstName}</span>.
            </h1>
            <div ref={statusBoxRef} style={{ marginTop: '12px' }}>
              <StatusBox onPosted={(s) => setMyStatus(s)} />
            </div>
          </div>
        </div>

        {/* The offer carousel lives on Home forever (Emerald, Oct 18) —
            individual cards retire themselves once their thing is done. */}
        <OfferCarousel hasSentCard={!!user?.notesUsed} hasHandwriting={hasHandwriting} />
        <SetupChecklist tasks={setupTasks} />

        {/* Birthday cards render inside the From-your-QTs feed now (Dec 3) */}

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

        {/* Upcoming Bdays — anyone within a week, big cake cards (Dec 3) */}
        {upcoming.length > 0 && (
          <>
            <h2 style={{ margin: '34px 0 12px', fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '20px', color: 'var(--ink)' }}>Upcoming Bdays</h2>
            {upcoming.map((n) => renderBdayCard(n, nudges.indexOf(n)))}
          </>
        )}

        {/* From your QTs */}
        {/* more breathing room between sections (December 1) */}
        <h2 style={{ margin: '34px 0 12px', fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '20px', color: 'var(--ink)' }}>From your QTs</h2>

        {feedRows.length === 0 && (
          /* The quiet box (Dec 2 evening): plain white paper floating on the
             soft shadow, the animated mailbox playing in a 70px slot — the
             letter flies in from the FAR LEFT edge of the screen, so the big
             230x140 frame hangs out of its slot (overflow stays visible, and
             no CSS drop-shadow on this floating img: iOS paints a white box)
             — and SYNC CONTACTS on the black button (home.html). */
          <div style={{ position: 'relative', padding: '20px 20px 22px', background: 'var(--card)', borderRadius: '14px', boxShadow: 'var(--float-shadow)' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '10px' }}>
              <span style={{ position: 'relative', display: 'block', width: '70px', height: '70px', flex: 'none' }}>
                <img src="/tn/mailbox-letter-home-animated.png" alt="" style={{ position: 'absolute', right: 0, bottom: 0, width: '230px', height: '140px', maxWidth: 'none', pointerEvents: 'none', zIndex: 2 }} />
              </span>
              <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: '14px', lineHeight: 1.5, maxWidth: '280px', color: 'var(--ink)' }}>
                It’s quiet in here. Add friends to see birthdays, news and sends.
              </p>
              <button onClick={() => navigate('/connections?sync=1')} style={{
                alignSelf: 'center', display: 'flex', border: 0, background: 'none', padding: 0,
                cursor: 'pointer', filter: 'drop-shadow(0 2px 2px rgba(17,17,17,.25))',
              }}>
                <span className="tn-pill" style={BLACK_PILL}>SYNC CONTACTS</span>
              </button>
            </div>
          </div>
        )}

        {/* Every card here names a person, so the whole feed is marked and
            taps inside report what was tapped, not who (Emerald, Nov 18).
            Birthdays are mixed in; boxes wear slightly rounded corners and
            every status leads with its 3D emoji on the far left (Dec 3). */}
        {feedRows.map((row) => (
          row.t === 'bday' ? (
            renderBdayCard(row.n, row.k)
          ) : ((item) => (
          item.kind === 'status' ? (
            /* One calm card per status: the person's 3D emoji BIG on the far
               left, who/when and the status beside it, the wax heart right. */
            <div data-crumb-private="your feed" key={`${item.kind}-${item.id}`}
              role="button" tabIndex={0}
              onClick={() => navigate(`/send?toName=${encodeURIComponent(item.user?.displayName.split(' ')[0] ?? '')}`)}
              onKeyDown={(e) => { if (e.key === 'Enter') navigate(`/send?toName=${encodeURIComponent(item.user?.displayName.split(' ')[0] ?? '')}`) }}
              style={{
                cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '14px',
                background: 'var(--card)', borderRadius: '14px', boxShadow: FLOAT_SHADOW,
                padding: '16px 18px', marginBottom: '18px',
              }}>
              <QEmoji name={item.emoji || 'thought-bubble'} size={44} style={{ height: 'auto', flex: 'none' }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: '12px', fontFamily: 'var(--font-body)', color: 'var(--ink-mid)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span>{item.user?.displayName} · {whenPosted(item.createdAt)}</span>
                  {+new Date(item.createdAt) > lastSeen && (
                    <span style={{ width: '9px', height: '9px', borderRadius: '5px', background: 'var(--highlight)', border: '1.5px solid var(--outline)' }} />
                  )}
                </div>
                <div style={{ fontFamily: 'var(--font-body)', fontSize: '17px', lineHeight: '22px', color: 'var(--ink)', margin: '6px 0 0' }}>
                  {item.text}
                </div>
              </div>

            </div>
          ) : (
            <div data-crumb-private="your feed" key={`${item.kind}-${item.id}`} style={{
              display: 'flex', alignItems: 'center', gap: '14px',
              background: 'var(--card)', borderRadius: '14px', boxShadow: FLOAT_SHADOW,
              padding: '16px 18px', marginBottom: '18px',
            }}>
              <img src="/tn/postcard-pearl.png" alt="" style={{ width: '58px', height: 'auto', flex: 'none' }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: '12px', fontFamily: 'var(--font-body)', color: 'var(--ink-mid)', display: 'flex', alignItems: 'center', gap: '6px' }}>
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
          ))(row.i)
        ))}

        {/* The end of the feed: a sign-off right on the cardstock, no box
            (Emerald, Dec 3). The wax heart sends a card to yourself. */}
        {feedRows.length > 0 && (
          <div style={{ padding: '26px 0 10px', textAlign: 'center' }}>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '22px', color: 'var(--ink)' }}>
              The End
            </div>
            <button
              onClick={() => navigate(`/send?toName=${encodeURIComponent(user?.displayName?.split(' ')[0] ?? '')}`)}
              style={{
                marginTop: '10px', border: 'none', background: 'none', cursor: 'pointer', padding: 0,
                display: 'inline-flex', alignItems: 'center', gap: '8px',
                fontFamily: 'var(--font-body)', fontSize: '15px', color: 'var(--ink)',
              }}
            >
              Send Yourself Some Love
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                <img src="/brand/wax_heart.png" alt="" style={{ width: '30px', height: 'auto' }} />
                <svg aria-hidden width="18" height="22" viewBox="0 0 16 20" fill="none" stroke="#111111" strokeWidth="1.8" strokeLinecap="round">
                  <path d="M1 4c2.4-1.6 4-1.6 6.4 0s4 1.6 6.4 0M1 10c2.4-1.6 4-1.6 6.4 0s4 1.6 6.4 0M1 16c2.4-1.6 4-1.6 6.4 0s4 1.6 6.4 0" />
                </svg>
              </span>
            </button>
          </div>
        )}
      </div>

      {showQR && user?.username && <QRCodeSheet username={user.username} onClose={() => setShowQR(false)} />}

      <TabBar />
    </div>
  )
}
