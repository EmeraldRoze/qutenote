import { useState } from 'react'
import DragSheet from './DragSheet'
import { InkButton } from '../pages/send/SendFlow'

// Give cash with a card (Emerald, Dec 17; design agreed Nov 19). The money
// will go through a claim-link company (Tremendous): the person signs in to
// QuteNote as themselves and picks bank, PayPal, Venmo or a gift card, so a
// stolen postcard is worth nothing. Unclaimed money comes back after 60 days.
// NOT LIVE YET: Tremendous is the next round, so nothing is charged and the
// amount is not sent with the card. The sheet says so plainly.

export const CASH_LIVE = false
const AMOUNTS = [10, 20, 50, 100]

export default function CashSheet({ initial, firstName, onClose, onDone }: { initial?: number; firstName?: string; onClose: () => void; onDone: (n: number | null) => void }) {
  const [amount, setAmount] = useState<number | null>(initial ?? null)
  const [custom, setCustom] = useState(initial && !AMOUNTS.includes(initial) ? String(initial) : '')
  const chip = (on: boolean): React.CSSProperties => ({
    height: '52px', borderRadius: '26px', border: '1.5px solid var(--ink)', cursor: 'pointer',
    background: on ? 'var(--ink)' : '#fff', color: on ? '#fff' : 'var(--ink)',
    fontFamily: 'var(--font-body)', fontSize: '18px', fontWeight: 700,
  })
  return (
    <DragSheet onClose={onClose}>
      <div style={{ maxWidth: '480px', margin: '0 auto', textAlign: 'center' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 300, fontSize: '24px', lineHeight: 1.2, color: 'var(--ink)', margin: '0 0 6px' }}>
          Tuck in some <span className="tn-scrap" style={{ backgroundColor: 'var(--btn)' }}>cash</span>.
        </h2>
        <p style={{ fontFamily: 'var(--font-body)', fontSize: '15px', lineHeight: 1.5, color: 'var(--ink)', margin: '0 0 18px' }}>
          {firstName ?? 'They'} claims it in the QuteNote app and picks how to get it: bank, PayPal, Venmo or a gift card. Only they can claim it, even if the card goes astray.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' }}>
          {AMOUNTS.map((a) => (
            <button key={a} style={chip(amount === a && !custom)} onClick={() => { setAmount(a); setCustom('') }}>${a}</button>
          ))}
        </div>
        <label style={{ marginTop: '12px', height: '52px', borderRadius: '26px', border: '1.5px solid var(--ink)', background: '#fff', display: 'flex', alignItems: 'center', padding: '0 18px', gap: '6px', fontFamily: 'var(--font-body)', fontSize: '18px', fontWeight: 700 }}>
          $<input inputMode="numeric" value={custom} placeholder="Other amount" aria-label="Other amount"
            onChange={(e) => { const v = e.target.value.replace(/\D/g, '').slice(0, 4); setCustom(v); setAmount(v ? Math.min(Number(v), 500) : null) }}
            style={{ flex: 1, border: 0, outline: 'none', fontFamily: 'inherit', fontSize: 'inherit', fontWeight: 400, background: 'transparent' }} />
        </label>
        {!CASH_LIVE && (
          <p style={{ margin: '14px 0 0', fontFamily: 'var(--font-body)', fontSize: '13px', lineHeight: 1.45, color: 'var(--ink)' }}>
            Cash gifts are almost here. Nothing is charged yet, and this card goes out without it.
          </p>
        )}
        <div style={{ marginTop: '22px', display: 'flex', gap: '12px', justifyContent: 'center' }}>
          {initial && <InkButton chrome="white" h={52} fs={13} onClick={() => onDone(null)}>REMOVE</InkButton>}
          <InkButton chrome="black" h={52} fs={13} disabled={!amount} onClick={() => amount && onDone(amount)}>{amount ? `ADD $${amount}` : 'PICK AN AMOUNT'}</InkButton>
        </div>
      </div>
    </DragSheet>
  )
}
