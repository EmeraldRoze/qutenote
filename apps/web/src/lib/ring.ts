import type { CSSProperties } from 'react'

// THE GOLD RING BUTTON (Emerald's December 8 package, palette.html).
//
// "Middle of the screen: gold ring button. Bottom of the screen: black or
// white keyboard button." A gold outline turns slowly around the edge, one
// lap every 4 seconds, clear inside, black text, only as wide as its text.
// The ring itself is CSS (.qn-wrap / .qn-gold in index.css) because it is an
// animated conic gradient, not a picture — so a button only needs the class
// plus its size.
//
// Gems and the star button are retired with this round.

/** Put this on the span that holds the label. */
export const RING = 'qn-wrap qn-gold'

/**
 * The package writes each ring button as height + font size + side padding.
 * Defaults are the palette's: 52px tall, 13px text, 28px of padding.
 */
export function ring(height = 52, fontSize = 13, padX = 28): CSSProperties {
  return {
    height: `${height}px`, padding: `0 ${padX}px`, fontSize: `${fontSize}px`,
    letterSpacing: '.12em', flexShrink: 0, whiteSpace: 'nowrap',
    textTransform: 'uppercase', fontWeight: 700, fontFamily: 'var(--font-body)',
    color: '#111111',
  }
}

/** A pick-one choice: the chosen one fills neon yellow. */
export function ringPicked(picked: boolean, height = 46, fontSize = 13, padX = 22): CSSProperties {
  return { ...ring(height, fontSize, padX), background: picked ? '#EEFC4E' : 'transparent' }
}
