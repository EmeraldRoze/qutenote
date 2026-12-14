import { useEffect, useRef, useState } from 'react'
import { api } from '../../lib/api'
import { H1, frame, StepHeader, BottomPill, RULED } from './artistWebUi'

// Step 3 of artist registration: the QuteNote Artist Partner Agreement (her
// PDF, Dec 13 2026), signed in the browser.
//  - The words come from the server (GET /artists/agreement), the same text
//    the signed PDF is drawn from.
//  - Everything they already typed fills itself in: credit (artist name +
//    Instagram), each card's title, file name and picture in Schedule A. They
//    only add the year (pre-filled) and any restrictions (optional).
//  - SIGN THE ARTIST AGREEMENT sits under the last line and stays locked
//    until they've scrolled to the bottom (her ask).
//  - The pop-up: consent checkbox, full legal name typed once (it is both
//    "Artist legal name" and the signature, shown live in Penjamin), today's
//    date, SIGN.

export interface AgreementCard {
  key: string        // card id, or the upload URL for a card not sent yet
  title: string
  url: string
  fileName?: string | null
  year?: number | null
  restrictions?: string | null
}

interface Agreement {
  version: string
  title: string
  subtitle: string
  parties: [string, string][]
  sections: { n: string; title: string; paras: string[] }[]
  scheduleIntro: string
  consent: string
}

export interface SignPayload {
  version: string
  legalName: string
  consent: true
  extras: Record<string, { year: number | null; restrictions: string }>
}

const label: React.CSSProperties = { fontSize: '9px', letterSpacing: '.2em', textTransform: 'uppercase', color: '#6B6B6B', margin: 0 }
const body: React.CSSProperties = { fontSize: '13px', lineHeight: 1.65, margin: '0 0 10px' }
const smallInput: React.CSSProperties = {
  width: '100%', boxSizing: 'border-box', border: 0, borderBottom: '1px solid #111111', background: 'transparent',
  fontFamily: 'inherit', fontSize: '16px', padding: '4px 0', color: '#111111', borderRadius: 0, outline: 'none',
}
const today = () => new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })

export default function ArtistAgreementStep({ cards, credit, onBack, onSign, source }: {
  cards: AgreementCard[]
  credit: string
  onBack: () => void
  onSign: (p: SignPayload) => Promise<void>   // throws with a message the pop-up shows
  source?: string // dev previews only: a local copy of the words
}) {
  const [doc, setDoc] = useState<Agreement | null>(null)
  const [loadError, setLoadError] = useState('')
  const thisYear = new Date().getFullYear()
  const [extras, setExtras] = useState<Record<string, { year: string; restrictions: string }>>(() =>
    Object.fromEntries(cards.map((c) => [c.key, { year: String(c.year ?? thisYear), restrictions: c.restrictions ?? '' }])))
  const [reachedEnd, setReachedEnd] = useState(false)
  // dev previews (source set) can open straight into the signing pop-up with ?open=1
  const demoOpen = !!source && new URLSearchParams(window.location.search).get('open') === '1'
  const [open, setOpen] = useState(demoOpen)
  const [consent, setConsent] = useState(demoOpen)
  const [name, setName] = useState(demoOpen ? 'Anthony Hurd' : '')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    (source ? fetch(source).then((r) => r.json()).then((j) => ({ data: j })) : api.get('/artists/agreement')).then((r: any) => setDoc(r.data.data)).catch(() => setLoadError("The agreement didn't load. Check your connection and reload."))
  }, [])

  // the button unlocks once the end of the agreement has been on screen
  useEffect(() => {
    const el = endRef.current
    if (!el || reachedEnd) return
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) setReachedEnd(true) }, { threshold: 0.6 })
    io.observe(el)
    return () => io.disconnect()
  }, [doc, reachedEnd])

  async function sign() {
    setError('')
    const n = name.trim().replace(/\s+/g, ' ')
    if (!consent) return setError('Tick the box to agree to sign electronically.')
    if (n.length < 3 || !n.includes(' ')) return setError('Type your full legal name, first and last.')
    for (const c of cards) {
      const y = extras[c.key]?.year.trim()
      if (y && (!/^\d{4}$/.test(y) || +y < 1900 || +y > thisYear)) return setError(`"${c.title || 'Untitled'}": the year looks off.`)
    }
    setBusy(true)
    try {
      await onSign({
        version: doc!.version, legalName: n, consent: true,
        extras: Object.fromEntries(cards.map((c) => [c.key, { year: extras[c.key]?.year.trim() ? Number(extras[c.key]!.year) : null, restrictions: extras[c.key]?.restrictions.trim() ?? '' }])),
      })
    } catch (e: any) {
      setError(e?.response?.data?.error ?? e?.message ?? "That didn't go through. Try again.")
      setBusy(false)
    }
  }

  if (loadError) return <div style={frame}><StepHeader step={3} onBack={onBack} /><p style={{ marginTop: '40px' }}>{loadError}</p></div>
  if (!doc) return <div style={frame}><p style={{ marginTop: '120px', textAlign: 'center' }}>Loading...</p></div>

  return (
    <div style={frame}>
      <StepHeader step={3} onBack={onBack} />
      {/* our standard torn white paper (her Dec 13 note). The Sheet's paper is one picture
          stretched to fit, which streaked over a page this long; qn-torn repeats instead. */}
      <div className="qn-torn" style={{ marginTop: '18px', padding: '24px 22px 26px' }}>
        <p style={{ ...label, marginTop: '8px' }}>Artist partners</p>
        <h1 style={{ ...H1, marginTop: '6px' }}>{doc.title}</h1>
        <p style={{ ...label, marginTop: '6px' }}>{doc.subtitle}</p>

        {/* the parties: the legal name fills in from the signature they type */}
        <div style={{ borderTop: RULED, borderBottom: RULED, margin: '20px 0 6px', padding: '6px 0' }}>
          {[doc.parties[0], ['Artist legal name', name.trim() || 'Filled in when you sign'] as [string, string], doc.parties[1], doc.parties[2]].map(([k, v]) => (
            <div key={k} style={{ display: 'grid', gridTemplateColumns: '108px 1fr', gap: '10px', padding: '8px 0' }}>
              <p style={label}>{k}</p>
              <p style={{ margin: 0, fontSize: '13px', lineHeight: 1.5, color: k === 'Artist legal name' && !name.trim() ? '#8A8A8A' : '#111111', fontStyle: k === 'Artist legal name' && !name.trim() ? 'italic' : 'normal' }}>{v}</p>
            </div>
          ))}
        </div>

        {doc.sections.map((s) => (
          <section key={s.n} style={{ borderBottom: RULED, padding: '16px 0 8px' }}>
            <p style={label}>{s.n}</p>
            <h2 style={{ margin: '2px 0 10px', fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '19px' }}>{s.title}</h2>
            {s.paras.map((p, i) => <p key={i} style={body}>{p}</p>)}
          </section>
        ))}

        {/* Schedule A, filled in from their cards */}
        <p style={{ ...label, marginTop: '24px' }}>Schedule A · Approved images</p>
        <p style={{ fontSize: '12px', fontStyle: 'italic', color: '#6B6B6B', lineHeight: 1.5, margin: '8px 0 14px' }}>{doc.scheduleIntro}</p>
        {cards.map((c, i) => (
          <div key={c.key} style={{ border: RULED, background: '#F7F5F0', padding: '14px', marginBottom: '12px' }}>
            <div style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
              <div className="tn-photo" style={{ flex: 'none' }}>
                <img src={c.url} alt="" style={{ display: 'block', maxWidth: '72px', maxHeight: '72px' }} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '17px' }}>Image {i + 1}</p>
                <p style={{ margin: '4px 0 0', fontSize: '13px', fontWeight: 700, overflowWrap: 'anywhere' }}>{c.title || 'Untitled'}</p>
                <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#6B6B6B', overflowWrap: 'anywhere' }}>{c.fileName || 'Your uploaded file'}</p>
                <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#6B6B6B', overflowWrap: 'anywhere' }}>Credit: {credit}</p>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '84px 1fr', gap: '14px', marginTop: '12px' }}>
              <label style={{ display: 'block' }}>
                <span style={label}>Year</span>
                <input inputMode="numeric" maxLength={4} value={extras[c.key]?.year ?? ''} aria-label={`Year for image ${i + 1}`}
                  onChange={(e) => setExtras((p) => ({ ...p, [c.key]: { ...p[c.key]!, year: e.target.value.replace(/\D/g, '') } }))} style={smallInput} />
              </label>
              <label style={{ display: 'block' }}>
                <span style={label}>Restrictions (optional)</span>
                <input maxLength={300} value={extras[c.key]?.restrictions ?? ''} placeholder="None" aria-label={`Restrictions for image ${i + 1}`}
                  onChange={(e) => setExtras((p) => ({ ...p, [c.key]: { ...p[c.key]!, restrictions: e.target.value } }))} style={smallInput} />
              </label>
            </div>
          </div>
        ))}

        <p style={{ ...label, marginTop: '22px' }}>Signatures</p>
        <div style={{ borderTop: RULED, marginTop: '8px', paddingTop: '10px' }}>
          <p style={{ margin: 0, fontSize: '13px', lineHeight: 1.6 }}><b>Artist:</b> you sign below.</p>
          <p style={{ margin: 0, fontSize: '13px', lineHeight: 1.6 }}><b>Mixtape Labs, LLC (QuteNote):</b> signed by Emerald Cohen, CEO, once your cards are approved. We email you the finished copy.</p>
        </div>
        <div ref={endRef} style={{ height: '8px' }} />
      </div>

      <BottomPill onClick={() => { setError(''); setOpen(true) }} disabled={!reachedEnd}>
        {reachedEnd ? 'SIGN THE ARTIST AGREEMENT' : 'SCROLL TO THE BOTTOM TO SIGN'}
      </BottomPill>

      {open && (
        <div role="dialog" aria-modal="true" aria-label="Sign the Artist Partner Agreement" onClick={() => !busy && setOpen(false)} style={{
          position: 'fixed', inset: 0, zIndex: 60, background: 'rgba(17,17,17,.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px',
        }}>
          <div onClick={(e) => e.stopPropagation()} style={{
            width: '100%', maxWidth: '420px', background: '#FFFFFF', borderRadius: '18px', padding: '22px 20px 18px', boxSizing: 'border-box',
            boxShadow: '0 20px 50px rgba(17,17,17,.35)', maxHeight: '90vh', overflowY: 'auto',
          }}>
            <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '22px' }}>Sign the agreement</h2>
            <label style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', fontSize: '13px', lineHeight: 1.55, cursor: 'pointer', marginTop: '16px' }}>
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} style={{ position: 'absolute', opacity: 0, width: '1px', height: '1px' }} />
              <span aria-hidden="true" style={{
                width: '22px', height: '22px', flex: 'none', borderRadius: '4px', border: '1.5px solid #111111',
                background: consent ? '#EEFC4E' : '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                {consent && <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#111111" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>}
              </span>
              <span>{doc.consent}</span>
            </label>
            <label style={{ display: 'block', marginTop: '18px' }}>
              <span style={label}>Full legal name</span>
              <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={120} placeholder="First and last name" style={{ ...smallInput, marginTop: '4px' }} />
            </label>
            {/* the signature, live, in Penjamin on a signature line */}
            <div style={{ marginTop: '18px' }}>
              <span style={label}>Signature</span>
              <div style={{ minHeight: '52px', borderBottom: '1px solid #111111', display: 'flex', alignItems: 'flex-end', padding: '0 4px 2px' }}>
                <span style={{ fontFamily: "'QN Penjamin', cursive", fontSize: '30px', lineHeight: 1.2, color: '#1B2A4A', overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>{name.trim()}</span>
              </div>
              <p style={{ margin: '6px 0 0', fontSize: '12px', color: '#6B6B6B' }}>Date: {today()}</p>
            </div>
            {error && <p role="alert" style={{ color: '#B3261E', fontSize: '13px', margin: '14px 0 0' }}>{error}</p>}
            <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
              <button type="button" onClick={() => setOpen(false)} disabled={busy} style={{
                flex: 1, height: '48px', borderRadius: '999px', border: '1.5px solid #111111', background: '#FFFFFF', cursor: 'pointer',
                fontFamily: 'inherit', fontSize: '12px', fontWeight: 700, letterSpacing: '.12em', color: '#111111',
              }}>CANCEL</button>
              <button type="button" onClick={sign} disabled={busy} style={{
                flex: 1.4, height: '48px', borderRadius: '999px', border: 0, background: '#111111', color: '#FFFFFF', cursor: 'pointer',
                fontFamily: 'inherit', fontSize: '12px', fontWeight: 700, letterSpacing: '.12em', opacity: busy ? 0.6 : 1,
              }}>{busy ? 'SIGNING...' : 'SIGN'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
