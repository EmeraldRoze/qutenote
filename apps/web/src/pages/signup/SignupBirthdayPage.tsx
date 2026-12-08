import { useEffect, useRef, useState } from 'react'
import { trackFunnel } from '../../lib/analytics'
import { clearSetupNext } from '../../lib/postAuthRoute'
import { useNavigate } from 'react-router-dom'
import { api } from '../../lib/api'
import { useAuth } from '../../context/AuthContext'

// Sign-up: birthday — Torn Paper v2 (Dec 1 2026, screens/birthday.html).
// The cake level with the yellow glass caret, one full-bleed torn sheet
// (real paper photo) holding the headline and the scroll wheel (the chosen
// row sits between two dashed lines), the mailbox reminder card as a rounded
// soft-shadow box, SAVE MY BIRTHDAY as the iridescent lilac pill and
// "Skip for now" at the bottom. Month, day and year on a scroll wheel
// (plain scroll-snap columns, no external deps). Birthday is OPTIONAL:
// SAVE MY BIRTHDAY saves via PUT /users/me, and "Skip for now" goes home.

const ROW = 36

const HEADER_PAD = 'max(calc(54px - env(safe-area-inset-top)), 0px)'

const col: React.CSSProperties = {
  width: '100%', maxWidth: '480px', margin: '0 auto', padding: '0 16px', boxSizing: 'border-box',
}
// Back button is the small yellow glass caret — no circle
const backBtn: React.CSSProperties = {
  flex: 'none', width: '44px', height: '44px', marginLeft: '-10px',
  border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--ink)',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
}
const backCaret: React.CSSProperties = {
  width: '16px', height: '23px', display: 'block',
  filter: 'drop-shadow(0 1px 1px rgba(17,17,17,.22))',
}
// Pill button: the photo finish is a border-image 9-slice on the span; the
// wrapper button stays semantic for the global touch-feel.
const pillBtn: React.CSSProperties = {
  border: 0, padding: 0, background: 'transparent', display: 'flex', minHeight: '44px',
  cursor: 'pointer', fontFamily: 'inherit', alignSelf: 'center',
  filter: 'drop-shadow(0 2px 2px rgba(17,17,17,.28)) drop-shadow(0 6px 8px rgba(17,17,17,.14))',
}
// December 8: the main action at the bottom of a screen is the BLACK
// keyboard button (address.html, birthday.html). The iridescent pill is
// retired; the name stays so the call sites read unchanged.
const pillIridescentLilac: React.CSSProperties = {
  height: '56px', padding: '0 6px', fontSize: '15px', flexShrink: 0,
  borderStyle: 'solid', borderColor: 'transparent',
  borderWidth: '0 28px',
  borderImage: 'url(/tn/button-black.png) 0 160 fill / 0 28px stretch',
  color: '#F5F0E3', textShadow: '0 1px 1px rgba(0,0,0,.7)',
  textTransform: 'uppercase', letterSpacing: '.12em',
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const THIS_YEAR = new Date().getFullYear()
const YEARS = Array.from({ length: 101 }, (_, i) => THIS_YEAR - 100 + i) // oldest → newest
const DAYS = Array.from({ length: 31 }, (_, i) => i + 1)

// One scroll-snap column of the wheel. The chosen row is whichever row sits
// between the dashed lines at the center; styling fades rows by distance.
function WheelColumn({ items, index, onChange, flex }: {
  items: (string | number)[]
  index: number
  onChange: (i: number) => void
  flex: number
}) {
  const ref = useRef<HTMLDivElement>(null)

  // Start scrolled to the initial selection
  useEffect(() => {
    if (ref.current) ref.current.scrollTop = index * ROW
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function handleScroll() {
    const el = ref.current
    if (!el) return
    const i = Math.min(items.length - 1, Math.max(0, Math.round(el.scrollTop / ROW)))
    if (i !== index) onChange(i)
  }

  return (
    <div
      ref={ref}
      onScroll={handleScroll}
      className="qn-wheel"
      style={{
        flex, height: `${ROW * 5}px`, overflowY: 'auto', scrollSnapType: 'y mandatory',
        position: 'relative', zIndex: 1, scrollbarWidth: 'none', msOverflowStyle: 'none' as any,
      }}
    >
      <div style={{ height: `${ROW * 2}px` }} />
      {items.map((it, i) => {
        const d = Math.abs(i - index)
        return (
          <div key={String(it)} style={{
            height: `${ROW}px`, display: 'flex', alignItems: 'center', justifyContent: 'center',
            scrollSnapAlign: 'center',
            fontSize: d === 0 ? '20px' : d === 1 ? '16px' : '14px',
            fontWeight: d === 0 ? 700 : 400,
            opacity: d === 0 ? 1 : d === 1 ? 0.5 : 0.25,
          }}>
            {it}
          </div>
        )
      })}
      <div style={{ height: `${ROW * 2}px` }} />
    </div>
  )
}

export default function SignupBirthdayPage() {
  const navigate = useNavigate()
  const { refreshUser } = useAuth()
  const [monthIdx, setMonthIdx] = useState(0) // January
  const [dayIdx, setDayIdx] = useState(0) // 1
  const [yearIdx, setYearIdx] = useState(YEARS.indexOf(2000))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function save() {
    setError('')
    setSaving(true)
    const mm = String(monthIdx + 1).padStart(2, '0')
    const dd = String(DAYS[dayIdx]).padStart(2, '0')
    try {
      await api.put('/users/me', { birthday: `${YEARS[yearIdx]}-${mm}-${dd}` })
      refreshUser()
      trackFunnel('setup', 'setup-complete')
      clearSetupNext()
      navigate('/home')
    } catch (err: any) {
      setError(err.response?.data?.error ?? 'Something went wrong. Try again.')
      setSaving(false)
    }
  }

  return (
    <div style={{ height: '100svh', overflow: 'hidden', display: 'flex', flexDirection: 'column', fontFamily: 'var(--font-body)', color: 'var(--ink)' }}>
      <style>{`.qn-wheel::-webkit-scrollbar{display:none}`}</style>

      <div style={{ ...col, position: 'relative', flex: 1, display: 'flex', flexDirection: 'column', paddingBottom: '34px' }}>
        <header style={{
          height: '108px', boxSizing: 'border-box', paddingTop: HEADER_PAD, flex: 'none',
          display: 'grid', gridTemplateColumns: '44px 1fr 44px', alignItems: 'center', gap: '12px',
        }}>
          <button onClick={() => navigate(-1)} aria-label="Back" style={backBtn}>
            <img src="/tn/back-caret.png" alt="" style={backCaret} />
          </button>
          <div />
          <div />
        </header>
        {/* the cake: centered, level with the back button */}
        <img
          className="tn-obj" src="/tn/cake-4.png" alt="" aria-hidden="true"
          style={{
            position: 'absolute', zIndex: 5, left: '50%', top: `calc(${HEADER_PAD} + 19px)`,
            transform: 'translate(-50%, -50%)', width: '112px', height: '109px',
          }}
        />

        <div style={{ position: 'relative', marginTop: '38px' }}>
          <div style={{
            position: 'relative', flex: 'none', margin: '0 -24px',
            filter: 'drop-shadow(0 6px 12px rgba(17,17,17,.10))',
          }}>
            <div className="tn-sheet tn-b" style={{ position: 'relative', padding: '20px 40px 22px' }}>
              <h1 style={{
                margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300,
                fontSize: '27px', lineHeight: 1.2, letterSpacing: '-0.01em',
              }}>
                When can we <span className="tn-scrap" style={{ backgroundColor: '#EEFC4E' }}>celebrate</span> you?
              </h1>
              <div style={{ height: '10px', flex: 'none' }} />
              <p style={{ margin: 0, fontSize: '15px', lineHeight: 1.5 }}>
                Some birthday wishes deserve to be held.
              </p>
              <div style={{ height: '10px', flex: 'none' }} />

              <div role="group" aria-label="Birthday" style={{ position: 'relative', display: 'flex', gap: '4px', padding: '6px 0' }}>
                {/* The chosen row sits between two dashed lines */}
                <span aria-hidden style={{
                  position: 'absolute', left: 0, right: 0, top: `${6 + ROW * 2}px`, height: `${ROW}px`,
                  borderTop: '1.5px dashed #111111', borderBottom: '1.5px dashed #111111', boxSizing: 'border-box',
                }} />
                <WheelColumn items={MONTHS} index={monthIdx} onChange={setMonthIdx} flex={1.6} />
                <WheelColumn items={DAYS} index={dayIdx} onChange={setDayIdx} flex={0.7} />
                <WheelColumn items={YEARS} index={yearIdx} onChange={setYearIdx} flex={1} />
              </div>
            </div>
          </div>
        </div>

        <div style={{ height: '32px', flex: 'none' }} />
        <div style={{ padding: '0 10px' }}>
          {/* shadow box: white, rounded, soft shadow, no outline (v2) */}
          <div style={{
            position: 'relative', padding: '12px 14px', backgroundColor: '#FFFFFF', borderRadius: '16px',
            boxShadow: '0 1px 2px rgba(17,17,17,.18), 0 8px 22px rgba(17,17,17,.16)',
          }}>
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
              <img src="/tn/mailbox-2.png" alt="" style={{ width: '44px', height: '44px', objectFit: 'contain', flex: 'none' }} />
              {/* the two sentences each get their own line, so the second "A"
                  never dangles at the end of the first (Emerald, Oct 25) */}
              <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.5, whiteSpace: 'pre-line' }}>
                {'A little reminder for your QTs.\nA little magic for your mailbox.'}
              </p>
            </div>
          </div>
        </div>

        {error && (
          <div style={{
            margin: '14px 0 0', padding: '10px 12px', background: 'var(--error-pale)',
            border: '1.5px solid var(--error)', color: 'var(--error)', fontSize: '14px', lineHeight: 1.4,
          }}>
            {error}
          </div>
        )}

        <div style={{ marginTop: 'auto', paddingTop: '18px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
          <button onClick={save} disabled={saving} style={{ ...pillBtn, cursor: saving ? 'not-allowed' : 'pointer', opacity: saving ? 0.7 : 1 }}>
            <span className="tn-pill" style={pillIridescentLilac}>
              {saving ? 'SAVING…' : 'SAVE MY BIRTHDAY'}
            </span>
          </button>
          <button
            onClick={() => { clearSetupNext(); navigate('/home') }}
            style={{
              minHeight: '44px', border: 'none', background: 'transparent', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontFamily: 'inherit', fontSize: '15px', color: 'var(--ink)',
              fontWeight: 700, textTransform: 'none', letterSpacing: 0,
            }}
          >
            Skip for now
          </button>
        </div>
      </div>
    </div>
  )
}
