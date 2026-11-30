import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { isNativeApp } from './lib/native'
import { enforceFreshBundle } from './lib/buildGuard'
import { feelTap } from './lib/touchFeel'

// iOS only honours :active press states during touch when a touchstart
// listener exists — without this line buttons don't press under the finger.
document.addEventListener('touchstart', () => {}, { passive: true })

// Touch-feel round: the lightest taptic tick the moment a finger lands on any
// button — the same beat as the visual press, never waiting for the tap to
// finish. Static import: dynamic chunks can silently fail in the phone bundle.
document.addEventListener('pointerdown', (e) => {
  const btn = (e.target as HTMLElement).closest?.('button, [role="button"]')
  if (btn && !(btn as HTMLButtonElement).disabled) feelTap()
}, { passive: true })

if (isNativeApp) {
  document.documentElement.classList.add('native-app')
  document.querySelector('meta[name=viewport]')?.setAttribute('content',
    'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover')
  enforceFreshBundle()
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
