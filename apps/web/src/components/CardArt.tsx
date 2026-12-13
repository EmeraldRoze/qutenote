import { useState } from 'react'

// A card picture in a picker tile. Cards are vertical 6 x 8 OR horizontal
// 8 x 6 (her Dec 13 ruling), so the tile takes the picture's own shape and a
// horizontal card is never cropped into an upright tile.
export default function CardArt({ src, style }: { src: string; style?: React.CSSProperties }) {
  const [wide, setWide] = useState(false)
  return (
    <img src={src} alt="" onLoad={(e) => { const i = e.currentTarget; setWide(i.naturalWidth > i.naturalHeight) }}
      style={{ display: 'block', width: '100%', aspectRatio: wide ? '4 / 3' : '3 / 4', objectFit: 'cover', ...style }} />
  )
}
