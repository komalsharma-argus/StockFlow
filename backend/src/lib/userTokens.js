import crypto from 'node:crypto'
import { prisma } from './prisma.js'
import { hashToken } from './session.js'

// Creates a one-time token and returns the RAW token (to put in the email link).
// Only its hash is stored. Older unused tokens for the same user and purpose are
// replaced, so only the newest link works.
export async function issueToken({ userId, purpose, ttlMs, email = null, ip = null }) {
  const token = crypto.randomBytes(32).toString('base64url')
  const now = new Date()

  await prisma.$transaction([
    prisma.userToken.updateMany({
      where: { userId, purpose, usedAt: null },
      data: { usedAt: now },
    }),
    prisma.userToken.create({
      data: {
        userId,
        purpose,
        tokenHash: hashToken(token),
        email,
        expiresAt: new Date(now.getTime() + ttlMs),
        ip,
      },
    }),
  ])

  return token
}

// True if the token exists, matches the purpose, is unused, unexpired, and its
// user is active. Does NOT use it up, so opening the link twice is harmless.
export async function peekToken(token, purpose) {
  const record = await prisma.userToken.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: { select: { isActive: true } } },
  })
  return (
    !!record &&
    record.purpose === purpose &&
    !record.usedAt &&
    record.expiresAt > new Date() &&
    record.user.isActive
  )
}

// Uses the token up. This is one atomic UPDATE, so if two requests arrive at
// once only one of them gets count = 1. Pass a transaction client (tx) so the
// token is only burned if the rest of the work succeeds.
export async function consumeToken(token, purpose, tx = prisma) {
  const tokenHash = hashToken(token)
  const now = new Date()

  const result = await tx.userToken.updateMany({
    where: { tokenHash, purpose, usedAt: null, expiresAt: { gt: now } },
    data: { usedAt: now },
  })
  if (result.count !== 1) return null

  return tx.userToken.findUnique({ where: { tokenHash } })
}
