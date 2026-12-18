import { api } from './api'

// Creates an invite link and opens the phone's Messages composer with it,
// so the sender picks the contact themselves — no typing numbers into QuteNote.
export async function inviteByText(_firstName?: string) {
  const r = await api.post('/invites', {})
  const link: string = r.data.data.link
  const body = `You've been invited to join QuteNote; where birthdays are celebrated, hard times are acknowledged, and little surprises find their way to your mailbox. 💌 ${link}`
  window.location.href = `sms:?&body=${encodeURIComponent(body)}`
  return link
}

// The recipient is on QuteNote but never added their address — text them a
// nudge that opens their address page (they log in, drop it in, done).
export function askForAddressByText(firstName?: string) {
  const hey = firstName ? `${firstName}! ` : ''
  const body = `${hey}I made you a card on QuteNote 💌 Add your address so I can actually mail it to you: https://qutenote.com/address`
  window.location.href = `sms:?&body=${encodeURIComponent(body)}`
}

// Same invite link, different moment: the sender is mid-card and the person
// they're writing to isn't on QuteNote yet.
export async function inviteRecipientByText() {
  const r = await api.post('/invites', {})
  const link: string = r.data.data.link
  const body = `Hi! I picked out a card for you and I'm SO excited about it 💌 Problem is, I don't have your address. Fill it out here, just takes a sec: ${link}`
  window.location.href = `sms:?&body=${encodeURIComponent(body)}`
  return link
}
