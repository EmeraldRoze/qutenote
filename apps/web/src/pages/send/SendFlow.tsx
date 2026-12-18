import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../../lib/api'
import PinchZoom from '../../components/PinchZoom'
import { PROMPTS, OCCASIONS } from '../../lib/prompts'
import { ARTISTS, CARD_LOOKUP } from '../../lib/cards'
import { uploadPhoto } from '../../lib/uploadPhoto'
import PaintPhotoPage from './PaintPhotoPage'
import { HANDWRITING_PEN, PENS, penStyle, DEFAULT_PEN } from '../../lib/pens'
import { useHandwritingFontFace } from '../../lib/handwriting/useHandwritingFontFace'
import { fetchHandwritingProgress } from '../../lib/handwriting/api'
import { varyHandwrittenText, renderAltCounts } from '../../lib/handwriting/variants'
import { useAuth } from '../../context/AuthContext'
import TabBar from '../../components/TabBar'
import StepRecipient from './StepRecipient'
import LocalMap from './LocalMap'
import ArtistCardSheet from '../../components/ArtistCardSheet'
import { askForAddressByText } from '../../lib/inviteText'
import { listDrafts, saveDraft, deleteDraft, getDraft, type CardDraft } from '../../lib/drafts'
import VoiceNoteSheet, { formatSeconds } from '../../components/VoiceNoteSheet'
import { useDictation, dictationSupported } from '../../lib/dictation'
import SongSheet from '../../components/SongSheet'
import CashSheet from '../../components/CashSheet'
import TalkBubble from '../../components/TalkBubble'
import FlowerText from '../../components/FlowerText'
import { trackFunnel, trackFeature, trackError } from '../../lib/analytics'
import { encodeSecret } from '../../lib/secret'
import { feelSnap, feelSuccess } from '../../lib/touchFeel'
import { RING, ring } from '../../lib/ring'
import CardArt from '../../components/CardArt'
import CardBackPreview from '../../components/CardBackPreview'

// The four-step send flow, repainted to the BLACK AND WHITE era (her
// QuteNote-BlackAndWhite package, December 2 — evening update): warm
// cardstock screens, ink #111111 everywhere, white torn sheets, baby blue
// tape, neon yellow only as the pop. The artists grid is full bleed like
// an Instagram profile (no like counts). Tonight's round: the black and
// white image buttons (main action black, second choice white, UPLOAD
// PHOTO on the space bar), the sent screen's black postmark with the
// animated wax heart (it replaces the FOREVER stamp), and I NEED WORDS
// reorganized under four tabs (Occasion, Feeling, Relationship, Random).
// The flow itself is untouched: pick a card → who's it for → write your
// note → preview and mail. When the recipient is already known (?toName=
// deep link), step 2 is skipped and the flow counts as 3 steps.

export interface NoteData {
  recipientId: string
  recipientName: string
  occasionType: string
  cardDesignType: 'ARTIST' | 'USER_UPLOAD' | 'ARCHIVE'
  cardDesignId?: string
  cardImageUrl?: string
  // "From the Archives" (Dec 5). Only the id is sent; the other three are
  // carried along so the preview can show the print and its credit without
  // another round trip.
  archivalPrintId?: string
  archiveImageUrl?: string
  archiveTitle?: string
  archiveCredit?: string
  noteText: string
  toneUsed: string
  fontChoice: string
  // A recorded voice note, held in memory until MAIL IT uploads it
  voiceDataUrl?: string
  voiceDuration?: number
  // Dec 17: a Spotify song (same QR as the voice note) and cash (not live yet)
  songUrl?: string
  songTitle?: string
  songArt?: string
  cashAmount?: number
}

/* ── Torn-paper building blocks (shared with StepRecipient) ─────────
   Colors and shadows come verbatim from the package's screens. */

export const TAPE_YELLOW = 'rgba(238,252,78,.93)'
export const TAPE_CREAM = 'rgba(255,255,255,.95)'
export const TAPE_BLUE = 'rgba(186,218,255,.95)'
export const LABEL_SHADOW = 'drop-shadow(0 1px 1px rgba(17,17,17,.25))'
export const TAPE_SHADOW = 'drop-shadow(0 2px 2px rgba(17,17,17,.28)) drop-shadow(0 6px 8px rgba(17,17,17,.14))'
export const SHEET_SHADOW = 'drop-shadow(0 6px 12px rgba(17,17,17,.10))'
export const SLATE_SHADOW = '5px 5px 0 #111111'
export const DASHED = '1.5px dashed var(--outline)'
// Dec 13: every divider/underline is the ruled-paper line (her rule)
export const RULE = '1px solid #CFCFCF'

// A highlighted word sitting on a neon yellow scrap of paper.
export function Scrap({ children }: { children: React.ReactNode }) {
  return <span className="tn-scrap" style={{ backgroundColor: 'var(--btn)' }}>{children}</span>
}

// A strip of washi tape used as a label (not a button).
export function Tape({ children, bg = TAPE_BLUE, h = 26, fs = 11, pad = 14, style }: {
  children: React.ReactNode
  bg?: string
  h?: number
  fs?: number
  pad?: number
  style?: React.CSSProperties
}) {
  return (
    <span style={{ display: 'inline-flex', filter: LABEL_SHADOW, ...style }}>
      <span className="tn-tape" style={{ height: `${h}px`, padding: `0 ${pad}px`, backgroundColor: bg, fontSize: `${fs}px`, fontFamily: 'var(--font-body)' }}>
        {children}
      </span>
    </span>
  )
}

// A strip of washi tape that IS a button (semantic <button> underneath).
export function TapeButton({ children, bg = TAPE_BLUE, h = 56, fs = 13, pad = 18, grow, disabled, style, tapeStyle, ...rest }:
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    bg?: string; h?: number; fs?: number; pad?: number; grow?: boolean; tapeStyle?: React.CSSProperties
  }) {
  return (
    <button disabled={disabled} {...rest} style={{
      border: 0, padding: 0, background: 'transparent', display: 'flex',
      cursor: disabled ? 'not-allowed' : 'pointer', fontFamily: 'var(--font-body)',
      filter: TAPE_SHADOW, opacity: disabled ? 0.45 : 1,
      ...(grow ? { flex: 1, minWidth: 0 } : {}), ...style,
    }}>
      <span className="tn-tape" style={{
        height: `${h}px`, padding: `0 ${pad}px`, backgroundColor: bg, fontSize: `${fs}px`,
        ...(grow ? { flex: 1 } : {}), ...tapeStyle,
      }}>
        {children}
      </span>
    </button>
  )
}

/* ── The chrome pills (Dec 1) ────────────────────────────────────────
   Every button in the flow is now one of her five pill finishes: a PNG
   strip stretched through a horizontal 9-slice, so the rounded chrome
   ends stay crisp while the middle grows with the text. The slice
   numbers come verbatim from the package's screens; every strip is
   164px tall, so the on-screen border widths scale from the slices
   (checked against every pill in the package — they all land on the
   package's exact pixel values). */

export const PILL_SHADOW = 'drop-shadow(0 2px 2px rgba(17,17,17,.28)) drop-shadow(0 6px 8px rgba(17,17,17,.14))'

export type PillChrome = 'neon' | 'glassBlue' | 'glassLilac' | 'iridBlue' | 'iridLilac'

const PILL_ART: Record<PillChrome, { img: string; r: number; l: number }> = {
  neon: { img: '/tn/button-neon-yellow.png', r: 70, l: 88 },
  glassBlue: { img: '/tn/button-glass-blue.png', r: 82, l: 83 },
  glassLilac: { img: '/tn/button-glass-lilac.png', r: 69, l: 84 },
  iridBlue: { img: '/tn/button-iridescent-blue.png', r: 74, l: 96 },
  iridLilac: { img: '/tn/button-iridescent-lilac.png', r: 69, l: 74 },
}

const PILL_STRIP_H = 164 // every button-*.png is 164px tall

export function pillSkin(chrome: PillChrome, h: number): React.CSSProperties {
  const { img, r, l } = PILL_ART[chrome]
  const R = Math.round((r * h) / PILL_STRIP_H)
  const L = Math.round((l * h) / PILL_STRIP_H)
  return {
    height: `${h}px`, flexShrink: 0,
    borderStyle: 'solid', borderColor: 'transparent', borderWidth: `0 ${R}px 0 ${L}px`,
    borderImage: `url(${img}) 0 ${r} 0 ${l} fill / 0 ${R}px 0 ${L}px stretch`,
  }
}

// A chrome pill that IS a button. Only ever as wide as its text.
export function PillButton({ chrome = 'neon', h = 56, fs = 13, pad = '0 10px', gap, disabled, children, style, pillStyle, ...rest }:
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    chrome?: PillChrome; h?: number; fs?: number; pad?: string; gap?: number; pillStyle?: React.CSSProperties
  }) {
  return (
    <button disabled={disabled} {...rest} style={{
      border: 0, padding: 0, background: 'transparent', display: 'flex', minHeight: '44px',
      cursor: disabled ? 'not-allowed' : 'pointer', fontFamily: 'var(--font-body)',
      filter: PILL_SHADOW, opacity: disabled ? 0.45 : 1, ...style,
    }}>
      <span className="tn-pill" style={{
        ...pillSkin(chrome, h), padding: pad, fontSize: `${fs}px`,
        fontFamily: 'var(--font-body)', textTransform: 'uppercase', letterSpacing: '.12em',
        ...(gap ? { gap: `${gap}px` } : {}), ...pillStyle,
      }}>
        {children}
      </span>
    </button>
  )
}

/* ── The black and white image buttons (Dec 2, evening) ──────────────
   The main action is the black button, the second choice is the white
   one; when two sit side by side one is black and one is white. UPLOAD
   PHOTO (and a few quiet actions) ride the space bar. Each is a PNG
   stretched through a horizontal 9-slice so it stays text-width. The
   slice values are verbatim from the package's screens: button-black
   slices at 160, button-white at 130, button-space-bar at 76; on screen
   the black/white border is always half the button height (28px at 56,
   26px at 52, 29px at 58) and the space bar wears 19px at 52. */

export type InkChrome = 'black' | 'white' | 'spacebar'

const INK_ART: Record<InkChrome, { img: string; slice: number; color: string; textShadow: string }> = {
  black: { img: '/tn/button-black.png', slice: 160, color: '#F5F0E3', textShadow: '0 1px 1px rgba(0,0,0,.7)' },
  white: { img: '/tn/button-white.png', slice: 130, color: '#111111', textShadow: '0 1px 0 rgba(255,255,255,.6)' },
  spacebar: { img: '/tn/button-space-bar.png', slice: 76, color: '#111111', textShadow: '0 1px 0 rgba(255,255,255,.6)' },
}

export function inkSkin(chrome: InkChrome, h: number, bw?: number): React.CSSProperties {
  const { img, slice, color, textShadow } = INK_ART[chrome]
  const B = bw ?? Math.round(h / 2)
  return {
    height: `${h}px`, flexShrink: 0, color, textShadow,
    borderStyle: 'solid', borderColor: 'transparent', borderWidth: `0 ${B}px`,
    borderImage: `url(${img}) 0 ${slice} fill / 0 ${B}px stretch`,
  }
}

// A black/white image button. Only ever as wide as its text.
export function InkButton({ chrome = 'black', h = 56, bw, fs = 13, pad = '0 6px', gap, disabled, children, style, pillStyle, ...rest }:
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    chrome?: InkChrome; h?: number; bw?: number; fs?: number; pad?: string; gap?: number; pillStyle?: React.CSSProperties
  }) {
  return (
    <button disabled={disabled} {...rest} style={{
      border: 0, padding: 0, background: 'transparent', display: 'flex', minHeight: '44px',
      cursor: disabled ? 'not-allowed' : 'pointer', fontFamily: 'var(--font-body)',
      filter: PILL_SHADOW, opacity: disabled ? 0.45 : 1, ...style,
    }}>
      <span className="tn-pill" style={{
        ...inkSkin(chrome, h, bw), padding: pad, fontSize: `${fs}px`,
        fontFamily: 'var(--font-body)', textTransform: 'uppercase', letterSpacing: '.12em',
        ...(gap ? { gap: `${gap}px` } : {}), ...pillStyle,
      }}>
        {children}
      </span>
    </button>
  )
}

// THE GOLD RING BUTTON (December 8 package): every button in the MIDDLE of a
// screen. The ring itself is CSS (.qn-wrap .qn-gold) because it is an animated
// conic gradient, so the button only carries its size. No drop shadow: the
// package draws the ring flat on the paper.
export function RingButton({ h = 52, fs = 13, pad = 28, gap, disabled, children, style, pillStyle, ...rest }:
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    h?: number; fs?: number; pad?: number; gap?: number; pillStyle?: React.CSSProperties
  }) {
  return (
    <button disabled={disabled} {...rest} style={{
      border: 0, padding: 0, background: 'transparent', display: 'flex', minHeight: '44px',
      cursor: disabled ? 'not-allowed' : 'pointer', fontFamily: 'var(--font-body)',
      opacity: disabled ? 0.45 : 1, ...style,
    }}>
      <span className={`tn-pill ${RING}`} style={{
        ...ring(h, fs, pad), ...(gap ? { gap: `${gap}px` } : {}), ...pillStyle,
      }}>
        {children}
      </span>
    </button>
  )
}

// A PICK-ONE CHOICE (December 8 package): gold ring outline, and the picked
// one fills neon yellow. On Preview the ring also flashes green for about a
// second when tapped — that is the `flash` prop, which adds .qn-pick.
export function ChoicePill({ selected, flash, children, style, ...rest }:
  React.ButtonHTMLAttributes<HTMLButtonElement> & { selected?: boolean; flash?: boolean }) {
  // The flash is a one-second animation, so it has to be re-triggered on every
  // tap: the class comes off for a frame and goes back on.
  const [lit, setLit] = useState(false)
  return (
    <button {...rest}
      onPointerDown={() => { if (flash) { setLit(false); requestAnimationFrame(() => setLit(true)) } }}
      onAnimationEnd={() => setLit(false)}
      style={{
        border: 0, background: 'transparent', padding: 0, display: 'flex', cursor: 'pointer',
        fontFamily: 'var(--font-body)', ...style,
      }}>
      <span className={`${RING}${flash ? ' qn-pick' : ''}${lit ? ' qn-flash' : ''}`} style={{
        ...ring(44, 12, 22), letterSpacing: '.14em',
        background: selected ? '#EEFC4E' : 'transparent',
      }}>{children}</span>
    </button>
  )
}

// The dotted outline pill (white, dashed rose): Send now / Schedule it.
export function DottedPill({ selected, children, style, ...rest }:
  React.ButtonHTMLAttributes<HTMLButtonElement> & { selected?: boolean }) {
  return (
    <button {...rest} style={{
      border: 0, background: 'transparent', padding: 0, display: 'flex', cursor: 'pointer',
      fontFamily: 'var(--font-body)', filter: 'drop-shadow(0 2px 2px rgba(17,17,17,.25))', ...style,
    }}>
      <span style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center', height: '44px',
        padding: '0 20px', boxSizing: 'border-box', border: DASHED, borderRadius: '999px',
        backgroundColor: selected ? 'rgba(238,252,78,.85)' : 'var(--card)',
        color: 'var(--ink)', fontSize: '12px', fontWeight: 700, letterSpacing: '.14em',
        textTransform: 'uppercase', whiteSpace: 'nowrap',
      }}>{children}</span>
    </button>
  )
}

// The small yellow glass back caret — no circle around it (Dec 1).
export function BackCaret({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} aria-label="Back" style={{
      width: '44px', height: '44px', marginLeft: '-10px', border: 'none', background: 'transparent',
      cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
      color: 'var(--ink)', padding: 0,
    }}>
      <img src="/tn/back-caret.png" alt="" style={{ width: '16px', height: '23px', display: 'block', filter: 'drop-shadow(0 1px 2px rgba(17,17,17,.3))' }} />
    </button>
  )
}

// A torn-edge label button (the "Get her now" style): the occasion chips.
export function TornChip({ children, selected, h = 38, fs = 12, pad = 16, ls = '.16em', style, ...rest }:
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    selected?: boolean; h?: number; fs?: number; pad?: number; ls?: string
  }) {
  return (
    <button {...rest} style={{
      border: 0, padding: 0, background: 'transparent', cursor: 'pointer', fontFamily: 'var(--font-body)',
      display: 'flex', flex: 'none', filter: 'drop-shadow(0 2px 2px rgba(17,17,17,.25))', ...style,
    }}>
      <span className="tn-a" style={{
        display: 'flex', alignItems: 'center', height: `${h}px`, padding: `0 ${pad}px`,
        backgroundColor: selected ? 'var(--btn)' : 'var(--card)',
        backgroundImage: `repeating-linear-gradient(90deg, rgba(255,255,255,.14) 0 2px, transparent 2px 6px), url(${selected ? '/tn/paper-texture-gray.png' : '/tn/paper-texture-white.jpg'})`,
        backgroundBlendMode: 'normal, multiply',
        color: 'var(--ink)', fontSize: `${fs}px`, fontWeight: 700, letterSpacing: ls,
        textTransform: 'uppercase', whiteSpace: 'nowrap',
      }}>{children}</span>
    </button>
  )
}

// One real sheet of torn cream paper (Dec 1): the tn-sheet 9-slice carries
// its own deckled edges and bleeds past its box on its own, so there is no
// white underlay any more. Max one per screen. fullBleed runs it off both
// sides so only the torn top and bottom show.
export function TornSheet({ tear = 'a', ruled, fullBleed, pad = '20px 20px 22px', style, innerStyle, children }: {
  tear?: 'a' | 'b' | 'c'
  ruled?: boolean
  fullBleed?: boolean
  pad?: string
  style?: React.CSSProperties
  innerStyle?: React.CSSProperties
  children: React.ReactNode
}) {
  return (
    <div style={{ position: 'relative', filter: SHEET_SHADOW, ...(fullBleed ? { margin: '0 -28px' } : {}), ...style }}>
      <div className={`${ruled ? 'tn-ruled' : 'tn-sheet'} tn-${tear}`} style={{ position: 'relative', padding: pad, ...innerStyle }}>
        {children}
      </div>
    </div>
  )
}

export const H1: React.CSSProperties = {
  margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '28px',
  lineHeight: 1.2, letterSpacing: '-0.01em', color: 'var(--ink)',
}

const KNOWN_PENS = [HANDWRITING_PEN.value, ...PENS.map((p) => p.value)]

/* ── Small shared pieces ────────────────────────────────────────── */

// The flow header: the yellow glass caret on the left (no circle), a
// baby blue tape step label dead center (the B/W package's STEP X OF Y
// strip — all tape is baby blue now).
function FlowHeader({ onBack, label }: { onBack: () => void; label: string }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '44px 1fr 44px', alignItems: 'center', gap: '12px', padding: '18px 0 0' }}>
      <BackCaret onClick={onBack} />
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <Tape bg={TAPE_BLUE} h={26} fs={11}>{label}</Tape>
      </div>
      <span />
    </div>
  )
}


/* ── The flow ───────────────────────────────────────────────────── */

export default function SendFlow() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [params] = useSearchParams()
  // WRITE ON IT from the home artist sheet arrives with ?card= already
  // picked, so the card screen ("Send a little somethin'") is skipped and it
  // opens straight on Who's it for (Emerald, Dec 18: "it should go directly
  // to the who is it for"). Then the normal order: recipient, write, review.
  const [cardPicked] = useState(() => {
    const card = new URLSearchParams(window.location.search).get('card')
    return !!(card && CARD_LOOKUP[card])
  })
  const [step, setStep] = useState<'card' | 'recipient' | 'write' | 'review' | 'sent'>(() => (cardPicked ? 'recipient' : 'card'))
  // ?card=<id>: a card tapped in Home's artist row arrives already picked (Dec 11)
  const [note, setNote] = useState<Partial<NoteData>>(() => {
    const card = new URLSearchParams(window.location.search).get('card')
    const known = card && CARD_LOOKUP[card] ? card : undefined
    return { occasionType: 'JUST_BECAUSE', fontChoice: DEFAULT_PEN, toneUsed: 'HEARTFELT', ...(known ? { cardDesignType: 'ARTIST' as const, cardDesignId: known } : {}) }
  })
  const [sentNoteId, setSentNoteId] = useState<string | null>(null)
  const [skipRecipient, setSkipRecipient] = useState(false)

  const toName = params.get('toName') ?? undefined
  const toId = params.get('toId') ?? undefined
  // Dec 18: friend groups. ?group=<id> is SEND TO ALL from Profile.
  const groupParam = params.get('group')
  const [groups, setGroups] = useState<{ id: string; name: string; memberIds: string[] }[]>([])
  useEffect(() => { api.get('/groups').then((r) => setGroups(r.data?.data ?? [])).catch(() => {}) }, [])
  const startGroup = groupParam ? groups.find((g) => g.id === groupParam) : undefined
  const editId = params.get('edit') ?? undefined
  const draftParam = params.get('draft') ?? undefined
  const [draftId, setDraftId] = useState<string | undefined>(undefined)
  const [drafts, setDrafts] = useState(() => listDrafts())

  function update(data: Partial<NoteData>) {
    setNote((prev) => ({ ...prev, ...data }))
    if (data.fontChoice === 'SECRET') trackFeature('secret-pen')
    if (data.fontChoice === 'FLOWER') trackFeature('flower-pen')
  }

  // the send funnel, step by step (Emerald's analytics)
  useEffect(() => { trackFunnel('send', step) }, [step])

  // Editing a scheduled card (from Settings → Scheduled cards): load it,
  // jump straight to the write step; SAVE CHANGES patches text + pen.
  useEffect(() => {
    if (!editId) return
    api.get(`/notes/one/${editId}`).then((res) => {
      const n = res.data.data
      setNote({
        recipientId: n.recipientId,
        recipientName: n.recipient?.displayName ?? '',
        occasionType: n.occasionType,
        noteText: n.noteText,
        toneUsed: n.toneUsed ?? 'HEARTFELT',
        fontChoice: n.fontChoice,
        cardDesignType: n.cardDesignType,
        cardDesignId: n.cardDesignId ?? undefined,
        cardImageUrl: n.cardImageUrl ?? undefined,
        archivalPrintId: n.archivalPrintId ?? undefined,
        archiveImageUrl: n.cardImageUrl ?? undefined,
      })
      setSentNoteId(n.id)
      setSkipRecipient(true)
      setStep('write')
    }).catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Picking a saved draft back up: restore the whole card and jump to write.
  useEffect(() => {
    if (!draftParam) return
    const d = getDraft(draftParam)
    if (!d) return
    setNote(d.note as Partial<NoteData>)
    setDraftId(d.id)
    setStep('write')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Replying to a scanned card: the sender's id comes straight from the card,
  // so they land on pick-a-card with their friend already filled in.
  useEffect(() => {
    if (!toId) return
    setSkipRecipient(true)
    update({ recipientId: toId, recipientName: toName ?? '' })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Deep link from a birthday or a profile: the recipient is already known,
  // so resolve them from the QT list, skip step 2, and count 3 steps.
  useEffect(() => {
    if (!toName || toId) return
    api.get('/connections').then((res) => {
      const list: { id: string; displayName: string }[] = res.data.data ?? []
      const q = toName.toLowerCase()
      const match = list.find((c) => c.displayName.toLowerCase() === q)
        ?? list.find((c) => c.displayName.split(' ')[0].toLowerCase() === q)
        ?? list.find((c) => c.displayName.toLowerCase().startsWith(q))
      if (match) {
        setSkipRecipient(true)
        update({ recipientId: match.id, recipientName: match.displayName })
      }
    }).catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const ORDER: string[] = skipRecipient ? ['card', 'write', 'review'] : ['card', 'recipient', 'write', 'review']
  const STEP_COUNT = ORDER.length
  const stepIndex = ORDER.indexOf(step === 'sent' ? 'review' : step) + 1
  const stepLabel = `STEP ${stepIndex} OF ${STEP_COUNT}`

  function backFrom(current: typeof step) {
    if (current === 'recipient') setStep('card')
    else if (current === 'write') setStep(skipRecipient ? 'card' : 'recipient')
    else if (current === 'review') setStep('write')
  }

  const content: React.CSSProperties = { maxWidth: '480px', margin: '0 auto', padding: '0 20px' }

  // The chosen design, for the sent screen's little recap
  const sentDesign = note.cardDesignId ? CARD_LOOKUP[note.cardDesignId] : undefined
  const sentArt = note.cardImageUrl ?? sentDesign?.art

  return (
    <div style={{ minHeight: '100vh', paddingBottom: step === 'card' ? '140px' : '40px' }}>

      {/* ── STEP 1: PICK A CARD (the Send tab) ───────────────────── */}
      {step === 'card' && (
        <>
          <div style={content}>
            {/* Arrived from somewhere (a status tap, a birthday card)? The
                caret takes you back there (Emerald, Dec 3). On a cold open
                of the Send tab there's no history, so no caret. */}
            {((window.history.state as { idx?: number } | null)?.idx ?? 0) > 0 && (
              <div style={{ paddingTop: '14px', marginBottom: '-18px' }}>
                <BackCaret onClick={() => navigate(-1)} />
              </div>
            )}
            <div style={{ padding: '32px 0 0' }}>
              {/* Her older ruling keeps this title; the package says "Send a
                  card" but copy precedent wins (flagged in the handoff). */}
              <h1 style={H1}>Send a little <Scrap>somethin'</Scrap></h1>
            </div>

            {drafts.length > 0 && (
              <div style={{ marginTop: '32px', background: 'var(--card)', border: DASHED, borderRadius: '14px', padding: '0 14px' }}>
                {drafts.map((d: CardDraft, i: number) => (
                  <div key={d.id} style={{ display: 'flex', alignItems: 'center', gap: '12px', minHeight: '56px', padding: '8px 0', borderBottom: i < drafts.length - 1 ? RULE : 'none' }}>
                    <img src="/tn/pen-1.png" alt="" style={{ width: '28px', height: '28px', objectFit: 'contain', flex: 'none' }} />
                    <button onClick={() => { setNote(d.note as Partial<NoteData>); setDraftId(d.id); setStep('write') }} style={{
                      flex: 1, minWidth: 0, textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer', padding: 0,
                      fontFamily: 'var(--font-body)', textTransform: 'none', letterSpacing: 0,
                    }}>
                      <span style={{ display: 'block', fontSize: '14px', fontWeight: 700, color: 'var(--ink)' }}>
                        Draft{(d.note as Partial<NoteData>).recipientName ? ` for ${(d.note as Partial<NoteData>).recipientName}` : ''}
                      </span>
                      <span style={{ display: 'block', fontSize: '13px', color: 'var(--ink-mid)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {((d.note as Partial<NoteData>).noteText ?? 'No words yet').slice(0, 60)}
                      </span>
                    </button>
                    <button aria-label="Delete draft" onClick={() => { deleteDraft(d.id); setDrafts(listDrafts()) }} style={{
                      background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-muted)', fontSize: '16px', padding: '4px',
                    }}>✕</button>
                  </div>
                ))}
              </div>
            )}
            <CardPicker
              note={note} update={update}
              onWrite={() => setStep(note.recipientId ? 'write' : 'recipient')}
            />
          </div>
          <TabBar />
        </>
      )}

      {/* ── STEP 2: WHO'S IT FOR ─────────────────────────────────── */}
      {step === 'recipient' && (
        <div style={content}>
          <FlowHeader onBack={() => backFrom('recipient')} label={stepLabel} />
          {/* Dec 18: no friends emoji by the heading (Emerald) */}
          <div style={{ marginTop: '20px' }}>
            <h1 style={H1}>Who's it <Scrap>for</Scrap>?</h1>
          </div>
          <StepRecipient
            key={startGroup ? `g-${startGroup.id}` : 'r'}
            note={note}
            groups={groups}
            initialPicked={startGroup?.memberIds}
            initialQuery={toName}
            onChangeCard={() => setStep('card')}
            onNext={(data) => { update(data); setStep('write') }}
          />
        </div>
      )}

      {/* ── STEP 3: WRITE YOUR NOTE ──────────────────────────────── */}
      {step === 'write' && (
        <div style={content}>
          <FlowHeader onBack={() => backFrom('write')} label={stepLabel} />
          {/* TO: is plain bold ink now (Dec 2 evening) — no tape, no heart */}
          <div style={{ marginTop: '16px' }}>
            <span style={{
              display: 'inline-flex', fontSize: '12px', fontWeight: 700, letterSpacing: '.12em',
              textTransform: 'uppercase', fontFamily: 'var(--font-body)', color: 'var(--ink)',
            }}>
              TO: {note.recipientName ? note.recipientName.split(' ')[0] : 'pick who next'}
            </span>
          </div>
          <div style={{ height: '26px' }} />
          <WriteStep note={note} update={update} onNext={() => setStep(note.recipientId || skipRecipient ? 'review' : 'recipient')} />
        </div>
      )}

      {/* ── STEP 4: PREVIEW AND MAIL ─────────────────────────────── */}
      {step === 'review' && (
        <div style={content}>
          <FlowHeader onBack={() => backFrom('review')} label={stepLabel} />
          <div style={{ marginTop: '20px' }}>
            <h1 style={H1}>Looking good, <Scrap>QT</Scrap>.</h1>
          </div>
          <ReviewStep
            note={note as NoteData}
            editingNoteId={sentNoteId}
            canEditRecipient={!skipRecipient}
            onSent={(id) => { trackFunnel('send', 'mailed'); if (draftId) deleteDraft(draftId); setSentNoteId(id); setStep('sent') }}
            onEditNote={() => setStep('write')}
            onEditRecipient={() => setStep('recipient')}
            onSaveDraft={() => {
              trackFeature('drafts')
              // Audio is far too big for localStorage, so drafts keep everything but the voice note
              const { voiceDataUrl: _v, voiceDuration: _d, ...draftNote } = note
              const d = saveDraft(draftNote as Record<string, unknown>, draftId)
              setDraftId(d.id)
              setDrafts(listDrafts())
              setStep('card')
              window.scrollTo(0, 0)
            }}
          />
        </div>
      )}

      {/* ── IT'S ON ITS WAY ──────────────────────────────────────── */}
      {step === 'sent' && (
        <div style={content}>
          <div style={{ height: '32px' }} />
          <TornSheet tear="a" fullBleed pad="22px 40px 24px">
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
              {/* The black postmark with the animated wax heart pressing
                  itself on (Dec 2 evening — it replaces the FOREVER stamp).
                  Geometry is digit-for-digit from sent.html; the shadows
                  ride wrapping spans, never the floating imgs. */}
              <div role="img" aria-label="Postmark with the QuteNote wax heart being pressed on" style={{
                position: 'relative', flex: 'none', alignSelf: 'center', width: '235px', height: '143px',
              }}>
                <span style={{ position: 'absolute', left: 0, top: 0, display: 'flex', filter: 'drop-shadow(0 1px 1px rgba(17,17,17,.25))' }}>
                  <img src="/tn/postmark-black-no-heart.png" alt="" style={{ width: '235px', height: '143px', display: 'block' }} />
                </span>
                <span style={{ position: 'absolute', left: '17px', top: '36px', display: 'flex', filter: 'drop-shadow(0 2px 3px rgba(17,17,17,.28))' }}>
                  <img src="/tn/wax-heart-press-animated.png" alt="" style={{ width: '85px', height: 'auto', display: 'block' }} />
                </span>
              </div>
              <h1 style={{ ...H1, marginTop: '10px' }}>It's on its <Scrap>way</Scrap>.</h1>
            </div>
          </TornSheet>
          <div style={{ height: '36px' }} />

          {/* The recap card: what went, to whom, and where it is now. */}
          <div style={{ background: 'var(--card)', padding: '16px 20px 8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div className="tn-photo" style={{ position: 'relative', flex: 'none', width: '64px', boxSizing: 'border-box', padding: '4px', background: 'var(--card)' }}>
                {sentArt ? (
                  <img src={sentArt} alt="" style={{ display: 'block', width: '100%', height: '84px', objectFit: 'cover' }} />
                ) : (
                  <div style={{ width: '100%', height: '84px', background: sentDesign?.bg ?? 'var(--selected-fill)' }} />
                )}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontFamily: 'var(--font-body)', color: 'var(--ink)' }}>
                <span style={{ fontSize: '13px' }}>You sent a card to</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <img src="/tn/heart-4.png" alt="" style={{ width: '28px', height: '28px', objectFit: 'contain', flex: 'none' }} />
                  <span style={{ fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '22px', lineHeight: 1.2 }}>{note.recipientName?.split(' ')[0]}</span>
                </span>
                <span style={{ fontSize: '13px' }}>
                  {sentDesign ? `Art by ${sentDesign.handle ?? sentDesign.artist}` : 'Your photo on the front'}
                </span>
              </div>
            </div>
            <div aria-hidden style={{ marginTop: '16px', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '4px' }}>
              <span style={{ height: '5px', background: 'var(--btn)', outline: '1px solid rgba(17,17,17,.2)' }} />
              <span style={{ height: '5px', background: 'rgba(17,17,17,.14)' }} />
              <span style={{ height: '5px', background: 'rgba(17,17,17,.14)' }} />
              <span style={{ height: '5px', background: 'rgba(17,17,17,.14)' }} />
            </div>
            <ol aria-label="Card status: sent, next printing" style={{
              margin: '8px 0 6px', padding: 0, listStyle: 'none',
              display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '4px',
              fontSize: '11.5px', fontFamily: 'var(--font-body)', color: 'var(--ink)',
            }}>
              <li style={{ fontWeight: 700 }}>Sent</li>
              <li>Printing</li>
              <li>In the mail</li>
              <li>Delivered</li>
            </ol>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minHeight: '54px', padding: '6px 0', borderBottom: RULE, fontFamily: 'var(--font-body)', color: 'var(--ink)' }}>
              <span style={{ fontSize: '13px' }}>Arrives</span>
              <b style={{ marginLeft: 'auto', fontSize: '15px' }}>In 3 to 5 business days</b>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minHeight: '54px', padding: '6px 0', borderBottom: user && typeof user.notesAllowance === 'number' && user.notesAllowance > 0 ? RULE : 'none', fontFamily: 'var(--font-body)', color: 'var(--ink)' }}>
              <span style={{ fontSize: '13px' }}>Their address</span>
              <b style={{ marginLeft: 'auto', fontSize: '15px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#111111" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}>
                  <rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" />
                </svg>
                Kept private
              </b>
            </div>
            {user && typeof user.notesAllowance === 'number' && user.notesAllowance > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minHeight: '54px', padding: '6px 0', fontFamily: 'var(--font-body)', color: 'var(--ink)' }}>
                <span style={{ fontSize: '13px' }}>This month</span>
                <b style={{ marginLeft: 'auto', fontSize: '15px' }}>{Math.min((user.notesUsed ?? 0) + 1, user.notesAllowance)} of your {user.notesAllowance} cards</b>
              </div>
            )}
            {/* The edit window lives inside the recap card, behind a dashed
                rule. December 8: EDIT rides the SPACE BAR button, not blue
                tape ("Space bar: small, quiet actions inside a card, like
                Edit on Sent"). */}
            <div style={{ borderTop: RULE, marginTop: '6px', padding: '14px 0 10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <img src="/tn/pen-1.png" alt="" style={{ width: '36px', height: '36px', objectFit: 'contain', flex: 'none' }} />
                <p style={{ margin: 0, fontSize: '13.5px', lineHeight: 1.5, flex: 1, fontFamily: 'var(--font-body)', color: 'var(--ink)' }}>
                  Changed your mind about a word? You have <b>2 hours</b> to edit.
                </p>
                <InkButton chrome="spacebar" h={40} bw={20} fs={12} pad="0 8px" onClick={() => setStep('write')} style={{ alignSelf: 'center' }}>EDIT</InkButton>
              </div>
            </div>
          </div>

          <p style={{ margin: '32px 0 0', textAlign: 'center', fontSize: '14px', fontStyle: 'italic', fontFamily: 'var(--font-body)', color: 'var(--stamp-center)' }}>
            Go make their day.
          </p>

          {/* Two side by side: one white, one black (SEND ANOTHER leads) */}
          <div style={{ marginTop: '18px', display: 'flex', justifyContent: 'center', gap: '14px' }}>
            <InkButton chrome="white" h={52} fs={13} onClick={() => navigate('/home')}>BACK HOME</InkButton>
            <InkButton chrome="black" h={52} fs={13} onClick={() => { setNote({ occasionType: 'JUST_BECAUSE', fontChoice: DEFAULT_PEN, toneUsed: 'HEARTFELT' }); setSentNoteId(null); setSkipRecipient(false); setStep('card') }}>
              SEND ANOTHER
            </InkButton>
          </div>
        </div>
      )}
    </div>
  )
}

/* ── Step 1: featured swipe panel, upload tape, artist sheet ────── */

function CardPicker({ note, update, onWrite }: {
  note: Partial<NoteData>
  update: (d: Partial<NoteData>) => void
  onWrite: () => void
}) {
  // Dec 11 (her yes): the morph card picker from Home replaces the old swipe
  // panel here too. It shows one artist at a time; the artist list below
  // switches which artist it shows, and WRITE ON THIS ONE picks the card
  // that is showing and goes to writing.
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')
  // which stored photo the paint step should work from, and whether its
  // full screen is open
  const [photoUploadId, setPhotoUploadId] = useState<string | null>(null)
  const [painting, setPainting] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const pickerRef = useRef<HTMLDivElement>(null)
  const [pickTab, setPickTab] = useState<'artists' | 'near' | 'archives'>('artists')
  const [sheetFor, setSheetFor] = useState<{ artist: (typeof ARTISTS)[number]; cardId: string } | null>(null)


  function pickArtistCard(cardId: string) {
    // Choosing an artist card always drops an archive pick (Dec 5), or the
    // print would still be the one that gets mailed.
    update({ cardDesignType: 'ARTIST', cardDesignId: cardId, cardImageUrl: undefined, archivalPrintId: undefined, archiveImageUrl: undefined, archiveTitle: undefined, archiveCredit: undefined })
  }

  // Tapping an artist below brings their cards up in the picker.
  function selectArtist(i: number) {
    feelSnap()
    const a = ARTISTS[i]
    const first = a?.cards.find((c) => c.art && !c.placeholder)
    if (a && first) setSheetFor({ artist: a, cardId: first.id })
  }

  // On load: if nothing is picked yet, the first artist's first card is.
  useEffect(() => {
    if (!note.cardDesignId && !note.cardImageUrl && !note.archivalPrintId) {
      const first = ARTISTS[0]?.cards.find((c) => c.art && !c.placeholder) ?? ARTISTS[0]?.cards[0]
      if (first) update({ cardDesignType: 'ARTIST', cardDesignId: first.id })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function onFilePicked(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true); setUploadError('')
    try {
      const url = await uploadPhoto(file)
      // the id is the last part of the address: the paint step needs it to
      // tell the server WHICH stored photo to repaint
      setPhotoUploadId(url.split('/').pop() ?? null)
      update({ cardDesignType: 'USER_UPLOAD', cardImageUrl: url, cardDesignId: undefined, archivalPrintId: undefined, archiveImageUrl: undefined, archiveTitle: undefined, archiveCredit: undefined })
      // Straight into editing (Emerald, Nov 19): picking a photo and then
      // having to find a separate button to do anything with it was a step
      // nobody asked for.
      setPainting(true)
    } catch (err: any) {
      const detail = err?.response?.data?.error ?? err?.message ?? 'unknown'
      // Record it as well as show it (Emerald, Nov 18): a photo upload failed
      // on her phone and left NOTHING behind — the message went to the screen
      // and nowhere else, so there was no way to tell what had gone wrong.
      trackError(`photo upload failed: ${detail}`, {
        status: err?.response?.status ?? null,
        fileType: file.type || 'unknown',
        fileSizeKb: Math.round(file.size / 1024),
      })
      setUploadError(`That photo didn't upload (${detail}). Try again, or pick a different one.`)
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  // The painting step takes over the whole screen rather than sitting under
  // the carousel, so it gets its own back button and room to breathe.
  if (painting && note.cardImageUrl && photoUploadId) {
    return (
      <PaintPhotoPage
        photoUrl={note.cardImageUrl}
        uploadId={photoUploadId}
        onBack={() => setPainting(false)}
        onPhotoChanged={(url, id) => {
          setPhotoUploadId(id)
          update({ cardDesignType: 'USER_UPLOAD', cardImageUrl: url, cardDesignId: undefined })
        }}
        onDone={async (dataUrl, medium, strength) => {
          try {
            if (dataUrl) {
              // The blend they chose is what gets printed, so it is uploaded
              // as a real picture rather than left on a canvas.
              const r = await api.post('/uploads', { dataUrl })
              update({ cardDesignType: 'USER_UPLOAD', cardImageUrl: r.data.data.url, cardDesignId: undefined })
              trackFunnel('send', `painted-${medium}-${strength}`)
            }
            setPainting(false)
            onWrite()
          } catch {
            setUploadError("That painting didn't save. Try again.")
          }
        }}
      />
    )
  }

  return (
    <>
      {/* Dec 18 evening (Emerald): no featured card up top any more. Use
          your own photo comes first; the artists are below, and tapping one
          of their cards opens the big pop-out, like Home. */}
      <div ref={pickerRef} />
      {sheetFor && (
        <ArtistCardSheet artist={sheetFor.artist} startCardId={sheetFor.cardId}
          onClose={() => setSheetFor(null)}
          onPick={(id) => { setSheetFor(null); pickArtistCard(id); onWrite() }} />
      )}

      {/* Upload your own photo */}
      <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={onFilePicked} />
      {note.cardImageUrl ? (
        <div style={{
          marginTop: '32px', width: '100%', boxSizing: 'border-box', borderRadius: '14px', border: DASHED,
          background: 'var(--card)', display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 14px',
        }}>
          <img src={note.cardImageUrl} alt="" style={{ maxWidth: '64px', maxHeight: '64px', flex: 'none' }} className="tn-photo" />
          <button onClick={() => fileRef.current?.click()} style={{
            flex: 1, minHeight: '44px', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer',
            fontFamily: 'var(--font-body)', fontSize: '14px', fontWeight: 700, color: 'var(--ink)',
            textTransform: 'none', letterSpacing: 0, padding: 0,
          }}>
            {uploading ? 'Uploading…' : 'Your photo is on it. Tap to swap.'}
          </button>
          {/* with the swipe deck gone (Dec 11), this is how you write on your photo */}
          <button onClick={() => { update({ cardDesignType: 'USER_UPLOAD', cardDesignId: undefined, archivalPrintId: undefined, archiveImageUrl: undefined, archiveTitle: undefined, archiveCredit: undefined }); onWrite() }} style={{
            flex: 'none', minHeight: '44px', padding: '0 14px', borderRadius: '999px', border: '1.5px solid #111111',
            background: '#111111', color: '#F5F0E3', cursor: 'pointer', fontFamily: 'var(--font-body)', fontSize: '12px',
            fontWeight: 700, letterSpacing: '.1em',
          }}>WRITE ON IT</button>
        </div>
      ) : (
        <div style={{ marginTop: '16px', display: 'flex', justifyContent: 'center' }}>
          {/* UPLOAD PHOTO is the gold ring now (December 8, cards.html:
              h 56, gap 12, padding 0 28) — it sits in the middle of the
              screen, and the space bar is down to Edit on Sent. */}
          {/* Dec 18 evening, her pick B (minus the second line): a torn
              paper scrap with the camera, the words and a black caret */}
          {/* Dec 18 night, later (Emerald): no pill. Camera, words and the
              caret sit together in the middle; the whole row is the button. */}
          <button disabled={uploading} onClick={() => fileRef.current?.click()} aria-label="Use your own photo" style={{
            width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', minHeight: '64px', padding: '6px 0', boxSizing: 'border-box',
            border: 0, background: 'none', cursor: 'pointer',
            fontFamily: 'var(--font-body)', fontSize: '16px', fontWeight: 700, color: 'var(--ink)', textTransform: 'none', letterSpacing: 0,
            opacity: uploading ? 0.7 : 1,
          }}>
            <img src="/tn/camera.png" alt="" style={{ width: '58px', height: 'auto', margin: '-10px 0 -6px', flex: 'none', filter: 'drop-shadow(0 3px 4px rgba(17,17,17,.25))' }} />
            <span>{uploading ? 'Uploading…' : 'Use your own photo'}</span>
            <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}><path d="M9 5l7 7-7 7" /></svg>
          </button>
        </div>
      )}
      {uploadError && (
        <p style={{ fontSize: '13px', fontFamily: 'var(--font-body)', color: 'var(--error)', margin: '8px 0 0' }}>{uploadError}</p>
      )}

      {/* Dec 18 evening, her pick A: ONE torn sheet with three tabs.
          ARTISTS = this month's grid, NEAR YOU = the map and a town's
          artists, ARCHIVES = town search and the rotating print. Only one
          shows at a time, so the page stays short. */}
      {/* Dec 18 night (Emerald): the three tabs are our FOLDER tabs (the
          Your QTs recipe): open tab white and tall, sleeping ones black,
          the white card with the hard ink shadow under them. */}
      <div role="tablist" aria-label="Where to find a card" style={{ display: 'flex', alignItems: 'flex-end', gap: '4px', marginTop: '28px', position: 'relative', zIndex: 1 }}>
        {(['artists', 'near', 'archives'] as const).map((t) => {
          const on = pickTab === t
          return (
            <button key={t} role="tab" aria-selected={on} onClick={() => { if (!on) { feelSnap(); trackFeature(`send_tab_${t}`); setPickTab(t) } }} style={{
              border: 0, cursor: 'pointer', fontFamily: 'var(--font-body)', fontSize: '11px', fontWeight: 700,
              letterSpacing: '.12em', color: on ? 'var(--ink)' : '#FFFFFF', whiteSpace: 'nowrap',
              padding: '0 11px', minWidth: '44px', height: on ? '45.5px' : '38px', borderRadius: '9px 9px 0 0',
              backgroundColor: on ? '#FFFFFF' : '#111111',
              // the open tab sits over the folder's top line, so they are one piece
              marginBottom: on ? '-1.5px' : 0, boxShadow: on ? 'inset 1.5px 0 0 #111111, inset -1.5px 0 0 #111111, inset 0 1.5px 0 #111111' : 'none',
            }}>{t === 'artists' ? `${MONTH_NAME} ARTISTS` : t === 'near' ? 'NEAR YOU' : 'ARCHIVES'}</button>
          )
        })}
      </div>
      <div style={{ background: '#FFFFFF', border: '1.5px solid #111111', boxShadow: '5px 5px 0 #111111', padding: '4px 16px 22px', position: 'relative' }}>
        {pickTab === 'artists' && ARTISTS.map((a, i) => {
          return (
            <div key={a.key}>
              <p style={{ margin: '16px 0 10px', fontWeight: 700, fontSize: '15px', fontFamily: 'var(--font-body)', color: 'var(--ink)' }}>
                <button onClick={() => selectArtist(i)} style={{
                  border: 0, background: 'transparent', padding: 0, minHeight: '32px', cursor: 'pointer',
                  fontFamily: 'inherit', fontSize: 'inherit', fontWeight: 700, color: 'var(--ink)',
                  textTransform: 'none', letterSpacing: 0,
                }}>
                  {/* Dec 18 night: no highlight on the picked artist's name */}
                  {a.handle ?? a.name}
                </button>
              </p>
              {/* Full bleed like an Instagram profile grid (B/W package):
                  bare 4:5 tiles, 2px seams, no frames, no like counts —
                  likes show only when you open a card. */}
              <div style={{ margin: '0 -16px', display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '2px' }}>
                {a.cards.map((c) => (
                  <button
                    key={c.id}
                    aria-label={`${c.title} card by ${a.handle ?? a.name}, write on it`}
                    onClick={() => {
                      // Dec 18 evening: tap a card, it opens big (SEND IT there)
                      if (!c.art || c.placeholder) return
                      feelSnap(); setSheetFor({ artist: a, cardId: c.id })
                    }}
                    style={{
                      position: 'relative', boxSizing: 'border-box', padding: 0, border: 0,
                      background: 'transparent', cursor: 'pointer', display: 'block', width: '100%',
                    }}
                  >
                    {c.art ? (
                      <CardArt src={c.art} />
                    ) : (
                      <span style={{ display: 'block', width: '100%', aspectRatio: '3 / 4', background: c.bg ?? 'var(--selected-fill)' }} />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )
        })}
        <div style={{ display: pickTab === 'artists' ? 'none' : 'block', marginTop: '14px' }}>
      {/* The map: her artists and her archives, by town (answer 13) */}
      <LocalMap
        view={pickTab === 'archives' ? 'archives' : 'near'}
        onPickPrint={(p) => {
          // Her FIREFLY round: an approved print behaves exactly like an
          // artist card. Pick it, go write on it.
          update({
            cardDesignType: 'ARCHIVE',
            archivalPrintId: p.id,
            archiveImageUrl: p.imageUrl ?? p.previewUrl,
            archiveTitle: p.title,
            archiveCredit: p.creditLine,
            cardDesignId: undefined,
            cardImageUrl: undefined,
          })
          onWrite()
        }}
        onPickArtistCard={(cardId) => {
          update({
            cardDesignType: 'ARTIST', cardDesignId: cardId,
            cardImageUrl: undefined, archivalPrintId: undefined,
            archiveImageUrl: undefined, archiveTitle: undefined, archiveCredit: undefined,
          })
          onWrite()
        }}
      />
        </div>
      </div>
    </>
  )
}

const MONTH_NAME = new Date().toLocaleString('en-US', { month: 'long' }).toUpperCase()

/* ── Step 3: the ruled torn sheet with the stamp the text wraps around ──
   The writing area is a contentEditable div, so the floated stamp in the
   top-right corner gets true text wrap (a <textarea> can't wrap around a
   float). The div stays uncontrolled — state mirrors it, never rewrites
   it, except when a prompt drops in a starter line. */

function placeCaretAtEnd(el: HTMLElement) {
  const range = document.createRange()
  range.selectNodeContents(el)
  range.collapse(false)
  const sel = window.getSelection()
  sel?.removeAllRanges()
  sel?.addRange(range)
}

const NOTE_LIMIT = 450
const PEN_PREVIEW_SIZE: Record<string, number> = {
  // Dec 18: pen names 25% bigger in the row (her ask)
  [HANDWRITING_PEN.value]: 21, PENJAMIN: 28, ALL_WRITE: 28, DOODLE_DO: 28, PEN_PAL: 20, WONKY: 28, SECRET: 30, FLOWER: 20,
}

function PenCarousel({ hasHandwriting, value, onPick }: { hasHandwriting: boolean; value?: string; onPick: (v: string) => void }) {
  type Stop = { value: string; label: string; family: string; italic?: boolean; size: number; build?: boolean }
  const stops: Stop[] = [
    hasHandwriting
      ? { value: HANDWRITING_PEN.value, label: 'Your handwriting', family: HANDWRITING_PEN.family, size: 30 }
      : { value: '', label: 'Your handwriting', family: 'var(--font-body)', size: 15, build: true },
    ...PENS.map((p) => ({ value: p.value, label: p.label, family: p.family, italic: p.italic, size: Math.round((PEN_PREVIEW_SIZE[p.value] ?? 16) * 1.6) })),
  ]
  const fromValue = Math.max(0, stops.findIndex((s) => s.value && s.value === value))
  const [idx, setIdx] = useState(fromValue)
  useEffect(() => { if (stops[idx]?.value !== value && value) { const f = stops.findIndex((s) => s.value === value); if (f >= 0) setIdx(f) } }, [value]) // eslint-disable-line react-hooks/exhaustive-deps
  const go = (d: number) => {
    const n = (idx + d + stops.length) % stops.length
    setIdx(n)
    if (stops[n].value) onPick(stops[n].value)
  }
  const touch = useRef<number | null>(null)
  const cur = stops[idx]
  const boxRef = useRef<HTMLDivElement>(null)
  const nameRef = useRef<HTMLSpanElement>(null)
  const [fit, setFit] = useState(1)
  const [fontsTick, setFontsTick] = useState(0)
  useEffect(() => { document.fonts?.ready.then(() => setFontsTick((t) => t + 1)) }, [])
  useLayoutEffect(() => {
    const box = boxRef.current, name = nameRef.current
    if (!box || !name) { if (fit !== 1) setFit(1); return }
    const full = name.scrollWidth / fit // its width at full size
    const want = Math.min(1, Math.max(0.5, (box.clientWidth - 4) / full))
    if (Math.abs(want - fit) > 0.01) setFit(want)
  }, [idx, fit, fontsTick])
  const caret = (d: number) => (
    <button aria-label={d < 0 ? 'Previous pen' : 'Next pen'} onClick={() => go(d)} style={{
      width: '44px', height: '44px', flex: 'none', padding: 0, border: 0, background: 'none', cursor: 'pointer',
      display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--ink)',
    }}>
      <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d={d < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} /></svg>
    </button>
  )
  return (
    <div role="group" aria-label="Pick your pen" style={{ marginTop: '26px' }}
      onTouchStart={(e) => { touch.current = e.touches[0].clientX }}
      onTouchEnd={(e) => { if (touch.current == null) return; const dx = e.changedTouches[0].clientX - touch.current; touch.current = null; if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1) }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', margin: '0 -10px' }}>
        {caret(-1)}
        <div ref={boxRef} aria-live="polite" style={{ flex: 1, minWidth: 0, minHeight: '80px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {cur.build ? (
            <a href="/handwriting" onClick={() => trackFeature('handwriting-from-pens')} style={{
              display: 'flex', alignItems: 'center', gap: '10px', minHeight: '44px', textDecoration: 'none',
              fontFamily: 'var(--font-body)', fontSize: '15px', fontWeight: 700, color: 'var(--ink)',
            }}>
              <img src="/tn/icon-plus.png" alt="" style={{ width: '38px', height: 'auto', filter: 'drop-shadow(0 2px 3px rgba(17,17,17,.25))' }} />
              Your handwriting
            </a>
          ) : cur.value === 'SECRET' || cur.value === 'FLOWER' ? (
            // Dec 18 evening: the two secret pens show a little of their
            // writing either side and their NAME in our own type, so the
            // name is readable and nothing gets cut off.
            <span key={cur.value} ref={nameRef} className="qn-pen-in" style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', whiteSpace: 'nowrap', padding: '10px 0' }}>
              {cur.value === 'SECRET'
                ? <span aria-hidden style={{ fontFamily: cur.family, fontSize: `${Math.round(44 * fit)}px`, lineHeight: 1.3, WebkitTextStroke: '0.8px currentColor', color: 'var(--ink)' }}>{encodeSecret('qt')}</span>
                : <span aria-hidden style={{ display: 'inline-flex' }}><FlowerText text="qt" size={Math.round(44 * fit)} /></span>}
              <span style={{ fontFamily: 'var(--font-body)', fontSize: '15px', fontWeight: 700, letterSpacing: '.04em', color: 'var(--ink)' }}>{cur.label}</span>
              {cur.value === 'SECRET'
                ? <span aria-hidden style={{ fontFamily: cur.family, fontSize: `${Math.round(44 * fit)}px`, lineHeight: 1.3, WebkitTextStroke: '0.8px currentColor', color: 'var(--ink)' }}>{encodeSecret('qt')}</span>
                : <span aria-hidden style={{ display: 'inline-flex' }}><FlowerText text="qt" size={Math.round(44 * fit)} /></span>}
            </span>
          ) : (
            <span key={cur.value} ref={nameRef} className="qn-pen-in" style={{
              // Dec 18 evening: never cropped. Tall letters get room (line
              // height 1.5, no clipping) and a name too wide for the gap
              // between the carets shrinks to fit instead of being cut.
              fontFamily: cur.family, fontStyle: cur.italic ? 'italic' : 'normal', fontSize: `${Math.round(cur.size * fit)}px`, lineHeight: 1.5,
              color: 'var(--ink)', whiteSpace: 'nowrap', padding: '0 4px',
              ...(cur.value === 'SECRET' ? { WebkitTextStroke: '0.8px currentColor' } : {}),
            }}>{cur.label}</span>
          )}
        </div>
        {caret(1)}
      </div>
      <div aria-hidden style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginTop: '4px' }}>
        {stops.map((_, i) => (
          <span key={i} style={{ width: '7px', height: '7px', borderRadius: '50%', background: i === idx ? 'var(--ink)' : 'rgba(17,17,17,.22)', transition: 'background .2s' }} />
        ))}
      </div>
    </div>
  )
}

function WriteStep({ note, update, onNext }: {
  note: Partial<NoteData>
  update: (d: Partial<NoteData>) => void
  onNext: () => void
}) {
  const [recording, setRecording] = useState(false)
  const [songOpen, setSongOpen] = useState(false)
  // keep the picked pen in view in the sideways pen row
  const chipRowRef = useRef<HTMLDivElement>(null)
  const [cashOpen, setCashOpen] = useState(false)
  const [promptsOpen, setPromptsOpen] = useState(false)
  const promptOcc = note.occasionType && PROMPTS[note.occasionType] ? note.occasionType : 'JUST_BECAUSE'
  const [hasHandwriting, setHasHandwriting] = useState(false)
  const editorRef = useRef<HTMLDivElement>(null)
  useHandwritingFontFace() // loads + registers the font (if any) so the note can use it

  useEffect(() => { fetchHandwritingProgress().then((r) => setHasHandwriting(r.hasFont)).catch(() => {}) }, [])

  // Seed the editor once; afterwards the DOM is the source of truth.
  useEffect(() => {
    if (editorRef.current) editorRef.current.innerText = note.noteText ?? ''
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Pens from before the Oct 2026 lineup (and "You" without a font) fall back to the default.
  useEffect(() => {
    const v = note.fontChoice ?? ''
    if (!KNOWN_PENS.includes(v)) update({ fontChoice: DEFAULT_PEN })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function readEditor() {
    const el = editorRef.current
    if (!el) return
    let text = el.innerText.replace(/\u00a0/g, ' ')
    if (text === '\n') text = '' // an empty contentEditable often keeps one <br>
    if (text.length > NOTE_LIMIT) {
      el.innerText = text.slice(0, NOTE_LIMIT)
      text = el.innerText
      placeCaretAtEnd(el)
    }
    update({ noteText: text })
  }

  // Talk-to-type (Dec 17): the words land in the note as you speak
  const dictation = useDictation((full) => {
    const next = full.slice(0, NOTE_LIMIT)
    update({ noteText: next })
    const el = editorRef.current
    if (el) { el.innerText = next; placeCaretAtEnd(el) }
  })

  function insertPrompt(p: string, occ: string) {
    const clean = p.replace(/[…:.]+\s*$/, '')
    const next = ((note.noteText ?? '') + (note.noteText ? '\n' : '') + clean + ' ').trimStart().slice(0, NOTE_LIMIT)
    // The chips are gone, so the tapped prompt carries the occasion now
    // (only values the server already knows from the old picker).
    const knownOccasion = OCCASIONS.some((o) => o.value === occ)
    update(knownOccasion ? { noteText: next, occasionType: occ } : { noteText: next })
    const el = editorRef.current
    if (el) {
      el.innerText = next
      el.focus()
      placeCaretAtEnd(el)
    }
  }

  const count = (note.noteText ?? '').length
  // The Secret and Flower pens transform in the PREVIEW — while writing you
  // stay readable (editing symbols you can't read would be chaos).
  const isSecretPen = note.fontChoice === 'SECRET'
  const isFlowerPen = note.fontChoice === 'FLOWER'
  const penFont = isSecretPen || isFlowerPen
    ? { fontFamily: "'Fraunces', serif", fontStyle: 'italic' as const, fontSize: '20px' }
    : penStyle(note.fontChoice)

  const talk = () => {
    if (dictation.listening) { dictation.stop(); return }
    trackFeature('talk-to-type'); editorRef.current?.blur(); dictation.start(note.noteText ?? '')
  }

  return (
    <>
      {/* Heading, with her gold bubble top right (Dec 18): TAP TO RECORD.
          While it listens its bars move and the words write themselves on
          the card below; tap the card to fix them. */}
      <div style={{ position: 'relative', paddingRight: '92px', minHeight: '78px' }}>
        <h1 style={{ ...H1, fontSize: '30px' }}>Say the <Scrap>thing</Scrap>.</h1>
        {/* Always shown (Dec 18). iPhone only offers speech to the installed
            app, so in Qute Dev a tap explains that instead of hiding it. */}
        {(
          <button aria-label={dictation.listening ? 'Stop recording' : 'Tap to record, your words appear on the card'} onClick={talk} style={{
            position: 'absolute', right: '-4px', top: '-10px', width: '92px', padding: 0, border: 0, background: 'none', cursor: 'pointer',
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0, textTransform: 'none',
          }}>
            {/* Dec 18 evening: the words curve over the top of the bubble */}
            <svg aria-hidden width="92" height="26" viewBox="0 0 92 26" style={{ display: 'block', overflow: 'visible' }}>
              <path id="qnTalkArc" d="M 12 25 A 36 25 0 0 1 80 25" fill="none" />
              <text style={{ fontFamily: 'var(--font-body)', fontSize: '9.5px', fontWeight: 700, letterSpacing: '.1em', fill: 'var(--ink)' }}>
                <textPath href="#qnTalkArc" startOffset="50%" textAnchor="middle">{dictation.listening ? 'TAP TO STOP' : 'TAP TO RECORD'}</textPath>
              </text>
            </svg>
            <span style={{ marginTop: '-11px' }}><TalkBubble width={70} listening={dictation.listening} /></span>
          </button>
        )}
      </div>

      {/* The note: plain white torn paper, no stamp (Dec 18). The
          writing wraps around it. The sheet grows with the note so the
          ruled lines always line up with what's written on them. */}
      <div style={{ marginTop: '28px', position: 'relative', filter: SHEET_SHADOW }}>
        <div
          className="tn-b"
          onClick={() => { if (document.activeElement !== editorRef.current) { editorRef.current?.focus(); placeCaretAtEnd(editorRef.current!) } }}
          style={{ position: 'relative', boxSizing: 'border-box', minHeight: '240px', padding: '14px 18px 12px', cursor: 'text', backgroundColor: '#FFFFFF', backgroundImage: 'url(/tn/paper-texture-gray.png)', backgroundBlendMode: 'multiply' }}
        >
          <div
            ref={editorRef}
            contentEditable
            suppressContentEditableWarning
            role="textbox"
            aria-multiline
            aria-label={`Your note to ${note.recipientName ?? 'your QT'}`}
            onInput={readEditor}
            onBeforeInput={(e: any) => {
              if ((note.noteText ?? '').length >= NOTE_LIMIT && typeof e.inputType === 'string' && e.inputType.startsWith('insert')) e.preventDefault()
            }}
            style={{
              outline: 'none', minHeight: '192px',
              ...penFont, lineHeight: '32px', color: 'var(--note-ink)',
              overflowWrap: 'break-word', whiteSpace: 'pre-wrap',
            }}
          />
          {count === 0 && (
            <span aria-hidden style={{
              position: 'absolute', top: '14px', left: '18px', right: '86px', pointerEvents: 'none',
              ...penFont, lineHeight: '32px', color: 'var(--placeholder)', opacity: 0.45,
            }}>
              {dictationSupported() ? 'Write from the heart, or tap the bubble up top and talk.' : 'Write from the heart. Or open a prompt below.'}
            </span>
          )}
          <p style={{ margin: 0, clear: 'both', textAlign: 'right', fontFamily: 'var(--font-body)', fontSize: '12px', lineHeight: 1.4, color: 'var(--ink)' }}>
            {dictation.listening ? 'Listening… ' : ''}{count}/{NOTE_LIMIT}
          </p>
          {dictation.problem && (
            <p style={{ margin: '6px 0 0', fontFamily: 'var(--font-body)', fontSize: '13px', lineHeight: 1.4, color: 'var(--ink)' }}>
              {dictation.problem === 'refused'
                ? 'QuteNote needs the microphone and Speech Recognition. Turn them on in Settings, QuteNote.'
                : dictation.problem === 'busy'
                  ? 'Another app is using the microphone. Close it and try again.'
                  : window.location.protocol === 'http:' && /^\d+\.\d+\.\d+\.\d+$/.test(window.location.hostname)
                    ? 'Talk-to-type only works in the real QuteNote app, not in Qute Dev. Type here for now.'
                    : 'Talking to write is not available on this device.'}
            </p>
          )}
        </div>
      </div>
      {(isSecretPen || isFlowerPen) && (
        <p style={{ margin: '8px 0 0', fontSize: '13px', fontFamily: 'var(--font-body)', color: 'var(--ink)' }}>
          {isSecretPen ? '🤫 Prints in the Secret Language, peek at the preview.' : '🌷 Blooms into bouquets, peek at the preview.'}
        </p>
      )}

      {/* I NEED WORDS: closed it's a quiet white box; open it stays the
          SAME white card, with tabs across the top (Occasion, Feeling,
          Relationship, Random) and the prompts listed below (Dec 2
          evening — styling verbatim from need-words.html). */}
      <div style={{ marginTop: '32px' }}>
        {!promptsOpen ? (
          <button aria-expanded={false} onClick={() => setPromptsOpen(true)} style={{
            display: 'flex', alignItems: 'center', gap: '10px', width: '100%', minHeight: '52px',
            padding: '0 16px', boxSizing: 'border-box', background: 'var(--card)', borderRadius: '14px',
            border: 'none', boxShadow: '0 1px 2px rgba(17,17,17,.18), 0 8px 22px rgba(17,17,17,.16)', cursor: 'pointer',
            color: 'var(--ink)', fontFamily: 'var(--font-body)', fontSize: '13px', fontWeight: 700, letterSpacing: '.16em',
          }}>
            <img src="/tn/emoji-cloud.png" alt="" style={{ width: '28px', height: '28px', objectFit: 'contain', flex: 'none' }} />
            I NEED WORDS
            <svg aria-hidden style={{ marginLeft: 'auto' }} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6" /></svg>
          </button>
        ) : (
          <div style={{
            position: 'relative', padding: '0 16px 8px', background: 'var(--card)', borderRadius: '14px',
            boxShadow: '0 1px 2px rgba(17,17,17,.18), 0 8px 22px rgba(17,17,17,.16)',
          }}>
            <button aria-expanded onClick={() => setPromptsOpen(false)} style={{
              display: 'flex', alignItems: 'center', gap: '10px', width: '100%', minHeight: '52px',
              padding: 0, border: 'none', background: 'transparent', cursor: 'pointer',
              color: 'var(--ink)', fontFamily: 'var(--font-body)', fontSize: '13px', fontWeight: 700, letterSpacing: '.16em',
            }}>
              <img src="/tn/emoji-cloud.png" alt="" style={{ width: '28px', height: '28px', objectFit: 'contain', flex: 'none' }} />
              I NEED WORDS
              <svg aria-hidden style={{ marginLeft: 'auto' }} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 15l6-6 6 6" /></svg>
            </button>
            <div style={{ height: '12px' }} />
            {/* Back to the occasion chips (Emerald, Dec 18: "switch it back to
                how it was"), in place of the Dec 2 tabs. */}
            {/* Dec 18 evening: no "What's the occasion?" line; a black caret
                at the end of the row says there's more to scroll to (a tap
                scrolls it along). */}
            <div style={{ position: 'relative', margin: '0 -16px' }}>
              <div ref={chipRowRef} style={{ display: 'flex', flexWrap: 'nowrap', gap: '8px', overflowX: 'auto', scrollbarWidth: 'none', padding: '4px 52px 6px 16px' }}>
                {OCCASIONS.map((o) => (
                  <TornChip key={o.value} selected={promptOcc === o.value} aria-pressed={promptOcc === o.value} onClick={() => update({ occasionType: o.value })}>
                    {o.label}
                  </TornChip>
                ))}
              </div>
              <button aria-label="More occasions" onClick={() => chipRowRef.current?.scrollBy({ left: 160, behavior: 'smooth' })} style={{
                position: 'absolute', right: 0, top: 0, bottom: 0, width: '48px', padding: 0, border: 0, cursor: 'pointer',
                background: 'linear-gradient(90deg, rgba(255,255,255,0), var(--card) 45%)', borderRadius: '0 14px 14px 0',
                display: 'flex', alignItems: 'center', justifyContent: 'flex-end', paddingRight: '14px', color: 'var(--ink)',
              }}>
                <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M9 5l7 7-7 7" /></svg>
              </button>
            </div>
            <div style={{ height: '8px' }} />
            {/* The prompts, in one quiet scroll so the pens stay in reach */}
            {/* Dec 18 night (hers): four showing, scroll for the rest */}
            <div style={{ maxHeight: '200px', overflowY: 'auto', overscrollBehavior: 'contain', WebkitMaskImage: 'linear-gradient(#000 82%, transparent)', maskImage: 'linear-gradient(#000 82%, transparent)' }}>
              {(PROMPTS[promptOcc] ?? PROMPTS['JUST_BECAUSE'] ?? []).map((text) => (
                <button key={text} onClick={() => insertPrompt(text, promptOcc)} style={{
                  display: 'flex', alignItems: 'center', gap: '12px', width: '100%', textAlign: 'left',
                  border: 0, background: 'transparent', padding: 0, minHeight: '50px', borderTop: RULE,
                  fontFamily: 'var(--font-body)', fontSize: '14px', fontWeight: 700, color: 'var(--ink)',
                  cursor: 'pointer', textTransform: 'none', letterSpacing: 0,
                }}>
                  <span style={{ flex: 1 }}>{text}</span>
                  <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}><path d="M9 5l7 7-7 7" /></svg>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Pick your pen (Dec 18 evening, her sketch): one pen at a time,
          big, in its own handwriting, with black carets either side and
          dots underneath. Swipe or tap a caret to cycle. The first stop is
          "Your handwriting" (her gold plus, opens the builder until she
          has one, then it is her own pen). */}
      <PenCarousel hasHandwriting={hasHandwriting} value={note.fontChoice} onPick={(v) => update({ fontChoice: v })} />

      {/* Dec 17/18: three icons across, under the pens: VOICE NOTE (the
          recording they hear by scanning), TUNES (a Spotify song) and
          CASH. Her gold art, labels under. A small black tick = added. */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', margin: '28px 0 0' }}>
        {([
          { key: 'voice', label: 'Add a voice note', name: 'VOICE NOTE', on: !!note.voiceDataUrl, go: () => { if (!note.voiceDataUrl) trackFeature('voice-note'); setRecording(true) }, src: '/tn/icon-voice-note.png', h: 60 },
          { key: 'song', label: 'Add a song', name: 'TUNES', on: !!note.songUrl, go: () => { trackFeature('song'); setSongOpen(true) }, src: '/tn/icon-tunes.png', h: 46 },
          { key: 'cash', label: 'Give cash', name: 'CASH', on: !!note.cashAmount, go: () => { trackFeature('cash'); setCashOpen(true) }, src: '/tn/icon-cash.png', h: 60 },
        ]).map((b) => (
          <button key={b.key} aria-label={b.label} onClick={(e) => { e.stopPropagation(); b.go() }} style={{
            position: 'relative', width: '100%', padding: 0, cursor: 'pointer', background: 'none', border: 0,
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', textTransform: 'none',
          }}>
            {/* her gold icons (Dec 18): mic, cassette, money bag */}
            <span style={{ height: '62px', display: 'flex', alignItems: 'center' }}>
              <img src={b.src} alt="" style={{ height: `${b.h}px`, width: 'auto', filter: 'drop-shadow(0 3px 5px rgba(17,17,17,.25))' }} />
            </span>
            <span style={{ fontFamily: 'var(--font-body)', fontSize: '11px', fontWeight: 700, letterSpacing: '.12em', color: 'var(--ink)' }}>{b.name}</span>
            {b.on && (
              <span aria-label="Added" style={{ position: 'absolute', left: 'calc(50% + 20px)', top: '-4px', width: '22px', height: '22px', borderRadius: '50%', background: 'var(--ink)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg aria-hidden width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Voice note on the card — they scan the QR on the printed card to hear it */}
      {note.voiceDataUrl && (
        <div style={{
          marginTop: '32px', display: 'flex', alignItems: 'center', gap: '12px', boxSizing: 'border-box',
          background: 'var(--card)', border: DASHED, borderRadius: '14px', padding: '12px 14px',
        }}>
          <img src="/tn/icon-voice-note.png" alt="" style={{ width: '34px', height: '34px', objectFit: 'contain', flex: 'none' }} />
          <span style={{ flex: 1, textAlign: 'left', fontFamily: 'var(--font-body)', fontSize: '14px', fontWeight: 700, color: 'var(--ink)' }}>
            Voice note on the card · {formatSeconds(note.voiceDuration ?? 0)}
            <span style={{ display: 'block', fontSize: '12px', fontWeight: 400, color: 'var(--ink-mid)' }}>They scan the card to hear you</span>
          </span>
          <button aria-label="Remove voice note" onClick={() => update({ voiceDataUrl: undefined, voiceDuration: undefined })} style={{
            background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-muted)', fontSize: '16px', padding: '4px',
          }}>✕</button>
        </div>
      )}
      {note.songUrl && (
        <button onClick={() => setSongOpen(true)} style={{
          marginTop: '12px', width: '100%', display: 'flex', alignItems: 'center', gap: '12px', boxSizing: 'border-box', cursor: 'pointer', textAlign: 'left',
          background: 'var(--card)', border: DASHED, borderRadius: '14px', padding: '10px 14px', textTransform: 'none', letterSpacing: 0,
        }}>
          {note.songArt ? <img src={note.songArt} alt="" style={{ width: '34px', height: '34px', borderRadius: '4px', flex: 'none' }} /> : <span style={{ fontSize: '22px' }}>♫</span>}
          <span style={{ flex: 1, fontFamily: 'var(--font-body)', fontSize: '14px', fontWeight: 700, color: 'var(--ink)' }}>
            {note.songTitle ?? 'Spotify song'}
            <span style={{ display: 'block', fontSize: '12px', fontWeight: 400, color: 'var(--ink-mid)' }}>They scan the card to play it</span>
          </span>
        </button>
      )}
      {note.cashAmount && (
        <button onClick={() => setCashOpen(true)} style={{
          marginTop: '12px', width: '100%', display: 'flex', alignItems: 'center', gap: '12px', boxSizing: 'border-box', cursor: 'pointer', textAlign: 'left',
          background: 'var(--card)', border: DASHED, borderRadius: '14px', padding: '10px 14px', textTransform: 'none', letterSpacing: 0,
        }}>
          <img src="/tn/icon-cash.png" alt="" style={{ width: '34px', height: '34px', objectFit: 'contain', flex: 'none' }} />
          <span style={{ flex: 1, fontFamily: 'var(--font-body)', fontSize: '14px', fontWeight: 700, color: 'var(--ink)' }}>
            ${note.cashAmount} cash gift
            <span style={{ display: 'block', fontSize: '12px', fontWeight: 400, color: 'var(--ink-mid)' }}>Coming soon, not charged and not sent yet</span>
          </span>
        </button>
      )}

      {/* The two ways forward, side by side and only as wide as their
          words: the white button to say it out loud, the black button
          (the main action) to see the card. */}
      <div style={{ marginTop: '32px', display: 'flex', gap: '12px', justifyContent: 'center' }}>
        <InkButton chrome="black" h={56} fs={13}
          disabled={(note.noteText ?? '').trim().length < 3}
          onClick={onNext}>
          PREVIEW CARD
        </InkButton>
      </div>

      {songOpen && (
        <SongSheet initial={note.songUrl ? { url: note.songUrl, title: note.songTitle, art: note.songArt } : undefined}
          onClose={() => setSongOpen(false)}
          onDone={(sg) => { update({ songUrl: sg?.url, songTitle: sg?.title, songArt: sg?.art }); setSongOpen(false) }} />
      )}
      {cashOpen && (
        <CashSheet initial={note.cashAmount} firstName={note.recipientName?.split(' ')[0]}
          onClose={() => setCashOpen(false)}
          onDone={(n) => { update({ cashAmount: n ?? undefined }); setCashOpen(false) }} />
      )}
      {recording && (
        <VoiceNoteSheet
          onClose={() => setRecording(false)}
          onDone={(v) => { update({ voiceDataUrl: v.dataUrl, voiceDuration: v.duration }); setRecording(false) }}
        />
      )}
    </>
  )
}

/* ── Step 4: front/back preview, send-now, allowance, MAIL IT ───── */

// One width for both sides of the card preview (front 3:4, back 4:3).
const CARD_STAGE_W = 'min(100%, 330px)'

function ReviewStep({ note, onSent, onEditNote, onEditRecipient, onSaveDraft, editingNoteId, canEditRecipient }: {
  note: NoteData
  onSent: (id: string | null) => void
  onEditNote: () => void
  onEditRecipient: () => void
  onSaveDraft: () => void
  editingNoteId: string | null
  canEditRecipient: boolean
}) {
  const { user, refreshUser } = useAuth()
  const [side, setSide] = useState<'front' | 'back'>('front')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [buying, setBuying] = useState(false)
  useHandwritingFontFace()

  // Out of monthly cards and no purchased extras? Offer a one-time $8 card.
  const outOfCards = !editingNoteId && !!user
    && (user.notesUsed ?? 0) >= (user.notesAllowance ?? 0)
    && (user.giftedCredits ?? 0) <= 0
  async function buyExtraCard() {
    trackFeature('extra-card')
    setBuying(true)
    setError('')
    try {
      const r = await api.post('/stripe/buy-card', {})
      window.open(r.data.data.url, '_blank')
    } catch {
      setError("Couldn't start the purchase. Try again in a moment.")
    } finally {
      setBuying(false)
    }
  }
  // When they come back from Stripe, pick up the new credit automatically.
  useEffect(() => {
    if (!outOfCards) return
    const onFocus = () => refreshUser?.()
    window.addEventListener('focus', onFocus)
    document.addEventListener('visibilitychange', onFocus)
    return () => { window.removeEventListener('focus', onFocus); document.removeEventListener('visibilitychange', onFocus) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [outOfCards])

  // Letter variations: in the You pen, repeated letters cycle through the
  // person's alternate takes so the preview reads like a real hand.
  const [altMap, setAltMap] = useState<Record<string, number>>({})
  useEffect(() => {
    if (note.fontChoice !== HANDWRITING_PEN.value) return
    fetchHandwritingProgress().then((r) => setAltMap(renderAltCounts(r.glyphs))).catch(() => {})
  }, [note.fontChoice])
  const displayNoteText = note.fontChoice === HANDWRITING_PEN.value
    ? varyHandwrittenText(note.noteText ?? '', altMap)
    : note.fontChoice === 'SECRET'
      ? encodeSecret(note.noteText ?? '')
      : note.noteText

  const design = note.cardDesignId ? CARD_LOOKUP[note.cardDesignId] : undefined
  const isArchive = note.cardDesignType === 'ARCHIVE'
  const frontArt = note.archiveImageUrl ?? note.cardImageUrl ?? design?.art

  // Free mode: no prices, just the monthly allowance count.
  const allowanceLine = user && (user.giftedCredits ?? 0) > 0 && (user.notesUsed ?? 0) >= (user.notesAllowance ?? 0)
    ? 'Your extra card, ready to mail'
    : user && typeof user.notesAllowance === 'number' && user.notesAllowance > 0
      ? `${Math.min((user.notesUsed ?? 0) + 1, user.notesAllowance)} of your ${user.notesAllowance} this month`
      : 'Included this month'

  // Send now, or schedule it to land near a chosen day (Emerald, Oct 18)
  const [mailWhen, setMailWhenRaw] = useState<'now' | 'schedule'>('now')
  const setMailWhen = (v: 'now' | 'schedule') => { if (v === 'schedule') trackFeature('scheduling'); setMailWhenRaw(v) }
  const [scheduleDate, setScheduleDate] = useState('')
  const minScheduleDate = (() => { const d = new Date(); d.setDate(d.getDate() + 1); return d.toISOString().slice(0, 10) })()
  const maxScheduleDate = (() => { const d = new Date(); d.setDate(d.getDate() + 365); return d.toISOString().slice(0, 10) })()

  async function handleSend() {
    if (mailWhen === 'schedule' && !scheduleDate) {
      setError('Pick the day of the occasion, or switch to Send now.')
      return
    }
    setSending(true)
    setError('')
    try {
      if (editingNoteId) {
        await api.patch(`/notes/${editingNoteId}`, { noteText: note.noteText, fontChoice: note.fontChoice })
        feelSuccess()
        onSent(editingNoteId)
      } else {
        // The voice note rides along: upload the audio first, attach its id
        let voiceUploadId: string | undefined
        if (note.voiceDataUrl) {
          const up = await api.post('/uploads', { dataUrl: note.voiceDataUrl })
          voiceUploadId = up.data.data.id
        }
        const r = await api.post('/notes', {
          recipientId: note.recipientId,
          occasionType: note.occasionType,
          noteText: note.noteText,
          toneUsed: note.toneUsed,
          fontChoice: note.fontChoice,
          cardDesignType: note.cardDesignType,
          cardDesignId: note.cardDesignId,
          cardImageUrl: note.cardImageUrl,
          ...(note.archivalPrintId ? { archivalPrintId: note.archivalPrintId } : {}),
          ...(voiceUploadId ? { voiceUploadId } : {}),
          ...(note.songUrl ? { songUrl: note.songUrl, songTitle: note.songTitle?.slice(0, 200), songArt: note.songArt } : {}),
          ...(mailWhen === 'schedule' && scheduleDate
            ? { scheduledFor: new Date(scheduleDate + 'T12:00:00').toISOString() }
            : {}),
        })
        // the moment the card is truly on its way — the biggest beat in the app
        feelSuccess()
        onSent(r.data.data.id ?? null)
      }
    } catch (err: any) {
      // The allowance-exceeded 403 (and anything else) shows the server's own message.
      const msg = err.response?.data?.error ?? ''
      trackError(`mail-failed: ${(msg || err?.message || 'unknown').slice(0, 80)}`)
      setError(msg || 'Something went sideways. Try again.')
    } finally {
      setSending(false)
    }
  }

  const detailRow: React.CSSProperties = {
    display: 'flex', alignItems: 'center', gap: '12px', minHeight: '54px', padding: '6px 0',
    fontFamily: 'var(--font-body)', color: 'var(--ink)',
  }

  return (
    <>
      {/* FRONT / BACK folder tabs (Dec 2 evening): the open one is white
          and taller; the closed one is solid ink with white letters. */}
      <div role="tablist" aria-label="Card side" style={{ margin: '32px auto 0', width: CARD_STAGE_W, display: 'flex', justifyContent: 'flex-start', alignItems: 'flex-end', gap: '4px' }}>
        {(['front', 'back'] as const).map((s) => {
          const on = side === s
          return (
            <button key={s} role="tab" aria-selected={on} onClick={() => setSide(s)} style={{
              border: 0, padding: 0, background: 'transparent', cursor: 'pointer', display: 'flex',
            }}>
              <span style={{
                display: 'flex', alignItems: 'center', height: on ? '40px' : '34px', padding: '0 16px',
                borderRadius: '9px 9px 0 0',
                backgroundColor: on ? '#FFFFFF' : '#111111',
                color: on ? 'var(--ink)' : '#FFFFFF',
                fontFamily: 'var(--font-body)', fontSize: '12px', fontWeight: 700, letterSpacing: '.16em',
              }}>{s.toUpperCase()}</span>
            </button>
          )
        })}
      </div>

      {/* The card as it really prints (her Dec 15 note): the front is FULL
          BLEED, the back is Ryan's 8 x 6 template. Both sides share one width
          so the folder tab never jumps. */}
      <div style={{ width: CARD_STAGE_W, margin: '0 auto', minHeight: '250px' }}>
        {/* Dec 18 night: pinch to zoom into the card to see the detail (hers) */}
        <PinchZoom key={side} style={{ borderRadius: '0 4px 4px 4px' }}>
        {side === 'front' ? (
          <div style={{
            position: 'relative', width: '100%', aspectRatio: '3 / 4', overflow: 'hidden',
            background: '#FFFFFF', borderRadius: '0 4px 4px 4px',
            boxShadow: '0 1px 2px rgba(17,17,17,.18), 0 8px 22px rgba(17,17,17,.16)',
          }}>
            {frontArt ? (
              /* An archive print is MOUNTED WITH A MARGIN and never cropped
                 (her answer 14); everything else runs to the edge. */
              <img
                src={frontArt}
                alt={
                  isArchive
                    ? `Front of the card: ${note.archiveTitle ?? 'an archive print'}`
                    : design
                      ? `Front of the card: ${design.title} by ${design.handle ?? design.artist}`
                      : 'Front of the card: your photo'
                }
                style={isArchive
                  ? { display: 'block', width: '100%', height: '100%', objectFit: 'contain', padding: '7%', boxSizing: 'border-box', background: '#FFFFFF' }
                  : { display: 'block', width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              <div style={{ width: '100%', height: '100%', background: design?.bg ?? 'var(--selected-fill)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ fontSize: '13px', fontFamily: 'var(--font-body)', color: 'var(--ink-mid)' }}>{design?.title ?? 'Your card'}</span>
              </div>
            )}
          </div>
        ) : (
          <div style={{
            borderRadius: '0 4px 4px 4px', overflow: 'hidden',
            boxShadow: '0 1px 2px rgba(17,17,17,.18), 0 8px 22px rgba(17,17,17,.16)',
          }}>
            <CardBackPreview
              message={displayNoteText ?? ''}
              fontChoice={note.fontChoice}
              messageNode={note.fontChoice === 'FLOWER' ? <FlowerText text={note.noteText ?? ''} size={24} /> : undefined}
              info={isArchive
                ? { title: note.archiveTitle ?? undefined, artist: note.archiveCredit ?? undefined, edition: 'From the Archives' }
                : design
                  ? { title: design.title, artist: design.artist, handle: design.handle }
                  : {}}
              recipientName={note.recipientName}
              username={user?.username ? `@${user.username}` : user?.displayName}
            />
          </div>
        )}
        </PinchZoom>
        <div style={{ marginTop: '10px', display: 'flex', justifyContent: 'flex-end' }}>
          <button onClick={onEditNote} style={{
            minHeight: '32px', padding: 0, background: 'none', border: 'none', cursor: 'pointer',
            fontFamily: 'var(--font-body)', fontSize: '12px', fontWeight: 700, letterSpacing: '0.1em', color: 'var(--ink)',
          }}>EDIT NOTE</button>
        </div>
      </div>

      {/* The mailing details live in the outline box now (Dec 1): white,
          a thin oxblood outline, and the slate block shadow. */}
      <div style={{ height: '32px' }} />
      <div className="tn-flat" style={{ position: 'relative', padding: '6px 18px 14px', boxShadow: SLATE_SHADOW }}>
        <div style={{ ...detailRow, borderBottom: RULE }}>
          <span style={{ fontSize: '13px' }}>To</span>
          <b style={{ fontSize: '15px' }}>{note.recipientName}</b>
          {canEditRecipient && (
            <button onClick={onEditRecipient} style={{
              marginLeft: 'auto', minHeight: '44px', padding: 0, background: 'none', border: 'none', cursor: 'pointer',
              display: 'flex', alignItems: 'center',
              fontFamily: 'var(--font-body)', fontSize: '12px', fontWeight: 700, letterSpacing: '0.1em', color: 'var(--ink)',
            }}>EDIT</button>
          )}
        </div>
        {/* Schedule it, her pick A (Dec 18 night): SEND NOW or PICK A DAY.
            The calendar is a real date field laid invisibly over the pill,
            so one tap opens the phone's own picker; once chosen the pill
            shows the day, with an x to go back to Send now. */}
        <div style={{ padding: '12px 0 10px', borderBottom: RULE }}>
          <div role="radiogroup" aria-label="When to mail" style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
            <ChoicePill flash role="radio" aria-checked={!scheduleDate} selected={!scheduleDate} onClick={() => { setScheduleDate(''); setMailWhen('now') }}>SEND NOW</ChoicePill>
            <span style={{ position: 'relative', display: 'inline-flex' }}>
              <ChoicePill flash role="radio" aria-checked={!!scheduleDate} selected={!!scheduleDate} tabIndex={-1} aria-hidden style={{ pointerEvents: 'none' }}>
                {scheduleDate
                  ? <span style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingRight: '18px' }}>{new Date(`${scheduleDate}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toUpperCase()}</span>
                  : 'PICK A DAY'}
              </ChoicePill>
              <input type="date" aria-label="Pick the day it should land" value={scheduleDate} min={minScheduleDate} max={maxScheduleDate}
                onChange={(e) => { setScheduleDate(e.target.value); setMailWhen(e.target.value ? 'schedule' : 'now') }}
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer', fontSize: '16px', border: 0, padding: 0, margin: 0 }} />
              {scheduleDate && (
                <button aria-label="Clear the day, send now instead" onClick={() => { setScheduleDate(''); setMailWhen('now') }} style={{
                  position: 'absolute', right: '6px', top: '50%', transform: 'translateY(-50%)', zIndex: 2, width: '32px', height: '32px',
                  border: 0, background: 'none', padding: 0, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <svg aria-hidden width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#111111" strokeWidth="3.4" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
                </button>
              )}
            </span>
          </div>
          {scheduleDate && (
            <p style={{ margin: '10px 0 0', fontSize: '12px', fontFamily: 'var(--font-body)', color: 'var(--ink)' }}>We aim to land it that day.</p>
          )}
        </div>
        {note.voiceDataUrl && (
          <div style={{ ...detailRow, borderBottom: RULE }}>
            <span style={{ fontSize: '13px' }}>Voice note</span>
            <b style={{ marginLeft: 'auto', fontSize: '15px' }}>🎤 {formatSeconds(note.voiceDuration ?? 0)} · they scan to hear it</b>
          </div>
        )}
        <div style={detailRow}>
          <span style={{ fontSize: '13px' }}>This card</span>
          <b style={{ marginLeft: 'auto', fontSize: '15px' }}>{allowanceLine}</b>
        </div>
        <p style={{ margin: 0, padding: '12px 0 2px', borderTop: RULE, fontSize: '13px', lineHeight: 1.5, fontFamily: 'var(--font-body)', color: 'var(--ink)' }}>
          {mailWhen === 'schedule' ? 'You can edit it until it mails.' : 'You can edit it for 2 hours after you send.'}
        </p>
      </div>

      {error && (
        <div style={{ background: 'var(--error-pale)', border: '1.5px dashed var(--error)', color: 'var(--error)', padding: '12px 16px', marginTop: '14px', fontSize: '14px', lineHeight: 1.5, fontFamily: 'var(--font-body)' }}>
          {error}
          {/* No address? Don't dead-end — text them for it (Emerald, Oct 18) */}
          {/address/i.test(error) && (
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: '10px' }}>
              <RingButton h={46} fs={12} pad={20} onClick={() => askForAddressByText(note.recipientName?.split(' ')[0])}>
                TEXT THEM FOR THEIR ADDRESS
              </RingButton>
            </div>
          )}
        </div>
      )}

      {outOfCards && (
        <div style={{ background: 'var(--error-pale)', border: '1.5px dashed var(--error)', padding: '12px 16px', marginTop: '14px', fontSize: '14px', lineHeight: 1.5, fontFamily: 'var(--font-body)', color: 'var(--error)' }}>
          You've sent all your cards for this month. More unlock on the 1st, or add one now.
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: '10px' }}>
            <RingButton h={46} fs={12} pad={20} disabled={buying} onClick={buyExtraCard}>
              {buying ? 'OPENING…' : 'ADD AN INDIVIDUAL CARD · $8'}
            </RingButton>
          </div>
        </div>
      )}

      {/* MAIL IT on the black button (with SAVE DRAFT beside it on the
          white one — side by side, never stacked, only as wide as their
          words). h 58, border 0 29px, fs 14 — verbatim from preview.html */}
      <div style={{ marginTop: '32px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '12px' }}>
        {!editingNoteId && (
          <InkButton chrome="white" h={58} fs={13} onClick={onSaveDraft}>SAVE DRAFT</InkButton>
        )}
        <InkButton chrome="black" h={58} fs={14} disabled={sending || outOfCards} onClick={handleSend}>
          {sending ? 'SENDING…' : editingNoteId ? 'SAVE CHANGES' : 'MAIL IT'}
        </InkButton>
      </div>
    </>
  )
}

