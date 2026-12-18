// Her gold speech-bubble button (Dec 18). While it listens, the sound bars
// move: each bar is a slice of HER artwork laid over a copy of the bubble
// with the bars erased (talk-bubble-base.png), and the slices stretch up and
// down at different speeds. Nothing is redrawn; it's her pixels, moving.

const SRC_W = 360
const SRC_H = 333
// [x, y, w, h] of each bar in talk-bubble.png (360 x 333)
const BARS: [number, number, number, number][] = [
  [48, 138, 23, 43], [77, 113, 26, 92], [109, 96, 24, 125], [141, 79, 24, 153], [175, 56, 23, 195],
  [205, 104, 23, 107], [236, 89, 24, 136], [266, 115, 23, 87], [296, 138, 23, 43],
]
const SPEEDS = [0.62, 0.81, 0.55, 0.74, 0.9, 0.58, 0.7, 0.86, 0.66]

export default function TalkBubble({ width = 72, listening }: { width?: number; listening: boolean }) {
  const k = width / SRC_W
  return (
    <span aria-hidden style={{ position: 'relative', display: 'block', width: `${width}px`, height: `${SRC_H * k}px`, filter: 'drop-shadow(0 3px 5px rgba(17,17,17,.3))' }}>
      <img src="/tn/talk-bubble-base.png" alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
      {BARS.map(([x, y, w, h], i) => (
        <span key={i} className={listening ? 'qn-bar' : undefined} style={{
          position: 'absolute', left: `${x * k}px`, top: `${y * k}px`, width: `${w * k}px`, height: `${h * k}px`,
          backgroundImage: 'url(/tn/talk-bubble.png)', backgroundSize: `${width}px ${SRC_H * k}px`,
          backgroundPosition: `${-x * k}px ${-y * k}px`, transformOrigin: '50% 50%',
          animationDuration: `${SPEEDS[i]}s`, animationDelay: `${-i * 0.13}s`,
        }} />
      ))}
    </span>
  )
}
