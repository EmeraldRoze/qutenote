// The demo cast (Emerald, Dec 2 2026): fifteen fake friends so the app looks
// alive when she shows it to people. Every one of them:
//  - has an email starting qt.demo+ (the marker — analytics excludes them,
//    and a future cleanup can delete exactly this set and nothing else)
//  - has passwordHash null and no social ids, so nobody can ever log in
//  - has a birthday inside the next three months, so her QTs list is a
//    wall of countdown chips
// Their cards are all status SENT with a past sentAt — nothing ever lands
// in the real print queue.
// Run from apps/api:  set -a && source ../../.env && set +a && node scripts/seed-demo-cast.mjs
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()
const EMERALD = 'ab2ef2b1-869e-47d4-8524-f86de647526b' // @emeraldroze

const CAST = [
  ['maya.winters', 'Maya Winters', '🧁', 'Baking my way through a breakup. Send sugar.'],
  ['rafi.okafor', 'Rafi Okafor', '📚', 'Finals week. Send snacks.'],
  ['dani.flores', 'Dani Flores', '🏠', 'New apartment, who wants the address?'],
  ['jake.moon', 'Jake Moon', '🏔️', 'Back from the mountains, legs ruined.'],
  ['priya.anand', 'Priya Anand', '🪴', 'Plant parent era. All 23 of them alive.'],
  ['jen.marsh', 'Jen Marsh', '🍲', 'Ask me about my soup phase.'],
  ['luz.rivera', 'Luz Rivera', '🎨', 'Painting again for the first time in years.'],
  ['sol.navarro', 'Sol Navarro', '🌅', 'Sunrise swims till it gets too cold. So, forever.'],
  ['theo.beck', 'Theo Beck', '🎸', 'Garage band has a name now. Not telling.'],
  ['nadia.osei', 'Nadia Osei', '✈️', 'Home for three whole weeks!!'],
  ['finn.gallagher', 'Finn Gallagher', '🐕', 'My dog learned to high five. We peaked.'],
  ['coco.laurent', 'Coco Laurent', '📮', 'I check the mail like it owes me money.'],
  ['ovie.adler', 'Ovie Adler', '🧶', 'Knitting everyone scarves. Act surprised.'],
  ['june.hart', 'June Hart', '☕', 'On a first-name basis with two baristas.'],
  ['marisol.vega', 'Marisol Vega', '🌙', 'Night-shift brain, daylight heart.'],
]

const NOTES = [
  'You make the hard days feel smaller. Thanks for being my person.',
  'Saw this and thought of you immediately. Obviously.',
  'Happy almost-birthday, you magnificent human.',
  'Congrats on the new place!! Housewarming card first, me second.',
  'No reason. Just love you.',
  'Remember that summer? I think about it all the time.',
  'You said you missed real mail. Here is some real mail.',
  'Proud of you. Say it back.',
  'The soup was incredible. This card is your trophy.',
  'Get well soon or else.',
  'This card smells like victory. And a little like glue.',
  'Your high-five dog deserves this more than you do.',
]
const OCCASIONS = ['JUST_BECAUSE', 'BIRTHDAY', 'CONGRATULATIONS', 'JUST_BECAUSE', 'HOLIDAY', 'JUST_BECAUSE', 'CUSTOM']
const FONTS = ['FRAUNCES', 'SORA', 'YOUR_HANDWRITING', 'DM_MONO', 'FRAUNCES']

function daysFromNow(d) { return new Date(Date.now() + d * 86400_000) }
function daysAgo(d) { return new Date(Date.now() - d * 86400_000) }

async function main() {
  // birthdays spread evenly over the next ~88 days, varied birth years
  const users = []
  for (let i = 0; i < CAST.length; i++) {
    const [slug, name] = CAST[i]
    const bdaySoon = daysFromNow(4 + Math.round(i * 5.6))
    const birthday = new Date(Date.UTC(1988 + ((i * 7) % 15), bdaySoon.getUTCMonth(), bdaySoon.getUTCDate()))
    const u = await prisma.user.create({
      data: {
        email: `qt.demo+${slug}@qutenote.com`,
        username: slug.replace('.', ''),
        displayName: name,
        passwordHash: null,
        birthday,
        isPrivate: false,
        createdAt: daysAgo(30 + ((i * 11) % 60)),
      },
    })
    users.push(u)
    console.log('created', u.username, 'birthday', birthday.toISOString().slice(5, 10))
  }

  // mutual friendship with Emerald + a web among themselves
  let friendships = 0
  for (const u of users) {
    await prisma.connection.createMany({
      data: [
        { followerId: EMERALD, followingId: u.id, status: 'ACCEPTED' },
        { followerId: u.id, followingId: EMERALD, status: 'ACCEPTED' },
      ],
      skipDuplicates: true,
    })
    friendships++
  }
  for (let i = 0; i < users.length; i++) {
    for (const off of [1, 3, 7]) {
      const j = (i + off) % users.length
      await prisma.connection.createMany({
        data: [
          { followerId: users[i].id, followingId: users[j].id, status: 'ACCEPTED' },
          { followerId: users[j].id, followingId: users[i].id, status: 'ACCEPTED' },
        ],
        skipDuplicates: true,
      })
    }
  }
  console.log('friendships: Emerald + all 15, plus the web')

  // statuses (what the cast is up to)
  for (let i = 0; i < users.length; i++) {
    const [, , emoji, text] = CAST[i]
    await prisma.status.create({
      data: { userId: users[i].id, emoji, text, createdAt: daysAgo((i % 6) + 0.2 * i) },
    })
  }
  console.log('statuses: 15')

  // cards between the cast — all SENT in the past, print queue untouched.
  // A fresh cluster in the last 48h so the feed opens lively.
  let noteCount = 0
  for (let k = 0; k < 22; k++) {
    const s = users[k % users.length]
    const r = users[(k * 5 + 3) % users.length]
    if (s.id === r.id) continue
    const age = k < 7 ? Math.random() * 2 : 2 + Math.random() * 12
    const when = daysAgo(age)
    await prisma.note.create({
      data: {
        senderId: s.id,
        recipientId: r.id,
        noteText: NOTES[k % NOTES.length],
        occasionType: OCCASIONS[k % OCCASIONS.length],
        fontChoice: FONTS[k % FONTS.length],
        cardDesignType: 'ARTIST',
        status: 'SENT',
        createdAt: when,
        sentAt: when,
      },
    })
    noteCount++
  }
  // and three straight to Emerald
  const toHer = [
    [users[1], 'Welcome to the mailbox era. We are never going back.'],
    [users[6], 'Painted this one thinking of you.'],
    [users[11], 'First card of many. Check your mail, QT.'],
  ]
  for (let k = 0; k < toHer.length; k++) {
    const when = daysAgo(0.3 + k * 1.1)
    await prisma.note.create({
      data: {
        senderId: toHer[k][0].id,
        recipientId: EMERALD,
        noteText: toHer[k][1],
        occasionType: 'JUST_BECAUSE',
        fontChoice: 'FRAUNCES',
        cardDesignType: 'ARTIST',
        status: 'SENT',
        createdAt: when,
        sentAt: when,
      },
    })
    noteCount++
  }
  console.log('cards sent:', noteCount, '(all SENT, none pending)')
  console.log('DONE — the demo cast is live.')
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1) })
