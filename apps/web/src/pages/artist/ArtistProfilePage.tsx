import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../../lib/api'
import { useAuth } from '../../context/AuthContext'
import { frame, StatusTag, StepHeader, MAX_CARDS, Sheet } from './artistWebUi'

// Website Artist profile: qutenote.com/artists/profile. Emerald's approved
// Dec 12 mockup (v5) from her QuteNote-ArtistProfile pack:
// wax-heart postmark, name on a lime scrap, @handle, city; then "Your art"
// straight on the tan page (no folder, no palette, no white box), each card
// tagged IN REVIEW until she approves it in admin, then APPROVED.
// No public-view button. "+ ADD CARDS" only while they have fewer than six.
// No earnings or payouts (her "don't mention pay yet" ruling).

export default function ArtistProfilePage() {
  const { user, loading, logout } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  // local-only look at the page with sample cards (never in the live site)
  const preview = import.meta.env.DEV && params.get('preview') === '1'
  const [me, setMe] = useState<any>(preview ? PREVIEW : undefined)

  useEffect(() => { document.title = 'Artist profile · QuteNote' }, [])
  useEffect(() => {
    if (loading || preview) return
    if (!user) { navigate('/artists/join', { replace: true }); return }
    api.get('/artists/me').then((r) => setMe(r.data.data ?? null)).catch(() => setMe(null))
  }, [user, loading, navigate, preview])

  useEffect(() => {
    if (me === null) navigate('/artists/join', { replace: true })
  }, [me, navigate])

  if (!me) return <div style={frame}><p style={{ marginTop: '120px', textAlign: 'center' }}>Loading...</p></div>

  const cards = (me.cards ?? []) as any[]
  const counted = cards.filter((c) => c.status !== 'REJECTED').length
  const place = [me.city, me.state].filter(Boolean).join(', ')

  return (
    <div style={{ ...frame, overflowX: 'clip' }}>
      <StepHeader />
      {/* her Dec 12 note: the top half sits on a torn white sheet, torn between your info and Your art */}
      <Sheet tear="b" bleed>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
        <img src="/tn/postmark-black-a.png" alt="" style={{ width: '250px', height: 'auto', marginTop: '-20px' }} />
                <h1 style={{ margin: '14px 0 0', fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '28px', lineHeight: 1.2, maxWidth: '100%' }}>
          <span className="tn-scrap" style={{ backgroundColor: '#EEFC4E' }}>{me.artistName}</span>
        </h1>
        {(preview ? 'anthonyhurd' : user?.username) && <p style={{ margin: '8px 0 0', fontSize: '14px' }}>@{preview ? 'anthonyhurd' : user?.username}</p>}
        {place && <p style={{ margin: '4px 0 0', fontSize: '14px', fontWeight: 700 }}>{place}</p>}
        {/* her Dec 12 pick: one EDIT YOUR INFO link, which opens the form for any change */}
        <button type="button" onClick={() => navigate('/artists/join?add=1')} style={{
          marginTop: '10px', border: 0, background: 'none', padding: '8px 4px', fontFamily: 'inherit', fontSize: '12px', fontWeight: 700,
          letterSpacing: '.12em', textDecoration: 'underline', textUnderlineOffset: '3px', cursor: 'pointer', color: '#111111',
        }}>EDIT YOUR INFO</button>
        {me.agreement?.signedAt && !preview && (
          <button type="button" onClick={async () => {
            const r = await api.get('/artists/agreement/pdf', { responseType: 'blob' })
            const url = URL.createObjectURL(r.data)
            const a = document.createElement('a'); a.href = url; a.download = 'QuteNote-Artist-Partner-Agreement.pdf'; a.click()
            setTimeout(() => URL.revokeObjectURL(url), 30000)
          }} style={{
            marginTop: '2px', border: 0, background: 'none', padding: '8px 4px', fontFamily: 'inherit', fontSize: '12px', fontWeight: 700,
            letterSpacing: '.12em', textDecoration: 'underline', textUnderlineOffset: '3px', cursor: 'pointer', color: '#111111',
          }}>YOUR SIGNED AGREEMENT</button>
        )}

      </div>
      </Sheet>
      {/* Dec 13: the Artist Partner Agreement. Anyone whose cards aren't all covered signs here
          (her ruling: existing artists are asked on their profile; waiting cards can't be approved until then). */}
      {me.agreement?.needsSignature && (
        <div className="qn-stamp" style={{ margin: '32px 0 0', padding: '18px', '--qn-panel': '#FFFFFF',
          filter: 'drop-shadow(0 0 1.5px rgba(17,17,17,.5)) drop-shadow(0 8px 12px rgba(17,17,17,.22))' } as React.CSSProperties}>
          <p style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '20px' }}>One last step</p>
          <p style={{ margin: '8px 0 0', fontSize: '13px', lineHeight: 1.55 }}>Please sign the QuteNote Artist Partner Agreement. It's already filled in with your cards, and your cards can be approved once it's signed.</p>
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: '14px' }}>
            <button type="button" onClick={() => navigate('/artists/join?sign=1')} style={{
              height: '46px', padding: '0 24px', borderRadius: '999px', border: 0, background: '#111111', color: '#FFFFFF', cursor: 'pointer',
              fontFamily: 'inherit', fontSize: '12px', fontWeight: 700, letterSpacing: '.12em',
            }}>SIGN THE ARTIST AGREEMENT</button>
          </div>
        </div>
      )}
      <div style={{ padding: '0 4px', marginTop: '36px' }}>
        <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '22px' }}>Your art</h2>
        <p style={{ margin: '8px 0 4px', fontSize: '13px', lineHeight: 1.55 }}>
          Upload up to {MAX_CARDS} cards. Each one says <b>APPROVED</b> once we've looked it over, and we choose 3 to feature.
        </p>
        {cards.map((c, i) => (
          <div key={c.id} style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '12px 0', borderBottom: i === cards.length - 1 ? 0 : '1px solid #CFCFCF' }}>
            <div className="tn-photo" style={{ flex: 'none' }}>
              <img src={c.uploadId} alt="" style={{ display: 'block', maxWidth: '72px', maxHeight: '72px' }} />
            </div>
            <span style={{ display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'flex-start' }}>
              <b style={{ fontSize: '15px' }}>{c.title || 'Untitled'}</b>
              <StatusTag status={c.status} />
            </span>
          </div>
        ))}
        {counted < MAX_CARDS && (
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: '20px' }}>
            <button type="button" onClick={() => navigate('/artists/join?add=1')} style={{ border: 0, padding: 0, background: 'transparent', cursor: 'pointer', fontFamily: 'inherit' }}>
              <span className="qn-wrap qn-gold" style={{ height: '44px', padding: '0 26px', fontSize: '12px', fontWeight: 700, letterSpacing: '.12em', color: '#111111' }}>+ ADD CARDS</span>
            </button>
          </div>
        )}
        <p style={{ margin: '10px 0 0', textAlign: 'center', fontSize: '12px' }}>{counted} of {MAX_CARDS} uploaded</p>
        {/* her Dec 12 ask: a way to log out, quiet underlined link at the bottom like EDIT YOUR INFO */}
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: '28px' }}>
          <button type="button" onClick={() => { logout(); window.location.href = '/' }} style={{
            border: 0, background: 'none', padding: '8px 4px', fontFamily: 'inherit', fontSize: '12px', fontWeight: 700,
            letterSpacing: '.12em', textDecoration: 'underline', textUnderlineOffset: '3px', cursor: 'pointer', color: '#111111',
          }}>LOG OUT</button>
        </div>
      </div>
    </div>
  )
}

const PREVIEW = {
  artistName: 'Anthony Hurd', city: 'Santa Fe', state: 'NM',
  cards: [
    { id: 'p1', title: 'Dancing in the desert', status: 'APPROVED', uploadId: '/brand/wax/A.png' },
    { id: 'p2', title: '', status: 'IN_REVIEW', uploadId: '/brand/wax/B.png' },
  ],
}

