// The six cut gemstone hearts that lead every row where your people are
// listed, in the order Emerald's q-ts.html draws them down the page:
// rose quartz, amethyst, clear quartz, citrine, aquamarine, emerald.
//
// Dec 9: she asked for these on the friends list. They had been sitting in
// the design package since December 2 and I had missed them, so both the QTs
// list and the send flow's "who is it for" were still wearing the four soft
// pink hearts. Those four belong to Home, the card recap and Add a date, and
// they stay there.
//
// Past six people the stones start over, which is what her mockup does.
export const GEM_HEARTS = [
  '/tn/gem-heart-rose.png',
  '/tn/gem-heart-amethyst.png',
  '/tn/gem-heart-quartz.png',
  '/tn/gem-heart-citrine.png',
  '/tn/gem-heart-aqua.png',
  '/tn/gem-heart-emerald.png',
]

export function gemHeart(i: number) {
  return GEM_HEARTS[((i % GEM_HEARTS.length) + GEM_HEARTS.length) % GEM_HEARTS.length]
}
