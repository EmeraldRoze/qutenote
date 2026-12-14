import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { gemForMonth } from '../lib/hearts'

// Friends on Profile (Emerald, Dec 13): QTs left the nav bar, so your people
// live here, Facebook style: a row you scroll sideways, "See all" for the
// whole list. Everyone wears their birthstone heart; under the name, the
// birthday countdown. Soonest birthday first.
interface Friend { id: string; username: string; displayName: string; birthdayMonth?: number | null; birthdayDay?: number | null }

function daysUntil(month: number, day: number): number {
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  let next = new Date(now.getFullYear(), month - 1, day)
  if (next < today) next = new Date(now.getFullYear() + 1, month - 1, day)
  return Math.round((+next - +today) / 86400000)
}
function days(f: Friend): number | null {
  return f.birthdayMonth && f.birthdayDay ? daysUntil(f.birthdayMonth, f.birthdayDay) : null
}

export default function FriendsRow() {
  const navigate = useNavigate()
  const [friends, setFriends] = useState<Friend[] | null>(null)
  useEffect(() => {
    api.get('/connections').then((r) => setFriends(r.data.data ?? [])).catch(() => setFriends([]))
  }, [])
  if (!friends) return null
  const sorted = [...friends].sort((a, b) =>
    (a.birthdayMonth && a.birthdayDay ? daysUntil(a.birthdayMonth, a.birthdayDay) : 999) -
    (b.birthdayMonth && b.birthdayDay ? daysUntil(b.birthdayMonth, b.birthdayDay) : 999))

  return (
    <section aria-label="Your friends" style={{ marginTop: '30px' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: '12px' }}>
        <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '20px', color: 'var(--ink)' }}>
          Friends{friends.length ? ` (${friends.length})` : ''}
        </h2>
        <button onClick={() => navigate('/connections')} style={{
          border: 0, background: 'none', padding: '6px 0', cursor: 'pointer', fontFamily: 'var(--font-body)',
          fontSize: '14px', fontWeight: 700, color: 'var(--ink)', textDecoration: 'underline', textUnderlineOffset: '3px',
        }}>See all</button>
      </div>
      {sorted.length === 0 ? (
        <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: '14px', color: 'var(--ink)' }}>No friends yet. Tap ADD FRIENDS to find your people.</p>
      ) : (
        <div style={{ display: 'flex', gap: '14px', overflowX: 'auto', margin: '0 -16px', padding: '0 16px 6px', scrollSnapType: 'x mandatory', WebkitOverflowScrolling: 'touch', scrollbarWidth: 'none' }}>
          {sorted.map((f) => (
            <button key={f.id} onClick={() => navigate(`/profile/${f.username}`)} aria-label={`${f.displayName}${days(f) !== null ? `, birthday in ${days(f)} days` : ''}`} style={{
              flex: 'none', width: '76px', border: 0, background: 'none', padding: 0, cursor: 'pointer',
              display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', scrollSnapAlign: 'start',
              textTransform: 'none', letterSpacing: 0,
            }}>
              {/* Dec 13: hearts 15% smaller (72 -> 61); no number on the heart (her call) */}
              <span style={{ position: 'relative', width: '61px', height: '61px', display: 'block' }}>
                <img src={gemForMonth(f.birthdayMonth)} alt="" style={{ width: '61px', height: '61px', objectFit: 'contain', display: 'block' }} />
              </span>
              <b style={{ marginTop: '6px', fontFamily: 'var(--font-body)', fontSize: '13px', lineHeight: '17px', color: 'var(--ink)', overflowWrap: 'anywhere', minHeight: '34px' }}>
                {/* her Dec 13 rule: the name ALWAYS sits on two lines, first name then the rest */}
                <span style={{ display: 'block', maxWidth: '76px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{f.displayName.trim().split(/\s+/)[0]}</span>
                <span style={{ display: 'block', maxWidth: '76px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{f.displayName.trim().split(/\s+/).slice(1).join(' ') || '\u00a0'}</span>
              </b>
            </button>
          ))}
        </div>
      )}
    </section>
  )
}
