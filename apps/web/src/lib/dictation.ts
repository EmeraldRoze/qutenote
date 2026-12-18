import { useCallback, useEffect, useRef, useState } from 'react'
import { Capacitor, registerPlugin } from '@capacitor/core'

// In the iPhone app, the first TAP TO RECORD shows Apple's own Microphone and
// Speech Recognition pop-ups before anything listens (Emerald, Dec 18).
// Native side: TalkPermissionPlugin in ios/App/App/SceneDelegate.swift.
const TalkPermission = registerPlugin<{ request: () => Promise<{ state: 'granted' | 'denied' | 'restricted' }> }>('TalkPermission')
let askedApple: Promise<boolean> | null = null
function appleSaysYes(): Promise<boolean> {
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'ios') return Promise.resolve(true)
  // ask once per launch; iOS itself only ever shows each pop-up once, after
  // that it answers straight away with the saved choice
  askedApple ??= TalkPermission.request().then((r) => r.state === 'granted').catch(() => true)
  return askedApple
}

// Talk-to-type for the writing page (Emerald, Dec 17: "instead of typing
// people can just write it out with their voice"). The words land in the
// note as text you can fix. This is NOT the VOICE NOTE, which keeps the
// recording for the QR code.
//
// Ported from Dreambound, which runs the same browser speech engine inside
// its iPhone app. The hard-won rules come with it:
// - iOS stops listening on every pause, so we restart until the person taps
//   stop, with a cap of 30 restarts so nothing can loop forever.
// - A refused microphone never restarts (Dreambound once logged 786 errors
//   in nine seconds that way).
// - An old session is unhooked before a new one starts, or the two steal the
//   microphone back and forth.

type Rec = {
  continuous: boolean
  interimResults: boolean
  lang: string
  onresult: ((e: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
}

function makeRec(): Rec | null {
  const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec }
  const C = w.SpeechRecognition ?? w.webkitSpeechRecognition
  return C ? new C() : null
}

export function dictationSupported(): boolean {
  if (typeof window === 'undefined') return false
  const w = window as unknown as Record<string, unknown>
  return !!(w.SpeechRecognition || w.webkitSpeechRecognition)
}

/** onText gets the whole note each time: what was there before you started,
 *  plus everything said so far. */
export function useDictation(onText: (full: string) => void) {
  const [listening, setListening] = useState(false)
  const [problem, setProblem] = useState<null | 'refused' | 'unsupported' | 'busy'>(null)
  const recRef = useRef<Rec | null>(null)
  const baseRef = useRef('')
  const stoppedRef = useRef(true)
  const restartsRef = useRef(0)
  const onTextRef = useRef(onText)
  onTextRef.current = onText

  const retire = useCallback(() => {
    const old = recRef.current
    if (!old) return
    recRef.current = null
    old.onresult = null; old.onerror = null; old.onend = null
    try { old.stop() } catch { /* already stopped */ }
  }, [])

  const run = useCallback(() => {
    retire()
    const rec = makeRec()
    if (!rec) { setProblem('unsupported'); setListening(false); stoppedRef.current = true; return }
    rec.continuous = true
    rec.interimResults = true
    rec.lang = navigator.language || 'en-US'
    const isCurrent = () => recRef.current === rec
    let said = ''
    const join = (a: string, b: string) => (!a ? b : !b ? a : /\s$/.test(a) ? a + b : a + ' ' + b)
    rec.onresult = (e) => {
      if (!isCurrent()) return
      let text = ''
      for (let i = 0; i < e.results.length; i++) text += e.results[i][0].transcript
      said = text.trim()
      onTextRef.current(join(baseRef.current, said))
    }
    rec.onerror = (e) => {
      if (!isCurrent()) return
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { stoppedRef.current = true; setProblem('refused') }
      else if (e.error === 'audio-capture') { stoppedRef.current = true; setProblem('busy') }
    }
    rec.onend = () => {
      if (!isCurrent()) return
      // keep what this take heard, then carry on after iOS's pause-stop
      baseRef.current = join(baseRef.current, said)
      said = ''
      if (!stoppedRef.current && restartsRef.current < 30) { restartsRef.current++; run(); return }
      recRef.current = null
      stoppedRef.current = true
      setListening(false)
    }
    recRef.current = rec
    try { rec.start(); setListening(true) } catch { setListening(false); stoppedRef.current = true }
  }, [retire])

  const start = useCallback(async (currentText: string) => {
    setProblem(null)
    if (!(await appleSaysYes())) { askedApple = null; setProblem('refused'); return }
    baseRef.current = currentText
    stoppedRef.current = false
    restartsRef.current = 0
    run()
  }, [run])

  const stop = useCallback(() => {
    stoppedRef.current = true
    const rec = recRef.current
    if (rec) { try { rec.stop() } catch { retire(); setListening(false) } } else setListening(false)
  }, [retire])

  useEffect(() => () => { stoppedRef.current = true; retire() }, [retire])

  return { listening, problem, start, stop }
}
