import { prisma } from './prisma'

// One report, written once (the Dreambound rule): this file is the single
// source of the weekly email's words. Its two callers — the Sunday branch in
// scheduler.ts and the admin dry-run endpoint — render EXACTLY the same
// text, because two renderers of the same thing drift apart and then
// disagree in front of her.
//
// Style rules carried over from Dreambound's weekly summary:
//  - plain text, no HTML. Uppercase section headers, two-space indents.
//  - no percentages. "15, down from 23" is readable where "-35%" is not,
//    and "up from none" is honest where "+300%" is noise on small numbers.
//  - admins are excluded from EVERY section, not just one. Dreambound's
//    email once disagreed with its own dashboard because the admin line was
//    drawn in one section only.
//  - card text is fetched only to be word-counted and dropped. Nothing a
//    member wrote is ever printed here.
//  - a zero is a finding: features nobody touched are listed by name,
//    because an untouched feature leaves no breadcrumb and would otherwise
//    be invisible instead of being the number that makes the argument.

function clause(now: number, before: number): string {
  if (now === before) return 'the same as the week before'
  if (before === 0) return 'up from none'
  return `${now > before ? 'up' : 'down'} from ${before}`
}
function change(now: number, before: number): string {
  return `${now}, ${clause(now, before)}.`
}
const countWords = (s: string) => s.trim().split(/\s+/).filter(Boolean).length

// The declared feature list — kept in step with the dashboard's. Declaring
// them is the whole point: this is what lets an untouched feature show up
// as a zero.
const FEATURES: [string, string][] = [
  ['drafts', 'Drafts'],
  ['scheduling', 'Scheduling'],
  ['secret-pen', 'the Secret pen'],
  ['flower-pen', 'the Flowers pen'],
  ['decode', 'the Decode button'],
  ['handwriting-studio', 'the Handwriting studio'],
  ['add-qt', 'Add QT'],
  ['extra-card', 'the extra card'],
  ['voice-note', 'voice notes'],
  ['voice-listen', 'playing a voice note'],
  ['scan-card', 'scanning a card'],
  ['reply-from-scan', 'replying from a scan'],
  ['photo-paint', 'photo painting'],
]

export async function buildWeeklySummary(days = 7): Promise<{ subject: string; text: string }> {
  const now = Date.now()
  const since = new Date(now - days * 86400_000)
  const prior = new Date(now - 2 * days * 86400_000)
  const inThis = (d: Date | null | undefined) => !!d && d >= since
  const inLast = (d: Date | null | undefined) => !!d && d >= prior && d < since

  const [usersAll, notes, connections, statuses, invites, scans, events, walls] = await Promise.all([
    prisma.user.findMany({
      select: {
        id: true, displayName: true, email: true, createdAt: true, isAdmin: true,
        googleId: true, appleId: true, subscriptionStatus: true,
      },
    }),
    prisma.note.findMany({
      select: {
        senderId: true, noteText: true, createdAt: true, sentAt: true,
        status: true, voiceUploadId: true, cardDesignType: true,
      },
    }),
    prisma.connection.findMany({ where: { status: 'ACCEPTED' }, select: { createdAt: true, followerId: true, followingId: true } }),
    prisma.status.findMany({ select: { userId: true, createdAt: true } }),
    prisma.invite.findMany({ select: { createdAt: true, completedAt: true } }),
    prisma.receivedCard.findMany({ select: { createdAt: true } }),
    prisma.usageEvent.findMany({
      where: { createdAt: { gte: prior } },
      select: { userId: true, sessionId: true, name: true, screen: true, target: true, props: true, createdAt: true },
    }),
    prisma.wallFlag.findMany({ where: { createdAt: { gte: since } } }),
  ])

  // The admin line, drawn once and applied everywhere below. The demo cast
  // (qt.demo+ emails — fake friends for showing the app off) is excluded the
  // same way: their accounts, cards, statuses and friendships are props, and
  // counting props would make every number in this report a lie.
  const isProp = (u: { isAdmin: boolean; email: string }) => u.isAdmin || u.email.startsWith('qt.demo+')
  const adminIds = new Set(usersAll.filter(isProp).map((u) => u.id))
  const people = usersAll.filter((u) => !isProp(u))
  const nameOf = new Map(people.map((u) => [u.id, u.displayName]))
  const realNotes = notes.filter((n) => !adminIds.has(n.senderId))
  const realStatuses = statuses.filter((s) => !adminIds.has(s.userId))
  const realConnections = connections.filter((c) => !adminIds.has(c.followerId) && !adminIds.has(c.followingId))
  // Signed-out events keep their null userId — that is how the
  // never-made-an-account drop-off is measured.
  const realEvents = events.filter((e) => !e.userId || !adminIds.has(e.userId))

  const out: string[] = []
  const say = (line = '') => out.push(line)
  const section = (title: string) => { say(); say(title); say('-'.repeat(title.length)) }

  const label = days === 7 ? 'this week' : `the last ${days} days`
  say(`QUTENOTE, ${label.toUpperCase()}`)

  // ── PEOPLE ────────────────────────────────────────────────────────────────
  section('PEOPLE')
  const newThis = people.filter((u) => inThis(u.createdAt))
  const newLast = people.filter((u) => inLast(u.createdAt))
  say(`  New accounts: ${change(newThis.length, newLast.length)}`)
  say(`  ${people.length} accounts in total.`)
  if (newThis.length) {
    const byMethod = { email: 0, google: 0, apple: 0 }
    for (const u of newThis) byMethod[u.googleId ? 'google' : u.appleId ? 'apple' : 'email']++
    const bits = Object.entries(byMethod).filter(([, n]) => n > 0).map(([m, n]) => `${n} by ${m}`)
    say(`  How they signed up: ${bits.join(', ')}.`)
    say(`  Joined ${label}: ${newThis.map((u) => u.displayName).join(', ')}.`)
  }
  const sessionsThis = new Set(realEvents.filter((e) => inThis(e.createdAt)).map((e) => e.sessionId))
  const sessionsLast = new Set(realEvents.filter((e) => inLast(e.createdAt)).map((e) => e.sessionId))
  say(`  Opened the app: ${sessionsThis.size} times, ${clause(sessionsThis.size, sessionsLast.size)}.`)
  const activeUsers = new Set(realEvents.filter((e) => inThis(e.createdAt) && e.userId).map((e) => e.userId))
  const anonSessions = new Set(realEvents.filter((e) => inThis(e.createdAt) && !e.userId).map((e) => e.sessionId))
  say(`  ${activeUsers.size} signed-in ${activeUsers.size === 1 ? 'person' : 'people'} used it, plus ${anonSessions.size} visit${anonSessions.size === 1 ? '' : 's'} from nobody signed in.`)
  if (newLast.length) {
    const returned = newLast.filter((u) => activeUsers.has(u.id))
    say(`  Of the ${newLast.length} who joined the week before, ${returned.length} came back ${label}${returned.length ? `: ${returned.map((u) => u.displayName).join(', ')}` : ''}.`)
  }
  // The sign-up wall, promoted out of the funnel because it is the single
  // biggest leak: people who saw the door against people who walked through.
  const signupViews = new Set(
    realEvents.filter((e) => inThis(e.createdAt) && e.name === 'screen_view' && (e.screen === '/signup' || e.screen === '/welcome'))
      .map((e) => e.userId ?? e.sessionId),
  )
  say(`  Reached the front door (welcome or sign-up screen): ${signupViews.size}. Accounts made: ${newThis.length}.`)

  // ── CARDS ─────────────────────────────────────────────────────────────────
  section('CARDS')
  const wroteThis = realNotes.filter((n) => inThis(n.createdAt))
  const wroteLast = realNotes.filter((n) => inLast(n.createdAt))
  say(`  Cards written: ${change(wroteThis.length, wroteLast.length)}`)
  say(`  ${realNotes.length} card${realNotes.length === 1 ? '' : 's'} in total.`)
  if (wroteThis.length) {
    const bySender = new Map<string, number>()
    for (const n of wroteThis) bySender.set(n.senderId, (bySender.get(n.senderId) ?? 0) + 1)
    const avg = (wroteThis.length / bySender.size).toFixed(1)
    say(`  ${bySender.size} ${bySender.size === 1 ? 'person' : 'people'} wrote, ${avg} each on average:`)
    for (const [id, n] of [...bySender.entries()].sort((a, b) => b[1] - a[1])) {
      say(`    ${nameOf.get(id) ?? 'unknown'}: ${n}`)
    }
    // Word counts are a quality alarm, not vanity: on Dreambound a recording
    // bug quietly discarded words for months and no other number moved.
    const avgWords = (list: typeof wroteThis) =>
      list.length ? Math.round(list.reduce((s, n) => s + countWords(n.noteText), 0) / list.length) : 0
    say(`  Average length: ${avgWords(wroteThis)} words, against ${avgWords(wroteLast)} the week before.`)
    const voiced = wroteThis.filter((n) => n.voiceUploadId).length
    const uploads = wroteThis.filter((n) => n.cardDesignType === 'USER_UPLOAD').length
    say(`  With a voice note: ${voiced}. Own photo on the front: ${uploads}. Artist card: ${wroteThis.length - uploads}.`)
  }
  const mailedThis = realNotes.filter((n) => inThis(n.sentAt)).length
  const mailedLast = realNotes.filter((n) => inLast(n.sentAt)).length
  say(`  Actually in the post: ${change(mailedThis, mailedLast)}`)
  const waiting = realNotes.filter((n) => n.status === 'PENDING').length
  if (waiting) say(`  Waiting to be printed: ${waiting}.`)
  const scansThis = scans.filter((s) => inThis(s.createdAt)).length
  const scansLast = scans.filter((s) => inLast(s.createdAt)).length
  say(`  Cards scanned with the QR code: ${change(scansThis, scansLast)}`)
  const everWrote = new Set(realNotes.map((n) => n.senderId))
  say(`  Never sent a single card: ${people.length - everWrote.size} of ${people.length} accounts.`)

  // ── FRIENDS & LIFE ────────────────────────────────────────────────────────
  section('FRIENDS & LIFE')
  const friendsThis = realConnections.filter((c) => inThis(c.createdAt)).length
  const friendsLast = realConnections.filter((c) => inLast(c.createdAt)).length
  say(`  Friendships made: ${change(friendsThis, friendsLast)}`)
  const statThis = realStatuses.filter((s) => inThis(s.createdAt)).length
  const statLast = realStatuses.filter((s) => inLast(s.createdAt)).length
  say(`  Statuses posted: ${change(statThis, statLast)}`)
  const invThis = invites.filter((i) => inThis(i.createdAt)).length
  const invDone = invites.filter((i) => inThis(i.completedAt)).length
  say(`  Invites sent: ${invThis}. Invites completed (address given): ${invDone}.`)
  const paying = people.filter((u) => u.subscriptionStatus !== 'FREE').length
  say(`  Paying: ${paying}.`)

  // ── FEATURES ──────────────────────────────────────────────────────────────
  section('FEATURES')
  const featEvents = realEvents.filter((e) => inThis(e.createdAt) && e.name === 'feature' && e.target)
  const peopleByFeature = new Map<string, Set<string>>()
  for (const e of featEvents) {
    peopleByFeature.set(e.target!, (peopleByFeature.get(e.target!) ?? new Set()).add(e.userId ?? e.sessionId))
  }
  const untouched: string[] = []
  for (const [key, name] of FEATURES) {
    const n = peopleByFeature.get(key)?.size ?? 0
    if (n === 0) untouched.push(name)
    else say(`  ${name[0].toUpperCase() + name.slice(1)}: ${n} ${n === 1 ? 'person' : 'people'}.`)
  }
  if (untouched.length) say(`  Nobody touched: ${untouched.join(' · ')}.`)
  const declared = new Set(FEATURES.map(([k]) => k))
  const undeclared = [...peopleByFeature.keys()].filter((k) => !declared.has(k))
  if (undeclared.length) say(`  Recorded but not on my list: ${undeclared.join(', ')}.`)

  // ── WHAT WENT WRONG ───────────────────────────────────────────────────────
  section('WHAT WENT WRONG')
  const errs = realEvents.filter((e) => inThis(e.createdAt) && e.name === 'error')
  if (errs.length === 0) {
    say('  Nothing broke in front of anybody this week.')
  } else {
    // Sorted by distinct people: one person hitting a wall nine times is one
    // problem; nine people hitting it once is an emergency.
    const byWhat = new Map<string, { times: number; who: Set<string> }>()
    for (const e of errs) {
      const k = e.target ?? e.screen ?? 'unknown'
      const row = byWhat.get(k) ?? { times: 0, who: new Set<string>() }
      row.times++; row.who.add(e.userId ?? e.sessionId)
      byWhat.set(k, row)
    }
    for (const [what, r] of [...byWhat.entries()].sort((a, b) => b[1].who.size - a[1].who.size)) {
      say(`  ${what}: ${r.times} time${r.times === 1 ? '' : 's'}, ${r.who.size} different ${r.who.size === 1 ? 'person' : 'people'}.`)
    }
  }
  const slows = realEvents.filter((e) => inThis(e.createdAt) && e.name === 'slow_screen')
  if (slows.length) {
    const worst = new Map<string, number>()
    for (const e of slows) {
      const ms = Number((e.props as any)?.ms) || 0
      const k = e.screen ?? 'unknown'
      if (ms > (worst.get(k) ?? 0)) worst.set(k, ms)
    }
    say(`  Screens that kept someone waiting: ${[...worst.entries()].map(([s, ms]) => `${s} (${(ms / 1000).toFixed(1)}s)`).join(', ')}.`)
  }
  const dismissed = realEvents.filter((e) => inThis(e.createdAt) && e.name === 'dismissed').length
  if (dismissed) say(`  Opened something and backed out of it: ${dismissed} time${dismissed === 1 ? '' : 's'}.`)
  const rages = walls.filter((w) => w.kind === 'rage_tap' && !adminIds.has(w.userId ?? ''))
  for (const w of rages.slice(0, 5)) {
    say(`  ${nameOf.get(w.userId ?? '') ?? 'Someone signed out'} tapped "${w.target ?? '?'}" over and over on ${w.screen ?? '?'}.`)
  }

  say()
  say('No card text and no addresses appear anywhere in this report, so it can say')
  say('that someone sent a card and never what it said or where it went.')

  return {
    subject: `QuteNote, ${label}: ${newThis.length} new, ${wroteThis.length} cards`,
    text: out.join('\n'),
  }
}
