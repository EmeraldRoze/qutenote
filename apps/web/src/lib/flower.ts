// The Flower Language (Emerald, Oct 19). Every letter is a flower; each word
// gathers its flowers into a tied-bouquet fan, read left to right. Punctuation
// gets its own botanical marks; numbers print as themselves until her numbers
// chart arrives. There is NO key screen — the only decode is the button on
// the card. Sprites live in public/flower/ (made by flower-font/make-sprites.py).
import GLYPHS from './flowerGlyphs.json'

export interface FlowerSprite { src: string; w: number; h: number }
export interface BouquetStem extends FlowerSprite {
  angle: number   // degrees, rotation about the stem's bottom-center
  scale: number   // multiply natural size
}
export interface BouquetWord { kind: 'word'; stems: BouquetStem[]; width: number; height: number; tieX: number; word?: string }
export interface MarkPiece { kind: 'mark'; sprite: FlowerSprite; heightFactor: number; raise: boolean; name?: string }
export interface PlainPiece { kind: 'plain'; text: string }
export type FlowerPiece = BouquetWord | MarkPiece | PlainPiece

const letters = (GLYPHS as any).letters as Record<string, { w: number; h: number }>
const marks = (GLYPHS as any).marks as Record<string, { name: string; w: number; h: number }>
const numbers = ((GLYPHS as any).numbers ?? {}) as Record<string, { w: number; h: number }>

// How tall each punctuation mark stands relative to the bouquet height.
const MARK_HEIGHT: Record<string, number> = {
  period: 0.16, comma: 0.3, colon: 0.34, semicolon: 0.36, exclam: 0.85,
  question: 0.8, 'paren-open': 0.82, 'paren-close': 0.82, 'quote-open': 0.3,
  'quote-close': 0.3, hyphen: 0.2, emdash: 0.22, 'bracket-open': 0.9,
  'bracket-close': 0.9, 'brace-open': 0.9, 'brace-close': 0.9, slash: 0.55,
}
const RAISED = new Set(['quote-open', 'quote-close'])
const MARK_FOR: Record<string, string> = {
  '.': '.', ',': ',', ':': ':', ';': ';', '!': '!', '?': '?', '(': '(', ')': ')',
  '"': 'qo', '“': 'qo', '”': 'qc', '-': '-', '–': 'em', '—': 'em',
  '[': '[', ']': ']', '{': '{', '}': '}', '/': '/', '\\': '/',
}
let openQuote = true

export function spriteFor(name: string): FlowerSprite | null {
  if (letters[name]) return { src: `/flower/${name}.png`, ...letters[name] }
  return null
}

// A hyphen between two words is no longer its own mark (Emerald, Dec 17):
// her sprig stands up as one more stem, tied into the bouquet on EACH side,
// so hyphenated words read as linked. '-' is a sprig slot in `chars`.
const SPRIG = { src: '/flower/hyphen-up.png', w: 29, h: 129 }
function bouquet(word: string, sprigBefore = false, sprigAfter = false): BouquetWord {
  const chars = [...(sprigBefore ? ['-'] : []), ...word.toLowerCase().split('').filter((c) => letters[c]), ...(sprigAfter ? ['-'] : [])]
  const n = chars.length
  // short words sit like a little bud vase: stems nearly parallel, blooms
  // close but not overlapping (Emerald, build 45)
  const maxA = n <= 1 ? 0 : n === 2 ? 10 : n === 3 ? 15 : Math.min(46, 10 + n * 7)
  const stems: BouquetStem[] = chars.map((ch, i) => {
    if (ch === '-') return { ...SPRIG, angle: n <= 1 ? 0 : -maxA + (2 * maxA * i) / (n - 1), scale: 0.78 }
    const g = letters[ch]
    const angle = n <= 1 ? 0 : -maxA + (2 * maxA * i) / (n - 1)
    const scale = 0.86 + 0.14 * (((i + word.length) * 2654435761) % 97) / 97
    return { src: `/flower/${ch}.png`, w: g.w, h: g.h, angle, scale }
  })
  // width scales with the fan; height is the unit bouquet box
  const width = Math.max(0.6, 0.55 + 0.34 * (n - 1) * Math.sin((maxA * Math.PI) / 180 + 0.2))
  return { kind: 'word', stems, width: Math.min(width, 2.2), height: 1.12, tieX: 0.5, word }
}

// Break text into renderable pieces: word bouquets, flower punctuation, and
// plain passthrough (numbers, unknown symbols). Apostrophes vanish inside
// words so "don't" stays one bouquet — the Decode button has the real text.
export function flowerPieces(text: string): FlowerPiece[] {
  openQuote = true
  const out: FlowerPiece[] = []
  let word = ''
  const flush = () => { if (word) { out.push(bouquet(word)); word = '' } }
  for (const ch of text) {
    if (/[a-zA-Z’']/.test(ch)) { if (ch !== "'" && ch !== '’') word += ch; continue }
    flush()
    if (ch === ' ' || ch === '\n') continue // bouquets breathe on their own
    let key = MARK_FOR[ch]
    if (ch === '"') { key = openQuote ? 'qo' : 'qc'; openQuote = !openQuote }
    if (numbers[ch]) {
      // her botanical numerals stand tall between the bouquets
      const g = numbers[ch]
      out.push({ kind: 'mark', sprite: { src: `/flower/num-${ch}.png`, w: g.w, h: g.h }, heightFactor: 0.85, raise: false, name: 'number' })
      continue
    }
    const mk = key ? marks[key] : undefined
    if (mk) {
      out.push({
        kind: 'mark',
        sprite: { src: `/flower/${mk.name}.png`, w: mk.w, h: mk.h },
        heightFactor: MARK_HEIGHT[mk.name] ?? 0.4,
        raise: RAISED.has(mk.name),
        name: mk.name,
      })
    } else {
      out.push({ kind: 'plain', text: ch })
    }
  }
  flush()
  // tie each between-words hyphen into the bouquets on both sides
  const linked: FlowerPiece[] = []
  for (let i = 0; i < out.length; i++) {
    const p = out[i]
    const isHy = (q?: FlowerPiece) => q?.kind === 'mark' && q.name === 'hyphen'
    if (isHy(p) && out[i - 1]?.kind === 'word' && out[i + 1]?.kind === 'word') continue
    if (p.kind === 'word' && p.word) {
      const before = isHy(out[i - 1]) && out[i - 2]?.kind === 'word'
      const after = isHy(out[i + 1]) && out[i + 2]?.kind === 'word'
      linked.push(before || after ? bouquet(p.word, before, after) : p)
      continue
    }
    linked.push(p)
  }
  return linked
}
