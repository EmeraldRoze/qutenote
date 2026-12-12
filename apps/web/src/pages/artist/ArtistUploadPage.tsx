import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../lib/api'
import { trackFunnel } from '../../lib/analytics'
import { IDEAL_PX, MIN_PX } from '../../lib/printSpec'

// Step 2 of 3: your three cards. Torn Paper round, December 1 revision:
// structure, spacing and copy come from
// QuteNote-TornPaper/screens/artist-upload.html (yellow caret, full-bleed
// sheet, clear blue glass pill). The design's spec line STILL says "at least
// 1800 x 1200" — that number is stale; the real floor lives in lib/printSpec,
// so the sentence quotes printSpec instead.
//
// These are PRINT files, not previews, so they do not go through the usual
// photo shrink. We measure the file in the browser and refuse a small one
// before it is ever uploaded.
//
// THE NUMBERS, AND WHY THEY ARE TWO (Emerald, Nov 9 2026, "raise the artist
// minimum to whatever is feasible"). We print in-house now and Ryan's
// InDesign template is built at 600 DPI. Cards are 6x8 since Dec 12 2026
// (were 6x4); with 0.125in bleed that is 8.25 x 6.25in, so:
//   600 DPI = 4950 x 3750  — what we ask every artist for
//   300 DPI = 2475 x 1875  — the hard floor, below this it prints as mush
// The old floor was 1800 x 1200, which is 288 DPI: under the professional
// standard by a whisker.
//
// It is a floor AND a target rather than one hard 600 DPI rule because of who
// her artists are: iPad illustrators. Procreate caps layers by canvas size, so
// a huge number of working artists build card art at 300 DPI and physically
// cannot hand over 600. A 600 DPI wall would turn away good art. So anything
// between the two uploads fine and gets flagged as lower resolution for
// Emerald in the review desk and for Ryan in the print data.

const col: React.CSSProperties = {
  width: '100%', maxWidth: '480px', margin: '0 auto', padding: '0 16px 34px', boxSizing: 'border-box',
}
const sheetShadow = 'drop-shadow(0 6px 12px rgba(17,17,17,.10))'
const pillShadow = 'drop-shadow(0 2px 2px rgba(17,17,17,.28)) drop-shadow(0 6px 8px rgba(17,17,17,.14))'
const chipShadow = 'drop-shadow(0 1px 1px rgba(17,17,17,.25))'

// Numbers come from lib/printSpec so the card's measurements live in one file.
const MIN_LONG = MIN_PX.w
const MIN_SHORT = MIN_PX.h
const IDEAL_LONG = IDEAL_PX.w
const IDEAL_SHORT = IDEAL_PX.h

interface CardDraft { title: string; uploadId: string; url: string; width: number; height: number; status?: string }

export default function ArtistUploadPage() {
  const navigate = useNavigate()
  const [cards, setCards] = useState<CardDraft[]>([])
  const [rights, setRights] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(true)
  const fileRef = useRef<HTMLInputElement>(null)
  const slotRef = useRef(0)

  useEffect(() => {
    api.get('/artists/me')
      .then((r) => {
        const profile = r.data.data
        if (!profile) { navigate('/artist/apply', { replace: true }); return }
        if (profile.status !== 'APPROVED') { navigate('/artist/sent', { replace: true }); return }
        setCards((profile.cards ?? []).map((c: any) => ({
          title: c.title, uploadId: c.uploadId, url: c.uploadId, width: c.width ?? 0, height: c.height ?? 0, status: c.status,
        })))
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [navigate])

  function addAt(slot: number) {
    slotRef.current = slot
    fileRef.current?.click()
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setError('')
    setBusy(true)
    try {
      const { width, height, dataUrl } = await readPrintFile(file)
      if (Math.max(width, height) < MIN_LONG || Math.min(width, height) < MIN_SHORT) {
        setError(`That file is ${width} by ${height}, too small to print. Cards need at least ${MIN_LONG} by ${MIN_SHORT}, and ${IDEAL_LONG} by ${IDEAL_SHORT} is what we'd love.`)
        return
      }
      // Printable, but not at the resolution the press is set up for. Say so
      // plainly and let them decide — it is their name on the card.
      if (Math.max(width, height) < IDEAL_LONG || Math.min(width, height) < IDEAL_SHORT) {
        setNotice(`That one is ${width} by ${height}, which will print fine. If you have a bigger export, ${IDEAL_LONG} by ${IDEAL_SHORT} prints sharper.`)
      } else {
        setNotice('')
      }
      const r = await api.post('/uploads', { dataUrl })
      const url = r.data.data.url as string
      setCards((prev) => {
        const next = [...prev]
        next[slotRef.current] = { title: next[slotRef.current]?.title ?? '', uploadId: url, url, width, height }
        return next
      })
    } catch (err: any) {
      setError(err?.response?.data?.error ?? `That file didn't go through (${err?.message ?? 'unknown'}).`)
    } finally {
      setBusy(false)
    }
  }

  async function submit() {
    setError('')
    const ready = cards.filter(Boolean)
    if (ready.length !== 3) return setError('Three cards, no more and no less.')
    if (ready.some((c) => !c.title.trim())) return setError('Every card needs a title.')
    if (!rights) return setError('Please confirm the work is yours to sell.')
    setBusy(true)
    try {
      await api.put('/artists/me/cards', {
        cards: ready.map((c) => ({ title: c.title.trim(), uploadId: c.uploadId, width: c.width, height: c.height })),
      })
      trackFunnel('artist', 'cards-submitted')
      navigate('/artist/payouts')
    } catch (err: any) {
      setError(err?.response?.data?.error ?? "That didn't send. Try again.")
      setBusy(false)
    }
  }

  const tag = (status?: string) => {
    if (!status) return null
    const approved = status === 'APPROVED'
    return (
      <span style={{ alignSelf: 'flex-start', display: 'inline-flex' }}>
        {/* B&W era (artist-upload.html): both status chips are baby blue */}
        <span className="tn-tape" style={{
          height: '24px', padding: '0 10px', fontSize: '10px',
          backgroundColor: 'rgba(186,218,255,.95)',
        }}>
          {approved ? 'APPROVED' : 'IN REVIEW'}
        </span>
      </span>
    )
  }

  const filledCount = cards.filter(Boolean).length

  return (
    <div style={{ minHeight: '100vh', overflowX: 'clip', display: 'flex', flexDirection: 'column' }}>
      <div style={{ ...col, flex: 1, display: 'flex', flexDirection: 'column' }}>
        <div style={{
          minHeight: '108px', boxSizing: 'border-box', paddingTop: '54px',
          display: 'grid', gridTemplateColumns: '44px 1fr auto', alignItems: 'center', gap: '12px',
        }}>
          <button onClick={() => navigate(-1)} aria-label="Back" style={{
            flex: 'none', width: '44px', height: '44px', marginLeft: '-10px', border: 'none', background: 'transparent',
            color: 'var(--ink)', cursor: 'pointer', padding: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <img src="/tn/back-caret.png" alt="" style={{ width: '16px', height: '23px', display: 'block', filter: 'drop-shadow(0 1px 2px rgba(17,17,17,.3))' }} />
          </button>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <span style={{ display: 'inline-flex', filter: chipShadow }}>
              <span className="tn-tape" style={{ height: '26px', padding: '0 14px', backgroundColor: 'rgba(186,218,255,.95)', fontSize: '11px' }}>
                STEP 2 OF 3
              </span>
            </span>
          </div>
          <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', minWidth: '44px' }} />
        </div>

        <input ref={fileRef} type="file" accept="image/jpeg,image/png" style={{ display: 'none' }} onChange={onFile} />

        {/* The one torn sheet on this screen: the three cards, full bleed */}
        <div style={{ position: 'relative', marginTop: '26px' }}>
          <div style={{ position: 'relative', flex: 'none', margin: '0 -24px', filter: sheetShadow }}>
            <div className="tn-sheet tn-b" style={{ position: 'relative', padding: '20px 40px 22px' }}>
              <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '26px', lineHeight: 1.2, letterSpacing: '-0.01em' }}>
                You&rsquo;re in! Add your <span className="tn-scrap" style={{ backgroundColor: '#EEFC4E' }}>cards</span>.
              </h1>
              <div style={{ height: '10px', flex: 'none' }} />

              {[0, 1, 2].map((slot) => {
                const card = cards[slot]
                if (!card) {
                  return (
                    <button
                      key={slot}
                      onClick={() => addAt(slot)}
                      aria-label={`Add card ${slot + 1}`}
                      style={{
                        width: '100%', minHeight: '96px', marginTop: '12px', border: '2px dashed var(--outline)',
                        borderRadius: 0, background: 'rgba(255,255,255,.6)', display: 'flex', alignItems: 'center',
                        justifyContent: 'center', gap: '8px', fontFamily: 'inherit', fontSize: '15px', fontWeight: 700,
                        color: 'var(--ink)', cursor: 'pointer', textTransform: 'none', letterSpacing: 0,
                      }}
                    >
                      <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--ink)" strokeWidth="2" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
                      {busy && slotRef.current === slot ? 'Adding…' : `Add your ${['first', 'second', 'third'][slot]} card`}
                    </button>
                  )
                }
                const lastFilled = slot === filledCount - 1 && filledCount === 3
                return (
                  <div key={slot} style={{ display: 'flex', gap: '14px', alignItems: 'center', padding: '10px 0', borderBottom: lastFilled ? 'none' : '1.5px dashed var(--outline)' }}>
                    <button
                      onClick={() => addAt(slot)}
                      aria-label={`Replace card ${slot + 1}`}
                      className="tn-photo"
                      style={{
                        position: 'relative', flex: 'none', width: '72px', boxSizing: 'border-box', padding: '4px',
                        background: '#FFFFFF', border: 0, borderRadius: 0, cursor: 'pointer',
                      }}
                    >
                      <img src={card.url} alt="" style={{ display: 'block', width: '100%', height: '86px', objectFit: 'contain' }} />
                    </button>
                    <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      <input
                        value={card.title}
                        aria-label="Card title"
                        onChange={(e) => setCards((prev) => {
                          const next = [...prev]
                          next[slot] = { ...next[slot], title: e.target.value }
                          return next
                        })}
                        placeholder="Give it a title"
                        style={{
                          border: 0, borderBottom: '1px solid var(--outline)', outline: 'none', background: 'transparent',
                          padding: '0 0 4px', fontFamily: 'inherit', fontSize: '16px', fontWeight: 700, color: 'var(--ink)', width: '100%',
                        }}
                      />
                      <span style={{ fontSize: '12px', color: 'var(--ink-mid)' }}>{card.width} × {card.height}</span>
                      {tag(card.status)}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
          <img className="tn-obj" src="/tn/emoji-party-face.png" alt="" style={{ position: 'absolute', width: '72px', height: 'auto', zIndex: 3, right: '-4px', top: '-40px' }} />
        </div>

        <div style={{ height: '42px', flex: 'none' }} />
        <p style={{ margin: 0, padding: '0 4px', fontSize: '13px', lineHeight: 1.5 }}>
          <b>Print-ready files only.</b> 4 × 6 inches, at least {MIN_LONG} × {MIN_SHORT} pixels, and {IDEAL_LONG} × {IDEAL_SHORT} prints sharper. JPG or PNG. We check every card before it goes live.
        </p>

        {error && (
          <div className="tn-flat" style={{ color: 'var(--ink)', padding: '12px 16px', marginTop: '14px', fontSize: '14px', lineHeight: 1.5, fontFamily: 'var(--font-body)' }}>
            {error}
          </div>
        )}
        {notice && (
          <div style={{ background: 'rgba(255,255,255,.7)', border: '1.5px dashed var(--outline)', color: 'var(--ink)', padding: '12px 16px', marginTop: '14px', fontSize: '14px', lineHeight: 1.5, fontFamily: 'var(--font-body)' }}>
            {notice}
          </div>
        )}

        <div style={{ height: '38px', flex: 'none' }} />
        <div className="tn-flat" style={{ position: 'relative', padding: '14px 16px', boxShadow: '5px 5px 0 #111111' }}>
          <label style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', fontSize: '14px', lineHeight: 1.45, fontFamily: 'var(--font-body)' }}>
            <input type="checkbox" checked={rights} onChange={(e) => setRights(e.target.checked)} style={{ position: 'absolute', opacity: 0, width: '1px', height: '1px' }} />
            <span aria-hidden style={{
              width: '22px', height: '22px', flex: 'none', borderRadius: '4px', border: '1.5px solid var(--ink)',
              background: rights ? 'var(--btn)' : '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              {rights && <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>}
            </span>
            <span>These are my original works, and I have the right to sell prints of them.</span>
          </label>
        </div>

        <div style={{ height: '24px', flex: 'none' }} />
        <div style={{ marginTop: 'auto', paddingTop: '18px', display: 'flex', justifyContent: 'center' }}>
          <button
            onClick={submit}
            disabled={busy || loading}
            style={{
              border: 0, background: 'transparent', padding: 0, display: 'flex', minHeight: '44px',
              cursor: busy ? 'default' : 'pointer', fontFamily: 'inherit', filter: pillShadow, opacity: busy ? 0.7 : 1,
            }}
          >
            <span className="tn-pill" style={{
              height: '56px', padding: '0 6px', fontSize: '15px', flexShrink: 0,
              borderStyle: 'solid', borderColor: 'transparent', borderWidth: '0 28px',
              borderImage: 'url(/tn/button-black.png) 0 160 fill / 0 28px stretch',
              color: '#F5F0E3', textShadow: '0 1px 1px rgba(0,0,0,.7)',
              fontFamily: 'inherit', textTransform: 'uppercase', letterSpacing: '.12em',
            }}>
              {busy ? 'WORKING…' : 'SUBMIT FOR REVIEW'}
            </span>
          </button>
        </div>
      </div>
    </div>
  )
}

// Read the file at full size and measure it. No shrinking: this is the file
// that gets printed.
function readPrintFile(file: File): Promise<{ width: number; height: number; dataUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('could not read that file'))
    reader.onload = () => {
      const dataUrl = String(reader.result)
      const img = new Image()
      img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight, dataUrl })
      img.onerror = () => reject(new Error('that file is not a picture this can read'))
      img.src = dataUrl
    }
    reader.readAsDataURL(file)
  })
}
