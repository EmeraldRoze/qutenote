import { Router } from 'express'
import { z } from 'zod'
import crypto from 'crypto'
import { prisma } from '../lib/prisma'
import { requireAuth } from '../middleware/auth'
import type { AuthRequest } from '../middleware/auth'
import { EDIT_WINDOW_MS } from '../lib/submitNote'
import { notifyUser } from '../lib/notify'
import { isOwnUploadUrl } from '../lib/imageUrl'
// @ts-ignore — lob package has no types
import Lob from 'lob'

const lob = new Lob(process.env.LOB_API_KEY)

export const notesRouter = Router()

const createNoteSchema = z.object({
  recipientId: z.string().uuid(),
  occasionType: z.string(),
  noteText: z.string().min(5).max(450),
  toneUsed: z.string(),
  fontChoice: z.string(),
  cardDesignType: z.enum(['ARTIST', 'USER_UPLOAD', 'ARCHIVE']),
  cardDesignId: z.string().optional(),
  cardImageUrl: z.string().optional(),
  // "From the Archives": the sender picks a print, not a picture. The front
  // is taken from the print itself, so nothing about the image is trusted
  // from the app.
  archivalPrintId: z.string().uuid().optional(),
  // Scheduling: the EVENT day the card should land near (we mail ~6 days out)
  scheduledFor: z.string().datetime().optional(),
  // A recorded voice note (Upload id) the recipient hears by scanning the card
  voiceUploadId: z.string().uuid().optional(),
  // A Spotify song (Dec 17): only open.spotify.com track/album/playlist links
  songUrl: z.string().max(300).regex(/^https:\/\/open\.spotify\.com\/(intl-[a-z-]+\/)?(track|album|playlist|episode)\/[A-Za-z0-9]+(\?[^\s]*)?$/).optional(),
  songTitle: z.string().max(200).optional(),
  songArt: z.string().max(400).regex(/^https:\/\/[a-z0-9.-]+\.(spotifycdn|scdn)\.(com|co)\//).optional(),
})

// The code behind the QR on the card back — short, unguessable, URL-safe
function makeScanCode(): string {
  return crypto.randomBytes(9).toString('base64url')
}

// How far ahead of the event day we hand the card to the mail (Emerald's
// 3-to-7-day window — we aim for the middle). "Mail is tricky; we do our
// best to get close to the date."
const MAIL_LEAD_MS = 6 * 24 * 60 * 60 * 1000

// POST /notes — save a new note
notesRouter.post('/', requireAuth, async (req: AuthRequest, res) => {
  const parsed = createNoteSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid note data. Please fill out all fields.' })
  }

  const {
    recipientId,
    occasionType,
    noteText,
    toneUsed,
    fontChoice,
    cardDesignType,
    cardDesignId,
    cardImageUrl,
    scheduledFor,
    voiceUploadId,
    songUrl,
    songTitle,
    songArt,
    archivalPrintId,
  } = parsed.data

  // The card photo must be one WE stored, same as the voice note below has
  // always had to be. Without this the sender picks any address on the
  // internet and the server fetches it later, while building the print PDF,
  // from inside our own network.
  if (cardImageUrl !== undefined && !isOwnUploadUrl(cardImageUrl)) {
    return res.status(400).json({ error: "That photo didn't come through. Try uploading it again." })
  }

  // An archive card has to name a print she actually approved and that has a
  // print-ready file built. The front address is then read off the print
  // here, never taken from the request.
  let archivePrint: { id: string; uploadId: string | null } | null = null
  if (cardDesignType === 'ARCHIVE') {
    if (!archivalPrintId) return res.status(400).json({ error: 'Pick a print first.' })
    archivePrint = await prisma.archivalPrint.findFirst({
      where: { id: archivalPrintId, status: 'APPROVED', uploadId: { not: null } },
      select: { id: true, uploadId: true },
    })
    if (!archivePrint) return res.status(400).json({ error: 'That print is not ready to send.' })
  }

  // A voice note must be the sender's own audio upload
  if (voiceUploadId) {
    const voice = await prisma.upload.findUnique({ where: { id: voiceUploadId }, select: { userId: true, mime: true } })
    if (!voice || voice.userId !== req.userId || !voice.mime.startsWith('audio/')) {
      return res.status(400).json({ error: "That voice note didn't come through. Try recording it again." })
    }
  }

  // Scheduling sanity: the event day must be ahead of us and within a year
  let eventDate: Date | null = null
  if (scheduledFor) {
    eventDate = new Date(scheduledFor)
    const tomorrow = new Date(); tomorrow.setHours(0, 0, 0, 0); tomorrow.setDate(tomorrow.getDate() + 1)
    const yearOut = new Date(Date.now() + 366 * 24 * 60 * 60 * 1000)
    if (isNaN(+eventDate) || eventDate < tomorrow || eventDate > yearOut) {
      return res.status(400).json({ error: 'Pick a date between tomorrow and a year from now.' })
    }
  }
  // When it actually mails: ~6 days before the event (never in the past);
  // send-now keeps the classic 2-hour edit window.
  const mailAt = eventDate
    ? new Date(Math.max(Date.now(), +eventDate - MAIL_LEAD_MS))
    : new Date(Date.now() + EDIT_WINDOW_MS)

  // Make sure recipient exists
  const recipient = await prisma.user.findUnique({ where: { id: recipientId } })
  if (!recipient) {
    return res.status(404).json({ error: "We couldn't find that recipient." })
  }

  // Get sender info
  const sender = await prisma.user.findUnique({ where: { id: req.userId! } })
  if (!sender) return res.status(404).json({ error: 'Sender not found.' })

  // Free mode (Oct 2026): QuteNote is free right now — no subscription, no
  // charges anywhere. The monthly allowance still applies so sending stays
  // bounded; gifted invite credits extend it.
  const withinAllowance = sender.notesUsed < sender.notesAllowance
  const hasGiftedCredits = sender.giftedCredits > 0
  if (!withinAllowance && !hasGiftedCredits) {
    return res.status(403).json({ error: "You've sent all your cards for this month. More unlock on the 1st!" })
  }

  // ADDRESS CHECKS COME BEFORE THE ALLOWANCE IS TOUCHED (fixed Nov 9 2026).
  // They used to run after, so every blocked send still burned a card out of
  // the sender's four for the month — for a card that was never created. With
  // the old Lob gate rejecting literally everyone, that was the only thing
  // the allowance counter ever recorded.
  const recipientAddress = await prisma.address.findUnique({ where: { userId: recipientId } })
  if (!recipientAddress) {
    return res.status(400).json({ error: `${recipient.displayName} hasn't added their address yet. Ask them to add it first!` })
  }
  // Emerald's ruling, Nov 9 2026: a wonky address blocks the send AND gets
  // flagged. Blocked means Melissa named an actual problem (verifyStatus BAD).
  // "UNCHECKED" — no key, an outage, out of credits — is NOT wonky and must
  // never block; that conflation is what produced seven months of zero cards.
  if (recipientAddress.verifyStatus === 'BAD') {
    const why = recipientAddress.verifyReason ?? 'The post office could not confirm it.'
    return res.status(400).json({
      error: `${recipient.displayName}'s address can't be delivered to. ${why} Ask them to fix it and your card will go straight through.`,
      code: 'ADDRESS_BAD',
    })
  }

  // Deduct from allowance first, then gifted credits
  if (withinAllowance) {
    await prisma.user.update({ where: { id: sender.id }, data: { notesUsed: { increment: 1 } } })
  } else {
    await prisma.user.update({ where: { id: sender.id }, data: { giftedCredits: { decrement: 1 } } })
  }

  // Get sender address (for return address on postcard)
  const senderAddress = await prisma.address.findUnique({ where: { userId: req.userId! } })

  const note = await prisma.note.create({
    data: {
      senderId: req.userId!,
      recipientId,
      occasionType: occasionType as any,
      noteText,
      toneUsed: toneUsed as any,
      fontChoice: fontChoice as any,
      cardDesignType: cardDesignType as any,
      cardDesignId: cardDesignId ?? null,
      cardImageUrl: archivePrint
        ? `${process.env.WEB_URL ?? 'https://qutenote.com'}/api/uploads/${archivePrint.uploadId}`
        : cardImageUrl ?? null,
      archivalPrintId: archivePrint?.id ?? null,
      stripeChargeId: null,
      status: 'PENDING',
      scheduledFor: eventDate,
      mailAt,
      voiceUploadId: voiceUploadId ?? null,
      songUrl: songUrl ?? null,
      songTitle: songUrl ? songTitle ?? null : null,
      songArt: songUrl ? songArt ?? null : null,
      scanCode: makeScanCode(),
    },
  })

  // How many cards each print has gone out on, so she can see which of her
  // picks people actually send.
  if (archivePrint) {
    await prisma.archivalPrint.update({
      where: { id: archivePrint.id },
      data: { sentCount: { increment: 1 } },
    }).catch(() => {})
  }

  // The note waits in PENDING for 2 hours — the sender can still edit it.
  // The scheduler submits it to Lob when the window closes.

  await notifyUser(
    recipientId,
    'friendSentCard',
    `${sender.displayName} sent you a card`,
    "It's on its way! Check QuteNote to see who it's from.",
  )

  return res.status(201).json({ data: note })
})

// PATCH /notes/:id — edit a note during its 2-hour window
const editSchema = z.object({
  noteText: z.string().min(5).max(450).optional(),
  fontChoice: z.string().optional(),
})
notesRouter.patch('/:id', requireAuth, async (req: AuthRequest, res) => {
  const parsed = editSchema.safeParse(req.body)
  if (!parsed.success) return res.status(400).json({ error: 'Invalid edit.' })
  const note = await prisma.note.findUnique({ where: { id: req.params.id } })
  if (!note || note.senderId !== req.userId) return res.status(404).json({ error: 'Note not found.' })
  const editDeadline = note.mailAt ? +note.mailAt : +note.createdAt + EDIT_WINDOW_MS
  if (note.status !== 'PENDING' || Date.now() > editDeadline) {
    return res.status(400).json({ error: 'This note already went to print.' })
  }
  const updated = await prisma.note.update({
    where: { id: note.id },
    data: {
      ...(parsed.data.noteText ? { noteText: parsed.data.noteText } : {}),
      ...(parsed.data.fontChoice ? { fontChoice: parsed.data.fontChoice as any } : {}),
    },
  })
  return res.json({ data: updated })
})

// GET /notes/scheduled — upcoming scheduled cards (editable until they mail)
notesRouter.get('/scheduled', requireAuth, async (req: AuthRequest, res) => {
  const notes = await prisma.note.findMany({
    where: { senderId: req.userId!, status: 'PENDING', scheduledFor: { not: null }, mailAt: { gt: new Date() } },
    include: { recipient: { select: { id: true, displayName: true, username: true } } },
    orderBy: { scheduledFor: 'asc' },
    take: 50,
  })
  return res.json({ data: notes })
})

// GET /notes/:id — one of the current user's own notes (for the edit flow)
notesRouter.get('/one/:id', requireAuth, async (req: AuthRequest, res) => {
  const note = await prisma.note.findUnique({
    where: { id: req.params.id },
    include: { recipient: { select: { id: true, displayName: true, username: true } } },
  })
  if (!note || note.senderId !== req.userId) return res.status(404).json({ error: 'Note not found.' })
  return res.json({ data: note })
})

// DELETE /notes/:id — cancel a scheduled card before it mails (refunds the card)
notesRouter.delete('/:id', requireAuth, async (req: AuthRequest, res) => {
  const note = await prisma.note.findUnique({ where: { id: req.params.id } })
  if (!note || note.senderId !== req.userId) return res.status(404).json({ error: 'Note not found.' })
  const deadline = note.mailAt ? +note.mailAt : +note.createdAt + EDIT_WINDOW_MS
  if (note.status !== 'PENDING' || Date.now() > deadline) {
    return res.status(400).json({ error: 'This card already went to print — too late to cancel.' })
  }
  await prisma.$transaction([
    prisma.note.delete({ where: { id: note.id } }),
    // The card goes back to this month's allowance
    prisma.user.updateMany({ where: { id: req.userId!, notesUsed: { gt: 0 } }, data: { notesUsed: { decrement: 1 } } }),
  ])
  return res.json({ data: { canceled: true } })
})

// GET /notes/sent — notes the current user sent
notesRouter.get('/sent', requireAuth, async (req: AuthRequest, res) => {
  const notes = await prisma.note.findMany({
    where: { senderId: req.userId! },
    include: { recipient: { select: { id: true, displayName: true, username: true } } },
    orderBy: { createdAt: 'desc' },
    take: 20,
  })
  return res.json({ data: notes })
})

// GET /notes/received — notes addressed to the current user, plus physical
// cards they scanned with the QR on the back (whoever holds the card gets it)
notesRouter.get('/received', requireAuth, async (req: AuthRequest, res) => {
  const senderSelect = { sender: { select: { id: true, displayName: true, username: true } } }
  const [notes, scanned] = await Promise.all([
    prisma.note.findMany({
      where: { recipientId: req.userId! },
      include: senderSelect,
      orderBy: { createdAt: 'desc' },
      take: 20,
    }),
    prisma.receivedCard.findMany({
      where: { userId: req.userId! },
      include: { note: { include: senderSelect } },
      orderBy: { createdAt: 'desc' },
      take: 20,
    }),
  ])
  const seen = new Set(notes.map((n) => n.id))
  const merged = [
    ...notes,
    ...scanned.filter((s) => !seen.has(s.noteId)).map((s) => s.note),
  ].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)).slice(0, 30)
  return res.json({ data: merged })
})
