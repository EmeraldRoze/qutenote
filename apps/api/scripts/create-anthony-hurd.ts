// Emerald, Dec 15 2026: make Anthony Hurd's artist account so all he has to
// do is sign in and sign. Emerald sets his starting password herself by
// passing it in AH_PASSWORD when she runs this (Claude never types it); he
// changes it after he signs in.
//
// Cards go in as IN_REVIEW: once he signs, Emerald approves them and QuteNote
// countersigns automatically (the normal flow). His contract is the founding
// version in lib/artistAgreement.ts (FOUNDING, keyed by this email).
//
//   node --env-file=../../.env --import tsx scripts/create-anthony-hurd.ts          (dry run)
//   node --env-file=../../.env --import tsx scripts/create-anthony-hurd.ts --write
import bcrypt from 'bcryptjs'
import { prisma } from '../src/lib/prisma'

const EMAIL = 'howdy@anthonyhurd.com'
const WRITE = process.argv.includes('--write')
// No restrictions: his paper contract said "Printed postcards and within app", which would
// block the website and social media (Section 02). Her Dec 15 ruling: we need both.
const R: string | null = null
const CARDS = [
  { title: 'Feeling Ones Oats', fileName: 'AHurd_FeelingOnesOats_8x10_300dpi.tif', uploadId: 'https://qutenote.com/cards/anthonyhurd/anthonyhurd_1.jpg', width: 794, height: 1000 },
  { title: 'We’ve Come So Far', fileName: 'AHurd_WeveComeSoFar_8x10_300dpi.tif', uploadId: 'https://qutenote.com/cards/anthonyhurd/anthonyhurd_2.jpg', width: 789, height: 1000 },
  { title: 'This Is For You', fileName: 'AHurd_ThisIsForYou_8x10_300dpi.tif', uploadId: 'https://qutenote.com/cards/anthonyhurd/anthonyhurd_3.jpg', width: 800, height: 982 },
]

;(async () => {
  const existing = await prisma.user.findUnique({ where: { email: EMAIL } })
  if (existing) { console.log('Already exists:', existing.id, existing.username); return prisma.$disconnect() }
  const taken = await prisma.user.findUnique({ where: { username: 'anthonyhurd' } })
  const username = taken ? 'anthony_hurd' : 'anthonyhurd'
  console.log(`${WRITE ? 'Creating' : 'Would create'} ${EMAIL} as @${username} with ${CARDS.length} cards`)
  const pw = process.env.AH_PASSWORD ?? ''
  if (pw.length < 8) { console.log('Set AH_PASSWORD (8+ characters) to give him a starting password.'); return prisma.$disconnect() }
  if (!WRITE) { console.log('Password ready (not shown).'); return prisma.$disconnect() }
  const passwordHash = await bcrypt.hash(pw, 12)
  const u = await prisma.user.create({
    data: {
      email: EMAIL, username, displayName: 'Anthony Hurd', passwordHash,
      artistProfile: {
        create: {
          artistName: 'Anthony Hurd', instagram: 'anthonyhurd', city: '', bio: '',
          rightsConfirmed: true, status: 'APPROVED', reviewedAt: new Date(),
          cards: { create: CARDS.map((c) => ({ ...c, status: 'IN_REVIEW' as const, restrictions: R })) },
        },
      },
    },
    include: { artistProfile: { include: { cards: true } } },
  })
  console.log('Created user', u.id, 'profile', u.artistProfile?.id, 'cards', u.artistProfile?.cards.map((c) => c.title))
  await prisma.$disconnect()
})()
