import { useEffect, useRef, useState } from 'react'
import { api } from '../../lib/api'
import { uploadPhoto } from '../../lib/uploadPhoto'
import { trackFeature, trackError, trackScreen } from '../../lib/analytics'
import QIcon from '../../components/QIcon'
import { Scrap, Tape, TapeButton, TAPE_CREAM, TAPE_YELLOW } from './SendFlow'

// Making your photo into a painting, on its own screen (Emerald, Nov 19:
// "it is weird that it all happens on this page... it needs to happen on its
// own screen"). Torn Paper round (Nov 30): the photo hangs in a white paper
// frame under a strip of tape, the looks are little paper tiles, and the two
// ways out are tape buttons side by side — RETAKE and WRITE ON IT.
//
// Three things she asked for and the reasons they matter:
//   - a BACK button, because the editing step had no way out;
//   - a way to CHANGE THE PHOTO without leaving (RETAKE), because the first
//     thing anyone does after seeing a painting they dislike is try another
//     photo;
//   - room to actually see the picture, which a strip squeezed under the
//     card carousel never had.
//
// WHY THE SLIDER IS FREE: each render costs real money, so the tiles are
// fixed samples and we paint ONCE. The slider cross-fades the painting back
// over the photo, which works only because the server has already pulled the
// two into register. Before that existed, every edge doubled.

// Pencil was cut on her call (Emerald, Nov 20: "i dont think its good").
export type Medium = 'watercolour' | 'oil' | 'ink' | 'risograph'

// Labels sized to FIT their tile whole (Emerald, Nov 20): "Oil paint" and
// the ampersand are hers, so no name ever ends in "…".
const MEDIA: { key: Medium; label: string }[] = [
  { key: 'watercolour', label: 'Watercolour' },
  { key: 'oil', label: 'Oil paint' },
  { key: 'ink', label: 'Pen & ink' },
  { key: 'risograph', label: 'Risograph' },
]

export default function PaintPhotoPage({ photoUrl, uploadId, onDone, onBack, onPhotoChanged }: {
  photoUrl: string
  uploadId: string
  /** Bake in whatever is on screen (painted or not) and move to writing. */
  onDone: (dataUrl: string | null, medium: Medium | null, strength: number) => Promise<void> | void
  onBack: () => void
  onPhotoChanged: (url: string, id: string) => void
}) {
  const [medium, setMedium] = useState<Medium | null>(null)
  const [painting, setPainting] = useState<string | null>(null)
  const [limits, setLimits] = useState({ max: 100, default: 75 })
  const [strength, setStrength] = useState(75)
  // Paintings already made on THIS screen, so flicking between styles never
  // re-renders (or re-bills) one we have (Emerald, Nov 20: "it doesn't
  // remember that it's already generated it"). Also keeps each style's
  // slider position. Cleared when the photo changes.
  const madeRef = useRef<Partial<Record<Medium, { url: string; max: number; default: number; strength: number }>>>({})
  // A live percent while the painting is made (Emerald, Nov 20). The model
  // reports nothing until it finishes, so this is a tuned estimate: it rises
  // quickly at first, slows as it nears the top, holds at 95 if the model is
  // having a slow day, and the finished painting is what completes it.
  const [progress, setProgress] = useState(0)
  const progressTimer = useRef<number | null>(null)
  function startProgress() {
    const t0 = Date.now()
    setProgress(1)
    stopProgress()
    progressTimer.current = window.setInterval(() => {
      const s = (Date.now() - t0) / 1000
      setProgress(Math.min(95, Math.round(100 * (1 - Math.exp(-s / 20)))))
    }, 400)
  }
  function stopProgress() {
    if (progressTimer.current !== null) { clearInterval(progressTimer.current); progressTimer.current = null }
  }
  useEffect(() => stopProgress, [])
  const [busy, setBusy] = useState(false)
  const [swapping, setSwapping] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => { trackScreen('/send/paint') }, [])

  // Which style the person is LOOKING AT right now. A render that finishes
  // in the background checks this before touching the screen, so wandering
  // off to another style mid-render is always allowed (Emerald, Nov 20:
  // "You should be able to click back even when it's in the middle of
  // processing") and the stray painting just lands quietly in madeRef.
  const mediumRef = useRef<Medium | null>(null)
  // The style currently cooking, and the photo it belongs to, so a render
  // that outlives a photo swap gets thrown away instead of cached wrongly.
  const inFlightRef = useRef<Medium | null>(null)
  const uploadIdRef = useRef(uploadId)
  uploadIdRef.current = uploadId

  async function choose(m: Medium) {
    if (busy && inFlightRef.current === m) {
      // Coming back to watch the one that is still cooking.
      mediumRef.current = m
      setMedium(m); setError(''); setPainting(null)
      return
    }
    const made = madeRef.current[m]
    if (made) {
      // Already made: switching to it is free and allowed any time, even
      // while a different style is still cooking.
      mediumRef.current = m
      setMedium(m); setError(''); setPainting(made.url)
      setLimits({ max: made.max, default: made.default }); setStrength(made.strength)
      return
    }
    if (busy) return // one render at a time; unmade styles wait their turn
    mediumRef.current = m
    inFlightRef.current = m
    setMedium(m); setError(''); setBusy(true); setPainting(null)
    startProgress()
    trackFeature('photo-paint', { medium: m })
    const forUpload = uploadId
    try {
      const r = await api.post(`/uploads/${uploadId}/paint`, { medium: m })
      if (uploadIdRef.current !== forUpload) return // photo changed mid-render
      const d = r.data.data
      madeRef.current[m] = { url: d.url, max: d.max, default: d.default, strength: d.default }
      if (mediumRef.current === m) {
        setPainting(d.url); setLimits({ max: d.max, default: d.default }); setStrength(d.default)
      }
    } catch (err: any) {
      const detail = err?.response?.data?.error ?? err?.message ?? 'unknown'
      trackError(`painting failed: ${detail}`, { medium: m })
      if (mediumRef.current === m) {
        setError(detail === 'Network Error'
          ? 'That one took too long and gave up. Try it again, or try another style.'
          : detail)
        mediumRef.current = null
        setMedium(null)
      }
    } finally { inFlightRef.current = null; setBusy(false); stopProgress() }
  }

  async function swapPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setSwapping(true); setError('')
    try {
      const url = await uploadPhoto(file)
      onPhotoChanged(url, url.split('/').pop() ?? '')
      madeRef.current = {} // new photo, nothing made for it yet
      mediumRef.current = null
      setPainting(null); setMedium(null)
    } catch (err: any) {
      setError("That photo didn't upload. Try another one.")
    } finally { setSwapping(false); e.target.value = '' }
  }

  // Draw the photo, then the painting over it at the chosen strength. The
  // canvas is sized from the PAINTING, because that is where the brush
  // texture lives and a smaller photo would throw it away before printing.
  useEffect(() => {
    if (!painting) return
    const canvas = canvasRef.current
    if (!canvas) return
    const base = new Image(); const art = new Image()
    base.crossOrigin = 'anonymous'; art.crossOrigin = 'anonymous'
    let loaded = 0
    const draw = () => {
      if (++loaded < 2) return
      canvas.width = Math.max(base.naturalWidth, art.naturalWidth)
      canvas.height = Math.max(base.naturalHeight, art.naturalHeight)
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(base, 0, 0, canvas.width, canvas.height)
      ctx.globalAlpha = strength / 100
      ctx.drawImage(art, 0, 0, canvas.width, canvas.height)
      ctx.globalAlpha = 1
    }
    base.onload = draw; art.onload = draw
    base.src = photoUrl; art.src = painting
  }, [painting, strength, photoUrl])

  // ONE forward action (Emerald, Nov 19). Whatever is on the screen is what
  // goes on the card: a painting if they picked one, their plain photo if
  // they did not. No separate "use this" versus "keep my photo" decision,
  // because the picture in front of them already answers it.
  async function next() {
    const canvas = canvasRef.current
    setSaving(true)
    try {
      if (painting && medium && canvas) {
        await onDone(canvas.toDataURL('image/jpeg', 0.92), medium, strength)
      } else {
        await onDone(null, null, 0)
      }
    } finally { setSaving(false) }
  }

  const tile = (selected: boolean, locked: boolean): React.CSSProperties => ({
    flex: 'none', width: '88px', border: 0, padding: '5px 5px 7px',
    background: 'var(--card)', cursor: locked ? 'default' : 'pointer',
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '5px',
    fontFamily: 'var(--font-body)', fontSize: '11px', fontWeight: 700, color: 'var(--ink)',
    boxShadow: '0 1px 2px rgba(74,36,36,.25), 0 6px 10px rgba(74,36,36,.15)',
    ...(selected ? { outline: '2px dashed var(--outline)', outlineOffset: '-3px' } : {}),
    textTransform: 'none', letterSpacing: 0, opacity: locked && !selected ? 0.5 : 1,
  })

  // A real full screen, not a section inside the send page (Emerald, Nov 19).
  // It sits OVER everything, on the calm light blue-gray paper.
  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 120,
      background: 'var(--paper)',
      display: 'flex', flexDirection: 'column',
      overflowY: 'auto',
      paddingTop: 'env(safe-area-inset-top)',
      paddingBottom: 'calc(env(safe-area-inset-bottom) + 8px)',
    }}>
      {/* The way back on the left, the screen's tape label dead center */}
      <div style={{ flex: 'none', display: 'grid', gridTemplateColumns: '44px 1fr 44px', alignItems: 'center', gap: '12px', padding: '8px 16px 0' }}>
        <button onClick={onBack} aria-label="Back" style={{
          width: '44px', height: '44px', borderRadius: '50%', background: 'var(--light-blush)',
          border: 'none', cursor: 'pointer', color: 'var(--ink)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none', padding: 0,
          boxShadow: '0 1px 2px rgba(74,36,36,.3), 0 6px 12px rgba(74,36,36,.18)',
        }}>
          <QIcon name="chevron-left" size={18} />
        </button>
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <Tape bg={TAPE_YELLOW} h={26} fs={11}>YOUR PHOTO</Tape>
        </div>
        <span />
      </div>
      <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={swapPhoto} />

      {/* Title block, with the camera peeking in from the right */}
      <div style={{ flex: 'none', position: 'relative', padding: '10px 16px 0', paddingRight: '96px' }}>
        <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '26px', lineHeight: 1.2, letterSpacing: '-0.01em', color: 'var(--ink)' }}>
          Paint your <Scrap>photo</Scrap>.
        </h1>
        <p style={{ margin: '4px 0 0', fontSize: '14px', lineHeight: 1.5, fontFamily: 'var(--font-body)', color: 'var(--ink)' }}>
          Pick a look. We'll print it on the front.
        </p>
        <img className="tn-obj" src="/tn/camera.png" alt="" style={{ position: 'absolute', width: '72px', height: 'auto', zIndex: 3, right: '16px', top: '-4px' }} />
      </div>

      {/* The picture hangs in a white paper frame under a strip of tape and
          takes whatever room is left over, no more. */}
      <div style={{ flex: '1 1 auto', minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '18px 16px 8px' }}>
        <div className="tn-photo" style={{
          position: 'relative', background: 'var(--card)', padding: '10px 10px 14px', boxSizing: 'border-box',
          maxWidth: '100%', display: 'flex',
        }}>
          <span aria-hidden className="tn-tape" style={{ position: 'absolute', top: '-10px', left: '50%', marginLeft: '-46px', width: '92px', height: '22px', backgroundColor: TAPE_CREAM, zIndex: 2 }} />
          {/* The picture is capped against the viewport (the frame has no
              height of its own to measure against), so the looks and the
              tape buttons always stay on screen. */}
          <canvas ref={canvasRef} style={{
            maxWidth: '100%', maxHeight: 'max(200px, calc(100vh - 470px))', width: 'auto', height: 'auto',
            objectFit: 'contain',
            display: painting ? 'block' : 'none',
          }} />
          {!painting && (
            <img src={photoUrl} alt="Your photo" style={{
              maxWidth: '100%', maxHeight: 'max(200px, calc(100vh - 470px))', width: 'auto', height: 'auto',
              objectFit: 'contain', display: 'block',
            }} />
          )}
        </div>
      </div>

      {/* What's happening, right under the picture and centred (Emerald,
          Nov 20). It keeps its height when empty so nothing jumps. */}
      <div style={{
        flex: 'none', minHeight: '20px', padding: '2px 16px 4px', textAlign: 'center',
        fontFamily: 'var(--font-body)', fontSize: '13px', color: 'var(--ink)',
      }}>
        {swapping ? 'Loading your photo…'
          : error ? <span style={{ color: 'var(--error)' }}>{error}</span>
          : painting ? `How painted: ${strength}%`
          : busy ? `Painting… ${progress}%`
          : ''}
      </div>

      {/* Everything else lives along the bottom, Instagram-style (her
          reference, Nov 19): the looks under the picture, and the ways
          forward beneath them. */}
      <div style={{ flex: 'none', padding: '0 14px' }}>
        {painting && (
          <input
            type="range" min={0} max={limits.max} value={strength}
            aria-label={`How painted, ${strength} percent`}
            onChange={(e) => {
              const v = Number(e.target.value)
              setStrength(v)
              if (medium && madeRef.current[medium]) madeRef.current[medium]!.strength = v
            }}
            style={{ width: '100%', margin: '0 0 8px', accentColor: 'var(--ink)' }}
          />
        )}

        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '8px' }}>
          <Tape bg={TAPE_CREAM} h={26} fs={11}>PICK A LOOK</Tape>
        </div>

        <div role="group" aria-label="Painting styles" style={{ display: 'flex', gap: '9px', overflowX: 'auto', padding: '3px 3px 6px' }}>
          {/* The photo as it came, so going back to no filter is one tap. */}
          <button onClick={() => { mediumRef.current = null; setPainting(null); setMedium(null); setError('') }}
            disabled={swapping} aria-pressed={!medium}
            style={tile(!medium, swapping)}>
            <img src={photoUrl} alt="" style={{ width: '100%', height: '82px', objectFit: 'cover', display: 'block' }} />
            <span style={{ display: 'block', whiteSpace: 'nowrap' }}>Original</span>
          </button>

          {MEDIA.map((m) => {
            const on = medium === m.key
            // While one style cooks, every style that already exists (and
            // the cooking one itself) stays tappable; only unmade ones wait.
            const locked = swapping || (busy && !madeRef.current[m.key] && inFlightRef.current !== m.key)
            return (
              <button key={m.key} onClick={() => choose(m.key)} disabled={locked} aria-pressed={on}
                style={tile(on, locked)}>
                <img src={`/paint-samples/${m.key}.jpg`} alt=""
                  style={{ width: '100%', height: '82px', objectFit: 'cover', display: 'block' }} />
                <span style={{ display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%' }}>{m.label}</span>
              </button>
            )
          })}
        </div>

        {/* The two ways out, side by side on tape */}
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', marginTop: '10px' }}>
          <TapeButton bg={TAPE_CREAM} h={56} fs={13} grow disabled={swapping} onClick={() => fileRef.current?.click()}>
            RETAKE
          </TapeButton>
          <TapeButton bg={TAPE_YELLOW} h={56} fs={13} grow disabled={saving || swapping || (busy && !painting)} onClick={next}>
            {saving ? 'SAVING…' : 'WRITE ON IT'}
          </TapeButton>
        </div>
      </div>
    </div>
  )
}
