import { useEffect, useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { api } from '../lib/api'
import CountBadge from './CountBadge'

// The five-tab bar, Black and White DECEMBER 8 (QuteNote-BlackAndWhite,
// home.html digit-for-digit): ONE nav on every screen — the black tray
// (#1B1A15) with a gold top rim (nav-rim-black.png painted 12px tall across
// the top), four round icon pictures (nav-icon-home / qts / dates / profile)
// and the cream SEND stamp (nav-stamp-send.png) hanging above the middle.
// Edge to edge across the bottom, straight, never tilted.
//
// The positions are the package's: Home 12.5%, QTs 30.5%, stamp 50%, Dates
// 69.5%, Profile 87.5% — so QTs sits centered between Home and the stamp, and
// Dates sits centered between the stamp and Profile.
//
// ONE VERSION ON EVERY SCREEN, literally: the package's nav is pixel-identical
// on home.html and dates.html, so there is NO lit current tab any more. The
// tab you are on is marked for screen readers (aria-current) and nothing else.
//
// RETIRED with this round: the acrylic tray and its hue pulse, the emoji tab
// icons with text labels, and the CSS SEND stamp. The wax heart in the nav
// stays a still picture (README: the animated press is everywhere EXCEPT the
// nav bar) — it is baked into her stamp art.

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

  // left: the package's percentage minus half the icon's width.
  const tabs: { label: string; path: string; icon: string; left: string }[] = [
    { label: 'Home', path: '/home', icon: '/tn/nav-icon-home.png', left: 'calc(12.5% - 27px)' },
    // her Dec 13 nav: Calendar moves next to Home; QTs becomes the bell (all
    // notifications), right of the stamp. Friends now live on Profile.
    { label: 'Dates', path: '/dates', icon: '/tn/nav-icon-dates.png', left: 'calc(30.5% - 27px)' },
    { label: 'Notifications', path: '/notifications', icon: '/tn/nav-icon-bell.png', left: 'calc(69.5% - 27px)' },
    { label: 'Profile', path: `/profile/${user?.username ?? ''}`, icon: '/tn/nav-icon-profile.png', left: 'calc(87.5% - 27px)' },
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
    const active = pathname === t.path
    return (
      <button key={t.label} onClick={() => go(t.path)} aria-label={t.label}
        aria-current={active ? 'page' : undefined}
        style={{
          position: 'absolute', left: t.left, top: '17px', width: '54px',
          padding: 0, border: 0, background: 'none', cursor: 'pointer',
          borderRadius: '50%', WebkitTapHighlightColor: 'transparent',
        }}>
        <img src={t.icon} alt="" style={{ display: 'block', width: '100%', height: 'auto', filter: 'drop-shadow(0 2px 2px rgba(17,17,17,.35))' }} />
        {t.label === 'Notifications' && (
          <CountBadge count={unread} label="unread notifications" style={{ top: '-2px', left: '-4px' }} />
        )}
      </button>
    )
  }

  return (
    <nav aria-label="Tabs" className="qn-navbar" style={{
      position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: 50,
      // Dec 11, her note: "too much space at the bottom of the nav bar". The
      // icons end at 71px; 116 left ~45px of empty black above the home
      // strip. 84 kept a 13px breath; then "5% closer to the bottom" made it 78 (7px).
      height: 'calc(78px + env(safe-area-inset-bottom))',
      boxSizing: 'border-box',
      // The gold rim is a 12px strip across the top of the black body.
      background: 'url(/tn/nav-rim-black.png) 0 0 / 100% 12px no-repeat, #1B1A15',
      filter: 'drop-shadow(0 -3px 8px rgba(17,17,17,.18))',
    }}>
      {tab(tabs[0])}
      {tab(tabs[1])}
      {/* The SEND stamp: her cream stamp art, 80px wide, hanging 10px above
          the tray so it breaks the top edge. */}
      <button onClick={() => go('/send')} aria-label="Send a card" style={{
        position: 'absolute', left: 'calc(50% - 40px)', top: '-10px', width: '80px',
        padding: 0, border: 0, background: 'none', cursor: 'pointer',
        WebkitTapHighlightColor: 'transparent',
      }}>
        <img src="/tn/nav-stamp-send.png" alt="" style={{
          display: 'block', width: '100%', height: 'auto',
          filter: 'drop-shadow(0 2px 2px rgba(17,17,17,.3)) drop-shadow(0 6px 10px rgba(17,17,17,.25))',
        }} />
      </button>
      {tab(tabs[2])}
      {tab(tabs[3])}
    </nav>
  )
}
