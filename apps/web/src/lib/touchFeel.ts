// Touch-feel round (Emerald, Nov 29): haptics + tiny sounds for meaningful
// moments. Three rules from the playbook: the feedback must be caused by a
// real event (never decorative), all senses fire on the SAME beat, and less
// is more — over-feedback teaches people to ignore it.
//
// Haptics ride @capacitor/haptics (native taptic engine). Loaded lazily and
// every call soft-fails, so the web build and old dev installs without the
// plugin just stay silent.

import { isNativeApp } from './native'

type HapticsModule = typeof import('@capacitor/haptics')
let hapticsPromise: Promise<HapticsModule | null> | null = null
function loadHaptics(): Promise<HapticsModule | null> {
  if (!isNativeApp) return Promise.resolve(null)
  if (!hapticsPromise) {
    hapticsPromise = import('@capacitor/haptics').catch(() => null)
  }
  return hapticsPromise
}

/** The lightest tick — a fingertip on paper. Button presses. */
export function hapticTap() {
  loadHaptics().then((m) => m?.Haptics.impact({ style: m.ImpactStyle.Light }).catch(() => {}))
}

/** A card snapping home, a style picked — the "click" of a detent. */
export function hapticSnap() {
  loadHaptics().then((m) => m?.Haptics.selectionChanged().catch(() => {}))
}

/** Something real happened: status shared, voice on the card, note mailed. */
export function hapticSuccess() {
  loadHaptics().then((m) => m?.Haptics.notification({ type: m.NotificationType.Success }).catch(() => {}))
}

/** Something refused. Paired with error copy, never alone. */
export function hapticWarn() {
  loadHaptics().then((m) => m?.Haptics.notification({ type: m.NotificationType.Warning }).catch(() => {}))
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
