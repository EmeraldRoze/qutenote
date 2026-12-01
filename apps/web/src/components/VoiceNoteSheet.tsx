import { useEffect, useRef, useState } from 'react'
import DragSheet from './DragSheet'
import { feelSuccess } from '../lib/touchFeel'

// Record a voice note for a card (Emerald, Oct 23): the recipient scans the
// QR on the printed card and hears it. Max 60 seconds. The audio stays in
// memory as a data URL until MAIL IT uploads it with the note.
// Torn Paper round (Dec 1 revision): the mic sits in a big white paper
// circle with a dashed ring, a little bar waveform fills as you talk, and
// the two ways out are chrome pills side by side — START OVER (neon yellow)
// and ADD TO CARD (clear blue glass).

const MAX_SECONDS = 60

export interface VoiceNote {
  dataUrl: string
  duration: number // seconds
}

export function formatSeconds(s: number): string {
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
}

// WKWebView records audio/mp4; desktop browsers audio/webm. Pick what works.
function pickMime(): string {
  for (const m of ['audio/mp4', 'audio/webm', 'audio/mpeg']) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported?.(m)) return m
  }
  return ''
}

async function blobToDataUrl(blob: Blob, mime: string): Promise<string> {
  const raw: string = await new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(r.result as string)
    r.onerror = () => reject(r.error)
    r.readAsDataURL(blob)
  })
  // Normalize "audio/mp4;codecs=..." to the plain mime the server expects
  return `data:${mime};base64,${raw.slice(raw.indexOf(',') + 1)}`
}

// The package's chrome pill button (Dec 1), local to this sheet (the sheet
// lives in components/, so it keeps its own copy instead of reaching into
// pages/). Two finishes appear here: the neon yellow pill for START OVER and
// the clear blue glass pill for ADD TO CARD. The slice numbers come verbatim
// from the package; every strip is 164px tall, so the border widths scale
// from the slices (at h=56 they land on the package's exact 24/30 and 28/28).
const SHEET_PILLS = {
  neon: { img: '/tn/button-neon-yellow.png', r: 70, l: 88 },
  glassBlue: { img: '/tn/button-glass-blue.png', r: 82, l: 83 },
}

function SheetPill({ children, chrome = 'neon', disabled, onClick, ...rest }:
  React.ButtonHTMLAttributes<HTMLButtonElement> & { chrome?: keyof typeof SHEET_PILLS }) {
  const { img, r, l } = SHEET_PILLS[chrome]
  const h = 56
  const R = Math.round((r * h) / 164)
  const L = Math.round((l * h) / 164)
  return (
    <button disabled={disabled} onClick={onClick} {...rest} style={{
      border: 0, padding: 0, background: 'transparent', display: 'flex', minHeight: '44px',
      cursor: disabled ? 'not-allowed' : 'pointer', fontFamily: 'var(--font-body)',
      filter: 'drop-shadow(0 2px 2px rgba(74,36,36,.28)) drop-shadow(0 6px 8px rgba(74,36,36,.14))',
      opacity: disabled ? 0.45 : 1,
    }}>
      <span className="tn-pill" style={{
        height: `${h}px`, padding: '0 10px', fontSize: '13px', flexShrink: 0,
        fontFamily: 'var(--font-body)', textTransform: 'uppercase', letterSpacing: '.12em',
        borderStyle: 'solid', borderColor: 'transparent', borderWidth: `0 ${R}px 0 ${L}px`,
        borderImage: `url(${img}) 0 ${r} 0 ${l} fill / 0 ${R}px 0 ${L}px stretch`,
      }}>
        {children}
      </span>
    </button>
  )
}

// The bar waveform from the package's voice-note screen: fixed little bars,
// the lit share tracking how far into the minute you are.
const WAVE_HEIGHTS = [8, 14, 22, 30, 18, 26, 36, 20, 12, 28, 34, 16, 24, 10, 18, 26, 14, 30, 22, 12, 8, 16, 24, 10]

function Waveform({ fraction }: { fraction: number }) {
  const lit = Math.round(fraction * WAVE_HEIGHTS.length)
  return (
    <div aria-hidden style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px', height: '40px' }}>
      {WAVE_HEIGHTS.map((h, i) => (
        <span key={i} style={{ width: '4px', height: `${h}px`, background: 'var(--ink)', opacity: i < lit ? 0.85 : 0.25, flex: 'none' }} />
      ))}
    </div>
  )
}

export default function VoiceNoteSheet({ onDone, onClose }: {
  onDone: (v: VoiceNote) => void
  onClose: () => void
}) {
  const [phase, setPhase] = useState<'idle' | 'recording' | 'recorded'>('idle')
  const [seconds, setSeconds] = useState(0)
  const [error, setError] = useState('')
  const [playing, setPlaying] = useState(false)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const takeRef = useRef<VoiceNote | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  function cleanup() {
    if (timerRef.current) clearInterval(timerRef.current)
    timerRef.current = null
    recorderRef.current?.stream.getTracks().forEach((t) => t.stop())
    recorderRef.current = null
    audioRef.current?.pause()
  }
  useEffect(() => cleanup, [])

  async function startRecording() {
    setError('')
    let stream: MediaStream
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch {
      setError("QuteNote can't hear you. Allow the microphone in Settings and try again.")
      return
    }
    const mime = pickMime()
    const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined)
    recorderRef.current = rec
    chunksRef.current = []
    rec.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data) }
    rec.onstop = async () => {
      const baseMime = (rec.mimeType || mime || 'audio/mp4').split(';')[0]
      const blob = new Blob(chunksRef.current, { type: baseMime })
      stream.getTracks().forEach((t) => t.stop())
      if (blob.size === 0) { setPhase('idle'); setError("Nothing recorded, give it another go."); return }
      const dataUrl = await blobToDataUrl(blob, baseMime)
      takeRef.current = { dataUrl, duration: secondsRef.current }
      setPhase('recorded')
    }
    rec.start()
    setPhase('recording')
    setSeconds(0)
    secondsRef.current = 0
    timerRef.current = setInterval(() => {
      secondsRef.current += 1
      setSeconds(secondsRef.current)
      if (secondsRef.current >= MAX_SECONDS) stopRecording()
    }, 1000)
  }
  const secondsRef = useRef(0)

  function stopRecording() {
    if (timerRef.current) clearInterval(timerRef.current)
    timerRef.current = null
    if (recorderRef.current?.state === 'recording') recorderRef.current.stop()
  }

  function togglePlay() {
    const take = takeRef.current
    if (!take) return
    if (playing) { audioRef.current?.pause(); setPlaying(false); return }
    const a = new Audio(take.dataUrl)
    audioRef.current = a
    a.onended = () => setPlaying(false)
    a.play().catch(() => setError("Couldn't play that back."))
    setPlaying(true)
  }

  // The big round paper button with the dashed ring, from the package.
  const paperCircle: React.CSSProperties = {
    width: '132px', height: '132px', borderRadius: '50%', border: 0,
    background: 'var(--card)',
    boxShadow: '0 1px 2px rgba(74,36,36,.3), 0 10px 18px rgba(74,36,36,.2)',
    outline: '2px dashed var(--outline)', outlineOffset: '-8px',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    cursor: 'pointer', margin: '0 auto',
  }

  return (
    <DragSheet onClose={() => { cleanup(); onClose() }}>
        <div style={{ maxWidth: '480px', margin: '0 auto', textAlign: 'center' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '24px', lineHeight: 1.2, letterSpacing: '-0.01em', color: 'var(--ink)', margin: '0 0 6px' }}>
            {phase === 'recorded'
              ? <>How does it sound?</>
              : <>Say it out <span className="tn-scrap" style={{ backgroundColor: 'var(--btn)' }}>loud</span>.</>}
          </h2>
          <p style={{ fontFamily: 'var(--font-body)', fontSize: '15px', lineHeight: 1.5, color: 'var(--ink)', margin: '0 0 20px' }}>
            {phase === 'recorded'
              ? 'They hear it when they scan the little code on the card.'
              : 'Up to 60 seconds. They scan the card to hear you.'}
          </p>

          {phase === 'idle' && (
            <button aria-label="Start recording" onClick={startRecording} style={paperCircle}>
              <img className="tn-obj" src="/tn/mic.png" alt="" style={{ height: '96px', width: 'auto' }} />
            </button>
          )}

          {phase === 'recording' && (
            <>
              <button aria-label="Stop recording" onClick={stopRecording} style={paperCircle}>
                <img className="tn-obj" src="/tn/mic.png" alt="" style={{ height: '96px', width: 'auto' }} />
              </button>
              <div style={{ marginTop: '16px' }}>
                <Waveform fraction={seconds / MAX_SECONDS} />
              </div>
              <p aria-live="polite" style={{ fontFamily: 'var(--font-body)', fontSize: '22px', fontWeight: 700, letterSpacing: '.06em', color: 'var(--ink)', margin: '8px 0 0' }}>
                {formatSeconds(seconds)} <span style={{ fontWeight: 400, fontSize: '15px' }}>/ 1:00</span>
              </p>
              <p style={{ margin: '4px 0 0', fontSize: '13px', lineHeight: 1.5, fontFamily: 'var(--font-body)', color: 'var(--ink)' }}>
                Recording. Tap the mic to stop.
              </p>
            </>
          )}

          {phase === 'recorded' && (
            <>
              <button aria-label={playing ? 'Pause' : 'Play it back'} onClick={togglePlay} style={paperCircle}>
                {playing ? (
                  <svg aria-hidden width="36" height="36" viewBox="0 0 24 24" fill="var(--ink)"><rect x="6" y="5" width="4" height="14" rx="1.5" /><rect x="14" y="5" width="4" height="14" rx="1.5" /></svg>
                ) : (
                  <svg aria-hidden width="36" height="36" viewBox="0 0 24 24" fill="var(--ink)"><path d="M8 5.5v13l11-6.5z" /></svg>
                )}
              </button>
              <p style={{ fontFamily: 'var(--font-body)', fontSize: '15px', color: 'var(--ink)', margin: '12px 0 0' }}>
                <b>{formatSeconds(takeRef.current?.duration ?? 0)}</b> recorded
              </p>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center', justifyContent: 'center', marginTop: '18px' }}>
                <SheetPill chrome="neon" onClick={() => { takeRef.current = null; setPhase('idle'); setSeconds(0) }}>
                  START OVER
                </SheetPill>
                <SheetPill chrome="glassBlue" onClick={() => { if (takeRef.current) { feelSuccess(); cleanup(); onDone(takeRef.current) } }}>
                  ADD TO CARD
                </SheetPill>
              </div>
            </>
          )}

          {error && (
            <p style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: 'var(--error)', margin: '14px 0 0' }}>{error}</p>
          )}

          <p style={{ margin: '18px 0 0', fontSize: '13px', lineHeight: 1.5, fontFamily: 'var(--font-body)', color: 'var(--ink)', padding: '0 10px' }}>
            We print a little code on the back. They scan it and hear your voice.
          </p>
        </div>
    </DragSheet>
  )
}
