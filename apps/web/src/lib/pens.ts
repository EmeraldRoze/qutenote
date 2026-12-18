import { HANDWRITING_FONT_FAMILY } from './handwriting/useHandwritingFontFace'

// EMERALD'S NAMED HANDS (Dec 11)
//
// Penjamin, All Write, Doodle Do and Wonky are drawn for QuteNote in
// tools/handwriting (her style references: handtextai Fonts 7, 3, 10 and 8,
// "one percent different"). Each letter has four versions and the font cycles
// through them, so the two p's in "happy" never match. Pen Pal was dropped
// Dec 11. Secret and Flowers are her own inventions, renamed Inkognito 1 and
// Inkognito 2 on Dec 11 (labels only; the stored values stay SECRET/FLOWER).
// "Your handwriting" is the font the person built in the handwriting studio.

export interface Pen {
  value: string
  label: string
  family: string
  italic?: boolean
  size: number // note text size in px, per the design spec
  legacy?: boolean // retired: kept so notes already sent still read as written
}

export const HANDWRITING_PEN: Pen = {
  value: 'YOUR_HANDWRITING',
  label: 'You',
  family: `'${HANDWRITING_FONT_FAMILY}', 'QN Penjamin', cursive`,
  size: 19,
}

export const PENS: Pen[] = [
  // Drawn at one x-height (0.43em), so one size writes all four the same height
  // Dec 18 night order (hers): your handwriting, All Write, Doodle Do,
  // Letterally (was Wonky; the stored value stays WONKY), Penjamin.
  { value: 'ALL_WRITE', label: 'All Write', family: "'QN All Write', cursive", size: 25 },
  { value: 'DOODLE_DO', label: 'Doodle Do', family: "'QN Doodle Do', cursive", size: 25 },
  { value: 'WONKY', label: 'Letterally', family: "'QN Wonky', cursive", size: 25 },
  { value: 'PENJAMIN', label: 'Penjamin', family: "'QN Penjamin', cursive", size: 25 },
  // Emerald's cipher — renders through encodeSecret() (lib/secret.ts)
  { value: 'SECRET', label: 'Inkognito 1', family: "'QuteNoteSecret'", size: 22 },
  // Emerald's Flower Language — words bloom into bouquets (components/FlowerText)
  { value: 'FLOWER', label: 'Inkognito 2', family: "'Fraunces', serif", size: 20 },
]

// Retired Dec 11. Not offered any more, but a note sent in one of them must
// still render the way it looked when it was sent, so they stay reachable by
// value and keep their Google Fonts link in index.html.
export const LEGACY_PENS: Pen[] = [
  { value: 'FRAUNCES', label: 'Fraunces', family: "'Fraunces', serif", italic: true, size: 23, legacy: true },
  { value: 'SORA', label: 'Sora', family: "'Sora', sans-serif", size: 19, legacy: true },
  { value: 'DM_MONO', label: 'DM Mono', family: "'DM Mono', monospace", size: 17, legacy: true },
  { value: 'ROCK_SALT', label: 'Rock Salt', family: "'Rock Salt', cursive", size: 16, legacy: true },
  // Dropped Dec 11 (her ruling, the same day it shipped in build 75)
  { value: 'PEN_PAL', label: 'Pen Pal', family: "'Playpen Sans', cursive", size: 19, legacy: true },
]

const ALL: Pen[] = [HANDWRITING_PEN, ...PENS, ...LEGACY_PENS]

export function penByValue(value?: string | null): Pen {
  return ALL.find((p) => p.value === value) ?? PENS[0]
}

// Inline style for text written in a pen (note card, preview, feed).
export function penStyle(value?: string | null): React.CSSProperties {
  const pen = penByValue(value)
  return {
    fontFamily: pen.family,
    fontStyle: pen.italic ? 'italic' : 'normal',
    fontSize: `${pen.size}px`,
  }
}

export const DEFAULT_PEN = 'PENJAMIN'
