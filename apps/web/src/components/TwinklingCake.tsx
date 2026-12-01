// Her birthday cake with the candles actually lit — torn paper edition
// (Emerald, Dec 1): the art is now the pansy cake from her TornPaper package.
// Its flames are painted into the art; the drawn flame + glow layers ride ON
// TOP of the painted fire (screen-blended), so the candles read as truly
// burning. Positions were measured off the art's own flame pixels (centers at
// 33.5 / 50.2 / 64.2% across, fire centered ~11% down). Everything sizes off
// the cake's width, so one component works at 32px chips and 170px cards.
// Reduce Motion stills the flames (see .qn-flame in index.css).
const SPOTS = [
  { left: '33.5%', flameTop: '11.2%', glowTop: '9%', delay: '-0.2s', dur: '0.85s', glowDelay: '-0.3s' },
  { left: '50.2%', flameTop: '10.8%', glowTop: '8.6%', delay: '-0.55s', dur: '1s', glowDelay: '-1.1s' },
  { left: '64.2%', flameTop: '11.2%', glowTop: '9%', delay: '-0.35s', dur: '0.92s', glowDelay: '-0.7s' },
]

export default function TwinklingCake({ size, style }: { size: number; style?: React.CSSProperties }) {
  return (
    <div className="qn-cake" role="img" aria-label="Birthday cake with three lit candles"
      style={{ width: `${size}px`, flex: 'none', ...style }}>
      <img src="/tn/cake-1.png" alt="" style={{ width: '100%', height: 'auto', display: 'block' }} />
      {SPOTS.map((s, i) => (
        <span key={`g${i}`} className="qn-glow" style={{ left: s.left, top: s.glowTop, animationDelay: s.glowDelay }} />
      ))}
      {SPOTS.map((s, i) => (
        <span key={`f${i}`} className="qn-flame" style={{ left: s.left, top: s.flameTop, animationDelay: s.delay, animationDuration: s.dur }} />
      ))}
    </div>
  )
}
