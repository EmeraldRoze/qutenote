import { useEffect, useRef, useState } from 'react'
import { trackFeature, trackFunnel } from '../lib/analytics'
import { useHandwritingFontFace, HANDWRITING_FONT_FAMILY } from '../lib/handwriting/useHandwritingFontFace'
import { useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { SESSIONS, WORD_SESSIONS, ALL_CHARS, TOTAL_CHARS, charName, type WordSession } from '../lib/handwriting/alphabet'
import { HANDWRITING_CANVAS_SIZE, HANDWRITING_BASELINE_Y, FONT_COMPILER_VERSION, type GlyphStrokes, type Stroke, type Point } from '../lib/handwriting/compileFont'
import { segmentWord, toGlyphSpace } from '../lib/handwriting/segment'
import { WEB_BUILD } from '../lib/buildGuard'
import { fetchHandwritingProgress, saveHandwritingProgress } from '../lib/handwriting/api'
import DragSheet from '../components/DragSheet'

// Teach-your-handwriting, word edition (Emerald's Oct 17 idea): people write
// whole little words so their letters come out of real flow instead of stiff
// one-at-a-time drawing. The app slices each word into letters, shows the
// slice for approval, and a touch-up mode lets you redo any single letter.
// Torn Paper v2 (her Dec 1 package, screens/handwriting.html +
// handwriting-practice.html): yellow caret back with the title inline, the
// writing pad on the screen's one full-bleed torn sheet, pill buttons only
// as wide as their text, and captured words on little white paper scraps.

/* ── Torn-paper furniture shared by every screen here ── */

function TnHeader({ onBack, title, center }: { onBack: () => void; title?: React.ReactNode; center?: React.ReactNode }) {
  return (
    <div style={{ minHeight: '108px', boxSizing: 'border-box', paddingTop: '54px', flex: 'none', display: 'grid', gridTemplateColumns: '44px 1fr auto', alignItems: 'center', gap: '12px' }}>
      <button onClick={onBack} aria-label="Back" style={{
        flex: 'none', width: '44px', height: '44px', marginLeft: '-10px', border: 'none', background: 'transparent',
        cursor: 'pointer', color: '#111111', padding: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <img src="/tn/back-caret.png" alt="" style={{ width: '16px', height: '23px', display: 'block', filter: 'drop-shadow(0 1px 2px rgba(17,17,17,.3))' }} />
      </button>
      {title ? (
        <div style={{ display: 'flex', justifyContent: 'flex-start', minWidth: 0 }}>
          <h1 style={{ margin: 0, textAlign: 'left', fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '26px', lineHeight: 1.2, letterSpacing: '-0.01em', color: '#111111' }}>{title}</h1>
        </div>
      ) : (
        <div style={{ display: 'flex', justifyContent: 'center' }}>{center}</div>
      )}
      <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', minWidth: '44px' }} />
    </div>
  )
}

// The keyboard buttons (December 8 package, handwriting-practice.html):
// CLEAR & REWRITE on the WHITE button, SAVE on the BLACK one. This settles
// the Dec 1 flag: the design had put neon on CLEAR and the quiet finish on
// SAVE, which read backwards. The glass and neon pill finishes are retired.
const INK_ART = {
  white: { img: '/tn/button-white.png', slice: 130, color: '#111111', textShadow: '0 1px 0 rgba(255,255,255,.6)' },
  black: { img: '/tn/button-black.png', slice: 160, color: '#F5F0E3', textShadow: '0 1px 1px rgba(0,0,0,.7)' },
} as const

function PillButton({ label, finish, onClick, disabled }: {
  label: string; finish: keyof typeof INK_ART; onClick: () => void; disabled?: boolean
}) {
  const f = INK_ART[finish]
  return (
    <button onClick={onClick} disabled={disabled} style={{
      border: 0, background: 'transparent', padding: 0,
      display: 'flex', justifyContent: 'center', minHeight: '44px',
      cursor: disabled ? 'default' : 'pointer', opacity: disabled ? 0.5 : 1,
      filter: 'drop-shadow(0 2px 2px rgba(17,17,17,.28)) drop-shadow(0 6px 8px rgba(17,17,17,.14))',
    }}>
      <span className="tn-pill" style={{
        height: '56px', padding: '0 6px', fontSize: '13px', flexShrink: 0,
        fontFamily: 'var(--font-body)', textTransform: 'uppercase', letterSpacing: '.12em',
        color: f.color, textShadow: f.textShadow,
        borderStyle: 'solid', borderColor: 'transparent', borderWidth: '0 28px',
        borderImage: `url(${f.img}) 0 ${f.slice} fill / 0 28px stretch`,
      }}>{label}</span>
    </button>
  )
}

/* ── Shared ink-drawing helpers ── */

function drawStrokes(ctx: CanvasRenderingContext2D, strokes: Stroke[], liveStroke?: Stroke) {
  ctx.strokeStyle = '#111111'
  ctx.fillStyle = '#111111'
  ctx.lineWidth = 7
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const all = liveStroke ? [...strokes, liveStroke] : strokes
  for (const stroke of all) {
    if (stroke.length === 1) {
      ctx.beginPath()
      ctx.arc(stroke[0].x, stroke[0].y, 4, 0, Math.PI * 2)
      ctx.fill()
      continue
    }
    if (stroke.length < 2) continue
    ctx.beginPath()
    ctx.moveTo(stroke[0].x, stroke[0].y)
    for (const p of stroke.slice(1)) ctx.lineTo(p.x, p.y)
    ctx.stroke()
  }
}

/* ── The WORD canvas: wide, ruled, captures a whole word of ink ── */

const WORD_W = 640
const WORD_H = 280
const WORD_BASELINE = 200

function WordCanvas({ strokes, onDraw }: { strokes: Stroke[]; onDraw: (s: Stroke[]) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const drawingRef = useRef(false)
  const currentRef = useRef<Stroke>([])

  function redraw(liveStroke?: Stroke) {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    ctx.clearRect(0, 0, WORD_W, WORD_H)
    // baseline + a faint x-height guide
    ctx.strokeStyle = '#111111'
    ctx.setLineDash([5, 5])
    ctx.lineWidth = 1.5
    ctx.beginPath(); ctx.moveTo(0, WORD_BASELINE); ctx.lineTo(WORD_W, WORD_BASELINE); ctx.stroke()
    ctx.strokeStyle = '#CFCFCF'
    ctx.beginPath(); ctx.moveTo(0, WORD_BASELINE - 70); ctx.lineTo(WORD_W, WORD_BASELINE - 70); ctx.stroke()
    ctx.setLineDash([])
    drawStrokes(ctx, strokes, liveStroke)
  }

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const dpr = window.devicePixelRatio || 1
    canvas.width = WORD_W * dpr
    canvas.height = WORD_H * dpr
    canvas.getContext('2d')?.scale(dpr, dpr)
    redraw()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => { redraw() }, [strokes]) // eslint-disable-line react-hooks/exhaustive-deps

  function posFromEvent(e: React.PointerEvent): Point {
    const canvas = canvasRef.current!
    const rect = canvas.getBoundingClientRect()
    return { x: (e.clientX - rect.left) * (WORD_W / rect.width), y: (e.clientY - rect.top) * (WORD_H / rect.height) }
  }

  return (
    <canvas
      ref={canvasRef}
      style={{
        // The pad IS the torn sheet now: the sheet behind supplies the paper,
        // the canvas only carries the ink and the dashed guides.
        width: '100%', aspectRatio: `${WORD_W} / ${WORD_H}`, borderRadius: 0,
        background: 'transparent', border: 'none', touchAction: 'none', display: 'block',
      }}
      onPointerDown={(e) => {
        e.preventDefault()
        drawingRef.current = true
        currentRef.current = [posFromEvent(e)]
        canvasRef.current?.setPointerCapture(e.pointerId)
      }}
      onPointerMove={(e) => {
        if (!drawingRef.current) return
        currentRef.current.push(posFromEvent(e))
        redraw(currentRef.current)
      }}
      onPointerUp={() => {
        if (!drawingRef.current) return
        drawingRef.current = false
        if (currentRef.current.length >= 1) onDraw([...strokes, currentRef.current])
        currentRef.current = []
      }}
      onPointerLeave={() => {
        if (!drawingRef.current) return
        drawingRef.current = false
        if (currentRef.current.length >= 1) onDraw([...strokes, currentRef.current])
        currentRef.current = []
      }}
    />
  )
}

/* ── Word flow: write a word, pause, it slices and glides on — hands-free ── */

function WordFlow({ session, onSaved, glyphs, onBack }: {
  session: WordSession
  glyphs: GlyphStrokes
  onSaved: (merged: GlyphStrokes) => void
  onBack: () => void
}) {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [index, setIndex] = useState(0)
  const [strokes, setStrokes] = useState<Stroke[]>([])
  const [saving, setSaving] = useState(false)
  const [flash, setFlash] = useState<string | null>(null)
  const [retryNote, setRetryNote] = useState('')
  const [error, setError] = useState('')
  const timerRef = useRef<number | null>(null)
  const attemptsRef = useRef(0)
  const glyphsRef = useRef(glyphs)
  glyphsRef.current = glyphs

  const word = session.words[index]
  const isSingleMark = word.length === 1

  // No auto-slice any more (Emerald, Nov 3): the pen pausing used to grab the
  // word after 1.5s, which meant dots and second strokes got cut off. Nothing
  // is saved until she taps Save, so she can take as long as she likes.
  function disarm() {
    if (timerRef.current !== null) { window.clearTimeout(timerRef.current); timerRef.current = null }
  }
  useEffect(() => disarm, [])

  function onDraw(next: Stroke[]) {
    setStrokes(next)
    setError('')
  }

  useEffect(() => { trackFeature('handwriting-studio'); trackFunnel('handwriting', `start-${session.key}`) }, [session.key])

  async function finishWord(drawn: Stroke[], forWord: string, atIndex: number) {
    if (!drawn.length || saving) return
    setSaving(true)
    setError('')
    try {
      const result = segmentWord(drawn, forWord)
      // Quality gate: a letter whose ink is a crumb next to its word-mates
      // never overwrites anything (the broken-a bug). Suspect letters get
      // the word repeated — three repeats max, then Fix-one-letter later.
      const inkLen = (ss: Stroke[]) => ss.reduce((a, s) => {
        let d = 0
        for (let i = 1; i < s.length; i++) d += Math.hypot(s[i].x - s[i - 1].x, s[i].y - s[i - 1].y)
        return a + d
      }, 0)
      // A dot IS the letter for some of these, so the crumb gate must not
      // eat them (Emerald, Nov 3: "people should just be able to do a simple
      // dot for an i").
      const SMALL_INK = new Set(['i', 'j', '!', '.', ',', ':', ';', "'", '"', '?'])
      const lens = result.letters.map((l) => inkLen(l.strokes))
      const positive = lens.filter((v) => v > 0).sort((a, b) => a - b)
      const median = positive.length ? positive[Math.floor(positive.length / 2)] : 0
      const captured: GlyphStrokes = {}
      const smudged: string[] = []
      result.letters.forEach((letter, i) => {
        const ok = letter.strokes.length > 0
          && (forWord.length === 1 || SMALL_INK.has(letter.char) || lens[i] >= Math.max(30, median * 0.3))
        if (ok) captured[letter.char] = toGlyphSpace(letter.strokes, WORD_BASELINE)
        else smudged.push(letter.char)
      })
      const merged = await saveHandwritingProgress(
        glyphsRef.current, captured, `QuteNote-${user?.username ?? 'you'}-Handwriting`, { asAlternates: true })
      onSaved(merged)
      setStrokes([])
      // Retry smudged letters mid-list only. On the LAST word, finishing
      // means finishing — take what passed and head back to the overview
      // (Emerald, build 42: no lingering on “one more” after word 10).
      const isLastWord = atIndex + 1 >= session.words.length
      if (smudged.length && attemptsRef.current < 3 && !isLastWord) {
        attemptsRef.current += 1
        setRetryNote(`One more “${forWord}”, the ${smudged.join(' and ')} smudged.`)
        return
      }
      attemptsRef.current = 0
      setRetryNote('')
      setFlash(forWord)
      window.setTimeout(() => setFlash(null), 900)
      if (!isLastWord) setIndex(atIndex + 1)
      else { trackFunnel('handwriting', `done-${session.key}`); navigate('/handwriting', { replace: true }) }
    } catch {
      setError("That didn't save. Check your connection and write the word again.")
      setStrokes([])
    } finally {
      setSaving(false)
    }
  }

  return (
    <div style={{ maxWidth: '480px', width: '100%', margin: '0 auto', boxSizing: 'border-box', padding: '0 16px 34px', display: 'flex', flexDirection: 'column', flex: 1 }}>
      {/* Header: yellow caret + the session tape chip, level with it */}
      <TnHeader
        onBack={onBack}
        center={(
          <span style={{ display: 'inline-flex', filter: 'drop-shadow(0 1px 1px rgba(17,17,17,.25))' }}>
            <span className="tn-tape" style={{ height: '26px', padding: '0 14px', backgroundColor: 'rgba(186,218,255,.95)', fontSize: '11px', fontFamily: 'var(--font-body)' }}>
              {session.label} · {index + 1} of {session.words.length}
            </span>
          </span>
        )}
      />
      <div style={{ height: '6px', flex: 'none' }} />

      <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: isSingleMark || word.length <= 5 ? '64px' : '44px', lineHeight: 1.2, letterSpacing: '-0.01em', textAlign: 'center', color: '#111111' }}>
        {word}
      </h1>
      <div style={{ height: '20px', flex: 'none' }} />
      <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: '14px', lineHeight: 1.5, textAlign: 'center', color: '#111111' }}>
        {isSingleMark ? charName(session.key, word) : 'Write the whole word in one go, like you normally would.'}
      </p>
      <div style={{ height: '34px', flex: 'none' }} />

      {/* The writing pad: the screen's one torn sheet, full bleed */}
      <div style={{ position: 'relative', flex: 'none', margin: '0 -24px', filter: 'drop-shadow(0 6px 12px rgba(17,17,17,.10))' }}>
        <div className="tn-sheet tn-b" style={{ position: 'relative', padding: '10px 40px 10px' }}>
          <WordCanvas strokes={strokes} onDraw={onDraw} />
        </div>
      </div>

      <div style={{ height: '28px', flex: 'none' }} />
      <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: '13px', lineHeight: 1.5, textAlign: 'center', padding: '0 10px', minHeight: '20px', color: '#111111' }}>
        {saving
          ? 'Saving…'
          : retryNote
            ? retryNote
            : flash
            ? `✓ ${flash} saved`
            : strokes.length
              ? 'Done? Tap Save.'
              : isSingleMark
                ? 'Just tap for a dot.'
                : 'Sit the word on the dashed line. Flow is good, that is the whole point.'}
      </p>

      {error && <p style={{ margin: '12px 0 0', fontSize: '13px', fontFamily: 'var(--font-body)', fontWeight: 700, textAlign: 'center', color: 'var(--error)' }}>{error}</p>}

      {/* Two pills, side by side, centered at the bottom */}
      <div style={{ marginTop: 'auto', paddingTop: '32px', display: 'flex', gap: '12px', alignItems: 'center', justifyContent: 'center' }}>
        <PillButton label="CLEAR & REWRITE" finish="white" onClick={() => { disarm(); setStrokes([]) }} disabled={!strokes.length || saving} />
        {/* Save, not a pause: she decides when the word is finished
            (Emerald, Nov 3) */}
        <PillButton label={saving ? 'SAVING…' : 'SAVE'} finish="black" onClick={() => finishWord(strokes, word, index)} disabled={!strokes.length || saving} />
      </div>
    </div>
  )
}


/* ── Touch-up: redo one single letter the old way ── */

function FixLetter({ char, glyphs, onSaved, onClose }: {
  char: string
  glyphs: GlyphStrokes
  onSaved: (merged: GlyphStrokes) => void
  onClose: () => void
}) {
  const { user } = useAuth()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const drawingRef = useRef(false)
  const currentRef = useRef<Stroke>([])
  const [strokes, setStrokes] = useState<Stroke[]>([])
  const [saving, setSaving] = useState(false)
  const S = HANDWRITING_CANVAS_SIZE

  function redraw(liveStroke?: Stroke) {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    ctx.clearRect(0, 0, S, S)
    ctx.strokeStyle = '#111111'
    ctx.setLineDash([5, 5])
    ctx.lineWidth = 1.5
    ctx.beginPath(); ctx.moveTo(0, HANDWRITING_BASELINE_Y); ctx.lineTo(S, HANDWRITING_BASELINE_Y); ctx.stroke()
    ctx.setLineDash([])
    drawStrokes(ctx, strokes, liveStroke)
  }

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const dpr = window.devicePixelRatio || 1
    canvas.width = S * dpr
    canvas.height = S * dpr
    canvas.getContext('2d')?.scale(dpr, dpr)
    redraw()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => { redraw() }, [strokes]) // eslint-disable-line react-hooks/exhaustive-deps

  function posFromEvent(e: React.PointerEvent): Point {
    const rect = canvasRef.current!.getBoundingClientRect()
    return { x: (e.clientX - rect.left) * (S / rect.width), y: (e.clientY - rect.top) * (S / rect.height) }
  }

  const sessionKey = SESSIONS.find((s) => s.chars.includes(char))?.key ?? 'punctuation'

  return (
    <DragSheet onClose={onClose}>
      <div style={{ textAlign: 'center' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '40px', fontWeight: 300, lineHeight: 1.25, margin: 0, color: '#111111' }}>{char}</h2>
        <p style={{ fontFamily: 'var(--font-body)', fontSize: '13px', lineHeight: 1.5, color: '#111111', margin: '0 0 12px' }}>{charName(sessionKey, char)}, redo just this one</p>
        <canvas
          ref={canvasRef}
          style={{ width: 'min(280px, 100%)', aspectRatio: '1', borderRadius: 0, background: '#FFFFFF', border: '1.5px dashed #111111', touchAction: 'none', display: 'block', margin: '0 auto' }}
          onPointerDown={(e) => { e.preventDefault(); drawingRef.current = true; currentRef.current = [posFromEvent(e)]; canvasRef.current?.setPointerCapture(e.pointerId) }}
          onPointerMove={(e) => { if (!drawingRef.current) return; currentRef.current.push(posFromEvent(e)); redraw(currentRef.current) }}
          onPointerUp={() => { if (!drawingRef.current) return; drawingRef.current = false; if (currentRef.current.length >= 1) setStrokes([...strokes, currentRef.current]); currentRef.current = [] }}
          onPointerLeave={() => { if (!drawingRef.current) return; drawingRef.current = false; if (currentRef.current.length >= 1) setStrokes([...strokes, currentRef.current]); currentRef.current = [] }}
        />
        <div style={{ display: 'flex', gap: '12px', marginTop: '14px', alignItems: 'center', justifyContent: 'center' }}>
          <PillButton label="CLEAR" finish="white" onClick={() => setStrokes([])} disabled={!strokes.length} />
          <PillButton
            label={saving ? 'SAVING…' : 'SAVE LETTER'}
            finish="black"
            disabled={!strokes.length || saving}
            onClick={async () => {
              if (!strokes.length || saving) return
              setSaving(true)
              try {
                const merged = await saveHandwritingProgress(glyphs, { [char]: strokes }, `QuteNote-${user?.username ?? 'you'}-Handwriting`)
                onSaved(merged)
                onClose()
              } finally {
                setSaving(false)
              }
            }}
          />
        </div>
      </div>
    </DragSheet>
  )
}

/* ── Overview: pick a word session, see progress, touch up letters ── */

export default function HandwritingPage() {
  const navigate = useNavigate()
  const { sessionKey } = useParams()
  const { user } = useAuth()
  const [glyphs, setGlyphs] = useState<GlyphStrokes | null>(null)
  const [fixing, setFixing] = useState<string | null>(null)
  const [redoWord, setRedoWord] = useState<string | null>(null)
  // reloadKey = glyphs: after any rewrite the fresh font swaps in right away
  const { ready: fontReady } = useHandwritingFontFace(undefined, glyphs)

  useEffect(() => {
    fetchHandwritingProgress().then((r) => {
      setGlyphs(r.glyphs)
      // Glyph processing improved since this font was saved? Recompile it once
      // from the stored strokes so old letters get the new polish automatically.
      const verKey = 'qn_hw_compiler_version'
      if (Object.keys(r.glyphs).length && Number(localStorage.getItem(verKey) ?? 0) < FONT_COMPILER_VERSION) {
        saveHandwritingProgress(r.glyphs, {}, `QuteNote-${user?.username ?? 'you'}-Handwriting`)
          .then(() => localStorage.setItem(verKey, String(FONT_COMPILER_VERSION)))
          .catch(() => {})
      }
    }).catch(() => setGlyphs({}))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const activeSession = WORD_SESSIONS.find((s) => s.key === sessionKey)

  if (activeSession) {
    if (glyphs === null) return null
    return (
      <div style={{ minHeight: '100vh', overflowX: 'clip', display: 'flex', flexDirection: 'column' }}>
        <WordFlow
          key={activeSession.key}
          session={activeSession}
          glyphs={glyphs}
          onSaved={setGlyphs}
          onBack={() => navigate('/handwriting', { replace: true })}
        />
      </div>
    )
  }

  // Rewriting one word from the "Your words" list — a tiny one-word session.
  if (redoWord && glyphs) {
    return (
      <div style={{ minHeight: '100vh', overflowX: 'clip', display: 'flex', flexDirection: 'column' }}>
        <WordFlow
          key={`redo-${redoWord}`}
          session={{ key: `redo-${redoWord}`, label: 'Rewrite', detail: 'Write it fresh, this take becomes the one your font uses', words: [redoWord] }}
          glyphs={glyphs}
          onSaved={(g) => { setGlyphs(g); setRedoWord(null) }}
          onBack={() => setRedoWord(null)}
        />
      </div>
    )
  }

  const doneCount = glyphs ? ALL_CHARS.filter((c) => glyphs[c]?.length).length : 0
  const writtenChars = glyphs ? ALL_CHARS.filter((c) => glyphs[c]?.length) : []
  const allDone = doneCount >= TOTAL_CHARS

  return (
    <div style={{ minHeight: '100vh', overflowX: 'clip', display: 'flex', flexDirection: 'column' }}>
      <div style={{ maxWidth: '480px', width: '100%', margin: '0 auto', boxSizing: 'border-box', padding: '0 16px 60px', display: 'flex', flexDirection: 'column', flex: 1 }}>
        <TnHeader
          onBack={() => navigate(-1)}
          title={<>Your <span className="tn-scrap" style={{ backgroundColor: '#EEFC4E' }}>handwriting</span></>}
        />

        {/* Her pen leans in from the right, just under the title */}
        <div style={{ position: 'relative', paddingRight: '70px' }}>
          <img className="tn-obj" src="/tn/pen-1.png" alt="" style={{ position: 'absolute', width: '62px', height: 'auto', zIndex: 3, right: '4px', top: '-8px' }} />
        </div>

        <div style={{ height: '26px', flex: 'none' }} />
        <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: '14px', lineHeight: 1.5, color: '#111111' }}>
          {allDone
            ? 'Yay, your handwriting is all learned! Go write a bunch of Qute Notes in it. Rewrite any word anytime to freshen it up.'
            : 'Write a few little words and QuteNote learns your real handwriting, flow and all, then turns it into your own font. Do it all now, or come back anytime.'}
          {' '}<span style={{ fontSize: '12px', color: '#6E6E6E' }}>· build {WEB_BUILD || 'dev'}</span>
        </p>
        <div style={{ height: '32px', flex: 'none' }} />

        {/* The sessions, on the screen's one torn sheet (full bleed) */}
        <div style={{ position: 'relative', flex: 'none', margin: '0 -24px', filter: 'drop-shadow(0 6px 12px rgba(17,17,17,.10))' }}>
          <div className="tn-sheet tn-c" style={{ position: 'relative', padding: '10px 40px 12px' }}>
            {WORD_SESSIONS.map((s, i) => {
              const sessionChars = SESSIONS.find((x) => x.key === s.key)?.chars ?? []
              const sessionDone = sessionChars.filter((c) => glyphs?.[c]?.length).length
              const complete = sessionDone === sessionChars.length
              return (
                <button
                  key={s.key}
                  className="qn-row"
                  onClick={() => navigate(`/handwriting/${s.key}`, { replace: true })}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '12px', width: '100%', minHeight: '64px',
                    padding: '10px 0', border: 'none', background: 'transparent', cursor: 'pointer',
                    borderBottom: i < WORD_SESSIONS.length - 1 ? '1.5px dashed #111111' : 'none',
                    textAlign: 'left', textTransform: 'none', letterSpacing: 0, fontWeight: 400, color: '#111111',
                  }}
                >
                  <span style={{ display: 'flex', flexDirection: 'column', gap: '2px', flex: 1 }}>
                    <b style={{ fontFamily: 'var(--font-body)', fontSize: '15px' }}>{s.label}</b>
                    <span style={{ fontFamily: 'var(--font-body)', fontSize: '13px', lineHeight: 1.4 }}>{s.detail} · {sessionDone} of {sessionChars.length}</span>
                  </span>
                  {complete ? (
                    <span className="tn-scrap" style={{ backgroundColor: '#EEFC4E', fontFamily: 'var(--font-body)', fontSize: '12px', fontWeight: 700, letterSpacing: '.12em' }}>✓ DONE</span>
                  ) : (
                    <span style={{ fontFamily: 'var(--font-body)', fontSize: '12px', fontWeight: 700, letterSpacing: '.12em', textTransform: 'uppercase' }}>
                      {sessionDone > 0 ? 'Continue' : 'Start'}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>

        {/* See every captured word in the real font; tap one to rewrite it */}
        {writtenChars.length > 0 && (
          <>
            <div style={{ height: '42px', flex: 'none' }} />
            <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '22px', lineHeight: 1.25, color: '#111111' }}>Your words</h2>
            <div style={{ height: '6px', flex: 'none' }} />
            <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: '13px', lineHeight: 1.5, color: '#111111' }}>
              This is how each word came out. Tap one to rewrite it.
            </p>
            <div style={{ height: '26px', flex: 'none' }} />
            <div key={String(fontReady)} style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
              {WORD_SESSIONS.flatMap((s) => s.words).filter((w) => w.length > 1).map((w) => (
                <button key={w} onClick={() => setRedoWord(w)} style={{
                  border: 0, background: '#FFFFFF', padding: '6px 14px 8px', minHeight: '44px',
                  fontFamily: `'${HANDWRITING_FONT_FAMILY}', 'Nothing You Could Do', cursive`, fontSize: '20px',
                  color: '#111111', cursor: 'pointer', textTransform: 'none', letterSpacing: 0, fontWeight: 400,
                  boxShadow: '0 1px 2px rgba(17,17,17,.25), 0 5px 9px rgba(17,17,17,.12)',
                }}>
                  {w}
                </button>
              ))}
            </div>
          </>
        )}

        {/* Touch-up: redo any single letter */}
        {writtenChars.length > 0 && (
          <>
            <div style={{ height: '42px', flex: 'none' }} />
            <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '22px', lineHeight: 1.25, color: '#111111' }}>Fix one letter</h2>
            <div style={{ height: '6px', flex: 'none' }} />
            <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: '13px', lineHeight: 1.5, color: '#111111' }}>
              One came out funky? Tap it and redo just that one.
            </p>
            <div style={{ height: '26px', flex: 'none' }} />
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
              {writtenChars.map((c) => (
                <button key={c} onClick={() => setFixing(c)} style={{
                  width: '44px', height: '44px', border: 0, background: '#FFFFFF', cursor: 'pointer',
                  fontFamily: 'var(--font-body)', fontSize: '18px', color: '#111111',
                  textTransform: 'none', letterSpacing: 0, fontWeight: 400,
                  boxShadow: '0 1px 2px rgba(17,17,17,.25), 0 5px 9px rgba(17,17,17,.12)',
                }}>
                  {c}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {fixing && glyphs && (
        <FixLetter char={fixing} glyphs={glyphs} onSaved={setGlyphs} onClose={() => setFixing(null)} />
      )}
    </div>
  )
}
