// The cut gemstone hearts that lead every row where your people are listed.
//
// Dec 9: she asked for these on the friends list, cut from her q-ts.html.
// Dec 10: and now EVERYONE WEARS THEIR BIRTHSTONE. A person's stone is their
// birth month, so it never changes, two people born in the same month match,
// and the list still comes out mixed because birthdays are.
//
// Six stones exist so far, and five of them happen to be real birthstones:
// amethyst (February), aquamarine (March), clear quartz standing in for the
// April diamond, emerald (May) and citrine (November). Rose quartz is not a
// birthstone, so it does the honest job of saying WE DO NOT KNOW YET: anyone
// whose birthday we do not have wears it.
//
// The other seven months are waiting on her art. Until it lands each one
// borrows the closest colour we have (see STAND_IN), so nobody is pink by
// accident and the swap is one line per month when the real stone arrives.

const ART = (name: string) => `/tn/gem-heart-${name}.png`

// Stones we actually have art for.
const HAVE = new Set(['rose', 'amethyst', 'quartz', 'citrine', 'aqua', 'emerald'])

// Month -> the real birthstone.
export const BIRTHSTONE: Record<number, string> = {
  1: 'garnet',    // deep wine red
  2: 'amethyst',  // have it
  3: 'aqua',      // aquamarine, have it
  4: 'quartz',    // diamond, the clear quartz stands for it
  5: 'emerald',   // have it
  6: 'pearl',     // white, iridescent
  7: 'ruby',      // bright crimson
  8: 'peridot',   // olive green
  9: 'sapphire',  // deep blue
  10: 'opal',     // milky, with the colour flashes
  11: 'citrine',  // have it (November is topaz or citrine)
  12: 'turquoise',// blue green
}

// Until her art lands, the nearest stone we own. Red has no stand-in, so
// January and July both borrow the amethyst for now.
const STAND_IN: Record<number, string> = {
  1: 'amethyst', 6: 'quartz', 7: 'amethyst', 8: 'emerald',
  9: 'aqua', 10: 'quartz', 12: 'aqua',
}

// The stone for a person. month is their birth month, 1-12; anything missing
// gets the rose quartz, which is the "no birthday on file" stone.
export function gemForMonth(month?: number | null): string {
  if (!month || month < 1 || month > 12) return ART('rose')
  const want = BIRTHSTONE[month]
  if (HAVE.has(want)) return ART(want)
  return ART(STAND_IN[month] ?? 'rose')
}

// Months still waiting on her art, for the handoff and for anyone wondering
// why September looks like March.
export const MISSING_STONES = Object.entries(BIRTHSTONE)
  .filter(([, s]) => !HAVE.has(s))
  .map(([m, s]) => ({ month: Number(m), stone: s }))
