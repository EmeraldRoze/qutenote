import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '../../lib/api'
import QIcon from '../../components/QIcon'

// One application, everything in it, big enough to actually judge
// (Emerald, Oct 26: "I need to be able to click into each artist application
// and review the materials").

const col: React.CSSProperties = {
  width: '100%', maxWidth: '640px', margin: '0 auto', padding: '0 20px', boxSizing: 'border-box',
}
const panel: React.CSSProperties = {
  background: 'var(--card)', border: '1.5px solid var(--outline)', borderRadius: '18px',
  padding: '16px', marginBottom: '14px', boxShadow: 'var(--shadow-card)',
}
// Dec 13: Admin is tan, black and paper white. Anything that was a colour fill is now black.
const btn = (fill: string): React.CSSProperties => ({
  border: '1.5px solid #111111',
  height: '48px', padding: '0 24px', borderRadius: '24px', 
  background: fill === 'var(--card)' ? '#FFFFFF' : '#111111', color: fill === 'var(--card)' ? '#111111' : '#FFFFFF', fontFamily: 'var(--font-body)', fontSize: '14px',
  fontWeight: 700, letterSpacing: '0.08em', textIndent: '0.08em', cursor: 'pointer',
})
const rowLabel: React.CSSProperties = { fontFamily: 'var(--font-body)', fontSize: '12px', fontWeight: 700, color: 'var(--ink)' }
const rowValue: React.CSSProperties = { fontFamily: 'var(--font-body)', fontSize: '15px', lineHeight: '18px', color: 'var(--ink)' }

export default function AdminArtistDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [a, setA] = useState<any>(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirmRemove, setConfirmRemove] = useState(false)

  useEffect(() => {
    api.get(`/admin/artists/${id}`)
      .then((r) => setA(r.data.data))
      .catch((err) => setError(err?.response?.status === 403 ? 'This account is not an admin.' : 'Could not load that application.'))
  }, [id])

  async function decide(approve: boolean) {
    setBusy(true)
    try {
      await api.post(`/admin/artists/${id}/decision`, { approve, note: note.trim() || undefined })
      // replace, not push: otherwise back lands on the application we just decided
      navigate('/admin/artists', { replace: true })
    } catch {
      setError("That didn't go through.")
      setBusy(false)
    }
  }

  const field = (label: string, value?: React.ReactNode) => value ? (
    <div style={{ marginBottom: '12px' }}>
      <div style={rowLabel}>{label}</div>
      <div style={rowValue}>{value}</div>
    </div>
  ) : null

  return (
    <div style={{ minHeight: '100vh', paddingBottom: '60px' }}>
      <header className="title-band" style={{ height: '144px', boxSizing: 'border-box' }}>
        <div style={{ ...col, display: 'flex', alignItems: 'center', gap: '14px' }}>
          <button onClick={() => navigate(-1)} aria-label="Back" style={{
            width: '44px', height: '44px', flex: 'none', borderRadius: '50%', background: 'var(--light-blush)',
            border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <QIcon name="chevron-left" size={18} />
          </button>
          <h1 style={{ margin: 0, flex: 1, minWidth: 0, fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '24px' }}>
            {a ? (a.artistName || a.user.displayName) : 'Application'}
          </h1>
          {/* her Dec 16 notes: the status sits top right of the screen, neon yellow */}
          {a && <span style={{
            flex: 'none', fontSize: '12px', fontWeight: 700, fontFamily: 'var(--font-body)', letterSpacing: '.06em', padding: '7px 13px',
            borderRadius: '999px', border: '1.5px solid #111111', background: 'var(--btn)', color: '#111111',
          }}>{a.status}</span>}
        </div>
      </header>

      <div style={{ ...col, marginTop: '18px' }}>
        {error && <p style={{ fontFamily: 'var(--font-body)' }}>{error}</p>}
        {!a && !error && <p className="on-paper" style={{ fontFamily: 'var(--font-body)' }}>Loading…</p>}

        {a && (
          <>
            <div style={panel}>
              {/* her Dec 16 note: PAID ARTIST top left, status top right */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                {/* Dec 16: PAID ARTIST (her notes: no pill, just a circle that goes neon when ticked). On = they sign the paid-artist agreement
                    ($500, 6 months, $1 a card, monthly story reshare). Every
                    artist account we set up ourselves is a paid artist. */}
                <button onClick={async () => {
                  const next = !a.paidArtist
                  try { await api.post(`/admin/artists/${a.id}/paid`, { paid: next }); setA({ ...a, paidArtist: next }) } catch { setError("That didn't save. Try again.") }
                }} aria-pressed={!!a.paidArtist} style={{
                  display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '4px 0', cursor: 'pointer',
                  border: 0, background: 'transparent', fontFamily: 'var(--font-body)', fontWeight: 700, fontSize: '11px', letterSpacing: '.08em', color: '#111111',
                }}>
                  <span aria-hidden style={{ width: '20px', height: '20px', borderRadius: '50%', border: '1.5px solid #111111', boxSizing: 'border-box', background: a.paidArtist ? 'var(--btn)' : '#FFFFFF', transition: 'background .15s', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {a.paidArtist && <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#111111" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>}
                  </span>
                  PAID ARTIST
                </button>
              </div>
              <div style={{ marginBottom: '12px' }}>
                <span style={{ fontFamily: 'var(--font-body)', fontSize: '13px' }}>
                  applied {new Date(a.appliedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </span>
              </div>
              {field('Name they sell under', a.artistName)}
              {field('Account', <>@{a.user.username} · {a.user.displayName} · {a.user.email}</>)}
              {field('City', a.city)}
              {field('Phone', a.phone)}
              {field('Bio', a.bio)}
              {field('Links', (
                <>
                  {a.instagram && <a href={`https://instagram.com/${a.instagram}`} target="_blank" rel="noreferrer" style={{ color: 'var(--ink)' }}>@{a.instagram}</a>}
                  {a.instagram && a.portfolioUrl ? ' · ' : ''}
                  {a.portfolioUrl && <a href={a.portfolioUrl} target="_blank" rel="noreferrer" style={{ color: 'var(--ink)' }}>{a.portfolioUrl}</a>}
                </>
              ))}
              {field('Confirmed the work is theirs', a.rightsConfirmed ? 'Yes' : 'NO, they did not tick it')}
              {/* Dec 13: the Artist Partner Agreement */}
              {field('Artist Partner Agreement', a.agreement?.signedAt ? (
                <>
                  Signed by {a.agreement.legalName} on {new Date(a.agreement.signedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  {a.agreement.countersignedAt ? ' · countersigned' : ' · QuteNote signs on first approval'}
                  {a.agreement.needsSignature ? ' · NEW CARDS NOT SIGNED YET' : ''}
                  {' · '}
                  <button type="button" onClick={async () => {
                    const r = await api.get(`/admin/artists/${a.id}/agreement/pdf`, { responseType: 'blob' })
                    const url = URL.createObjectURL(r.data)
                    const el = document.createElement('a'); el.href = url; el.download = `Agreement-${(a.artistName || 'artist').replace(/[^a-z0-9]+/gi, '-')}.pdf`; el.click()
                    setTimeout(() => URL.revokeObjectURL(url), 30000)
                  }} style={{ border: 0, background: 'none', padding: 0, fontFamily: 'inherit', fontSize: 'inherit', textDecoration: 'underline', cursor: 'pointer', color: 'var(--ink)', textTransform: 'none', letterSpacing: 0 }}>Download PDF</button>
                </>
              ) : (a.agreement?.needsSignature ? 'Not signed yet. They are asked on their artist profile; their cards can\'t be approved until they sign.' : 'Not needed (no cards)'))}
              {a.status === 'APPROVED' && field('Since approved', `${a.cardsSent} card${a.cardsSent === 1 ? '' : 's'} sent · $${(a.earnedCents / 100).toFixed(2)} earned`)}
              {a.reviewNote && field('Your note', a.reviewNote)}
            </div>

            {!!a.sampleUploadIds?.length && (
              <div style={panel}>
                <div style={{ ...rowLabel, marginBottom: '10px' }}>Sample artwork ({a.sampleUploadIds.length})</div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '10px' }}>
                  {a.sampleUploadIds.map((u: string) => (
                    <a key={u} href={u} target="_blank" rel="noreferrer">
                      <img src={u} alt="" style={{ width: '100%', borderRadius: '10px', border: '1.5px solid var(--outline)', display: 'block' }} />
                    </a>
                  ))}
                </div>
                <p style={{ margin: '8px 0 0', fontFamily: 'var(--font-body)', fontSize: '12px' }}>Tap any piece to open it full size.</p>
              </div>
            )}

            {a.idUploadId && (
              <div style={panel}>
                <div style={{ ...rowLabel, marginBottom: '10px' }}>Photo ID, deleted the moment you decide</div>
                <a href={a.idUploadId} target="_blank" rel="noreferrer">
                  <img src={a.idUploadId} alt="" style={{ width: '100%', maxWidth: '420px', borderRadius: '10px', border: '1.5px solid var(--outline)', display: 'block' }} />
                </a>
              </div>
            )}

            {!!a.cards?.length && (
              <div style={panel}>
                <div style={{ ...rowLabel, marginBottom: '10px' }}>Their cards</div>
                {a.cards.map((c: any) => (
                  <div key={c.id} style={{ display: 'flex', gap: '12px', alignItems: 'center', marginBottom: '10px' }}>
                    <img src={c.uploadId} alt="" style={{ maxWidth: '80px', maxHeight: '80px', borderRadius: '8px', border: '1.5px solid var(--outline)' }} />
                    <span style={{ fontFamily: 'var(--font-body)', fontSize: '14px' }}>
                      <strong>{c.title}</strong><br />{c.status} · {c.width ?? '?'} × {c.height ?? '?'} · sent {c.sentCount}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {a.status === 'PENDING' && (
              <div style={panel}>
                <div style={{ ...rowLabel, marginBottom: '6px' }}>Note (optional, kept on the application)</div>
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Anything you want to remember about this decision"
                  style={{
                    width: '100%', border: '1.5px solid var(--outline)', borderRadius: '12px', padding: '10px 12px',
                    background: 'var(--paper)', outline: 'none', fontFamily: 'var(--font-body)', fontSize: '15px', color: 'var(--ink)',
                  }}
                />
                <div style={{ display: 'flex', gap: '12px', marginTop: '14px' }}>
                  <button disabled={busy} onClick={() => decide(true)} style={btn('var(--highlight)')}>APPROVE</button>
                  <button disabled={busy} onClick={() => decide(false)} style={btn('var(--card)')}>DECLINE</button>
                </div>
              </div>
            )}

            {/* Dec 16: REMOVE ARTIST, for test accounts or a cancelled artist.
                Asks once on the page (no pop-up), then removes their artist
                side; their QuteNote account stays. */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', margin: '28px 0 40px' }}>
              {!confirmRemove ? (
                <button onClick={() => setConfirmRemove(true)} style={{
                  border: '1.5px solid #111111', borderRadius: '999px', background: '#FFFFFF', color: '#111111', cursor: 'pointer',
                  padding: '10px 18px', fontFamily: 'var(--font-body)', fontWeight: 700, fontSize: '12px', letterSpacing: '.08em',
                }}>REMOVE ARTIST</button>
              ) : (
                <div style={{ ...panel, width: '100%', textAlign: 'center' }}>
                  <p style={{ fontFamily: 'var(--font-body)', fontSize: '14px', lineHeight: 1.5, margin: '0 0 14px' }}>
                    Remove <b>{a.artistName || a.user.displayName}</b> as an artist? Their cards and signed agreement are deleted for good. Their QuteNote account stays.
                  </p>
                  <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
                    <button disabled={busy} onClick={async () => {
                      setBusy(true)
                      try { await api.delete(`/admin/artists/${a.id}`); navigate('/admin/artists', { replace: true }) }
                      catch (e: any) { setError(e?.response?.data?.error || "That didn't work. Try again."); setBusy(false); setConfirmRemove(false) }
                    }} style={{ border: 0, borderRadius: '999px', background: '#111111', color: '#FFFFFF', cursor: 'pointer', padding: '10px 18px', fontFamily: 'var(--font-body)', fontWeight: 700, fontSize: '12px', letterSpacing: '.08em' }}>REMOVE</button>
                    <button onClick={() => setConfirmRemove(false)} style={{ border: '1.5px solid #111111', borderRadius: '999px', background: '#FFFFFF', color: '#111111', cursor: 'pointer', padding: '10px 18px', fontFamily: 'var(--font-body)', fontWeight: 700, fontSize: '12px', letterSpacing: '.08em' }}>KEEP</button>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
