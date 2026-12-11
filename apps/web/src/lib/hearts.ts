// The cut gemstone hearts that lead every row where your people are listed.
//
// Dec 9: she asked for these on the friends list, cut from her q-ts.html.
// Dec 10: and now EVERYONE WEARS THEIR BIRTHSTONE. A person's stone is their
// birth month, so it never changes, two people born in the same month match,
// and the list still comes out mixed because birthdays are.
//
// Dec 11: her full birthstone sheet landed, all twelve months cut from it
// (the five she already had were recut from the same sheet so the set
// matches). December is BLUE TOPAZ, her pick. Rose quartz is not a
// birthstone, so it does the honest job of saying WE DO NOT KNOW YET:
// anyone whose birthday we do not have wears it.

const ART = (name: string) => `/tn/gem-heart-${name}.png`

// Month -> the birthstone.
export const BIRTHSTONE: Record<number, string> = {
  1: 'garnet', 2: 'amethyst', 3: 'aqua', 4: 'quartz', // April = diamond
  5: 'emerald', 6: 'pearl', 7: 'ruby', 8: 'peridot',
  9: 'sapphire', 10: 'opal', 11: 'citrine', 12: 'topaz', // blue topaz
}

// The stone for a person. month is their birth month, 1-12; anything missing
// gets the rose quartz, which is the "no birthday on file" stone.
export function gemForMonth(month?: number | null): string {
  if (!month || month < 1 || month > 12) return ART('rose')
  return ART(BIRTHSTONE[month])
}

// Every month has its art now; kept so older imports still resolve.
export const MISSING_STONES: { month: number; stone: string }[] = []
