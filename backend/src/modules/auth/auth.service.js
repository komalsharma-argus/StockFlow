import { prisma } from '../../lib/prisma.js'
import { env } from '../../config/env.js'
import { AppError } from '../../lib/errors.js'
import { hashPassword, verifyPassword, burnTime } from '../../lib/password.js'
import { createSession, revokeAllSessionsForUser } from '../../lib/session.js'
import { logAudit } from '../../lib/audit.js'

// Never send passwordHash or lockout fields to the browser.
export function toPublicUser(user) {
  return {
    id: user.id,
    name: user.name,
    username: user.username,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    mustChangePassword: user.mustChangePassword,
    customerId: user.customerId,
  }
}

const invalidCredentials = () =>
  new AppError(401, 'Invalid username or password', 'INVALID_CREDENTIALS')

export async function login({ username, password }, meta) {
  const user = await prisma.user.findUnique({ where: { username } })
  const now = new Date()

  if (user?.lockedUntil && user.lockedUntil > now) {
    throw new AppError(429, 'Too many failed attempts. Try again later.', 'ACCOUNT_LOCKED')
  }

  // Same message and similar timing for unknown, inactive and Google-only users.
  if (!user || !user.isActive || !user.passwordHash) {
    await burnTime(password)
    await logAudit({
      action: 'LOGIN_FAILED',
      entity: 'User',
      entityId: username,
      newValue: { reason: 'unknown_inactive_or_no_password', ip: meta.ip },
    })
    throw invalidCredentials()
  }

  const ok = await verifyPassword(password, user.passwordHash)
  if (!ok) {
    const failed = user.failedLoginCount + 1
    const lock = failed >= env.maxFailedLogins
    await prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginCount: lock ? 0 : failed,
        lockedUntil: lock ? new Date(now.getTime() + env.lockoutMinutes * 60 * 1000) : null,
      },
    })
    await logAudit({
      userId: user.id,
      action: lock ? 'ACCOUNT_LOCKED' : 'LOGIN_FAILED',
      entity: 'User',
      entityId: user.id,
      newValue: { ip: meta.ip },
    })
    throw invalidCredentials()
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { failedLoginCount: 0, lockedUntil: null, lastLoginAt: now },
  })

  const { token, session } = await createSession(user.id, meta)
  await logAudit({
    userId: user.id,
    action: 'LOGIN',
    entity: 'Session',
    entityId: session.id,
    newValue: { method: 'password', ip: meta.ip },
  })

  return { token, session, user: toPublicUser(user) }
}

export async function changePassword({ userId, sessionId, currentPassword, newPassword }) {
  const user = await prisma.user.findUnique({ where: { id: userId } })

  if (user.passwordHash) {
    const ok = currentPassword && (await verifyPassword(currentPassword, user.passwordHash))
    if (!ok) {
      throw new AppError(400, 'Current password is incorrect', 'WRONG_CURRENT_PASSWORD')
    }
    if (await verifyPassword(newPassword, user.passwordHash)) {
      throw new AppError(400, 'New password must be different from the current one', 'SAME_PASSWORD')
    }
  }

  await prisma.user.update({
    where: { id: userId },
    data: {
      passwordHash: await hashPassword(newPassword),
      mustChangePassword: false,
      passwordChangedAt: new Date(),
      failedLoginCount: 0,
      lockedUntil: null,
    },
  })

  // Log out every other device; keep the one used for this change.
  await revokeAllSessionsForUser(userId, sessionId)
  await logAudit({ userId, action: 'PASSWORD_CHANGED', entity: 'User', entityId: userId })
}
