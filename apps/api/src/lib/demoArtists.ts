import { prisma } from './prisma'

// The App Store reviewer's demo account has an artist side with three
// placeholder cards (flat colour squares). Apple needs to see the artist
// features, so it stays APPROVED, but nobody else should meet it: on Dec 11
// Emerald saw its three squares as "blank boxes" in Santa Fe. Hidden from
// everyone except the reviewer account itself.
export const DEMO_ARTIST_USERNAMES = ['applereview']

/** A where-clause piece that hides demo artists unless the viewer is one. */
export async function hideDemoArtistsFor(userId?: string) {
  if (userId) {
    const me = await prisma.user.findUnique({ where: { id: userId }, select: { username: true } })
    if (me?.username && DEMO_ARTIST_USERNAMES.includes(me.username)) return {}
  }
  // Dec 13: the ten swipe-test artists (qt.demo+ emails) never show to the public either
  return { user: { username: { notIn: DEMO_ARTIST_USERNAMES }, NOT: { email: { startsWith: 'qt.demo+' } } } }
}

// Artists type their own town ("Santa Fe, NM"); places and pins say "Santa
// Fe". Only a real state code is stripped, so "Santa Fe" keeps its "Fe".
const STATES = 'al|ak|az|ar|ca|co|ct|de|dc|fl|ga|hi|id|il|in|ia|ks|ky|la|me|md|ma|mi|mn|ms|mo|mt|ne|nv|nh|nj|nm|ny|nc|nd|oh|ok|or|pa|ri|sc|sd|tn|tx|ut|vt|va|wa|wv|wi|wy|pr'
const STATE_TAIL = new RegExp(`[,\\s]+(${STATES})\\.?$`)
export const cityKey = (city: string) =>
  city.trim().toLowerCase().replace(STATE_TAIL, '').replace(/\s+/g, ' ').trim()
