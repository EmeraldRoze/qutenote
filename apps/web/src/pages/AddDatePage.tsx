import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../lib/api'

// Add a date — Black and White, Dec 2 evening (bwpkg2 screens/add-date.html).
// No tab bar here. Caret back (no circle), underlined inputs, the 4-wide
// picture radios in one white shadow box. December 8: "Add a date: the emoji
// are still images, not animated" — so the party face, the hands and the
// present are the still art here (they stay animated elsewhere). Wheel in a soft white
// card with a neon highlight band, SAVE DATE on the black 9-slice button.

const ROW = 38 // wheel row height, 5 rows visible (the design's 38px rows)

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
// Max days per month (Feb 29 allowed; annual dates have no year)
const DAYS_IN_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]

// Labels and art straight from the design package (/tn assets)
export const TYPES: { key: string; chip: string; art: string; big?: boolean; askOccasion?: boolean }[] = [
  { key: 'Birthday', chip: 'B-Day', art: '/tn/cake-2.png' },
  // the party face runs bigger with a negative margin (add-date.html)
  { key: 'Anniversary', chip: 'Anniversary', art: '/tn/emoji-party-face.png', big: true },
  { key: 'Hard day', chip: 'Hard day', art: '/tn/crying-face.png' },
  { key: 'Pet-iversary', chip: 'Pet-iversary', art: '/tn/heart-2.png' },
  { key: 'Tiny Triumphs', chip: 'Tiny triumphs', art: '/tn/hands-heart.png', askOccasion: true },
  { key: 'Sweet Traditions', chip: 'Sweet traditions', art: '/tn/present.png', askOccasion: true },
  { key: 'Seasonal Feels', chip: 'Seasonal feels', art: '/tn/calendar.png', askOccasion: true },
  { key: 'Other', chip: 'Other', art: '/tn/emoji-cloud.png', askOccasion: true },
]

interface SearchResult { id: string; username: string; displayName: string }

// The design's eyebrow label: tiny, bold, tracked out, soft ink
const eyebrow: React.CSSProperties = {
  margin: 0, fontSize: '11px', fontWeight: 700, letterSpacing: '.16em',
  textTransform: 'uppercase', color: 'var(--ink-mid)', fontFamily: 'var(--font-body)',
}
// The design's soft white card (add-date.html's .c-card): rounded, hairline
// outline, gentle shadow
const softCard: React.CSSProperties = {
  backgroundColor: 'var(--card)', border: '1px solid rgba(17,17,17,.12)', borderRadius: '20px',
  boxShadow: '0 1px 2px rgba(17,17,17,.05), 0 10px 24px rgba(17,17,17,.06)',
}
// SAVE DATE is the black 9-slice button (Dec 2 — the one main action here)
const pillBtn: React.CSSProperties = {
  border: 0, padding: 0, background: 'transparent', display: 'flex', minHeight: '44px',
  cursor: 'pointer', fontFamily: 'inherit', justifyContent: 'center',
  filter: 'drop-shadow(0 2px 2px rgba(17,17,17,.25)) drop-shadow(0 6px 8px rgba(17,17,17,.12))',
}
const pillBlack: React.CSSProperties = {
  height: '56px', padding: '0 6px', fontSize: '15px', fontWeight: 700, flexShrink: 0,
  borderStyle: 'solid', borderColor: 'transparent',
  borderWidth: '0 28px',
  borderImage: 'url(/tn/button-black.png) 0 160 fill / 0 28px stretch',
  color: '#F5F0E3', textShadow: '0 1px 1px rgba(0,0,0,.7)',
  letterSpacing: '.22em',
}

// One scroll-snap wheel column. The highlight band is drawn by the parent.
function Wheel({ items, index, onChange, flex, label }: {
  items: string[]
  index: number
  onChange: (i: number) => void
  flex: number
  label: string
}) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (el && Math.round(el.scrollTop / ROW) !== index) {
      el.scrollTop = index * ROW
    }
  }, [index, items.length])

  function handleScroll() {
    const el = ref.current
    if (!el) return
    const i = Math.max(0, Math.min(items.length - 1, Math.round(el.scrollTop / ROW)))
    if (i !== index) onChange(i)
  }

  return (
    <div
      ref={ref}
      onScroll={handleScroll}
      className="qn-wheel"
      role="listbox"
      aria-label={label}
      style={{
        flex, height: `${ROW * 5}px`, overflowY: 'auto', position: 'relative', zIndex: 1,
        scrollSnapType: 'y mandatory', scrollbarWidth: 'none',
      }}
    >
      <div aria-hidden style={{ height: `${ROW * 2}px` }} />
      {items.map((item, i) => {
        const d = Math.abs(i - index)
        return (
          <div
            key={item}
            role="option"
            aria-selected={i === index}
            onClick={() => onChange(i)}
            style={{
              height: `${ROW}px`, scrollSnapAlign: 'start',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontFamily: 'var(--font-body)', color: 'var(--ink)', cursor: 'pointer',
              fontSize: d === 0 ? '20px' : d === 1 ? '16px' : '14px',
              fontWeight: d === 0 ? 700 : 400,
              opacity: d === 0 ? 1 : d === 1 ? 0.5 : 0.25,
            }}
          >
            {item}
          </div>
        )
      })}
      <div aria-hidden style={{ height: `${ROW * 2}px` }} />
    </div>
  )
}

export default function AddDatePage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()

  // Prefill contract from the Dates page: ?name=&month=&day=&type=&occasion=
  const typeParam = params.get('type')
  const matchedType = TYPES.find((t) => t.key.toLowerCase() === (typeParam ?? '').toLowerCase())
  const now = new Date()
  const prefillMonth = Number(params.get('month'))
  const prefillDay = Number(params.get('day'))

  const [name, setName] = useState(params.get('name') ?? '')
  const [type, setType] = useState(matchedType ? matchedType.key : typeParam ? 'Other' : 'Birthday')
  const [occasion, setOccasion] = useState(params.get('occasion') ?? (typeParam && !matchedType ? typeParam : ''))
  const [monthIndex, setMonthIndex] = useState(
    prefillMonth >= 1 && prefillMonth <= 12 ? prefillMonth - 1 : now.getMonth(),
  )
  const [dayIndex, setDayIndex] = useState(() => {
    const max = DAYS_IN_MONTH[prefillMonth >= 1 && prefillMonth <= 12 ? prefillMonth - 1 : now.getMonth()]
    return prefillDay >= 1 && prefillDay <= max ? prefillDay - 1 : Math.min(now.getDate(), max) - 1
  })
  const [everyYear, setEveryYear] = useState(true)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  // QT search: the one field takes a QT or any free-typed name
  const [results, setResults] = useState<SearchResult[]>([])
  const [picked, setPicked] = useState(Boolean(params.get('name')))

  useEffect(() => {
    if (picked || name.trim().length < 2) { setResults([]); return }
    const t = setTimeout(async () => {
      try {
        const res = await api.get(`/users?q=${encodeURIComponent(name.trim())}`)
        setResults(res.data.data)
      } catch {
        setResults([])
      }
    }, 250)
    return () => clearTimeout(t)
  }, [name, picked])

  // Keep the day wheel inside the chosen month
  const dayCount = DAYS_IN_MONTH[monthIndex]
  useEffect(() => {
    if (dayIndex > dayCount - 1) setDayIndex(dayCount - 1)
  }, [dayCount, dayIndex])

  async function handleSave() {
    if (saving) return
    if (!name.trim()) {
      setFormError("Add who it's for, a name or nickname up top.")
      return
    }
    const typeDef = TYPES.find((t) => t.key === type)
    if (type === 'Other' && !occasion.trim()) {
      setFormError('Tell us what the date is for, or pick one of the types.')
      return
    }
    setFormError('')
    setSaving(true)
    try {
      // Annual dates have no year; one-time dates remember which year is next.
      const month = monthIndex + 1
      const day = dayIndex + 1
      const today = new Date()
      const nextYear = new Date(today.getFullYear(), month - 1, day) < today
        ? today.getFullYear() + 1
        : today.getFullYear()
      await api.post('/important-dates', {
        connectionName: name.trim(),
        // "Other" saves the custom occasion as the label; the named types keep
        // their name, with an optional detail folded in (Tiny Triumphs: parallel parking)
        label: type === 'Other'
          ? occasion.trim()
          : typeDef?.askOccasion && occasion.trim()
            ? `${type}: ${occasion.trim()}`
            : type,
        month,
        day,
        year: everyYear ? null : nextYear,
      })
      navigate('/dates')
    } catch (e: any) {
      setFormError(e?.response?.data?.error ?? "That didn't save. Check your connection and try again.")
      setSaving(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Scoped to this screen: the design's underlined input (add-date.html's
          extra style block) plus the hidden wheel scrollbar. */}
      <style>{[
        '.qn-wheel::-webkit-scrollbar{display:none}',
        '.qn-adddate-input{width:100%;box-sizing:border-box;border:0;border-bottom:1px solid rgba(17,17,17,.18);outline:none;background:transparent;padding:6px 0 10px;font-family:var(--font-body);font-size:17px;color:var(--ink)}',
        '.qn-adddate-input:focus{border-bottom-color:var(--ink)}',
        '.qn-adddate-input::placeholder{color:#6E6E6E;opacity:1}',
      ].join('')}</style>

      <div style={{ flex: 1, width: '100%', maxWidth: '480px', margin: '0 auto', boxSizing: 'border-box', padding: '14px 20px 34px', display: 'flex', flexDirection: 'column' }}>

        {/* Yellow caret back (no circle) with the calendar centered over the header */}
        <div style={{ display: 'grid', gridTemplateColumns: '44px 1fr 44px', alignItems: 'center', gap: '12px' }}>
          <button onClick={() => navigate('/dates')} aria-label="Back to Important dates" style={{
            flex: 'none', width: '44px', height: '44px', marginLeft: '-10px', border: 'none',
            background: 'none', color: 'var(--ink)', cursor: 'pointer', padding: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <img src="/tn/back-caret.png" alt="" style={{ width: '16px', height: '23px', display: 'block', filter: 'drop-shadow(0 1px 2px rgba(17,17,17,.3))' }} />
          </button>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <img className="tn-obj" src="/tn/calendar.png" alt="" style={{ width: '96px', height: 'auto' }} />
          </div>
          <span aria-hidden />
        </div>

        <div style={{ height: '6px', flex: 'none' }} />
        <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '25px', lineHeight: 1.18, letterSpacing: '-0.015em', color: 'var(--ink)' }}>
          Add a date worth <span className="tn-scrap" style={{ backgroundColor: 'var(--btn)' }}>celebrating</span>.
        </h1>
        <div style={{ height: '10px', flex: 'none' }} />

        {/* Who's it for */}
        <label style={{ display: 'flex', flexDirection: 'column', gap: '6px', padding: '10px 0' }}>
          <p style={eyebrow}>Who’s it for?</p>
          <input
            className="qn-adddate-input"
            type="text"
            value={name}
            onChange={(e) => { setName(e.target.value); setPicked(false) }}
            placeholder="A QT, or type a name like Mom"
            maxLength={100}
          />
        </label>
        {results.length > 0 && (
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '2px' }}>
            {results.slice(0, 4).map((r) => (
              <button key={r.id} onClick={() => { setName(r.displayName); setPicked(true); setResults([]) }} style={{
                fontSize: '13px', minHeight: '40px', padding: '0 16px', borderRadius: '20px', cursor: 'pointer',
                border: '1.5px dashed var(--outline)', background: 'var(--card)', color: 'var(--ink)',
                fontFamily: 'var(--font-body)', textTransform: 'none', letterSpacing: 0, fontWeight: 400,
              }}>
                {r.displayName} <span style={{ color: 'var(--ink-mid)' }}>@{r.username}</span>
              </button>
            ))}
          </div>
        )}

        {/* Type — 4-wide picture radios, all in one white shadow box (v2) */}
        <div style={{ height: '32px', flex: 'none' }} />
        <p style={eyebrow}>What are we celebrating?</p>
        <div style={{ height: '14px', flex: 'none' }} />
        <div role="radiogroup" aria-label="What are we celebrating" style={{
          display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '4px',
          padding: '12px', backgroundColor: 'var(--card)',
          boxShadow: '0 1px 2px rgba(17,17,17,.18), 0 8px 22px rgba(17,17,17,.16)',
        }}>
          {TYPES.map((t) => {
            const selected = type === t.key
            return (
              <button
                key={t.key}
                role="radio"
                aria-checked={selected}
                onClick={() => setType(t.key)}
                style={{
                  padding: '10px 4px', borderRadius: '12px', border: 0,
                  background: selected ? 'rgba(238,252,78,.6)' : 'transparent',
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px',
                  fontFamily: 'var(--font-body)', fontSize: '12px', fontWeight: 700, color: 'var(--ink)',
                  cursor: 'pointer', textTransform: 'none', letterSpacing: 0,
                }}
              >
                <img src={t.art} alt="" style={t.big
                  ? { width: '52px', height: '52px', margin: '-6px', objectFit: 'contain', flex: 'none' }
                  : { width: '40px', height: '40px', objectFit: 'contain', flex: 'none' }} />
                {t.chip}
              </button>
            )
          })}
        </div>

        {/* Occasion — still only for the types that want a detail */}
        {TYPES.find((t) => t.key === type)?.askOccasion && (
          <label style={{ display: 'flex', flexDirection: 'column', gap: '6px', padding: '16px 0 10px' }}>
            <p style={eyebrow}>What’s the occasion?</p>
            <input
              className="qn-adddate-input"
              type="text"
              value={occasion}
              onChange={(e) => setOccasion(e.target.value)}
              placeholder="Graduation, gotcha day, first date..."
              maxLength={50}
            />
          </label>
        )}

        {/* When — month + day scroll wheels in the soft white card */}
        <div style={{ height: '32px', flex: 'none' }} />
        <p style={eyebrow}>When?</p>
        <div style={{ height: '6px', flex: 'none' }} />
        <div style={{ ...softCard, padding: '8px 16px' }}>
          <div role="group" aria-label="Date" style={{ position: 'relative', display: 'flex', gap: '4px', padding: '4px 0' }}>
            <span aria-hidden style={{
              position: 'absolute', left: 0, right: 0, top: `${4 + ROW * 2}px`, height: `${ROW}px`,
              borderRadius: '12px', background: 'rgba(238,252,78,.45)',
            }} />
            <Wheel label="Month" flex={1.6} items={MONTHS} index={monthIndex} onChange={setMonthIndex} />
            <Wheel label="Day" flex={0.8} items={Array.from({ length: dayCount }, (_, i) => String(i + 1))} index={Math.min(dayIndex, dayCount - 1)} onChange={setDayIndex} />
          </div>
        </div>

        {/* Every year */}
        <div style={{ height: '32px', flex: 'none' }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minHeight: '64px', padding: '8px 0' }}>
          <span style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            <b style={{ fontSize: '15px', fontFamily: 'var(--font-body)', color: 'var(--ink)' }}>Every year</b>
            <span style={{ fontSize: '13px', color: 'var(--ink-mid)', fontFamily: 'var(--font-body)' }}>We’ll buzz you 7 days before.</span>
          </span>
          <button
            role="switch"
            aria-checked={everyYear}
            aria-label="Every year"
            onClick={() => setEveryYear(!everyYear)}
            style={{
              flex: 'none', width: '52px', height: '32px', borderRadius: '16px',
              border: '1.5px solid var(--ink)', background: everyYear ? 'var(--btn)' : 'var(--card)',
              position: 'relative', padding: 0, cursor: 'pointer',
            }}
          >
            <span style={{
              position: 'absolute', top: '3px', left: everyYear ? '25px' : '3px',
              width: '23px', height: '23px', borderRadius: '50%', background: 'var(--card)',
              border: '1px solid var(--ink)', boxSizing: 'border-box', transition: 'left 0.15s ease',
            }} />
          </button>
        </div>

        {formError && (
          <p style={{ margin: '14px 0 0', fontSize: '13px', color: 'var(--error)', textAlign: 'center', fontFamily: 'var(--font-body)' }}>
            {formError}
          </p>
        )}

        {/* SAVE DATE on the black 9-slice button, centered at the bottom */}
        <div style={{ marginTop: 'auto', paddingTop: '32px', display: 'flex', justifyContent: 'center' }}>
          <button onClick={handleSave} disabled={saving} style={{
            ...pillBtn, alignSelf: 'center',
            cursor: saving ? 'default' : 'pointer', opacity: saving ? 0.7 : 1,
          }}>
            <span className="tn-pill" style={pillBlack}>
              {saving ? 'SAVING…' : 'SAVE DATE'}
            </span>
          </button>
        </div>
      </div>
    </div>
  )
}
