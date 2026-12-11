// The QuteNote logo. Emerald, Dec 11: "use the debossed logo, throw away all
// other logos and only use this one." Every Logo is the debossed one now; the
// old wordmark files are gone. Kept as a wrapper so old call sites still work.
import DebossLogo from './DebossLogo'

export default function Logo({ height = 26 }: {
  height?: number
  /** ignored: the logo is always debossed */
  color?: string
  style?: React.CSSProperties
}) {
  return <DebossLogo width={Math.round((height * 164) / 35)} />
}
