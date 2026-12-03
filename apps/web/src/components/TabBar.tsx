import { useEffect, useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { api } from '../lib/api'
import CountBadge from './CountBadge'

// The five-tab bar, Torn Paper December 1 (QuteNote-TornPaper, home.html):
// the nav now sits on a GLASS BLOCK (glass-block.png as a 9-slice) that runs
// off both sides and the bottom of the screen, so only its top edge shows.
// Behind it, the fade down to the blue-gray paper. The 3D objects — adobe
// house, bunnies, calendar, pink sunglasses — with the SEND stamp (glossy
// yellow heart on baby blue) dead center. Straight, never tilted.

export default function TabBar() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { user } = useAuth()

  // The little number on QTs: how many notifications she has not checked yet.
  // It clears when she opens the bell on her profile (Emerald, Oct 28).
  const [unread, setUnread] = useState(0)
  useEffect(() => {
    let alive = true
    const load = () => api.get('/notifications/unread-count')
      .then((r) => { if (alive) setUnread(r.data.data.count ?? 0) })
      .catch(() => {})
    load()
    window.addEventListener('qn-notifications-read', load)
    return () => { alive = false; window.removeEventListener('qn-notifications-read', load) }
  }, [pathname])

  const tabs: { label: string; path: string; icon: string }[] = [
    { label: 'Home', path: '/home', icon: '/tn/house-adobe.png' },
    { label: 'QTs', path: '/connections', icon: '/tn/emoji-bunny-friends.png' },
    { label: 'Dates', path: '/dates', icon: '/tn/calendar.png' },
    { label: 'Profile', path: `/profile/${user?.username ?? ''}`, icon: '/tn/sunglasses-1.png' },
  ]

  // Tapping the tab you are already on scrolls back to the top instead of
  // doing nothing at all (Emerald, Oct 25 — the analytics caught people
  // tapping Profile over and over on their own profile).
  function go(path: string) {
    if (pathname === path) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    navigate(path)
  }

  function tab(t: typeof tabs[number]) {
    // Only your OWN profile lights the Profile tab. On someone else's profile
    // the tab stays dark, so it reads as somewhere you can still go.
    const active = pathname === t.path
    // Home and QTs objects sit a touch bigger than Dates and Profile — the
    // exact sizes home.html draws (37/54 vs 31/46).
    const big = t.label === 'Home' || t.label === 'QTs'
    return (
      <button key={t.label} onClick={() => go(t.path)} aria-current={active ? 'page' : undefined} style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        gap: '2px', height: '66px',
        // active tab full oxblood, inactive faded to soft ink (per the HTML)
        color: active ? 'var(--ink)' : 'var(--ink-mid)',
        background: 'none', border: 'none', cursor: 'pointer',
        fontSize: '14px', fontWeight: 700, fontFamily: 'var(--font-body)',
        textTransform: 'none', letterSpacing: 0, padding: 0,
      }}>
        <span style={{ position: 'relative', display: 'flex' }}>
          <img src={t.icon} alt="" className={active ? undefined : 'tab-inactive'} style={{ height: big ? '37px' : '31px', maxWidth: big ? '54px' : '46px', width: 'auto', objectFit: 'contain' }} />
          {t.label === 'QTs' && (
            <CountBadge count={unread} label="unread notifications" style={{ top: '0px', left: '-2px' }} />
          )}
        </span>
        {t.label}
      </button>
    )
  }

  return (
    <>
      {/* The fade behind the glass: content melts into the blue-gray paper
          before it slides under the bar (home.html draws both layers). */}
      <div aria-hidden style={{
        position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: 49,
        height: 'calc(132px + env(safe-area-inset-bottom))', pointerEvents: 'none',
        background: 'linear-gradient(rgba(233,237,241,0), rgba(233,237,241,.94) 42%, #F5F0E3)',
      }} />
      {/* The glass block: a 9-slice of glass-block.png pushed off both sides
          and the bottom, so only its top edge catches the light (home.html's
          exact recipe: left/right overhang 8px past the screen, bottom -22). */}
      <nav aria-label="Tabs" style={{
        position: 'fixed', left: '-8px', right: '-8px', bottom: '-22px', zIndex: 50,
        height: 'calc(136px + env(safe-area-inset-bottom))',
        boxSizing: 'border-box',
        padding: '0 28px calc(40px + env(safe-area-inset-bottom))',
        borderStyle: 'solid', borderWidth: '16px',
        borderImage: 'url(/tn/glass-block.png) 44 fill / 16px stretch',
        filter: 'drop-shadow(0 8px 16px rgba(17,17,17,.16))',
        display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', alignItems: 'center',
      }}>
        {tab(tabs[0])}
        {tab(tabs[1])}
        {/* The SEND stamp: perforated cardstock with the baby blue panel, the
            glossy yellow heart and the three mail squiggles — straight, no tilt. */}
        <button onClick={() => go('/send')} aria-label="Send a card" className="qn-stamp qn-stamp-tight" style={{
          justifySelf: 'center', marginTop: '-30px', padding: 0,
          width: '90px', height: '102px', boxSizing: 'border-box',
          border: 'none',
          filter: 'drop-shadow(0 0 1.5px rgba(17,17,17,.5)) drop-shadow(0 0 4px rgba(17,17,17,.28)) drop-shadow(0 0 10px rgba(17,17,17,.14)) drop-shadow(0 10px 12px rgba(17,17,17,.3))',
          ['--qn-panel' as string]: 'var(--light-blue)',
          display: 'flex', cursor: 'pointer',
        }}>
          <span style={{
            flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '6px',
            color: 'var(--ink)', fontFamily: 'var(--font-body)', fontWeight: 700,
            fontSize: '13px', letterSpacing: '0.2em', paddingLeft: '0.2em',
          }}>
            <svg aria-hidden width="50" height="32" viewBox="0 0 50 32">
              <image href="/tn/send-stamp-heart.png" x="2" y="5.5" width="25.5" height="21.3" style={{ filter: 'drop-shadow(0 1px 1.2px rgba(17,17,17,.45))' }} />
              <path d="M29 10c3-2 5-2 8 0s5 2 8 0M29 16c3-2 5-2 8 0s5 2 8 0M29 22c3-2 5-2 8 0s5 2 8 0" fill="none" stroke="#111111" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
            SEND
          </span>
        </button>
        {tab(tabs[2])}
        {tab(tabs[3])}
      </nav>
    </>
  )
}
