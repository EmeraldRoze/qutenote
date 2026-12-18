import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

// Dec 18 night (DigitalOcean memory alert, her pick): the database is the
// 1 GB plan and every open connection holds memory there. Prisma's default
// pool kept ~15 open and mostly idle, so cap it at 5 (unless the address already
// says otherwise). Requests wait up to 20s for a free one instead of failing.
function pooledUrl(): string | undefined {
  const raw = process.env.DATABASE_URL
  if (!raw) return raw
  try {
    const u = new URL(raw)
    if (!u.searchParams.has('connection_limit')) u.searchParams.set('connection_limit', process.env.DB_POOL_SIZE ?? '5')
    if (!u.searchParams.has('pool_timeout')) u.searchParams.set('pool_timeout', '20')
    return u.toString()
  } catch { return raw }
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasources: { db: { url: pooledUrl() } },
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma
