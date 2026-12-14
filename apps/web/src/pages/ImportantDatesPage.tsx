import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import TabBar from '../components/TabBar'
import QEmoji from '../components/QEmoji'
import TwinklingCake from '../components/TwinklingCake'
import { enableReminders, remindersEnabled, lastReminderFailure } from '../lib/push'
import { isNativeApp } from '../lib/native'
import { contactsAvailable, readContacts, contactsWithBirthdays } from '../lib/contacts'
import type { DeviceContact } from '../lib/contacts'
import QIcon from '../components/QIcon'
import { App as CapApp } from '@capacitor/app'
import { Browser } from '@capacitor/browser'
import { RING, ring } from '../lib/ring'
import { TYPES as DATE_TYPES } from './AddDatePage'

// Dates tab — Black and White, Dec 2 evening (bwpkg2 screens/dates.html):
// scrap-highlight title, Reminders on the screen's one full-bleed torn sheet,
// the taped photo card for the empty state with the black 9-slice
// + ADD A DATE pill, manila folder tabs for Calendar | List, and the white
// rounded card with Pull birthdays from contacts + Sync Google Calendar.
// Quick add chips came back Dec 13 (her note), under the calendar.

interface ImportantDate {
  id: string
  connectionName: string
  label: string
  month: number
  day: number
  year: number | null
  reminderDaysBefore: number
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
// Birthdays on the calendar rotate the NEW package cakes — the old emoji
// cake is never used anywhere (Emerald's law, Dec 3). A name hash keeps each
// person's cake stable.
export function birthdayCake(name: string): string {
  let h = 0
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) | 0
  return `/tn/cake-${(Math.abs(h) % 4) + 1}.png`
}
const LABEL_ART: Record<string, string> = {
  'Birthday': 'cake',
  'Anniversary': 'party',
  'Hard day': 'crying',
  'Pet-iversary': 'heart',
  'Tiny Triumphs': 'star',
  'Sweet Traditions': 'gift',
  'Seasonal Feels': 'sun',
  'Graduation': 'popper', // legacy label from the old form
}
// Labels can carry a detail ("Tiny Triumphs: parallel parked") — match the prefix
const artForLabel = (l: string) => LABEL_ART[l] ?? LABEL_ART[l.split(':')[0]] ?? 'thought-bubble'

function daysUntil(month: number, day: number): number {
  const now = new Date()
  const year = now.getFullYear()
  let next = new Date(year, month - 1, day)
  const today = new Date(year, now.getMonth(), now.getDate())
  if (next < today) next = new Date(year + 1, month - 1, day)
  return Math.round((+next - +today) / 86400000)
}
const FULL_MONTHS = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER']
const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT']
// The weekday of the next time this date comes around
function weekdayOf(month: number, day: number): string {
  const now = new Date()
  let next = new Date(now.getFullYear(), month - 1, day)
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  if (next < today) next = new Date(now.getFullYear() + 1, month - 1, day)
  return WEEKDAYS[next.getDay()]
}

// White paper card floating on the soft shadow (Emerald, Dec 1: no outline,
// square corners)
const paperCard: React.CSSProperties = {
  background: 'var(--card)',
  boxShadow: 'var(--float-shadow)',
}

// The wax heart with squiggles — the one send control, same on QTs, the feed,
// the calendar panel and the list (Emerald, Oct 28).
function SendHeart({ name, onSend, size = 28 }: { name: string; onSend: () => void; size?: number }) {
  return (
    <button
      aria-label={`Send ${name} a little somethin'`}
      onClick={onSend}
      style={{ flex: 'none', border: 'none', background: 'none', cursor: 'pointer', padding: 0, display: 'flex', alignItems: 'center', gap: '3px' }}
    >
      <img src="/brand/wax_heart.png" alt="" style={{ width: `${size}px`, height: 'auto' }} />
      <svg aria-hidden width={size * 0.6} height={size * 0.75} viewBox="0 0 16 20" fill="none" stroke="#111111" strokeWidth="1.8" strokeLinecap="round">
        <path d="M1 4c2.4-1.6 4-1.6 6.4 0s4 1.6 6.4 0M1 10c2.4-1.6 4-1.6 6.4 0s4 1.6 6.4 0M1 16c2.4-1.6 4-1.6 6.4 0s4 1.6 6.4 0" />
      </svg>
    </button>
  )
}

// Swipe a row to the left to uncover Remove. The ✕ left every row so nothing
// competes with the person's name (Emerald, Oct 28).
const REVEAL = 88
function SwipeRow({ onRemove, children }: { onRemove: () => void; children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  const [drag, setDrag] = useState<number | null>(null)
  const startX = useRef(0)

  const x = drag !== null ? drag : open ? -REVEAL : 0

  return (
    <div style={{ position: 'relative', overflow: 'hidden' }}>
      <button
        onClick={onRemove}
        style={{
          position: 'absolute', top: 0, right: 0, bottom: 0, width: `${REVEAL}px`, border: 'none',
          background: 'var(--stamp-center)', color: 'var(--card)', cursor: 'pointer',
          fontFamily: 'var(--font-body)', fontSize: '13px', fontWeight: 700, letterSpacing: '0.04em',
        }}
      >Remove</button>
      <div
        onTouchStart={(e) => { startX.current = e.touches[0].clientX; setDrag(open ? -REVEAL : 0) }}
        onTouchMove={(e) => {
          const d = (open ? -REVEAL : 0) + (e.touches[0].clientX - startX.current)
          setDrag(Math.max(-REVEAL, Math.min(0, d)))
        }}
        onTouchEnd={() => { setOpen((drag ?? 0) < -REVEAL / 2); setDrag(null) }}
        style={{
          background: 'var(--cream)', position: 'relative',
          transform: `translateX(${x}px)`,
          transition: drag === null ? 'transform 0.18s ease' : 'none',
        }}
      >{children}</div>
    </div>
  )
}

export default function ImportantDatesPage() {
  const navigate = useNavigate()
  const [dates, setDates] = useState<ImportantDate[]>([])
  const [loading, setLoading] = useState(true)

  // Reminders switch — keeps the existing device-token registration flow
  const [remindersOn, setRemindersOn] = useState(remindersEnabled())
  const [reminderStatus, setReminderStatus] = useState<'idle' | 'working' | 'denied' | 'failed' | 'web' | 'offhelp'>('idle')

  // "Pull birthdays from contacts" (native app only)
  const [contactsState, setContactsState] = useState<'idle' | 'loading' | 'denied' | 'ready'>('idle')
  const [contactBdays, setContactBdays] = useState<DeviceContact[]>([])
  const [contactsChecked, setContactsChecked] = useState(0)
  const [contactsError, setContactsError] = useState('')
  const [addingContact, setAddingContact] = useState<string | null>(null)

  // Birthdays out of Google Contacts (Emerald, Oct 28). Google keeps birthdays
  // on the contact card, not on the calendar, so this reads People, and the
  // results land in the same review list as the phone's address book.
  const [googleState, setGoogleState] = useState<'idle' | 'opening' | 'loading' | 'error'>('idle')
  const [googleError, setGoogleError] = useState('')

  // Each pull-in row retires for good once it has done its job, the way the
  // sync-contacts stamp does on QTs (Emerald, Oct 30).
  const PULLED_CONTACTS = 'qn_dates_pulled_contacts'
  const PULLED_GOOGLE = 'qn_dates_pulled_google'
  const [pulledContacts, setPulledContacts] = useState(
    (() => { try { return !!localStorage.getItem(PULLED_CONTACTS) } catch { return false } })()
  )
  const [pulledGoogle, setPulledGoogle] = useState(
    (() => { try { return !!localStorage.getItem(PULLED_GOOGLE) } catch { return false } })()
  )
  const showContactsRow = contactsAvailable && !pulledContacts
  const showGoogleRow = !pulledGoogle

  async function spendGooglePass(pass: string) {
    setGoogleState('loading')
    try {
      const r = await api.post('/google-contacts/birthdays', { pass })
      const found: DeviceContact[] = r.data.data.contacts
      setContactBdays((prev) => {
        const seen = new Set(prev.map((c) => c.name.toLowerCase()))
        return [...prev, ...found.filter((c) => !seen.has(c.name.toLowerCase()))]
      })
      setContactsChecked((n) => n + (r.data.data.checked ?? 0))
      setContactsState('ready')
      setContactsOpen(true)
      setGoogleState('idle')
      setPulledGoogle(true)
      try { localStorage.setItem(PULLED_GOOGLE, new Date().toISOString()) } catch { /* private mode */ }
    } catch (err: any) {
      setGoogleError(err?.response?.data?.error ?? 'That did not go through.')
      setGoogleState('error')
    }
  }

  async function startGoogle() {
    if (googleState === 'opening' || googleState === 'loading') return
    setGoogleState('opening')
    setGoogleError('')
    try {
      const r = await api.post('/google-contacts/start', {
        native: isNativeApp,
        dev: import.meta.env.VITE_BUILD === 'dev',
      })
      const url = r.data.data.url
      if (isNativeApp) await Browser.open({ url })
      else window.location.href = url
    } catch {
      setGoogleError('Could not open Google just then.')
      setGoogleState('error')
    }
  }

  // Coming back from Google: the website lands on /dates?gpass=…, the app
  // comes back through qutenote://google-contacts?pass=…
  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    const pass = q.get('gpass')
    if (pass) {
      window.history.replaceState({}, '', '/dates')
      spendGooglePass(pass)
    } else if (q.get('google') === 'failed') {
      window.history.replaceState({}, '', '/dates')
      setGoogleError('Google did not finish that sign-in.')
      setGoogleState('error')
    }
    if (!isNativeApp) return
    const sub = CapApp.addListener('appUrlOpen', ({ url }) => {
      const m = url.match(/^qutenote(?:dev)?:\/\/google-contacts\?pass=(.+)$/)
      if (!m) return
      Browser.close().catch(() => {})
      spendGooglePass(decodeURIComponent(m[1]))
    })
    return () => { sub.then((x) => x.remove()) }
  }, [])

  useEffect(() => {
    // dev preview only (/dev/dates): a few sample dates so the calendar shows
    if (import.meta.env.DEV && window.location.pathname === '/dev/dates') {
      setDates([7, 13, 18, 24, 29].map((day, i) => ({ id: 's' + i, connectionName: ['Mom', 'Ava', 'Leo', 'Sam', 'June'][i]!, label: 'Birthday', month: 12, day, year: null, reminderDaysBefore: 7 })))
      setLoading(false); return
    }
    api.get('/important-dates')
      .then((res) => setDates(res.data.data))
      .finally(() => setLoading(false))
  }, [])

  async function handleReminderToggle() {
    if (reminderStatus === 'working') return
    if (remindersOn) {
      // No unregister endpoint yet; point at iPhone Settings instead of lying.
      setReminderStatus('offhelp')
      return
    }
    if (!isNativeApp) {
      setReminderStatus('web')
      return
    }
    setReminderStatus('working')
    const r = await enableReminders()
    if (r === 'on') {
      setRemindersOn(true)
      setReminderStatus('idle')
    } else {
      setReminderStatus(r)
    }
  }

  async function handlePullContacts() {
    if (contactsState === 'loading') return
    setContactsState('loading')
    try {
      const contacts = await readContacts()
      if (!contacts) { setContactsState('denied'); return }
      setContactsChecked(contacts.length)
      setContactBdays(contactsWithBirthdays(contacts).sort((a, b) => a.name.localeCompare(b.name)))
      setContactsState('ready')
      setPulledContacts(true)
      try { localStorage.setItem(PULLED_CONTACTS, new Date().toISOString()) } catch { /* private mode */ }
    } catch (err: any) {
      setContactsError(String(err?.message ?? err ?? ''))
      setContactsState('denied')
    }
  }

  async function handleAddContact(c: DeviceContact) {
    if (!c.birthday || addingContact) return
    setAddingContact(c.name)
    try {
      const res = await api.post('/important-dates', {
        connectionName: c.name,
        label: 'Birthday',
        month: c.birthday.month,
        day: c.birthday.day,
        year: null,
      })
      setDates((prev) => [...prev, res.data.data])
    } catch {
      // leave the row so she can try again
    } finally {
      setAddingContact(null)
    }
  }

  async function handleDelete(id: string) {
    try {
      await api.delete(`/important-dates/${id}`)
      setDates((prev) => prev.filter((d) => d.id !== id))
    } catch {
      // error
    }
  }

  const sorted = useMemo(
    () => [...dates].sort((a, b) => daysUntil(a.month, a.day) - daysUntil(b.month, b.day)),
    [dates],
  )

  // Soonest first, then cut into month headings in that same order so the
  // list reads December, March, April... from today forward (Emerald, Oct 28)
  const grouped = useMemo(() => {
    const out: { key: string; title: string; items: ImportantDate[] }[] = []
    for (const d of sorted) {
      const key = String(d.month)
      const last = out[out.length - 1]
      if (last && last.key === key) last.items.push(d)
      else out.push({ key, title: FULL_MONTHS[d.month - 1], items: [d] })
    }
    return out
  }, [sorted])

  const savedNames = useMemo(
    () => new Set(dates.map((d) => d.connectionName.toLowerCase())),
    [dates],
  )

  // Contacts already added disappear from the pull-in list (Emerald, Oct 18)
  const [contactsOpen, setContactsOpen] = useState(true)
  // Calendar | List, in the folder tabs (Emerald, Oct 27). The calendar puts
  // the art under the day; tapping a day pops the people up underneath with
  // a wax heart so she can send from there.
  const [view, setView] = useState<'calendar' | 'list'>('calendar')
  const today = new Date()
  const [shownMonth, setShownMonth] = useState(today.getMonth())   // 0-11
  const [pickedDay, setPickedDay] = useState<number | null>(null)

  const byDay = useMemo(() => {
    const m: Record<number, ImportantDate[]> = {}
    for (const d of dates) if (d.month === shownMonth + 1) (m[d.day] ??= []).push(d)
    return m
  }, [dates, shownMonth])

  const monthName = new Date(2026, shownMonth, 1).toLocaleDateString('en-US', { month: 'long' })
  const firstWeekday = new Date(today.getFullYear(), shownMonth, 1).getDay()
  const daysInMonth = new Date(today.getFullYear(), shownMonth + 1, 0).getDate()
  const remainingBdays = useMemo(
    () => contactBdays.filter((c) => !savedNames.has(c.name.toLowerCase())),
    [contactBdays, savedNames],
  )

  const hint: React.CSSProperties = {
    marginTop: '8px', fontSize: '12px', color: 'var(--ink-mid)', textAlign: 'center',
    fontFamily: 'var(--font-body)',
  }

  // The rounded white shadow box (the design's pull-in card)
  const shadowBox: React.CSSProperties = {
    backgroundColor: 'var(--card)', borderRadius: '16px',
    boxShadow: '0 1px 2px rgba(17,17,17,.18), 0 8px 22px rgba(17,17,17,.16)',
  }

  return (
    <div style={{ minHeight: '100vh', paddingBottom: '150px' }}>

      {/* Title — scrap highlight on the last word */}
      <header style={{ maxWidth: '480px', margin: '0 auto', padding: '20px 16px 0' }}>
        <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '30px', lineHeight: 1.2, letterSpacing: '-0.01em', color: 'var(--ink)' }}>
          Important <span className="tn-scrap" style={{ backgroundColor: 'var(--btn)' }}>dates</span>
        </h1>
      </header>

      <div style={{ maxWidth: '480px', margin: '0 auto', padding: '0 16px' }}>

        {/* Reminders — the screen's one torn sheet, full bleed both sides (v2) */}
        <div style={{ position: 'relative', margin: '32px -24px 0' /* Dec 13: 32px under the title like every other page (was 6px, the tear sat on the title) */, filter: 'drop-shadow(0 6px 12px rgba(17,17,17,.10))' }}>
          <div className="tn-sheet tn-a" style={{ position: 'relative', padding: '8px 40px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minHeight: '54px', padding: '6px 0' }}>
              <span style={{ display: 'flex', flexDirection: 'column' }}>
                <b style={{ fontSize: '15px', fontFamily: 'var(--font-body)', color: 'var(--ink)' }}>Reminders</b>
                <span style={{ fontSize: '13px', fontFamily: 'var(--font-body)', color: 'var(--ink)' }}>We’ll buzz you 7 days before.</span>
              </span>
              <span style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button
                  role="switch"
                  aria-checked={remindersOn}
                  aria-label="Reminders"
                  onClick={handleReminderToggle}
                  disabled={reminderStatus === 'working'}
                  style={{
                    width: '52px', height: '32px', borderRadius: '16px', flex: 'none',
                    border: '1.5px solid var(--ink)', background: remindersOn ? 'var(--btn)' : 'var(--card)',
                    position: 'relative', padding: 0, cursor: 'pointer',
                    opacity: reminderStatus === 'working' ? 0.6 : 1,
                  }}
                >
                  <span style={{
                    position: 'absolute', top: '3px', left: remindersOn ? '25px' : '3px',
                    width: '24px', height: '24px', borderRadius: '50%', background: 'var(--card)',
                    boxShadow: '0 1px 2px rgba(17,17,17,.3)', boxSizing: 'border-box', transition: 'left 0.15s ease',
                  }} />
                </button>
              </span>
            </div>
          </div>
        </div>
        {reminderStatus === 'working' && <p style={hint}>Turning on…</p>}
        {reminderStatus === 'web' && <p style={hint}>Reminders come with the QuteNote iPhone app.</p>}
        {reminderStatus === 'offhelp' && (
          <p style={hint}>Reminders are on for this phone. To turn them off, open Settings → QuteNote → Notifications.</p>
        )}
        {reminderStatus === 'denied' && (
          <p style={hint}>Notifications are off for QuteNote in your iPhone Settings. Open Settings → QuteNote → Notifications and allow them, then try again.</p>
        )}
        {reminderStatus === 'failed' && (
          <p style={hint}>
            Hmm, that didn't go through. Check your connection and try again in a moment.
            {lastReminderFailure() && <><br /><span style={{ opacity: 0.6 }}>({lastReminderFailure()})</span></>}
          </p>
        )}

        {/* Empty state, or the dates sorted by whichever comes next */}
        {loading ? (
          <p style={{ fontFamily: 'var(--font-body)', fontSize: '14px', color: 'var(--ink-mid)', textAlign: 'center', padding: '24px 0 6px' }}>
            Fetching your dates…
          </p>
        ) : sorted.length === 0 ? (
          /* The taped photo card: dusk gradient, cake, and + ADD DATE on the
             GOLD RING (December 8, dates.html: 46px tall, 13px text; she also
             shortened the label from "+ Add a date"). */
          <div style={{ display: 'flex', padding: '36px 0 4px' }}>
            <div style={{ flex: 1 }}>
              <div className="tn-photo" style={{ position: 'relative', boxSizing: 'border-box', width: '100%', background: 'var(--card)', padding: '12px 12px 18px' }}>
                <span aria-hidden className="tn-tape" style={{ position: 'absolute', top: '-10px', left: '50%', marginLeft: '-46px', width: '92px', height: '22px', backgroundColor: 'rgba(186,218,255,.95)' }} />
                <div style={{ height: '220px', background: 'linear-gradient(155deg, #111111 0%, #AE8FD1 50%, #BADAFF 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <img className="tn-obj" src="/tn/cake-1.png" alt="" style={{ width: '165px', height: '165px', objectFit: 'contain' }} />
                </div>
                <p style={{ margin: '14px 2px 6px', fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '20px', color: 'var(--ink)', lineHeight: 1.3 }}>Never miss a birthday</p>
                <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: '14px', lineHeight: 1.5, color: 'var(--ink)' }}>Add the days that matter and we’ll give you a little nudge.</p>
                <div style={{ height: '12px' }} />
                <button onClick={() => navigate('/dates/add')} style={{
                  display: 'flex', width: '100%', justifyContent: 'center', border: 'none', background: 'none', padding: 0, cursor: 'pointer',
                  fontFamily: 'inherit',
                }}>
                  <span className={`tn-pill ${RING}`} style={ring(46, 13, 22)}>+ ADD DATE</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <>
          {/* Calendar | List, folder tabs (Emerald, Oct 27) — solid manila now
              (v2): cream front folder, darker manila behind, slate folders out */}
          <div style={{ marginTop: '32px' /* Dec 13: live drop-shadow filter left ghost rows on iPhone when the folder changed size; plain box-shadows now */ }}>
          <div role="tablist" aria-label="Calendar or list" style={{ display: 'flex', alignItems: 'flex-end', gap: '4px' }}>
            {([['calendar', 'CALENDAR'], ['list', 'LIST']] as const).map(([key, text]) => {
              const on = view === key
              return (
                <button key={key} role="tab" aria-selected={on} onClick={() => setView(key)} style={{
                  border: 0, cursor: 'pointer', fontFamily: 'var(--font-body)', fontSize: '12px', fontWeight: 700,
                  letterSpacing: '.16em', color: on ? 'var(--ink)' : '#FFFFFF', padding: '0 16px', minWidth: '44px',
                  height: on ? '44px' : '38px', borderRadius: '9px 9px 0 0',
                  backgroundColor: on ? 'var(--cream)' : '#111111', boxShadow: '0 -1px 3px rgba(17,17,17,.14)',
                }}>{text}</button>
              )
            })}
          </div>

          <div style={{ backgroundColor: 'var(--cream)', borderRadius: '0 12px 12px 12px', position: 'relative', boxShadow: '0 2px 2px rgba(17,17,17,.18), 0 12px 18px rgba(17,17,17,.2)', padding: '14px' }}>
            {/* Dec 13: each view lives in its OWN keyed box. Without keys React reused the list's
                outer div as the calendar's month header when switching, and on her iPhone the
                list rows stayed inside it (doubled list next to "December"). Keys = always fresh. */}
            {view === 'calendar' ? (
              <div key="calendar-view">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                  <button onClick={() => { setShownMonth((m) => (m + 11) % 12); setPickedDay(null) }} aria-label="Previous month"
                    style={{ border: 0, background: 'none', cursor: 'pointer', padding: '4px 8px' }}>
                    <QIcon name="chevron-left" size={16} />
                  </button>
                  <span style={{ fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '19px', color: 'var(--ink)' }}>{monthName}</span>
                  <button onClick={() => { setShownMonth((m) => (m + 1) % 12); setPickedDay(null) }} aria-label="Next month"
                    style={{ border: 0, background: 'none', cursor: 'pointer', padding: '4px 8px' }}>
                    <QIcon name="chevron-right" size={16} />
                  </button>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '3px', textAlign: 'center' }}>
                  {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                    <span key={i} style={{ fontSize: '12px', fontFamily: 'var(--font-body)', color: 'var(--ink)', opacity: 0.75, paddingBottom: '4px' }}>{d}</span>
                  ))}
                  {Array.from({ length: firstWeekday }).map((_, i) => <span key={`pad-${i}`} />)}
                  {Array.from({ length: daysInMonth }).map((_, i) => {
                    const day = i + 1
                    const here = byDay[day] ?? []
                    const isToday = shownMonth === today.getMonth() && day === today.getDate()
                    const picked = pickedDay === day
                    return (
                      <button
                        key={day}
                        onClick={() => setPickedDay(here.length ? (picked ? null : day) : null)}
                        aria-label={here.length ? `${day}: ${here.map((d) => d.connectionName).join(', ')}` : `${day}`}
                        style={{
                          aspectRatio: '1 / 1', border: picked ? '1.5px solid var(--ink)' : '1.5px solid transparent',
                          borderRadius: '10px', background: picked ? 'rgba(238,252,78,.45)' : 'transparent',
                          cursor: here.length ? 'pointer' : 'default', padding: 0,
                          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                          fontFamily: 'var(--font-body)', fontSize: here.length ? '11px' : '13px',
                          fontWeight: isToday ? 700 : 400, color: 'var(--ink)',
                          textDecoration: isToday ? 'underline' : 'none', textUnderlineOffset: '2px',
                          textTransform: 'none', letterSpacing: 0,
                        }}
                      >
                        {day}
                        {here.length > 0 && (
                          <span style={{ display: 'flex', alignItems: 'center', gap: '1px', marginTop: '1px' }}>
                            <QEmoji name={artForLabel(here[0].label)} size={16} style={{ height: 'auto' }} />
                            {here.length > 1 && <span style={{ fontSize: '12px', fontWeight: 700 }}>+{here.length - 1}</span>}
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>

                {/* tap a day and its people appear down here, ready to send to */}
                {pickedDay && (byDay[pickedDay] ?? []).length > 0 && (
                  <div style={{ marginTop: '12px', borderTop: '1px solid #CFCFCF', paddingTop: '10px' }}>
                    {(byDay[pickedDay] ?? []).map((d) => (
                      <div key={d.id} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 0' }}>
                        {d.label === 'Birthday'
                          ? <img src={birthdayCake(d.connectionName)} alt="" style={{ width: '30px', height: '30px', objectFit: 'contain', flex: 'none' }} />
                          : <QEmoji name={artForLabel(d.label)} size={30} style={{ flex: 'none', height: 'auto' }} />}
                        <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                          <span style={{ fontFamily: 'var(--font-body)', fontSize: '16px', fontWeight: 700, color: 'var(--ink)' }}>{d.connectionName}</span>
                          <span style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: 'var(--ink)' }}>{d.label} · {MONTHS[d.month - 1]} {d.day}</span>
                        </span>
                        <SendHeart
                          name={d.connectionName}
                          onSend={() => navigate(`/send?toName=${encodeURIComponent(d.connectionName.split(' ')[0])}`)}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
          /* Grouped by month (Emerald, Oct 28, option B). No card around each
             row and no blue pill: the folder is the only box, and the month
             heading says when, so the countdown is gone. */
          <div key="list-view">
            {grouped.map((group) => (
              <div key={group.key}>
                <div style={{
                  fontFamily: 'var(--font-body)', fontSize: '12px', fontWeight: 700,
                  letterSpacing: '0.09em', textIndent: '0.09em', color: 'var(--ink)', opacity: 0.75,
                  margin: '14px 0 2px',
                }}>{group.title}</div>
                {group.items.map((d, i) => (
                  <SwipeRow key={d.id} onRemove={() => handleDelete(d.id)}>
                    <div style={{
                      display: 'flex', alignItems: 'center', gap: '11px', padding: '10px 0',
                      borderBottom: i === group.items.length - 1 ? 'none' : '1px solid #CFCFCF',
                    }}>
                      <span style={{ flex: 'none', width: '40px', textAlign: 'center', display: 'flex', flexDirection: 'column' }}>
                        <span style={{ fontFamily: 'var(--font-body)', fontSize: '17px', fontWeight: 700, lineHeight: '19px', color: 'var(--ink)' }}>{d.day}</span>
                        <span style={{ fontFamily: 'var(--font-body)', fontSize: '12px', letterSpacing: '0.06em', color: 'var(--ink)', opacity: 0.75 }}>{weekdayOf(d.month, d.day)}</span>
                      </span>
                      {d.label === 'Birthday'
                          ? <img src={birthdayCake(d.connectionName)} alt="" style={{ width: '30px', height: '30px', objectFit: 'contain', flex: 'none' }} />
                          : <QEmoji name={artForLabel(d.label)} size={30} style={{ flex: 'none', height: 'auto' }} />}
                      <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                        <span style={{
                          fontFamily: 'var(--font-body)', fontSize: '16px', fontWeight: 700, color: 'var(--ink)',
                          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                        }}>{d.connectionName}</span>
                        <span style={{
                          fontFamily: 'var(--font-body)', fontSize: '13px', color: 'var(--ink)', opacity: 0.75,
                          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                        }}>{d.label}</span>
                      </span>
                      {/* the heart only turns up when it's close (Emerald, Oct 28) */}
                      {daysUntil(d.month, d.day) <= 7 && (
                        <SendHeart size={26} name={d.connectionName} onSend={() => navigate(`/send?toName=${encodeURIComponent(d.connectionName.split(' ')[0])}`)} />
                      )}
                    </div>
                  </SwipeRow>
                ))}
              </div>
            ))}
          </div>
            )}
          </div>
          </div>
          </>
        )}

        {/* QUICK ADD is back (her Dec 13 note), right under the calendar/list: one tap per
            date type straight into Add a date with the type already picked. Same types and
            art as the Add a date screen. */}
        <div style={{ ...shadowBox, marginTop: '32px', padding: '20px 20px 22px' }}>
          <p style={{ margin: 0, fontSize: '12px', fontWeight: 700, letterSpacing: '.16em', fontFamily: 'var(--font-body)', color: 'var(--ink)' }}>QUICK ADD</p>
          {/* her Dec 13 note: the same 4-wide picture blocks as the Add a date screen (art over the
              name), all eight types, so it matches the next screen exactly */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '4px', marginTop: '12px' }}>
            {DATE_TYPES.map((t) => (
              <button key={t.key} onClick={() => navigate('/dates/add?type=' + encodeURIComponent(t.key))} style={{
                padding: '10px 4px', borderRadius: '12px', border: 0, background: 'transparent',
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px',
                fontFamily: 'var(--font-body)', fontSize: '12px', fontWeight: 700, color: 'var(--ink)',
                cursor: 'pointer', textTransform: 'none', letterSpacing: 0,
              }}>
                <img src={t.art} alt="" style={t.big
                  ? { width: '52px', height: '52px', margin: '-6px', objectFit: 'contain', flex: 'none' }
                  : { width: '40px', height: '40px', objectFit: 'contain', flex: 'none' }} />
                {t.chip}
              </button>
            ))}
          </div>
        </div>

        {/* The white rounded card (Dec 2 package): Pull birthdays from
            contacts + Sync Google Calendar. Quick add chips are gone. The
            Google row keeps the existing google-contacts birthdays flow —
            Google's "Birthdays" calendar is a view of the contacts, and the
            People API is how the server reads it. */}
        {(showContactsRow || showGoogleRow) && (
          <div style={{ ...shadowBox, marginTop: '32px', padding: '6px 20px' }}>
            {showContactsRow && (
              <button className="qn-row" onClick={handlePullContacts} disabled={contactsState === 'loading'} style={{
                width: '100%', display: 'flex', alignItems: 'center', gap: '12px', minHeight: '54px',
                padding: '6px 0', border: 'none', background: 'none', cursor: 'pointer', textAlign: 'left',
                textTransform: 'none', letterSpacing: 0, opacity: contactsState === 'loading' ? 0.6 : 1,
              }}>
                <img src="/tn/emoji-bunny-friends.png" alt="" style={{ width: '44px', height: '44px', objectFit: 'contain', flex: 'none' }} />
                <span style={{ display: 'flex', flexDirection: 'column' }}>
                  <b style={{ fontSize: '15px', fontFamily: 'var(--font-body)', color: 'var(--ink)' }}>
                    {contactsState === 'loading' ? 'Reading your contacts…' : 'Pull birthdays from contacts'}
                  </b>
                  <span style={{ fontSize: '13px', fontFamily: 'var(--font-body)', color: 'var(--ink)' }}>Fill this page in one tap</span>
                </span>
                <span style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--ink)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 5l7 7-7 7" /></svg>
                </span>
              </button>
            )}
            {showGoogleRow && (
              <button className="qn-row" onClick={startGoogle} disabled={googleState === 'opening' || googleState === 'loading'} style={{
                width: '100%', display: 'flex', alignItems: 'center', gap: '12px', minHeight: '54px',
                padding: '6px 0', border: 'none', background: 'none', cursor: 'pointer', textAlign: 'left',
                textTransform: 'none', letterSpacing: 0,
                borderTop: showContactsRow ? '1px solid #CFCFCF' : 'none',
                opacity: googleState === 'opening' || googleState === 'loading' ? 0.6 : 1,
              }}>
                <img src="/tn/calendar.png" alt="" style={{ width: '44px', height: '44px', objectFit: 'contain', flex: 'none' }} />
                <span style={{ display: 'flex', flexDirection: 'column' }}>
                  <b style={{ fontSize: '15px', fontFamily: 'var(--font-body)', color: 'var(--ink)' }}>
                    {googleState === 'loading' ? 'Reading your Google…' : 'Sync Google Calendar'}
                  </b>
                  <span style={{ fontSize: '13px', fontFamily: 'var(--font-body)', color: 'var(--ink)' }}>Bring in dates you track</span>
                </span>
                <span style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--ink)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 5l7 7-7 7" /></svg>
                </span>
              </button>
            )}
          </div>
        )}

        {contactsState === 'denied' && (
          <p style={hint}>QuteNote can't see your contacts{contactsError ? ` (${contactsError})` : ''}. Open Settings → QuteNote → Contacts and allow access, then try again.</p>
        )}
        {googleState === 'error' && <p style={hint}>{googleError}</p>}
        {contactsState === 'ready' && (
          <div style={{ marginTop: '32px' }}>
            {/* Collapsible header — the little caret, per Emerald (Oct 18) */}
            <button
              onClick={() => setContactsOpen((o) => !o)}
              aria-expanded={contactsOpen}
              style={{
                width: '100%', display: 'flex', alignItems: 'center', gap: '8px', padding: 0,
                background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left',
                textTransform: 'none', letterSpacing: 0,
              }}
            >
              <h2 style={{ margin: 0, flex: 1, fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '18px', color: 'var(--ink)' }}>Birthdays in your contacts</h2>
              <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--ink-mid)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                style={{ transform: contactsOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }}>
                <path d="M6 9l6 6 6-6" />
              </svg>
            </button>
            <p style={{ margin: '2px 0 10px', fontFamily: 'var(--font-body)', fontSize: '13px', color: 'var(--ink-mid)' }}>
              Checked {contactsChecked} contact{contactsChecked === 1 ? '' : 's'} · {remainingBdays.length} left to add
            </p>
            {!contactsOpen ? null : remainingBdays.length === 0 ? (
              <p style={{ fontFamily: 'var(--font-body)', fontSize: '14px', color: 'var(--ink-mid)' }}>
                {contactBdays.length > 0
                  ? 'All caught up, every contact birthday is already in your dates. 🎉'
                  : 'None of them have a birthday saved on their contact card. Add birthdays in your Contacts app, or add dates here by hand.'}
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {remainingBdays.map((c) => {
                  return (
                    <div key={c.name} style={{ ...paperCard, padding: '10px 10px 10px 14px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <TwinklingCake size={32} />
                      <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                        <span style={{ fontFamily: 'var(--font-body)', fontSize: '15px', fontWeight: 700, color: 'var(--ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.name}</span>
                        <span style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: 'var(--ink-mid)' }}>
                          Birthday · {MONTHS[c.birthday!.month - 1]} {c.birthday!.day}
                        </span>
                      </span>
                      <button
                        disabled={addingContact === c.name}
                        onClick={() => handleAddContact(c)}
                        style={{
                          minHeight: '40px', padding: '0 16px', borderRadius: '20px', flex: 'none',
                          border: '1.5px solid var(--outline)', cursor: 'pointer',
                          background: 'var(--card)', color: 'var(--ink)',
                          fontFamily: 'var(--font-body)', fontWeight: 700, fontSize: '12px', letterSpacing: '0.12em',
                          opacity: addingContact === c.name ? 0.6 : 1,
                        }}
                      >
                        {addingContact === c.name ? 'Adding…' : '+ Add'}
                      </button>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}
      </div>

      <TabBar />
    </div>
  )
}
