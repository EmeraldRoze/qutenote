import { api } from './api'

// ─── Sign in with Apple on the website (Dec 11) ──────────────────────────────
// Apple's own script, loaded only on this page, in popup mode: the token comes
// straight back to the page, then goes to the same /auth/apple the iPhone
// uses (the API accepts the web Services ID as an audience).
const APPLE_WEB_CLIENT_ID = 'club.cutenote.app.web'
const APPLE_RETURN_URL = 'https://qutenote.com/artists/join'
let appleScript: Promise<any> | null = null
function loadAppleJs(): Promise<any> {
  if ((window as any).AppleID) return Promise.resolve((window as any).AppleID)
  appleScript ??= new Promise((resolve, reject) => {
    const el = document.createElement('script')
    el.src = 'https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js'
    el.onload = () => resolve((window as any).AppleID)
    el.onerror = () => { appleScript = null; reject(new Error("Apple's sign-in didn't load")) }
    document.head.appendChild(el)
  })
  return appleScript
}
export async function appleWebSignIn(): Promise<{ token: string; user: any; isNew: boolean }> {
  const AppleID = await loadAppleJs()
  AppleID.auth.init({ clientId: APPLE_WEB_CLIENT_ID, scope: 'name email', redirectURI: APPLE_RETURN_URL, usePopup: true })
  const r = await AppleID.auth.signIn()
  const idToken = r?.authorization?.id_token
  if (!idToken) throw new Error('Apple did not return a sign-in token')
  const n = r?.user?.name
  const fullName = n ? [n.firstName, n.lastName].filter(Boolean).join(' ') : ''
  const res = await api.post('/auth/apple', { identityToken: idToken, fullName })
  return res.data.data
}

