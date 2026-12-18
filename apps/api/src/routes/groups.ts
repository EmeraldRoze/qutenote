import { Router, Response } from 'express'
import { prisma } from '../lib/prisma'
import { requireAuth, AuthRequest } from '../middleware/auth'

// Friend groups (Emerald, Dec 18, her pick A: round bubbles first in the
// Friends row on Profile, plus a gold + for a new one). Private lists of
// your own QTs; tapping one on Who's it for ticks everyone in it.
export const groupsRouter = Router()
groupsRouter.use(requireAuth)

const MAX_GROUPS = 30
const MAX_NAME = 40

/** only people who are actually your QTs can be in your groups */
async function cleanMembers(userId: string, ids: unknown): Promise<string[]> {
  const want = Array.isArray(ids) ? [...new Set(ids.map(String))].slice(0, 500) : []
  if (!want.length) return []
  const ok = await prisma.connection.findMany({
    where: { followerId: userId, status: 'ACCEPTED', followingId: { in: want } },
    select: { followingId: true },
  })
  const okSet = new Set(ok.map((c) => c.followingId))
  return want.filter((id) => okSet.has(id))
}

groupsRouter.get('/', async (req: AuthRequest, res: Response) => {
  const groups = await prisma.friendGroup.findMany({
    where: { ownerId: req.userId! }, orderBy: { createdAt: 'asc' },
    select: { id: true, name: true, memberIds: true },
  })
  // someone you are no longer QTs with quietly drops out of your groups
  const live = new Set((await prisma.connection.findMany({
    where: { followerId: req.userId!, status: 'ACCEPTED' }, select: { followingId: true },
  })).map((c) => c.followingId))
  return res.json({ data: groups.map((g) => ({ ...g, memberIds: g.memberIds.filter((id) => live.has(id)) })) })
})

groupsRouter.post('/', async (req: AuthRequest, res: Response) => {
  const name = String(req.body?.name ?? '').trim().slice(0, MAX_NAME)
  if (!name) return res.status(400).json({ error: 'Give the group a name.' })
  if ((await prisma.friendGroup.count({ where: { ownerId: req.userId! } })) >= MAX_GROUPS) {
    return res.status(400).json({ error: `You can have up to ${MAX_GROUPS} groups.` })
  }
  const memberIds = await cleanMembers(req.userId!, req.body?.memberIds)
  const g = await prisma.friendGroup.create({ data: { ownerId: req.userId!, name, memberIds }, select: { id: true, name: true, memberIds: true } })
  return res.json({ data: g })
})

groupsRouter.patch('/:id', async (req: AuthRequest, res: Response) => {
  const g = await prisma.friendGroup.findFirst({ where: { id: String(req.params.id), ownerId: req.userId! } })
  if (!g) return res.status(404).json({ error: 'No such group.' })
  const data: { name?: string; memberIds?: string[] } = {}
  if (req.body?.name !== undefined) {
    const name = String(req.body.name).trim().slice(0, MAX_NAME)
    if (!name) return res.status(400).json({ error: 'Give the group a name.' })
    data.name = name
  }
  if (req.body?.memberIds !== undefined) data.memberIds = await cleanMembers(req.userId!, req.body.memberIds)
  const out = await prisma.friendGroup.update({ where: { id: g.id }, data, select: { id: true, name: true, memberIds: true } })
  return res.json({ data: out })
})

groupsRouter.delete('/:id', async (req: AuthRequest, res: Response) => {
  await prisma.friendGroup.deleteMany({ where: { id: String(req.params.id), ownerId: req.userId! } })
  return res.json({ data: { ok: true } })
})
