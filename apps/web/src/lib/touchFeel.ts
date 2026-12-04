// Touch-feel round (Emerald, Nov 29): haptics + tiny sounds for meaningful
// moments. Three rules from the playbook: the feedback must be caused by a
// real event (never decorative), all senses fire on the SAME beat, and less
// is more — over-feedback teaches people to ignore it.
//
// Haptics ride @capacitor/haptics (native taptic engine). The import is
// STATIC on purpose: a dynamic import() became its own chunk in the phone
// bundle and silently failed to load there (Dreambound, Nov 29). Every call
// still soft-fails, so web builds and plugin-less installs just stay silent.

import { isNativeApp } from './native'
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics'

/** The lightest tick — a fingertip on paper. Button presses. */
export function hapticTap() {
  if (!isNativeApp) return
  Haptics.impact({ style: ImpactStyle.Light }).catch(() => {})
}

/** A card snapping home, a style picked — the "click" of a detent. */
export function hapticSnap() {
  if (!isNativeApp) return
  Haptics.selectionChanged().catch(() => {})
}

/** Something real happened: status shared, voice on the card, note mailed. */
export function hapticSuccess() {
  if (!isNativeApp) return
  Haptics.notification({ type: NotificationType.Success }).catch(() => {})
}

/** Something refused. Paired with error copy, never alone. */
export function hapticWarn() {
  if (!isNativeApp) return
  Haptics.notification({ type: NotificationType.Warning }).catch(() => {})
}

// ── Sounds — synthesized, no files. Soft enough to feel, not perform. ──

let ctx: AudioContext | null = null
function audio(): AudioContext | null {
  try {
    if (!ctx) ctx = new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
    return ctx
  } catch {
    return null
  }
}

/** A soft paper tap: a breath of filtered noise, 30ms. */
export function soundTap() {
  const c = audio()
  if (!c) return
  const dur = 0.03
  const buf = c.createBuffer(1, c.sampleRate * dur, c.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length)
  const src = c.createBufferSource()
  src.buffer = buf
  const filter = c.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = 1800
  filter.Q.value = 0.8
  const gain = c.createGain()
  gain.gain.value = 0.045
  src.connect(filter).connect(gain).connect(c.destination)
  src.start()
}

/** A warm two-note blip for a real success. Short, low, woody. */
export function soundSuccess() {
  const c = audio()
  if (!c) return
  const now = c.currentTime
  for (const [freq, at] of [[523.25, 0], [783.99, 0.09]] as const) {
    const osc = c.createOscillator()
    osc.type = 'sine'
    osc.frequency.value = freq
    const gain = c.createGain()
    gain.gain.setValueAtTime(0, now + at)
    gain.gain.linearRampToValueAtTime(0.05, now + at + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + at + 0.22)
    osc.connect(gain).connect(c.destination)
    osc.start(now + at)
    osc.stop(now + at + 0.25)
  }
}

/** One beat, every sense together. */
export function feelTap() { hapticTap() }
export function feelSnap() { hapticSnap() }
export function feelSuccess() { hapticSuccess(); soundSuccess() }

// ── Press feel (Emerald, Dec 3) ───────────────────────────────────────────
// Every tappable thing shrinks the INSTANT a finger lands and springs back
// on release. The playbook is blunt about this: feedback belongs on
// pointer-DOWN, never on release, and the moment lag appears directness
// "falls off a cliff."
//
// Why JavaScript instead of :active — iOS only honours :active on elements
// it has decided are interactive, so our 9-slice pill buttons, gem buttons
// and whole-card tap targets were silently getting no press at all on her
// phone. A class we control always fires.
//
// Press depth scales with the object: a small pill squashes more than a big
// card, the way real things do.
let pressInstalled = false
export function installPressFeel(): void {
  if (pressInstalled || typeof window === 'undefined') return
  pressInstalled = true

  const SEL = 'button, [role="button"], a.qn-press'
  let held: HTMLElement | null = null
  let startX = 0
  let startY = 0

  const release = () => {
    if (!held) return
    held.classList.remove('qn-pressed')
    held.style.removeProperty('--qn-press')
    held = null
  }

  window.addEventListener('pointerdown', (e) => {
    const t = (e.target as HTMLElement | null)?.closest?.(SEL) as HTMLElement | null
    if (!t || t.hasAttribute('disabled') || t.classList.contains('qn-row')) return
    release()
    held = t
    startX = e.clientX
    startY = e.clientY
    // bigger surfaces move less — a card that squashed like a pill reads cheap
    const w = t.getBoundingClientRect().width
    const depth = w > 260 ? 0.99 : w > 150 ? 0.975 : 0.955
    t.style.setProperty('--qn-press', String(depth))
    t.classList.add('qn-pressed')
    hapticTap()
  }, { passive: true, capture: true })

  // drag away and the press lets go, exactly like a real button under a
  // finger that slides off it
  window.addEventListener('pointermove', (e) => {
    if (!held) return
    if (Math.abs(e.clientX - startX) > 12 || Math.abs(e.clientY - startY) > 12) release()
  }, { passive: true })

  for (const ev of ['pointerup', 'pointercancel', 'blur'] as const) {
    window.addEventListener(ev, release, { passive: true })
  }
  document.addEventListener('visibilitychange', release)
}
