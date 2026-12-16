import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { api } from '../lib/api'
import LaunchList from '../components/admin/LaunchList'

// The usability dashboard (Emerald's spec): the two flagship funnels with
// names on every step, the feature-discovery board, and the brick-wall log.
// Admin-only; reads /usage/summary.

const SEND_STEPS = ['card', 'recipient', 'write', 'review', 'mailed']
const SETUP_STEPS = ['account-created', 'address-saved', 'setup-complete']
const ARTIST_STEPS = ['applied', 'cards-submitted', 'paypal-connected']
const FEATURES = [
  ['drafts', 'Drafts'], ['scheduling', 'Scheduling'], ['secret-pen', 'Inkognito 1 pen'],
  ['flower-pen', 'Inkognito 2 pen'], ['decode', 'Decode button'], ['handwriting-studio', 'Handwriting studio'],
  ['add-qt', 'Add QT'], ['extra-card', 'Extra card ($7.95)'],
  // the five that were tracked but never displayed (Emerald's spec, Dec 2)
  ['voice-note', 'Voice notes'], ['voice-listen', 'Playing a voice note'],
  ['scan-card', 'Scanning a card'], ['reply-from-scan', 'Reply from a scan'],
  ['photo-paint', 'Photo painting'],
] as const

interface Summary {
  days: number
  funnels: Record<string, Record<string, string[]>>
  features: Record<string, string[]>
  walls: { id: string; kind: string; screen?: string; target?: string; detail?: string; who: string; createdAt: string }[]
  dismissals?: { who: string; what: string; times: number }[]
}

export default function AdminAnalyticsPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [days, setDays] = useState(7)
  const [data, setData] = useState<Summary | null>(null)
  const [error, setError] = useState('')
  const [weekly, setWeekly] = useState<{ subject: string; text: string } | null>(null)
  const [showWeekly, setShowWeekly] = useState(false)

  useEffect(() => {
    api.get(`/usage/summary?days=${days}`)
      .then((r) => setData(r.data.data))
      .catch((e) => setError(e.response?.data?.error ?? 'Could not load analytics.'))
  }, [days])

  // The Sunday email, word-for-word — the dashboard and the inbox must never
  // disagree, so this is rendered by the same server code that sends it.
  useEffect(() => {
    if (!showWeekly || weekly) return
    api.get('/admin/weekly-summary')
      .then((r) => setWeekly(r.data.data))
      .catch(() => setWeekly({ subject: '', text: 'Could not load the weekly report.' }))
  }, [showWeekly, weekly])

  if (!user?.isAdmin) return <p style={{ padding: 40, fontFamily: 'var(--font-body)' }}>Admins only.</p>

  const card: React.CSSProperties = { background: 'var(--card)', border: '1.5px solid var(--stone)', borderRadius: '16px', padding: '16px', marginTop: '14px' }
  const h2: React.CSSProperties = { margin: '0 0 10px', fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '18px', color: 'var(--ink)' }
  const small: React.CSSProperties = { fontFamily: 'var(--font-body)', fontSize: '12px', color: 'var(--ink-mid)' }

  const funnel = (title: string, key: string, steps: string[]) => {
    const f = data?.funnels?.[key] ?? {}
    const max = Math.max(1, ...steps.map((s) => (f[s] ?? []).length))
    return (
      <div style={card}>
        <h2 style={h2}>{title}</h2>
        {steps.map((s) => {
          const who = f[s] ?? []
          return (
            <div key={s} style={{ marginBottom: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-body)', fontSize: '13px', color: 'var(--ink)' }}>
                <span>{s}</span><strong>{who.length}</strong>
              </div>
              <div style={{ height: '10px', borderRadius: '5px', background: '#F5F0E3', overflow: 'hidden' }}>
                <div style={{ width: `${(who.length / max) * 100}%`, height: '100%', background: '#111111' }} />
              </div>
              {who.length > 0 && <div style={small}>{who.join(', ')}</div>}
            </div>
          )
        })}
        {Object.keys(f).length === 0 && <p style={small}>Nothing yet in this window.</p>}
      </div>
    )
  }

  return (
    <div style={{ minHeight: '100vh', maxWidth: '560px', margin: '0 auto', padding: '20px 20px 60px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button onClick={() => navigate(-1)} aria-label="Back" style={{ width: '44px', height: '44px', borderRadius: '50%', background: '#CFCFCF', border: 'none', cursor: 'pointer', color: '#111111' }}>←</button>
        <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '24px', color: 'var(--ink)' }}>Pulse</h1>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: '6px' }}>
          {[7, 30].map((d) => (
            <button key={d} onClick={() => setDays(d)} style={{
              height: '32px', padding: '0 12px', borderRadius: '16px', cursor: 'pointer',
              border: `${days === d ? '2px' : '1.5px'} solid #111111`,
              background: days === d ? '#111111' : '#FFFFFF', color: days === d ? '#FFFFFF' : '#111111',
              fontFamily: 'var(--font-body)', fontSize: '12px', fontWeight: 700,
            }}>{d}d</button>
          ))}
        </div>
      </div>

      {error && <p style={{ ...small, color: 'var(--error)', marginTop: '14px' }}>{error}</p>}

      <div style={card}>
        <h2 style={h2}>The Sunday email 💌</h2>
        <p style={small}>Every Sunday morning this report lands in Emerald&rsquo;s inbox. This is the exact text, built fresh.</p>
        <button onClick={() => setShowWeekly((s) => !s)} style={{
          marginTop: '8px', height: '32px', padding: '0 14px', borderRadius: '16px', cursor: 'pointer',
          border: '1.5px solid #111111', background: showWeekly ? '#FFFFFF' : '#111111', color: showWeekly ? '#111111' : '#FFFFFF',
          fontFamily: 'var(--font-body)', fontSize: '12px', fontWeight: 700,
        }}>{showWeekly ? 'Hide it' : 'Read this week’s'}</button>
        {showWeekly && (
          <pre style={{
            marginTop: '12px', padding: '12px', background: '#FFFFFF', border: '1px solid var(--divider)',
            borderRadius: '10px', fontFamily: 'var(--font-body)', fontSize: '12px', lineHeight: 1.55,
            whiteSpace: 'pre-wrap', color: 'var(--ink)', overflowX: 'auto',
          }}>{weekly ? weekly.text : 'Building the report…'}</pre>
        )}
      </div>

      {funnel('Sending a card', 'send', SEND_STEPS)}
      {funnel('First-time setup', 'setup', SETUP_STEPS)}
      {funnel('Becoming an artist', 'artist', ARTIST_STEPS)}

      <div style={card}>
        <h2 style={h2}>Feature discovery</h2>
        {FEATURES.map(([key, label]) => {
          const who = data?.features?.[key] ?? []
          return (
            <div key={key} style={{ display: 'flex', alignItems: 'baseline', gap: '10px', padding: '6px 0', borderBottom: '1px solid var(--divider)' }}>
              <span style={{ flex: 1, fontFamily: 'var(--font-body)', fontSize: '14px', color: who.length ? 'var(--ink)' : 'var(--ink-muted)' }}>{label}</span>
              <strong style={{ fontFamily: 'var(--font-body)', fontSize: '14px' }}>{who.length || '—'}</strong>
              <span style={{ ...small, maxWidth: '55%', textAlign: 'right' }}>{who.join(', ')}</span>
            </div>
          )
        })}
      </div>

      <div style={card}>
        <h2 style={h2}>Opened something and backed out 🚪</h2>
        {(data?.dismissals ?? []).length === 0 && <p style={small}>Nothing in this window.</p>}
        {(data?.dismissals ?? []).map((d, i) => (
          <div key={i} style={{ padding: '6px 0', borderBottom: '1px solid var(--divider)', fontFamily: 'var(--font-body)', fontSize: '13px', color: 'var(--ink)' }}>
            <strong>{d.who}</strong> backed out of {d.what}{d.times > 1 ? ` · ${d.times} times` : ''}
          </div>
        ))}
      </div>

      <div style={card}>
        <h2 style={h2}>Brick walls 🧱</h2>
        {(data?.walls ?? []).length === 0 && <p style={small}>None in this window. Lovely.</p>}
        {(data?.walls ?? []).map((w) => (
          <div key={w.id} style={{ padding: '8px 0', borderBottom: '1px solid var(--divider)', fontFamily: 'var(--font-body)', fontSize: '13px', color: 'var(--ink)' }}>
            <strong>{w.who}</strong> · {w.kind} · {w.detail ?? `${w.target ?? ''} on ${w.screen ?? ''}`}
            <div style={small}>{new Date(w.createdAt).toLocaleString()}</div>
          </div>
        ))}
      </div>

      {/* moved here from the old admin home (Dec 16) */}
      <LaunchList />
    </div>
  )
}
