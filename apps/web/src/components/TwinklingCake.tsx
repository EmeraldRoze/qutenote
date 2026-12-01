// Her birthday cake with the candles actually lit — torn paper edition
// (Emerald, Dec 1, take two): the painted flames are CUT OUT of the pansy-cake
// art (cake-1-flameless.png + three flame sprites) and the real painted fire
// sways on its own wick. No drawn overlays — the first take's glow halos read
// as milky smears on the light lavender card ("fix the animation, it looks
// weird"). Sprite boxes were measured off the art's own pixels. Everything
// sizes off the cake's width. Reduce Motion stills the flames (index.css).
const FLAMES = [
  { src: '/tn/cake-1-flame-1.png', left: '31.7%', width: '8.9%', delay: '-0.2s', dur: '1.7s' },
  { src: '/tn/cake-1-flame-2.png', left: '45.8%', width: '9.0%', delay: '-1.1s', dur: '2.1s' },
  { src: '/tn/cake-1-flame-3.png', left: '59.8%', width: '9.0%', delay: '-0.6s', dur: '1.9s' },
]

export default function TwinklingCake({ size, style }: { size: number; style?: React.CSSProperties }) {
  return (
    <div className="qn-cake" role="img" aria-label="Birthday cake with three lit candles"
      style={{ width: `${size}px`, flex: 'none', ...style }}>
      <img src="/tn/cake-1-flameless.png" alt="" style={{ width: '100%', height: 'auto', display: 'block' }} />
      {FLAMES.map((f) => (
        <img key={f.src} aria-hidden src={f.src} className="tn-flame-dance" style={{
          position: 'absolute', left: f.left, top: 0, width: f.width,
          animationDelay: f.delay, animationDuration: f.dur,
        }} />
      ))}
    </div>
  )
}
