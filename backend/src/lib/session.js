import crypto from 'node:crypto'
import { prisma } from './prisma.js'
import { env } from '../config/env.js'

const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR
const TOUCH_INTERVAL_MS = 5 * 60 * 1000 // update "last used" at most every 5 minutes

// The cookie holds the raw token; the database only ever stores its hash.
export const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex')

export async function createSession(userId, { ip, userAgent } = {}) {
  const token = crypto.randomBytes(32).toString('base64url')
  const now = Date.now()

  const session = await prisma.session.create({
    data: {
      userId,
      tokenHash: hashToken(token),
      expiresAt: new Date(now + env.sessionIdleHours * HOUR),
      absoluteExpiresAt: new Date(now + env.sessionMaxDays * DAY),
      ip: ip ?? null,
      userAgent: userAgent ? userAgent.slice(0, 255) : null,
    },
  })

  return { token, session }
}

// Returns the session (with its user) or null if missing, revoked, expired,
// or the user was deactivated.
export async function findValidSession(token) {
  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: true },
  })

  if (!session || session.revokedAt || !session.user.isActive) return null

  const now = new Date()
  if (session.expiresAt <= now || session.absoluteExpiresAt <= now) return null

  // Slide the idle expiry forward, but never past the absolute limit.
  if (now.getTime() - session.lastUsedAt.getTime() > TOUCH_INTERVAL_MS) {
    const idleExpiry = new Date(now.getTime() + env.sessionIdleHours * HOUR)
    const expiresAt = idleExpiry < session.absoluteExpiresAt ? idleExpiry : session.absoluteExpiresAt
    await prisma.session.update({
      where: { id: session.id },
      data: { lastUsedAt: now, expiresAt },
    })
  }

  return session
}

export const revokeSessionByToken = (token) =>
  prisma.session.updateMany({
    where: { tokenHash: hashToken(token), revokedAt: null },
    data: { revokedAt: new Date() },
  })

export const revokeAllSessionsForUser = (userId, exceptSessionId) =>
  prisma.session.updateMany({
    where: {
      userId,
      revokedAt: null,
      ...(exceptSessionId ? { id: { not: exceptSessionId } } : {}),
    },
    data: { revokedAt: new Date() },
  })

const baseCookie = () => ({
  httpOnly: true,
  secure: env.cookieSecure,
  sameSite: env.cookieSameSite,
  path: '/',
  domain: env.cookieDomain,
})

export const sessionCookieOptions = (absoluteExpiresAt) => ({
  ...baseCookie(),
  expires: absoluteExpiresAt,
})

export const clearCookieOptions = () => baseCookie()
