import { useEffect, useMemo, useState } from 'react'
import { gemForMonth } from '../../lib/hearts'
import { api } from '../../lib/api'
import { inviteRecipientByText } from '../../lib/inviteText'
import { CARD_LOOKUP } from '../../lib/cards'
import type { NoteData } from './SendFlow'
import { Tape, InkButton, TornSheet, TAPE_BLUE, SLATE_SHADOW, DASHED, RULE } from './SendFlow'
import QIcon from '../../components/QIcon'

// Send step 2 ("Who's it for?"), restyled to the Torn Paper package:
// the chosen card up top with a CHANGE link, the white search pill, one
// white card (slate shadow) holding birthdays-coming-up and the QT list
// with dashed dividers, and the text-an-address invite box for people
// who aren't on QuteNote yet.

interface Connection {
  id: string
  username: string
  displayName: string
  avatarUrl: string | null
  hasAddress: boolean
  connectedAt: string
}
interface ImportantDate { id: string; connectionName: string; label: string; month: number; day: number }

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

function daysUntil(month: number, day: number): number {
  const now = new Date()
  const year = now.getFullYear()
  let next = new Date(year, month - 1, day)
  const today = new Date(year, now.getMonth(), now.getDate())
  if (next < today) next = new Date(year + 1, month - 1, day)
  return Math.round((+next - +today) / 86400000)
}
function countdownLabel(days: number): string {
  if (days === 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  return `In ${days} days`
}

export default function StepRecipient({ note, onChangeCard, onNext, initialQuery }: {
  note: Partial<NoteData>
  onChangeCard: () => void
  onNext: (data: Partial<NoteData>) => void
  initialQuery?: string
}) {
  const [connections, setConnections] = useState<Connection[]>([])
  const [dates, setDates] = useState<ImportantDate[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState(initialQuery ?? '')
  const [selectedId, setSelectedId] = useState<string | null>(note.recipientId ?? null)
  const [inviteState, setInviteState] = useState<'idle' | 'working' | 'sent'>('idle')

  useEffect(() => {
    Promise.all([
      api.get('/connections').then((res) => setConnections(res.data.data ?? [])),
      api.get('/important-dates').then((res) => setDates(res.data.data ?? [])).catch(() => {}),
    ]).finally(() => setLoading(false))
  }, [])

  async function inviteThem() {
    setInviteState('working')
    try {
      const link = await inviteRecipientByText()
      try { await navigator.clipboard.writeText(link) } catch { /* sms composer already has it */ }
      setInviteState('sent')
    } catch {
      setInviteState('idle')
    }
  }

  // Each QT's next birthday (first matching date per name), like the QTs tab.
  const dateFor = useMemo(() => {
    const map = new Map<string, ImportantDate>()
    for (const d of dates) {
      const key = d.connectionName.toLowerCase()
      if (!map.has(key)) map.set(key, d)
    }
    return (name: string) => map.get(name.toLowerCase())
  }, [dates])

  const q = query.trim().toLowerCase()
  const shown = useMemo(() => {
    const list = q
      ? connections.filter((c) => c.displayName.toLowerCase().includes(q) || c.username.toLowerCase().includes(q))
      : connections
    const withDays = list.map((c) => {
      const d = dateFor(c.displayName)
      return { c, d, days: d ? daysUntil(d.month, d.day) : Infinity }
    })
    const upcoming = withDays.filter((x) => x.days <= 14).sort((a, b) => a.days - b.days)
    const rest = withDays.filter((x) => x.days > 14)
    return { upcoming, rest }
  }, [connections, q, dateFor])

  const selected = connections.find((c) => c.id === selectedId) ?? null
  const noQtsAtAll = !loading && connections.length === 0

  // The chosen card, shown up top with a CHANGE link back to step 1
  const design = note.cardDesignId ? CARD_LOOKUP[note.cardDesignId] : undefined
  const cardThumb = note.archiveImageUrl ?? note.cardImageUrl ?? design?.art
  const cardLine = note.cardDesignType === 'ARCHIVE'
    ? note.archiveTitle ?? 'From the Archives'
    : note.cardImageUrl
    ? 'Your photo'
    : design
      ? `${design.title} by ${design.handle ?? design.artist}`
      : 'Pick a card'

  // One row per person: heart sticker, name, dashed divider underneath;
  // the picked one sits on a wash of neon yellow with a check circle.
  // Dec 10: the gem is the person's BIRTHSTONE, so pass their birth month.
  // No date on file means no stone yet, and they wear the rose quartz.
  function row(c: Connection, subtitle: string, pill: string | undefined, last: boolean, month?: number | null) {
    const isSelected = c.id === selectedId
    return (
      <button
        key={c.id}
        /* the visible text of this row is a person's name, so the crumb says
           what was tapped instead (Emerald, Nov 18) */
        data-crumb="pick a recipient"
        role="radio"
        aria-checked={isSelected}
        // Tap a person, go straight on (Emerald, Dec 17: "it should
        // automatically load the next screen"). The yellow flashes first so
        // the tap reads; Back still returns here.
        onClick={() => { setSelectedId(c.id); setTimeout(() => onNext({ recipientId: c.id, recipientName: c.displayName }), 160) }}
        style={{
          width: 'calc(100% + 20px)', margin: '0 -10px', padding: '0 10px', boxSizing: 'border-box',
          border: 0, borderBottom: last ? 'none' : RULE,
          backgroundColor: isSelected ? 'rgba(238,252,78,.3)' : 'transparent',
          display: 'flex', alignItems: 'center', gap: '12px', minHeight: '60px',
          fontFamily: 'var(--font-body)', textAlign: 'left', color: 'var(--ink)', cursor: 'pointer',
          textTransform: 'none', letterSpacing: 0, fontWeight: 400,
        }}
      >
        <img src={gemForMonth(month)} alt="" style={{ width: '40px', height: '40px', objectFit: 'contain', flex: 'none' }} />
        <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
          <b style={{ fontSize: '16px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.displayName}</b>
          <span style={{ fontSize: '13px' }}>{subtitle}</span>
        </span>
        {/* The countdown sits on a neon yellow scrap now (Dec 2 evening) */}
        {pill && !isSelected && (
          <span style={{ display: 'inline-flex', flex: 'none' }}>
            <span className="tn-scrap" style={{
              backgroundColor: 'var(--btn)', fontSize: '11px', fontWeight: 700, letterSpacing: '.12em',
              textTransform: 'uppercase', lineHeight: 1.6, color: 'var(--ink)',
            }}>{pill}</span>
          </span>
        )}
        {isSelected && (
          <span aria-label="Selected" style={{
            width: '26px', height: '26px', flex: 'none', borderRadius: '50%',
            background: 'var(--btn)', border: '1.5px solid var(--ink)', boxSizing: 'border-box',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <svg aria-hidden width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
          </span>
        )}
      </button>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>

      {/* Your card (the design drops this recap; it stays so CHANGE always
          has a home, dressed as a quiet dashed box) */}
      <div style={{ marginTop: '32px', background: 'var(--card)', border: DASHED, borderRadius: '14px', padding: '8px 12px 8px 8px', display: 'flex', alignItems: 'center', gap: '12px' }}>
        {cardThumb ? (
          <img src={cardThumb} alt="" className="tn-photo" style={{ maxWidth: '56px', maxHeight: '56px', flex: 'none' }} />
        ) : (
          <span className="tn-photo" style={{ width: '40px', height: '56px', background: design?.bg ?? 'var(--selected-fill)', flex: 'none' }} />
        )}
        <span style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '2px' }}>
          <span style={{ fontSize: '13px', fontFamily: 'var(--font-body)', color: 'var(--ink)' }}>Your card</span>
          <span style={{ fontSize: '15px', fontWeight: 700, fontFamily: 'var(--font-body)', color: 'var(--ink)' }}>{cardLine}</span>
        </span>
        <button onClick={onChangeCard} style={{
          minHeight: '44px', padding: 0, background: 'none', border: 'none', cursor: 'pointer',
          display: 'flex', alignItems: 'center', fontFamily: 'var(--font-body)',
          fontSize: '12px', fontWeight: 700, letterSpacing: '0.1em', color: 'var(--ink)',
        }}>CHANGE</button>
      </div>

      {/* Search: the white paper pill */}
      <label style={{
        marginTop: '32px', height: '46px', borderRadius: '23px', background: 'var(--card)',
        boxShadow: '0 1px 2px rgba(17,17,17,.25), 0 6px 12px rgba(17,17,17,.14)',
        display: 'flex', alignItems: 'center', gap: '10px', padding: '0 16px', boxSizing: 'border-box',
      }}>
        <QIcon name="search" size={18} />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search your QTs"
          aria-label="Search your QTs"
          style={{ flex: 1, minWidth: 0, border: 0, outline: 'none', background: 'transparent', fontFamily: 'var(--font-body)', fontSize: '16px', color: 'var(--ink)' }}
        />
      </label>

      {loading ? (
        <p style={{ fontFamily: 'var(--font-body)', fontSize: '14px', color: 'var(--ink-muted)', padding: '20px 0' }}>Fetching your people…</p>
      ) : noQtsAtAll ? (
        /* The screen's one torn sheet, run off both sides: nobody here yet */
        <>
          <div style={{ height: '34px' }} />
          <TornSheet tear="c" fullBleed pad="20px 40px 22px">
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '10px' }}>
              <img className="tn-obj" src="/tn/mailbox-1.png" alt="" style={{ width: '92px', height: 'auto' }} />
              <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '20px', lineHeight: 1.25, color: 'var(--ink)' }}>No QTs yet.</h2>
              <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.5, fontFamily: 'var(--font-body)', color: 'var(--ink)' }}>
                Invite someone below and your card is the first thing in their mailbox.
              </p>
            </div>
          </TornSheet>
          <div style={{ height: '34px' }} />
          <div className="tn-flat" style={{ position: 'relative', padding: '6px 14px', boxShadow: SLATE_SHADOW }}>
            <button onClick={inviteThem} disabled={inviteState === 'working'} style={{
              display: 'flex', alignItems: 'center', gap: '12px', minHeight: '54px', padding: '8px 0',
              width: '100%', border: 0, background: 'transparent', cursor: 'pointer',
              color: 'var(--ink)', fontFamily: 'var(--font-body)', textTransform: 'none', letterSpacing: 0,
              fontWeight: 400, textAlign: 'left', opacity: inviteState === 'working' ? 0.7 : 1,
            }}>
              <img src="/tn/emoji-bunny-friends.png" alt="" style={{ width: '40px', height: '40px', objectFit: 'contain', flex: 'none' }} />
              <span style={{ display: 'flex', flexDirection: 'column', gap: '2px', flex: 1, minWidth: 0 }}>
                <b style={{ fontSize: '15px' }}>Someone not on QuteNote yet?</b>
                <span style={{ fontSize: '13px', lineHeight: 1.4 }}>
                  {inviteState === 'working' ? 'Getting your link…' : inviteState === 'sent' ? 'Link ready, sent!' : "We'll text them for their address."}
                </span>
              </span>
              <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}><path d="M9 5l7 7-7 7" /></svg>
            </button>
          </div>
        </>
      ) : (
        <>
          {(shown.upcoming.length > 0 || shown.rest.length > 0) ? (
            <>
              <div style={{ height: '28px' }} />
              <div className="tn-flat" style={{ position: 'relative', padding: '20px 20px 22px', boxShadow: SLATE_SHADOW, display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
                {shown.upcoming.length > 0 && (
                  <>
                    <Tape bg={TAPE_BLUE} h={26} fs={11}>BIRTHDAYS COMING UP</Tape>
                    <div style={{ height: '6px' }} />
                    <div role="radiogroup" aria-label="Recipient" style={{ alignSelf: 'stretch' }}>
                      {shown.upcoming.map(({ c, d, days }, i) => row(c, d ? `${MONTHS[d.month - 1]} ${d.day}` : `@${c.username}`, countdownLabel(days), i === shown.upcoming.length - 1, d?.month))}
                    </div>
                    {shown.rest.length > 0 && <div style={{ height: '14px' }} />}
                  </>
                )}
                {shown.rest.length > 0 && (
                  <>
                    <Tape bg={TAPE_BLUE} h={26} fs={11}>YOUR QTS</Tape>
                    <div style={{ height: '6px' }} />
                    <div role="radiogroup" aria-label="Recipient" style={{ alignSelf: 'stretch' }}>
                      {shown.rest.map(({ c, d }, i) => row(c, `@${c.username}`, undefined, i === shown.rest.length - 1, d?.month))}
                    </div>
                  </>
                )}
              </div>
            </>
          ) : (
            <p style={{ fontFamily: 'var(--font-body)', fontSize: '14px', color: 'var(--ink-muted)', padding: '20px 0 4px' }}>
              No QTs match that.
            </p>
          )}

          {/* Someone not on QuteNote yet? Text them for their address. */}
          <div style={{ height: '28px' }} />
          <button onClick={inviteThem} disabled={inviteState === 'working'} style={{
            width: '100%', boxSizing: 'border-box', padding: '12px 14px',
            background: 'var(--card)', border: DASHED, borderRadius: '14px', cursor: 'pointer',
            display: 'flex', alignItems: 'center', gap: '12px',
            color: 'var(--ink)', fontFamily: 'var(--font-body)', textTransform: 'none', letterSpacing: 0,
            fontWeight: 400, textAlign: 'left', opacity: inviteState === 'working' ? 0.7 : 1,
          }}>
            {/* the letter flies in and out of the mailbox's own space (Dec 2) */}
            <img src="/tn/mailbox-letter-animated.png" alt="" style={{ width: '46px', height: '46px', objectFit: 'contain', flex: 'none' }} />
            <span style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '15px', lineHeight: 1.5, fontWeight: 700 }}>Someone not on QuteNote yet?</span>
              <span style={{ fontSize: '13px', lineHeight: 1.5 }}>
                {inviteState === 'working' ? 'Getting your link…' : inviteState === 'sent' ? 'Link ready, sent!' : "We'll text them for their address."}
              </span>
            </span>
          </button>
        </>
      )}
      {inviteState === 'sent' && (
        <p style={{ margin: '8px 2px 0', fontSize: '13px', fontFamily: 'var(--font-body)', color: 'var(--ink-mid)' }}>
          Once they join, come back and their name will be here.
        </p>
      )}

      {/* CONTINUE: the black button (the main action), centered, text-width */}
      <div style={{ marginTop: '32px', display: 'flex', justifyContent: 'center' }}>
        <InkButton
          chrome="black" h={56} fs={15}
          disabled={!selected}
          onClick={() => selected && onNext({ recipientId: selected.id, recipientName: selected.displayName })}
        >
          CONTINUE
        </InkButton>
      </div>
    </div>
  )
}
