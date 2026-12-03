import { useEffect, useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { api } from '../lib/api'
import CountBadge from './CountBadge'

// The five-tab bar, Black and White December 2 EVENING (QuteNote-BlackAndWhite,
// home.html): the nav is the ACRYLIC TRAY (nav-tray-acrylic.png as a 9-slice on
// .qn-opal::before, edge to edge across the bottom). Its colors pulse slowly —
// a 14s pink-to-blue hue shift at ~60% saturation (the qnOpal keyframes in
// index.css), stopped under prefers-reduced-motion. The SEND stamp is the cream
// CSS stamp with the wax heart and wavy lines, 104px wide; the heart is STATIC
// here (README: "the wax heart is always the animated press, except in the nav
// bar"). Home and Profile sit toward the ends. Current tab: full-color icon,
// black label. Other tabs: frosted silver icon, gray #7A7488 label.
// Straight, never tilted.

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
        // current tab: black label; the rest: the gray the package names
        color: active ? 'var(--ink)' : '#7A7488',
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
      {/* The fade behind the tray: content melts into the cardstock before it
          slides under the bar (home.html draws both layers). */}
      <div aria-hidden style={{
        position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: 49,
        height: 'calc(132px + env(safe-area-inset-bottom))', pointerEvents: 'none',
        background: 'linear-gradient(rgba(245,240,227,0), rgba(245,240,227,.94) 42%, #F5F0E3)',
      }} />
      {/* The acrylic tray: .qn-opal paints nav-tray-acrylic.png as a 9-slice on
          its ::before (border-width 17px 63px, slice 40 145 — home.html's exact
          numbers) and slowly pulses pink-to-blue. The hue filter lives on the
          TRAY's ::before, never on a floating <img>. */}
      <nav aria-label="Tabs" className="qn-opal" style={{
        position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: 50,
        height: 'calc(118px + env(safe-area-inset-bottom))',
        boxSizing: 'border-box',
        padding: '0 14px calc(4px + env(safe-area-inset-bottom))',
        border: 0,
        display: 'grid',
        gridTemplateColumns: 'minmax(0, .9fr) minmax(0, 1fr) 116px minmax(0, 1fr) minmax(0, .9fr)',
        alignItems: 'center',
      }}>
        {tab(tabs[0])}
        {tab(tabs[1])}
        {/* The SEND stamp: the cream CSS stamp with the STATIC wax heart and the
            three mail squiggles, 104px wide — straight, no tilt. */}
        <button onClick={() => go('/send')} aria-label="Send a card" className="qn-stamp qn-stamp-tight" style={{
          justifySelf: 'center', marginTop: '-30px', padding: 0,
          width: '104px', height: '104px', boxSizing: 'border-box',
          border: 'none',
          filter: 'drop-shadow(0 0 1.5px rgba(17,17,17,.5)) drop-shadow(0 0 4px rgba(17,17,17,.28)) drop-shadow(0 0 10px rgba(17,17,17,.14)) drop-shadow(0 10px 12px rgba(17,17,17,.3))',
          ['--qn-panel' as string]: '#FAF8F1',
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
