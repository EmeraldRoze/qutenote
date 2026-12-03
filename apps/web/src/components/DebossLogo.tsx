// The QuteNote logo is ALWAYS debossed — pressed into the paper, never solid
// ink (the B/W package law, Dec 2). One implementation so every screen
// presses the same way: the logo png as a mask over four layered gradients,
// recipe copied digit-for-digit from the package's welcome.html.
const mask: React.CSSProperties = {
  position: 'absolute', inset: 0,
  WebkitMask: 'url(/tn/logo-qutenote.png) center / contain no-repeat',
  mask: 'url(/tn/logo-qutenote.png) center / contain no-repeat',
}

export default function DebossLogo({ width = 164 }: { width?: number }) {
  const height = Math.round(width * 35 / 164)
  return (
    <div role="img" aria-label="QuteNote" style={{ position: 'relative', width: `${width}px`, height: `${height}px` }}>
      <span aria-hidden="true" style={{ ...mask, transform: 'translateY(1.5px)', background: '#FFFFFF', filter: 'blur(.4px)' }} />
      <span aria-hidden="true" style={{ ...mask, transform: 'translateY(-1.5px)', background: 'rgba(70,58,40,.75)', filter: 'blur(.7px)' }} />
      <span aria-hidden="true" style={{ ...mask, background: 'linear-gradient(180deg, #D3CAB6 0%, #DED6C5 55%, #E8E1D2 100%)' }} />
      <span aria-hidden="true" style={{ ...mask, background: 'linear-gradient(180deg, rgba(70,58,40,.32) 0%, rgba(70,58,40,0) 40%, rgba(255,255,255,0) 70%, rgba(255,255,255,.4) 100%)' }} />
    </div>
  )
}
