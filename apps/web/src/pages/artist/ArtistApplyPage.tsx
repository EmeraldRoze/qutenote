import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../lib/api'
import { uploadPhoto } from '../../lib/uploadPhoto'
import { trackFunnel } from '../../lib/analytics'
import QIcon from '../../components/QIcon'

// Become a QuteNote artist, step 1 of 3. Torn Paper round, December 1
// revision: structure, spacing and copy come from
// QuteNote-TornPaper/screens/artist-apply.html (yellow caret back button,
// full-bleed sheet, neon yellow pill, more breathing room).
//
// Emerald, Oct 26: no SMS or ID service for now, we take the phone number
// and she verifies people by looking at their portfolio. The rights checkbox
// is what actually matters legally, so it stays required.

const col: React.CSSProperties = {
  width: '100%', maxWidth: '480px', margin: '0 auto', padding: '0 16px 34px', boxSizing: 'border-box',
}
const sheetShadow = 'drop-shadow(0 6px 12px rgba(17,17,17,.10))'
const pillShadow = 'drop-shadow(0 2px 2px rgba(17,17,17,.28)) drop-shadow(0 6px 8px rgba(17,17,17,.14))'
const chipShadow = 'drop-shadow(0 1px 1px rgba(17,17,17,.25))'

const fieldRow: React.CSSProperties = {
  display: 'flex', flexDirection: 'column', gap: '3px', padding: '11px 0',
  borderBottom: '1.5px dashed var(--outline)',
}
const fieldLabel: React.CSSProperties = {
  fontSize: '11px', fontWeight: 700, letterSpacing: '.14em', textTransform: 'uppercase', color: 'var(--ink)',
}
const fieldInput: React.CSSProperties = {
  border: 0, outline: 'none', background: 'transparent', padding: '2px 0',
  fontFamily: 'inherit', fontSize: '17px', color: 'var(--ink)', width: '100%',
}

const BIO_MAX = 140

export default function ArtistApplyPage() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [city, setCity] = useState('')
  const [bio, setBio] = useState('')
  const [link, setLink] = useState('')
  const [phone, setPhone] = useState('')
  // Starts UNCHECKED, on purpose (Emerald, Nov 18). It was ticked for you the
  // moment the page opened, which makes the promise worthless: nobody can be
  // said to have confirmed the work is theirs if they never touched it.
  const [rights, setRights] = useState(false)
  const [samples, setSamples] = useState<string[]>([])
  const [idPhoto, setIdPhoto] = useState('')
  const [uploadingAt, setUploadingAt] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const slotRef = useRef<number>(0)

  async function pickSample(slot: number) {
    slotRef.current = slot
    fileRef.current?.click()
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setUploadingAt(slotRef.current)
    setError('')
    try {
      const url = await uploadPhoto(file)
      if (slotRef.current === -1) {
        setIdPhoto(url)
      } else {
        setSamples((prev) => {
          const next = [...prev]
          next[slotRef.current] = url
          return next.filter(Boolean)
        })
      }
    } catch (err: any) {
      setError(`That picture didn't upload (${err?.message ?? 'unknown'}). Try another.`)
    } finally {
      setUploadingAt(null)
    }
  }

  async function submit() {
    setError('')
    if (!name.trim()) return setError('What name do you go by?')
    if (!city.trim()) return setError('Which city are you in?')
    if (!bio.trim()) return setError('Add a short bio.')
    if (!link.trim()) return setError('Add a portfolio link or your Instagram.')
    if (!rights) return setError('Please confirm the work is yours to sell.')
    setSaving(true)
    try {
      const isHandle = link.trim().startsWith('@') || !/[./]/.test(link)
      await api.post('/artists/apply', {
        artistName: name.trim(),
        city: city.trim(),
        bio: bio.trim(),
        instagram: isHandle ? link.trim() : undefined,
        portfolioUrl: isHandle ? undefined : link.trim(),
        phone: phone.trim() || undefined,
        // what they actually ticked, not a hardcoded yes
        rightsConfirmed: rights,
        sampleUploadIds: samples,
        idUploadId: idPhoto || undefined,
      })
      trackFunnel('artist', 'applied')
      navigate('/artist/sent', { replace: true })
    } catch (err: any) {
      setError(err?.response?.data?.error ?? "That didn't send. Try again.")
      setSaving(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', overflowX: 'clip', display: 'flex', flexDirection: 'column' }}>
      <div style={{ ...col, flex: 1, display: 'flex', flexDirection: 'column' }}>
        {/* Header row: yellow caret, tape step chip centered */}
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
                STEP 1 OF 3
              </span>
            </span>
          </div>
          <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', minWidth: '44px' }} />
        </div>

        {/* The one torn sheet on this screen: the application form, full bleed */}
        <div style={{ position: 'relative', marginTop: '18px' }}>
          <div style={{ position: 'relative', flex: 'none', margin: '0 -24px', filter: sheetShadow }}>
            <div className="tn-sheet tn-a" style={{ position: 'relative', padding: '20px 40px 22px' }}>
              <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '26px', lineHeight: 1.2, letterSpacing: '-0.01em' }}>
                Become a QuteNote <span className="tn-scrap" style={{ backgroundColor: '#EEFC4E' }}>artist</span>
              </h1>
              <div style={{ height: '8px', flex: 'none' }} />

              {/* Name and phone are ours, not in the design sheet: they wear
                  the same dashed rows so the sheet reads as one form. */}
              <label style={fieldRow}>
                <span style={fieldLabel}>Name</span>
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="The name you sell under" style={fieldInput} />
              </label>
              <label style={fieldRow}>
                <span style={fieldLabel}>City</span>
                <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Santa Fe, NM" autoComplete="address-level2" style={fieldInput} />
              </label>
              <label style={fieldRow}>
                <span style={fieldLabel}>Phone number</span>
                <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="(555) 123-4567" inputMode="tel" style={fieldInput} />
              </label>
              <label style={fieldRow}>
                <span style={{ ...fieldLabel, display: 'flex', justifyContent: 'space-between' }}>
                  <span>Short bio</span>
                  <span style={{ color: 'var(--ink-mid)' }}>{bio.length}/{BIO_MAX}</span>
                </span>
                <textarea
                  rows={2}
                  maxLength={BIO_MAX}
                  value={bio}
                  onChange={(e) => setBio(e.target.value.slice(0, BIO_MAX))}
                  placeholder="What you make, in a sentence or two."
                  style={{ ...fieldInput, resize: 'none', lineHeight: 1.4 }}
                />
              </label>
              <label style={{ ...fieldRow, borderBottom: 'none' }}>
                <span style={fieldLabel}>Portfolio or Instagram</span>
                <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="@yourhandle or a link" autoCapitalize="none" style={fieldInput} />
              </label>

              <div style={{ height: '14px', flex: 'none' }} />
              <p style={{ margin: '0 0 10px', fontSize: '11px', fontWeight: 700, letterSpacing: '.14em' }}>SAMPLE ARTWORK</p>
              <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={onFile} />
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '12px' }}>
                {[0, 1, 2].map((slot) => (
                  <button
                    key={slot}
                    onClick={() => pickSample(slot)}
                    aria-label={`Add sample artwork ${slot + 1}`}
                    style={{
                      aspectRatio: '1 / 1', border: '2px dashed var(--outline)', borderRadius: 0,
                      background: 'rgba(255,255,255,.6)', padding: 0, overflow: 'hidden',
                      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '4px',
                      fontFamily: 'inherit', fontSize: '12px', fontWeight: 700, color: 'var(--ink)', cursor: 'pointer',
                    }}
                  >
                    {samples[slot] ? (
                      <img src={samples[slot]} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : uploadingAt === slot ? (
                      'Adding…'
                    ) : (
                      <>
                        <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--ink)" strokeWidth="2" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
                        ADD
                      </>
                    )}
                  </button>
                ))}
              </div>
              <p style={{ margin: 0, fontSize: '13px', lineHeight: 1.5, marginTop: '8px' }}>
                Up to three pieces that show your style.
              </p>
            </div>
          </div>
          <img className="tn-obj" src="/tn/paint-palette.png" alt="" style={{ position: 'absolute', width: '78px', height: 'auto', zIndex: 3, right: '-6px', top: '-42px' }} />
        </div>

        <div style={{ height: '40px', flex: 'none' }} />

        {error && (
          <div className="tn-flat" style={{ color: 'var(--ink)', padding: '12px 16px', marginBottom: '14px', fontSize: '14px', lineHeight: 1.5, fontFamily: 'var(--font-body)' }}>
            {error}
          </div>
        )}

        {/* Photo ID: the design's "Verify your phone or ID" white card with the
            slate shadow. Ours actually takes the ID picture, so the added and
            adding states keep their words (Emerald, Oct 26: deleted once she
            reviews you, and that promise stays on the screen). */}
        <div className="tn-flat" style={{ position: 'relative', padding: '12px 14px', boxShadow: '5px 5px 0 #111111' }}>
          <button
            onClick={() => { slotRef.current = -1; fileRef.current?.click() }}
            style={{
              display: 'flex', alignItems: 'center', gap: '12px', minHeight: '56px', width: '100%',
              background: 'transparent', border: 0, padding: 0, cursor: 'pointer', textAlign: 'left',
              color: 'var(--ink)', fontFamily: 'inherit', textTransform: 'none', letterSpacing: 0, fontWeight: 400,
            }}
          >
            {idPhoto
              ? <img src={idPhoto} alt="" style={{ width: '54px', height: '36px', objectFit: 'cover', border: '1.5px solid var(--outline)', flex: 'none' }} />
              : (
                <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#111111" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}>
                  <rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" />
                </svg>
              )}
            <span style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
              <b style={{ fontSize: '15px' }}>
                {idPhoto ? 'ID added. Tap to swap.' : uploadingAt === -1 ? 'Adding…' : 'Verify your phone or ID'}
              </b>
              <span style={{ fontSize: '13px' }}>
                So we know every artist is real. Deleted once we review you.
              </span>
            </span>
            <QIcon name="chevron-right" size={16} />
          </button>
        </div>

        <div style={{ height: '30px', flex: 'none' }} />

        <div style={{ padding: '10px 14px', background: 'rgba(255,255,255,.7)' }}>
          <label style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', fontSize: '14px', lineHeight: 1.45, fontFamily: 'var(--font-body)' }}>
            <input type="checkbox" checked={rights} onChange={(e) => setRights(e.target.checked)} style={{ position: 'absolute', opacity: 0, width: '1px', height: '1px' }} />
            <span aria-hidden style={{
              width: '22px', height: '22px', flex: 'none', borderRadius: '4px', border: '1.5px solid var(--ink)',
              background: rights ? 'var(--btn)' : '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              {rights && <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>}
            </span>
            <span>This work is mine, and I have the right to sell prints of it.</span>
          </label>
        </div>

        <div style={{ marginTop: 'auto', paddingTop: '18px', display: 'flex', justifyContent: 'center' }}>
          <button
            onClick={submit}
            disabled={saving}
            style={{
              border: 0, background: 'transparent', padding: 0, display: 'flex', minHeight: '44px',
              cursor: saving ? 'default' : 'pointer', fontFamily: 'inherit', filter: pillShadow, opacity: saving ? 0.7 : 1,
            }}
          >
            <span className="tn-pill" style={{
              height: '56px', padding: '0 6px', fontSize: '15px', flexShrink: 0,
              borderStyle: 'solid', borderColor: 'transparent', borderWidth: '0 28px',
              borderImage: 'url(/tn/button-black.png) 0 160 fill / 0 28px stretch',
              color: '#F5F0E3', textShadow: '0 1px 1px rgba(0,0,0,.7)',
              fontFamily: 'inherit', textTransform: 'uppercase', letterSpacing: '.12em',
            }}>
              {saving ? 'SENDING…' : 'SUBMIT APPLICATION'}
            </span>
          </button>
        </div>
      </div>
    </div>
  )
}
