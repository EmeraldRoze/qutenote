import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { gemForMonth } from '../lib/hearts'
import DragSheet from './DragSheet'
import { InkButton, RingButton } from '../pages/send/SendFlow'
import { feelSnap, feelSuccess } from '../lib/touchFeel'

// Friend groups (Emerald, Dec 18, her pick A): your groups sit FIRST in the
// Friends row as round bubbles with three of their hearts inside; the gold
// + makes a new one. Tap a bubble: who is in it, SEND TO ALL, edit.
interface Group { id: string; name: string; memberIds: string[] }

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
  const [groups, setGroups] = useState<Group[]>([])
  const [sheet, setSheet] = useState<{ mode: 'view' | 'edit'; group: Group | null } | null>(null)
  useEffect(() => {
    api.get('/connections').then((r) => setFriends(r.data.data ?? [])).catch(() => setFriends([]))
    api.get('/groups').then((r) => setGroups(r.data.data ?? [])).catch(() => setGroups([]))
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
        <div style={{ display: 'flex', gap: '14px', overflowX: 'auto', margin: '-6px -16px 0', padding: '6px 16px 6px', scrollSnapType: 'x mandatory', WebkitOverflowScrolling: 'touch', scrollbarWidth: 'none' }}>
          {groups.map((g) => (
            <GroupBubble key={g.id} group={g} friends={friends} onClick={() => { feelSnap(); setSheet({ mode: 'view', group: g }) }} />
          ))}
          <button onClick={() => { feelSnap(); setSheet({ mode: 'edit', group: null }) }} aria-label="New group" style={bubbleBtn}>
            <RingButton h={61} pad={0} tabIndex={-1} aria-hidden pillStyle={{ width: '61px', padding: 0 }} style={{ pointerEvents: 'none' }}>
              {/* drawn the way the black caret is: same stroke, round ends (hers, Dec 18 night) */}
              <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#111111" strokeWidth="3" strokeLinecap="round" style={{ margin: '0 -12px' }}><path d="M12 4.5v15M4.5 12h15" /></svg>
            </RingButton>
            <b style={bubbleName}>New<br />group</b>
          </button>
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
      {sheet && (
        <DragSheet onClose={() => setSheet(null)} fit>
          {sheet.mode === 'view' && sheet.group ? (
            <GroupView group={sheet.group} friends={friends}
              onSend={() => { setSheet(null); navigate(`/send?group=${sheet.group!.id}`) }}
              onEdit={() => setSheet({ mode: 'edit', group: sheet.group })} />
          ) : (
            <GroupEditor group={sheet.group} friends={sorted}
              onSaved={(g) => { feelSuccess(); setGroups((gs) => gs.some((x) => x.id === g.id) ? gs.map((x) => (x.id === g.id ? g : x)) : [...gs, g]); setSheet({ mode: 'view', group: g }) }}
              onDeleted={(id) => { setGroups((gs) => gs.filter((x) => x.id !== id)); setSheet(null) }} />
          )}
        </DragSheet>
      )}
    </section>
  )
}

const bubbleBtn: React.CSSProperties = {
  flex: 'none', width: '76px', border: 0, background: 'none', padding: 0, cursor: 'pointer',
  display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', scrollSnapAlign: 'start',
  textTransform: 'none', letterSpacing: 0,
}
const bubbleName: React.CSSProperties = { marginTop: '6px', fontFamily: 'var(--font-body)', fontSize: '13px', lineHeight: '17px', color: 'var(--ink)', minHeight: '34px', maxWidth: '76px', overflowWrap: 'anywhere' }

function GroupBubble({ group, friends, onClick }: { group: Group; friends: Friend[]; onClick: () => void }) {
  const who = group.memberIds.map((id) => friends.find((f) => f.id === id)).filter(Boolean).slice(0, 3) as Friend[]
  const spots = [{ left: '6px', top: '8px' }, { right: '6px', top: '8px' }, { left: '15.5px', bottom: '5px' }]
  return (
    <button onClick={onClick} aria-label={`${group.name}, ${group.memberIds.length} people`} style={bubbleBtn}>
      <span style={{ position: 'relative', width: '61px', height: '61px', borderRadius: '50%', display: 'block', boxSizing: 'border-box',
        // Dec 18 night (hers): a thin GOLD ring, not black
        border: '2px solid transparent',
        background: 'linear-gradient(#FFFFFF, #FFFFFF) padding-box, linear-gradient(135deg, #F3DA8A, #B8862B 35%, #F6E3A1 60%, #A87A22) border-box',
        boxShadow: '0 4px 10px rgba(17,17,17,.14)' }}>
        {(who.length ? who : [null]).map((f, i) => (
          <img key={i} src={gemForMonth(f?.birthdayMonth)} alt="" style={{ position: 'absolute', width: '29px', height: '29px', objectFit: 'contain', ...spots[i] }} />
        ))}
      </span>
      <b style={bubbleName}>{group.name}</b>
    </button>
  )
}

function GroupView({ group, friends, onSend, onEdit }: { group: Group; friends: Friend[]; onSend: () => void; onEdit: () => void }) {
  const who = group.memberIds.map((id) => friends.find((f) => f.id === id)).filter(Boolean) as Friend[]
  return (
    <div>
      <h2 style={{ margin: '0 0 14px', fontFamily: 'var(--font-display)', fontSize: '24px', fontWeight: 300, color: 'var(--ink)' }}>{group.name}</h2>
      {who.length === 0 ? (
        <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: '14px', color: 'var(--ink)' }}>Nobody in this group yet.</p>
      ) : (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px 6px' }}>
          {who.map((f) => (
            <span key={f.id} style={{ width: '72px', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
              <img src={gemForMonth(f.birthdayMonth)} alt="" style={{ width: '50px', height: '50px', objectFit: 'contain' }} />
              <b style={{ marginTop: '4px', fontFamily: 'var(--font-body)', fontSize: '12px', lineHeight: '15px', color: 'var(--ink)', maxWidth: '72px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.displayName.trim().split(/\s+/)[0]}</b>
            </span>
          ))}
        </div>
      )}
      <div style={{ marginTop: '22px', display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
        {who.length > 0 && <InkButton chrome="black" h={52} fs={13} pad="0 18px" onClick={onSend}>SEND TO ALL {who.length}</InkButton>}
        <RingButton h={52} fs={13} pad={22} onClick={onEdit}>EDIT</RingButton>
      </div>
    </div>
  )
}

function GroupEditor({ group, friends, onSaved, onDeleted }: { group: Group | null; friends: Friend[]; onSaved: (g: Group) => void; onDeleted: (id: string) => void }) {
  const [name, setName] = useState(group?.name ?? '')
  const [ids, setIds] = useState<string[]>(group?.memberIds ?? [])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sure, setSure] = useState(false)
  const nameRef = useRef<HTMLInputElement>(null)
  async function save() {
    // The button always answers (Emerald, Dec 18: "no way to continue once
    // I've selected the people"). It used to sit greyed out until a name was
    // typed, with nothing saying why; now it points at what is missing.
    if (!name.trim()) { setError('Name it first')
      const el = nameRef.current
      if (el) { el.classList.remove('qn-shake'); void el.offsetWidth; el.classList.add('qn-shake'); el.focus() }
      return
    }
    if (!group && !ids.length) { setError('Tick at least one friend'); return }
    setBusy(true); setError('')
    try {
      const body = { name: name.trim(), memberIds: ids }
      const r = group ? await api.patch(`/groups/${group.id}`, body) : await api.post('/groups', body)
      onSaved(r.data.data)
    } catch (e: any) {
      setError(e?.response?.data?.error ?? 'That did not save. Try again.'); setBusy(false)
    }
  }
  async function remove() {
    if (!group) return
    if (!sure) { setSure(true); return }
    setBusy(true)
    try { await api.delete(`/groups/${group.id}`); onDeleted(group.id) } catch { setBusy(false) }
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: 0, flex: '1 1 auto' }}>
      <h2 style={{ flex: 'none', margin: '0 0 14px', fontFamily: 'var(--font-display)', fontSize: '24px', fontWeight: 300, color: 'var(--ink)' }}>{group ? 'Edit group' : 'New group'}</h2>
      <input ref={nameRef} value={name} onChange={(e) => { setName(e.target.value); setError('') }} placeholder="Name it (Family, Book club…)" aria-label="Group name" maxLength={40}
        enterKeyHint="done" autoComplete="off" autoCorrect="off" onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur() }}
        style={{ flex: 'none', width: '100%', boxSizing: 'border-box', height: '48px', padding: '0 18px', borderRadius: '999px', border: '1.5px solid var(--outline)', background: 'var(--card)', fontFamily: 'var(--font-body)', fontSize: '16px', color: 'var(--ink)', outline: 'none' }} />
      {error && <p role="alert" style={{ flex: 'none', margin: '8px 4px 0', fontFamily: 'var(--font-body)', fontSize: '13px', fontWeight: 700, color: 'var(--error)' }}>{error}</p>}
      <p style={{ flex: 'none', margin: '16px 0 6px', fontFamily: 'var(--font-body)', fontSize: '12px', fontWeight: 700, letterSpacing: '.12em', color: 'var(--ink)' }}>PICK FRIENDS{ids.length ? ` (${ids.length})` : ''}</p>
      {/* the list scrolls under a finger (the drawer itself ignores drags
          here) and shrinks so SAVE below it is always on screen */}
      <div data-no-drag style={{ flex: '1 1 auto', minHeight: '60px', overflowY: 'auto', touchAction: 'pan-y', overscrollBehavior: 'contain', WebkitOverflowScrolling: 'touch', margin: '0 -4px' }}>
        {friends.map((f) => {
          const on = ids.includes(f.id)
          return (
            <button key={f.id} onClick={() => { feelSnap(); setError(''); setIds((x) => (on ? x.filter((i) => i !== f.id) : [...x, f.id])) }} aria-pressed={on} style={{
              width: '100%', display: 'flex', alignItems: 'center', gap: '12px', minHeight: '54px', padding: '4px', border: 0, borderBottom: '1px solid #E4E4E4',
              background: 'none', cursor: 'pointer', textAlign: 'left', textTransform: 'none', letterSpacing: 0,
            }}>
              <img src={gemForMonth(f.birthdayMonth)} alt="" style={{ width: '38px', height: '38px', objectFit: 'contain', flex: 'none' }} />
              <b style={{ flex: 1, fontFamily: 'var(--font-body)', fontSize: '15px', color: 'var(--ink)' }}>{f.displayName}</b>
              <span aria-hidden style={{ width: '26px', height: '26px', borderRadius: '50%', flex: 'none', border: '1.5px solid #111111', background: on ? '#EEFC4E' : '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {on && <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#111111" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>}
              </span>
            </button>
          )
        })}
      </div>
      <div style={{ marginTop: '16px', display: 'flex', justifyContent: 'center', flex: 'none' }}>
        <InkButton chrome="black" h={52} fs={13} pad="0 22px" disabled={busy} onClick={save}>
          {busy ? 'SAVING…' : group ? 'SAVE' : `MAKE GROUP${ids.length ? ` · ${ids.length}` : ''}`}
        </InkButton>
      </div>
      {group && (
        <button onClick={remove} disabled={busy} style={{ display: 'block', margin: '14px auto 0', minHeight: '44px', border: 0, background: 'none', cursor: 'pointer', fontFamily: 'var(--font-body)', fontSize: '14px', fontWeight: 700, color: 'var(--ink)', textDecoration: 'underline', textUnderlineOffset: '3px' }}>
          {sure ? 'Tap again to delete this group' : 'Delete group'}
        </button>
      )}
    </div>
  )
}
