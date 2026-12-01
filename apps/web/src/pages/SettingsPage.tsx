import { useEffect, useState } from 'react'
import { listDrafts } from '../lib/drafts'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { api } from '../lib/api'
import { remindersEnabled, lastReminderFailure, type ReminderResult } from '../lib/push'
import { isNativeApp } from '../lib/native'
import { fetchHandwritingProgress } from '../lib/handwriting/api'

// Settings — Torn Paper redesign (her Nov 30 package, screens/settings.html).
// One torn sheet holds the whole list; the artist invite is a flat slate-
// shadowed box; LOG OUT is a tape strip. Free mode: no Membership or
// Payment methods rows.

const rowStyle: React.CSSProperties = {
  display: 'flex', alignItems: 'center', gap: '12px', width: '100%', minHeight: '54px',
  boxSizing: 'border-box', padding: '6px 0', background: 'transparent', border: 'none',
  borderBottom: '1.5px dashed #B4897A', cursor: 'pointer', textAlign: 'left',
  textTransform: 'none', letterSpacing: 0, fontWeight: 400,
  textDecoration: 'none', color: '#4A2424',
}
const rowLabel: React.CSSProperties = { fontFamily: 'var(--font-body)', fontSize: '16px', color: '#4A2424' }
const rowEnd: React.CSSProperties = { marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '8px' }
const rowValue: React.CSSProperties = { fontFamily: 'var(--font-body)', fontSize: '14px', color: '#4A2424' }
const chevron = (
  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#4A2424" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 5l7 7-7 7" /></svg>
)

export default function SettingsPage() {
  const navigate = useNavigate()
  const { user, logout, refreshUser } = useAuth()
  const [addressVerified, setAddressVerified] = useState<boolean | null>(null)
  const [reminderStatus] = useState<ReminderResult | 'idle' | 'working'>('idle')
  const [hasHandwriting, setHasHandwriting] = useState(false)
  const [scheduledCount, setScheduledCount] = useState(0)
  const draftCount = listDrafts().length

  useEffect(() => {
    api.get('/address/me')
      .then((r) => setAddressVerified(r.data.data ? !!r.data.data.isVerified : null))
      .catch(() => setAddressVerified(null))
    api.get('/notes/scheduled')
      .then((r) => setScheduledCount((r.data.data ?? []).length))
      .catch(() => {})
    fetchHandwritingProgress()
      .then((r) => setHasHandwriting(r.hasFont))
      .catch(() => {})
  }, [])

  async function togglePrivacy() {
    await api.post('/connections/privacy', { isPrivate: !user?.isPrivate })
    refreshUser?.()
  }

  return (
    <div style={{ minHeight: '100vh', overflowX: 'clip', display: 'flex', flexDirection: 'column' }}>
      <div style={{ maxWidth: '480px', width: '100%', margin: '0 auto', boxSizing: 'border-box', padding: '0 16px 34px', display: 'flex', flexDirection: 'column', flex: 1 }}>

        {/* Header: back circle, nothing else */}
        <div style={{ height: '108px', boxSizing: 'border-box', paddingTop: '54px', flex: 'none', display: 'grid', gridTemplateColumns: '44px 1fr auto', alignItems: 'center', gap: '12px' }}>
          <button onClick={() => navigate(-1)} aria-label="Back" style={{
            flex: 'none', width: '44px', height: '44px', borderRadius: '50%', background: '#F7F0E3',
            border: 'none', cursor: 'pointer', color: '#4A2424', padding: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 1px 2px rgba(74,36,36,.3), 0 6px 12px rgba(74,36,36,.18)',
          }}>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 5l-7 7 7 7" /></svg>
          </button>
          <div style={{ display: 'flex', justifyContent: 'center' }} />
          <div style={{ minWidth: '44px' }} />
        </div>

        <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '30px', lineHeight: 1.2, letterSpacing: '-0.01em', color: '#4A2424' }}>
          <span className="tn-scrap" style={{ backgroundColor: '#EEFC4E' }}>Settings</span>
        </h1>
        <div style={{ height: '18px', flex: 'none' }} />

        {/* The one torn sheet: every settings row */}
        <div style={{ position: 'relative', flex: 'none', filter: 'drop-shadow(0 1px 1px rgba(74,36,36,.22)) drop-shadow(0 9px 14px rgba(74,36,36,.22))' }}>
          <div aria-hidden="true" className="tn-u tn-ua" style={{ position: 'absolute', inset: '-2px' }} />
          <div className="tn-sheet tn-a" style={{ position: 'relative', padding: '20px 20px 22px' }}>
            <span style={{ display: 'inline-flex', filter: 'drop-shadow(0 1px 1px rgba(74,36,36,.25))' }}>
              <span className="tn-tape" style={{ height: '26px', padding: '0 14px', backgroundColor: 'rgba(251,247,239,.95)', fontSize: '11px' }}>YOUR ACCOUNT</span>
            </span>
            <div style={{ height: '6px', flex: 'none' }} />

            <button className="qn-row" style={rowStyle} onClick={() => navigate('/settings/account')}>
              <span style={rowLabel}>Account</span>
              <span style={rowEnd}>{chevron}</span>
            </button>

            <button className="qn-row" style={rowStyle} onClick={() => navigate('/settings/scheduled')}>
              <span style={rowLabel}>Scheduled cards</span>
              <span style={rowEnd}>
                {scheduledCount ? <span style={rowValue}>{scheduledCount}</span> : null}
                {chevron}
              </span>
            </button>

            <button className="qn-row" style={rowStyle} onClick={() => navigate('/send')}>
              <span style={rowLabel}>Drafts</span>
              <span style={rowEnd}>
                {draftCount ? <span style={rowValue}>{draftCount}</span> : null}
                {chevron}
              </span>
            </button>

            <button className="qn-row" style={rowStyle} onClick={() => navigate('/settings/address')}>
              <span style={rowLabel}>Your address</span>
              <span style={rowEnd}>
                <span style={rowValue}>{addressVerified === null ? '' : addressVerified ? 'Verified' : 'Not verified'}</span>
                {chevron}
              </span>
            </button>

            {/* Privacy flips right here, no explainer line underneath
                (Emerald, Oct 25) */}
            <div style={{ ...rowStyle, cursor: 'default' }}>
              <span style={rowLabel}>Privacy</span>
              <span style={rowEnd}>
                <span style={rowValue}>{user?.isPrivate ? 'Private' : 'Public'}</span>
                <button
                  role="switch"
                  aria-checked={!!user?.isPrivate}
                  aria-label="Private account"
                  onClick={togglePrivacy}
                  style={{
                    flex: 'none', width: '52px', height: '32px', borderRadius: '16px',
                    border: '1.5px solid #4A2424', background: user?.isPrivate ? '#EEFC4E' : '#F7F0E3',
                    position: 'relative', padding: 0, cursor: 'pointer', transition: 'background 0.15s',
                  }}
                >
                  <span style={{
                    position: 'absolute', top: '3px', left: user?.isPrivate ? '24px' : '3px',
                    width: '24px', height: '24px', borderRadius: '50%', background: '#FFFDF8',
                    boxShadow: '0 1px 2px rgba(74,36,36,.3)', boxSizing: 'border-box', transition: 'left 0.15s ease',
                  }} />
                </button>
              </span>
            </div>

            {/* The switches live here now, not behind the bell (Emerald, Oct 29).
                The row always opens them; turning one on still registers the
                phone for pushes. */}
            <button
              className="qn-row"
              style={rowStyle}
              onClick={() => navigate('/settings/notifications')}
              disabled={reminderStatus === 'working'}
            >
              <span style={rowLabel}>Notifications</span>
              <span style={rowEnd}>
                <span style={rowValue}>
                  {!isNativeApp ? 'App only' : remindersEnabled() ? 'On' : reminderStatus === 'working' ? 'Turning on…' : 'Off'}
                </span>
                {chevron}
              </span>
            </button>
            {reminderStatus === 'denied' && (
              <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: '12px', color: '#8C6A60', padding: '0 0 10px', borderBottom: '1.5px dashed #B4897A' }}>
                Notifications are off in your iPhone Settings. Open Settings → QuteNote → Notifications to allow them.
              </p>
            )}
            {reminderStatus === 'failed' && (
              <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: '12px', color: '#8C6A60', padding: '0 0 10px', borderBottom: '1.5px dashed #B4897A' }}>
                That didn't go through{lastReminderFailure() ? ` (${lastReminderFailure()})` : ''}. Try again in a moment.
              </p>
            )}

            <button className="qn-row" style={rowStyle} onClick={() => navigate('/handwriting')}>
              <span style={rowLabel}>Handwriting</span>
              <span style={rowEnd}>
                <span style={rowValue}>{hasHandwriting ? 'All set' : 'Not set up'}</span>
                {chevron}
              </span>
            </button>

            <button className="qn-row" style={rowStyle} onClick={() => navigate('/secret-key')}>
              <span style={rowLabel}>Secret language</span>
              <span style={rowEnd}>
                <img src="/tn/shush-face.png" alt="" style={{ width: '28px', height: '28px', objectFit: 'contain' }} />
                {chevron}
              </span>
            </button>

            {/* Admins only: the artist review desk, in the app (Emerald, Oct 26) */}
            {user?.isAdmin && (
              <button className="qn-row" style={rowStyle} onClick={() => navigate('/admin/artists')}>
                <span style={rowLabel}>Artist review</span>
                <span style={rowEnd}>
                  <span style={rowValue}>Admin</span>
                  {chevron}
                </span>
              </button>
            )}

            <a href="mailto:hello@qutenote.com" style={{ ...rowStyle, borderBottom: 'none' }}>
              <span style={rowLabel}>Get help</span>
              <span style={rowEnd}>{chevron}</span>
            </a>
          </div>
        </div>

        <div style={{ height: '18px', flex: 'none' }} />

        {/* Become a QuteNote artist — flat yellow-washed box with the slate shadow */}
        <div className="tn-flat" style={{ position: 'relative', flex: 'none', padding: '12px 14px', backgroundColor: 'rgba(238,252,78,.6)', backgroundBlendMode: 'multiply', boxShadow: '5px 5px 0 #495F68' }}>
          <button className="qn-row" onClick={() => navigate('/artist/apply')} style={{
            display: 'flex', alignItems: 'center', gap: '12px', width: '100%', minHeight: '60px',
            border: 'none', background: 'transparent', padding: 0, cursor: 'pointer', textAlign: 'left',
            textTransform: 'none', letterSpacing: 0, fontWeight: 400, color: '#4A2424',
          }}>
            <img src="/tn/paint-palette.png" alt="" style={{ width: '48px', height: '48px', objectFit: 'contain', flex: 'none' }} />
            <span style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
              <b style={{ fontFamily: 'var(--font-body)', fontSize: '16px' }}>Become a QuteNote artist</b>
              <span style={{ fontFamily: 'var(--font-body)', fontSize: '13px' }}>Sell your art as postcards.</span>
            </span>
            {chevron}
          </button>
        </div>

        {/* LOG OUT: a tape strip, centered at the bottom */}
        <div style={{ marginTop: 'auto', paddingTop: '28px', display: 'flex', justifyContent: 'center' }}>
          <button
            onClick={() => { logout(); navigate('/') }}
            style={{
              border: 0, background: 'transparent', padding: 0, cursor: 'pointer',
              display: 'flex', minHeight: '44px', alignSelf: 'center',
              filter: 'drop-shadow(0 2px 2px rgba(74,36,36,.28)) drop-shadow(0 6px 8px rgba(74,36,36,.14))',
            }}
          >
            <span className="tn-tape" style={{ height: '48px', padding: '0 26px', backgroundColor: 'rgba(251,247,239,.95)', fontSize: '13px', fontFamily: 'var(--font-body)' }}>LOG OUT</span>
          </button>
        </div>

        {/* The fine print row */}
        <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '4px 14px', marginTop: '14px', fontSize: '13px', fontWeight: 700, fontFamily: 'var(--font-body)' }}>
          <Link to="/privacy" style={{ minHeight: '32px', display: 'flex', alignItems: 'center', color: '#4A2424' }}>Privacy policy</Link>
          <Link to="/terms" style={{ minHeight: '32px', display: 'flex', alignItems: 'center', color: '#4A2424' }}>Terms</Link>
          <Link to="/accessibility" style={{ minHeight: '32px', display: 'flex', alignItems: 'center', color: '#4A2424' }}>Accessibility</Link>
        </div>
      </div>
    </div>
  )
}
