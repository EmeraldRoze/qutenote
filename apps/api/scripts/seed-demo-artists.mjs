// Ten demo artists for testing the Tinder card review (Emerald, Dec 13).
// Same rules as the demo cast: email starts qt.demo+ (analytics skips them,
// the card-decision email never mails them), no password, no social login,
// so nobody can sign in as them. Each has ONE card IN_REVIEW, sized so every
// swipe reason has something to try it on (see tools/paper/demo_artist_cards.py).
// Run from apps/api:
//   node --env-file=../../.env scripts/seed-demo-artists.mjs <dir of 01.jpg..10.jpg>
//   node --env-file=../../.env scripts/seed-demo-artists.mjs --reset   (puts all demo cards back IN_REVIEW)
//   node --env-file=../../.env scripts/seed-demo-artists.mjs --more <dir>   (Dec 13: each artist sends SEVERAL cards;
//     adds NN-K.jpg from tools/paper/demo_artist_cards_more.py, listed in <dir>/list.tsv, skipping titles already there)
import { PrismaClient } from '@prisma/client'
import { readFileSync } from 'node:fs'
const prisma = new PrismaClient()
const ARTISTS = [
  ['01', 'artist.wren', 'Wren Calloway', 'Portland', 'OR', 'Lemon Sunday'],
  ['02', 'artist.idris', 'Idris Vale', 'Baltimore', 'MD', 'Harbor at Dusk'],
  ['03', 'artist.poppy', 'Poppy Lindqvist', 'Asheville', 'NC', 'Tiny Mushrooms'],
  ['04', 'artist.marco', 'Marco Bellweather', 'Sacramento', 'CA', 'Square Garden'],
  ['05', 'artist.hazel', 'Hazel Okonkwo', 'Atlanta', 'GA', 'Peach Season'],
  ['06', 'artist.kit', 'Kit Ramsay', 'Miami', 'FL', 'Night Swim'],
  ['07', 'artist.bea', 'Bea Thornquist', 'Minneapolis', 'MN', 'Blurry Cat'],
  ['08', 'artist.santi', 'Santi Ocampo', 'Tucson', 'AZ', 'Desert Road'],
  ['09', 'artist.greta', 'Greta Holm', 'Madison', 'WI', 'Tall Tulips'],
  ['10', 'artist.ollie', 'Ollie Fairbanks', 'Boston', 'MA', 'Blue Teapot'],
]
const SIZES = { '01': [2700, 3600], '02': [3600, 2700], '03': [1200, 1600], '04': [2700, 2700], '05': [2700, 3600], '06': [2700, 3600], '07': [900, 1200], '08': [3600, 2700], '09': [2000, 3600], '10': [2700, 3600] }
const email = (slug) => `qt.demo+${slug}@qutenote.com`

if (process.argv[2] === '--more') {
  const dir = process.argv[3]
  const rows = readFileSync(`${dir}/list.tsv`, 'utf8').trim().split('\n').map((l) => l.split('\t'))
  for (const [file, title, w, h] of rows) {
    const slug = ARTISTS.find((a) => a[0] === file.split('-')[0])[1]
    const u = await prisma.user.findUnique({ where: { email: email(slug) }, include: { artistProfile: true } })
    if (!u?.artistProfile) { console.log('missing artist', slug); continue }
    if (await prisma.artistCard.findFirst({ where: { artistId: u.artistProfile.id, title } })) { console.log('exists', title); continue }
    const up = await prisma.upload.create({ data: { userId: u.id, mime: 'image/jpeg', data: readFileSync(`${dir}/${file}.jpg`) } })
    await prisma.artistCard.create({ data: { artistId: u.artistProfile.id, title, uploadId: `https://qutenote.com/api/uploads/${up.id}`, width: Number(w), height: Number(h), status: 'IN_REVIEW' } })
    console.log('added', slug, title, `${w}x${h}`)
  }
} else if (process.argv[2] === '--reset') {
  const r = await prisma.artistCard.updateMany({
    where: { artist: { user: { email: { startsWith: 'qt.demo+artist.' } } } },
    data: { status: 'IN_REVIEW', reviewedAt: null, rejectReasons: [], rejectNote: null },
  })
  console.log('reset', r.count, 'demo cards to IN_REVIEW')
} else {
  const dir = process.argv[2]
  if (!dir) throw new Error('pass the folder holding 01.jpg..10.jpg')
  for (const [f, slug, name, city, state, title] of ARTISTS) {
    if (await prisma.user.findUnique({ where: { email: email(slug) } })) { console.log('exists', slug); continue }
    const u = await prisma.user.create({ data: { email: email(slug), username: slug.replace('.', ''), displayName: name, passwordHash: null } })
    const up = await prisma.upload.create({ data: { userId: u.id, mime: 'image/jpeg', data: readFileSync(`${dir}/${f}.jpg`) } })
    const prof = await prisma.artistProfile.create({ data: {
      userId: u.id, artistName: name, city, state, bio: 'Demo artist for testing card review.', rightsConfirmed: true,
      status: 'APPROVED', reviewedAt: new Date(),
    } })
    const [width, height] = SIZES[f]
    await prisma.artistCard.create({ data: { artistId: prof.id, title, uploadId: `https://qutenote.com/api/uploads/${up.id}`, width, height, status: 'IN_REVIEW' } })
    console.log('created', slug, title, `${width}x${height}`)
  }
}
await prisma.$disconnect()
