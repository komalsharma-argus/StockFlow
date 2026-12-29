import { prisma } from '../../lib/prisma.js'
import { env } from '../../config/env.js'
import { AppError } from '../../lib/errors.js'
import { hashPassword, verifyPassword, burnTime } from '../../lib/password.js'
import { createSession, revokeAllSessionsForUser } from '../../lib/session.js'
import { logAudit } from '../../lib/audit.js'
import { sendMail } from '../../lib/mailer.js'
import { passwordChangedEmail } from '../../lib/emailTemplates.js'
import { peekToken, consumeToken } from '../../lib/userTokens.js'
import {
  sendResetLink,
  sendEmailVerification,
  sendEmailChangedNotice,
} from '../../lib/authEmails.js'

// Never send passwordHash or lockout fields to the browser.
export function toPublicUser(user) {
  return {
    id: user.id,
    name: user.name,
    username: user.username,
    email: user.email,
    emailVerified: !!user.emailVerifiedAt,
    role: user.role,
    isActive: user.isActive,
    mustChangePassword: user.mustChangePassword,
    customerId: user.customerId,
  }
}

const invalidCredentials = () =>
  new AppError(401, 'Invalid username or password', 'INVALID_CREDENTIALS')

const invalidLink = () =>
  new AppError(400, 'This link is invalid or has expired', 'INVALID_TOKEN')

// Emails after a password change. A failure here must never undo the change.
async function sendPasswordChangedNotice(user) {
  if (!user.email || !user.emailVerifiedAt) return
  try {
    await sendMail({ to: user.email, ...passwordChangedEmail({ name: user.name }) })
  } catch (err) {
    console.error('Could not send password-changed email:', err.message)
  }
}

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
  await sendPasswordChangedNotice(user)
}

// ---------------------------------------------------------------------------
// Forgot / reset password (emailed link)
// ---------------------------------------------------------------------------

// The caller always answers "if an account exists, we sent a link". The real
// work runs in the background so the response time is the same either way.
export function requestPasswordReset({ email }, meta) {
  setImmediate(() => {
    processResetRequest(email, meta).catch((err) =>
      console.error('Password reset request failed:', err.message),
    )
  })
}

async function processResetRequest(email, meta) {
  const user = await prisma.user.findUnique({ where: { email } })
  // Only verified addresses receive reset links.
  if (!user || !user.isActive || !user.emailVerifiedAt) return

  const since = new Date(Date.now() - 60 * 60 * 1000)
  const recent = await prisma.userToken.count({
    where: { userId: user.id, purpose: 'PASSWORD_RESET', createdAt: { gt: since } },
  })
  if (recent >= env.maxResetEmailsPerHour) {
    await logAudit({
      userId: user.id,
      action: 'PASSWORD_RESET_THROTTLED',
      entity: 'User',
      entityId: user.id,
      newValue: { ip: meta.ip },
    })
    return
  }

  await sendResetLink(user, meta.ip)

  await logAudit({
    userId: user.id,
    action: 'PASSWORD_RESET_REQUESTED',
    entity: 'User',
    entityId: user.id,
    newValue: { ip: meta.ip },
  })
}

// Lets the reset page say "this link has expired" before the user types anything.
export const isResetTokenValid = (token) => peekToken(token, 'PASSWORD_RESET')

export async function resetPassword({ token, newPassword }, meta) {
  const passwordHash = await hashPassword(newPassword)

  // One transaction: the token is only used up if the password really changes.
  const user = await prisma.$transaction(async (tx) => {
    const record = await consumeToken(token, 'PASSWORD_RESET', tx)
    if (!record) throw invalidLink()

    const target = await tx.user.findUnique({ where: { id: record.userId } })
    if (!target || !target.isActive) throw invalidLink()

    await tx.user.update({
      where: { id: target.id },
      data: {
        passwordHash,
        mustChangePassword: false,
        passwordChangedAt: new Date(),
        failedLoginCount: 0,
        lockedUntil: null,
      },
    })
    await tx.session.updateMany({
      where: { userId: target.id, revokedAt: null },
      data: { revokedAt: new Date() },
    })
    return target
  })

  await logAudit({
    userId: user.id,
    action: 'PASSWORD_RESET_COMPLETED',
    entity: 'User',
    entityId: user.id,
    newValue: { ip: meta.ip },
  })
  await sendPasswordChangedNotice(user)
}

// ---------------------------------------------------------------------------
// Invites (Admin creates a user; the user sets their own first password)
// ---------------------------------------------------------------------------

export const isInviteTokenValid = (token) => peekToken(token, 'INVITE')

export async function acceptInvite({ token, newPassword }, meta) {
  const passwordHash = await hashPassword(newPassword)

  const user = await prisma.$transaction(async (tx) => {
    const record = await consumeToken(token, 'INVITE', tx)
    if (!record) throw invalidLink()

    const target = await tx.user.findUnique({ where: { id: record.userId } })
    // An invite only works for an account that has no password yet.
    if (!target || !target.isActive || target.passwordHash) throw invalidLink()

    await tx.user.update({
      where: { id: target.id },
      data: {
        passwordHash,
        mustChangePassword: false,
        passwordChangedAt: new Date(),
        emailVerifiedAt: target.emailVerifiedAt ?? new Date(), // they received the invite
      },
    })
    return target
  })

  await logAudit({
    userId: user.id,
    action: 'INVITE_ACCEPTED',
    entity: 'User',
    entityId: user.id,
    newValue: { ip: meta.ip },
  })
}

// ---------------------------------------------------------------------------
// Adding or changing your own email (must be verified before it counts)
// ---------------------------------------------------------------------------

export async function requestEmailChange({ userId, email, currentPassword }, meta) {
  const user = await prisma.user.findUnique({ where: { id: userId } })

  // Re-check the password so a stolen session cannot swap the recovery email.
  if (user.passwordHash) {
    const ok = currentPassword && (await verifyPassword(currentPassword, user.passwordHash))
    if (!ok) throw new AppError(400, 'Current password is incorrect', 'WRONG_CURRENT_PASSWORD')
  }

  if (user.email === email && user.emailVerifiedAt) {
    throw new AppError(400, 'That is already your verified email address', 'SAME_EMAIL')
  }

  const since = new Date(Date.now() - 60 * 60 * 1000)
  const recent = await prisma.userToken.count({
    where: { userId, purpose: 'EMAIL_VERIFY', createdAt: { gt: since } },
  })
  if (recent >= 5) {
    throw new AppError(429, 'Too many requests. Try again later.', 'RATE_LIMITED')
  }

  // If another account already uses this address, send nothing and say nothing,
  // so this cannot be used to find out who is registered.
  const taken = await prisma.user.findUnique({ where: { email } })
  if (taken && taken.id !== userId) {
    await logAudit({
      userId,
      action: 'EMAIL_CHANGE_BLOCKED',
      entity: 'User',
      entityId: userId,
      newValue: { ip: meta.ip },
    })
    return
  }

  await sendEmailVerification(user, email, meta.ip)
  await logAudit({
    userId,
    action: 'EMAIL_CHANGE_REQUESTED',
    entity: 'User',
    entityId: userId,
    newValue: { ip: meta.ip },
  })
}

// Public: the link may be opened in a browser where the user is not logged in.
// The token itself proves they can read that inbox.
export async function verifyEmail({ token }, meta) {
  const { user, oldEmail, newEmail } = await prisma.$transaction(async (tx) => {
    const record = await consumeToken(token, 'EMAIL_VERIFY', tx)
    if (!record || !record.email) throw invalidLink()

    const target = await tx.user.findUnique({ where: { id: record.userId } })
    if (!target || !target.isActive) throw invalidLink()

    const other = await tx.user.findUnique({ where: { email: record.email } })
    if (other && other.id !== target.id) throw invalidLink()

    await tx.user.update({
      where: { id: target.id },
      data: { email: record.email, emailVerifiedAt: new Date() },
    })
    return {
      user: target,
      oldEmail: target.emailVerifiedAt ? target.email : null,
      newEmail: record.email,
    }
  })

  await logAudit({
    userId: user.id,
    action: 'EMAIL_VERIFIED',
    entity: 'User',
    entityId: user.id,
    newValue: { ip: meta.ip },
  })

  if (oldEmail && oldEmail !== newEmail) {
    try {
      await sendEmailChangedNotice(user, oldEmail, newEmail)
    } catch (err) {
      console.error('Could not send email-changed notice:', err.message)
    }
  }
}

export async function updateProfile({ userId, name }, meta) {
  const current = await prisma.user.findUnique({ where: { id: userId } })
  if (current.name === name) return toPublicUser(current)

  const updated = await prisma.user.update({ where: { id: userId }, data: { name } })
  await logAudit({
    userId,
    action: 'PROFILE_UPDATED',
    entity: 'User',
    entityId: userId,
    oldValue: { name: current.name },
    newValue: { name: updated.name, ip: meta.ip },
  })
  return toPublicUser(updated)
}
