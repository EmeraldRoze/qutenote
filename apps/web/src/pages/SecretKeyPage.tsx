import { useNavigate } from 'react-router-dom'
import { encodeSecret, SECRET_FONT_FAMILY } from '../lib/secret'
import FlowerText from '../components/FlowerText'
import flowerGlyphs from '../lib/flowerGlyphs.json'

// The decoder key for Emerald's Secret Language — Torn Paper redesign
// (screens/secret-language.html). The shush face leans on the scrap title,
// the alphabet sits in little white paper cells, and the vowel rules get the
// screen's one torn sheet. The Flower Language key keeps living below in the
// same paper voice.

const ROW1 = 'abcdefghijklm'.split('')
const ROW2 = 'nopqrstuvwxyz'.split('')

const cellStyle: React.CSSProperties = {
  background: '#FFFDF8', boxShadow: '0 1px 2px rgba(74,36,36,.22), 0 4px 8px rgba(74,36,36,.1)',
  display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '6px 0 6px',
}

export default function SecretKeyPage() {
  const navigate = useNavigate()

  const cell = (ch: string) => (
    <div key={ch} style={cellStyle}>
      <span style={{ fontFamily: SECRET_FONT_FAMILY, fontSize: '30px', lineHeight: '46px', color: '#4A2424' }}>{ch}</span>
      <b style={{ fontFamily: 'var(--font-body)', fontSize: '12px', color: '#4A2424', textTransform: 'uppercase' }}>{ch}</b>
    </div>
  )

  // Emerald, Oct 25: the Flower Language gets a key here too, beside the
  // Secret one. Each letter is one of her flowers; a word gathers into a
  // tied bouquet.
  const flowerCell = (ch: string) => {
    const g = (flowerGlyphs as { letters: Record<string, { w: number; h: number }> }).letters[ch]
    if (!g) return null
    return (
      <div key={`f-${ch}`} style={cellStyle}>
        <img src={`/flower/${ch}.png`} alt="" style={{ height: '44px', width: 'auto', objectFit: 'contain', filter: 'grayscale(1)' }} />
        <b style={{ fontFamily: 'var(--font-body)', fontSize: '12px', color: '#4A2424', textTransform: 'uppercase' }}>{ch}</b>
      </div>
    )
  }

  const example = (word: string) => (
    <div key={word} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}>
      <span style={{ fontFamily: SECRET_FONT_FAMILY, fontSize: '34px', lineHeight: '64px', color: '#4A2424' }}>{encodeSecret(word)}</span>
      <span style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: '#8C6A60' }}>{word}</span>
    </div>
  )

  return (
    <div style={{ minHeight: '100vh', overflowX: 'clip', display: 'flex', flexDirection: 'column' }}>
      <div style={{ maxWidth: '480px', width: '100%', margin: '0 auto', boxSizing: 'border-box', padding: '0 16px 60px', display: 'flex', flexDirection: 'column', flex: 1 }}>

        {/* Header: back circle */}
        <div style={{ height: '108px', boxSizing: 'border-box', paddingTop: '54px', flex: 'none', display: 'grid', gridTemplateColumns: '44px 1fr auto', alignItems: 'center', gap: '12px' }}>
          <button onClick={() => navigate(-1)} aria-label="Back" style={{
            flex: 'none', width: '44px', height: '44px', borderRadius: '50%', background: '#F7F0E3',
            border: 'none', cursor: 'pointer', color: '#4A2424', padding: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 1px 2px rgba(74,36,36,.3), 0 6px 12px rgba(74,36,36,.18)',
          }}>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 5l-7 7 7 7" /></svg>
          </button>
          <div style={{ display: 'flex', justifyContent: 'center' }} />
          <div style={{ minWidth: '44px' }} />
        </div>

        {/* Scrap title with the shush face leaning in */}
        <div style={{ position: 'relative', paddingRight: '78px', width: '235px', boxSizing: 'content-box' }}>
          <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '30px', lineHeight: 1.2, letterSpacing: '-0.01em', color: '#4A2424' }}>
            The secret <span className="tn-scrap" style={{ backgroundColor: '#EEFC4E' }}>language</span>
          </h1>
          <img className="tn-obj" src="/tn/shush-face.png" alt="" style={{ position: 'absolute', width: '70px', height: 'auto', zIndex: 3, right: 0, top: '-8px' }} />
        </div>

        <div style={{ height: '14px', flex: 'none' }} />
        <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: '14px', lineHeight: 1.5, color: '#4A2424' }}>
          Cards written with the Secret pen use this alphabet. Decode by hand with the key below, or just reply in it and start a very qute conspiracy.
        </p>
        <div style={{ height: '20px', flex: 'none' }} />

        {/* The alphabet key, A to Z */}
        <div role="img" aria-label="Secret alphabet key, A to Z" style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: '8px 6px' }}>
          {ROW1.map(cell)}
          {ROW2.map(cell)}
        </div>

        <div style={{ height: '26px', flex: 'none' }} />

        {/* The vowel rules: the screen's one torn sheet */}
        <div style={{ position: 'relative', flex: 'none', filter: 'drop-shadow(0 1px 1px rgba(74,36,36,.22)) drop-shadow(0 9px 14px rgba(74,36,36,.22))' }}>
          <div aria-hidden="true" className="tn-u tn-uc" style={{ position: 'absolute', inset: '-2px' }} />
          <div className="tn-sheet tn-c" style={{ position: 'relative', padding: '20px 20px 22px' }}>
            <span style={{ display: 'inline-flex', filter: 'drop-shadow(0 1px 1px rgba(74,36,36,.25))' }}>
              <span className="tn-tape" style={{ height: '26px', padding: '0 14px', backgroundColor: 'rgba(238,252,78,.93)', fontSize: '11px' }}>THE VOWEL RULES</span>
            </span>
            <div style={{ height: '8px', flex: 'none' }} />
            <p style={{ margin: 0, padding: '10px 0', fontFamily: 'var(--font-body)', fontSize: '14px', lineHeight: 1.5, borderBottom: '1.5px dashed #B4897A', color: '#4A2424' }}>a, e, i and u tuck <b>under</b> the letter before them</p>
            <p style={{ margin: 0, padding: '10px 0', fontFamily: 'var(--font-body)', fontSize: '14px', lineHeight: 1.5, borderBottom: '1.5px dashed #B4897A', color: '#4A2424' }}>o floats <b>over</b> the letter before it</p>
            <p style={{ margin: 0, padding: '10px 0', fontFamily: 'var(--font-body)', fontSize: '14px', lineHeight: 1.5, borderBottom: '1.5px dashed #B4897A', color: '#4A2424' }}>a word that starts with a vowel tucks it under the <b>next</b> letter</p>
            <p style={{ margin: 0, padding: '10px 0', fontFamily: 'var(--font-body)', fontSize: '14px', lineHeight: 1.5, borderBottom: '1.5px dashed #B4897A', color: '#4A2424' }}>double vowels stack outward in order</p>
            <p style={{ margin: 0, padding: '10px 0', fontFamily: 'var(--font-body)', fontSize: '14px', lineHeight: 1.5, color: '#4A2424' }}>the words “I” and “a” get their own tall marks</p>
          </div>
        </div>

        {/* Worked examples, in a white paper box */}
        <div style={{ marginTop: '18px', display: 'flex', justifyContent: 'space-around', flexWrap: 'wrap', gap: '10px', background: '#FFFDF8', boxShadow: '0 1px 2px rgba(74,36,36,.22), 0 4px 8px rgba(74,36,36,.1)', padding: '14px' }}>
          {['love', 'amy', 'zoo', 'I', 'a'].map(example)}
        </div>

        {/* The Flower Language, same page */}
        <h2 style={{ margin: '34px 0 0', fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '22px', lineHeight: 1.25, color: '#4A2424' }}>
          The Flower Language
        </h2>
        <p style={{ fontFamily: 'var(--font-body)', fontSize: '14px', color: '#4A2424', lineHeight: 1.5, margin: '8px 0 18px' }}>
          Cards written with the Flowers 🌷 pen say it in blooms. Every letter is a flower, and a word gathers into one tied bouquet you read left to right.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: '8px 6px' }}>
          {ROW1.map(flowerCell)}
          {ROW2.map(flowerCell)}
        </div>

        <div style={{ marginTop: '18px', display: 'flex', justifyContent: 'space-around', flexWrap: 'wrap', gap: '18px', background: '#FFFDF8', boxShadow: '0 1px 2px rgba(74,36,36,.22), 0 4px 8px rgba(74,36,36,.1)', padding: '18px 14px' }}>
          {['love', 'hug'].map((w) => (
            <div key={`fx-${w}`} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
              <FlowerText text={w} size={58} />
              <span style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: '#8C6A60' }}>{w}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
