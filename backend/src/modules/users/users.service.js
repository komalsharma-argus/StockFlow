import { prisma } from '../../lib/prisma.js'
import { AppError } from '../../lib/errors.js'
import { hashPassword } from '../../lib/password.js'
import { revokeAllSessionsForUser } from '../../lib/session.js'
import { logAudit } from '../../lib/audit.js'
import { sendInvite, sendResetLink } from '../../lib/authEmails.js'
import { pendingInviteWhere, lockedWhere, statusWhere } from './userFilters.js'

const withIdentities = { identities: { select: { provider: true } } }
const isUniqueViolation = (err) => err?.code === 'P2002'

// What Admin sees. Never includes the password hash.
export function toAdminUser(u) {
  return {
    id: u.id,
    name: u.name,
    username: u.username,
    email: u.email,
    emailVerified: !!u.emailVerifiedAt,
    role: u.role,
    isActive: u.isActive,
    mustChangePassword: u.mustChangePassword,
    hasPassword: !!u.passwordHash,
    googleLinked: (u.identities ?? []).some((i) => i.provider === 'google'),
    lastLoginAt: u.lastLoginAt,
    lockedUntil: u.lockedUntil,
    customerId: u.customerId,
    createdAt: u.createdAt,
  }
}

async function getUserOrThrow(id) {
  const user = await prisma.user.findUnique({ where: { id }, include: withIdentities })
  if (!user) throw new AppError(404, 'User not found', 'NOT_FOUND')
  return user
}

async function assertCustomerAvailable(customerId, exceptUserId = null) {
  const customer = await prisma.customer.findUnique({
    where: { id: customerId },
    include: { user: { select: { id: true } } },
  })
  if (!customer) throw new AppError(404, 'Customer not found', 'NOT_FOUND')
  if (customer.user && customer.user.id !== exceptUserId) {
    throw new AppError(409, 'This customer already has a login', 'DUPLICATE')
  }
}

export async function listUsers({ search, role, active, status, page, pageSize }) {
  const term = search?.trim()
  const clauses = []
  if (role) clauses.push({ role })
  if (active !== undefined) clauses.push({ isActive: active })
  const byStatus = statusWhere(status)
  if (byStatus) clauses.push(byStatus)
  if (term) {
    clauses.push({
      OR: [
        { name: { contains: term, mode: 'insensitive' } },
        { username: { contains: term.toLowerCase() } },
        { email: { contains: term.toLowerCase() } },
      ],
    })
  }
  const where = clauses.length > 0 ? { AND: clauses } : {}

  const [total, rows] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      include: withIdentities,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ])
  return { items: rows.map(toAdminUser), total, page, pageSize }
}

export async function getUserSummary() {
  const now = new Date()
  const [total, active, pendingInvitations, locked] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { isActive: true } }),
    prisma.user.count({ where: pendingInviteWhere }),
    prisma.user.count({ where: lockedWhere(now) }),
  ])
  return { total, active, inactive: total - active, pendingInvitations, locked }
}

export async function getUser(id) {
  return toAdminUser(await getUserOrThrow(id))
}

export async function createUser(input, actor, meta) {
  if (input.role === 'CUSTOMER') await assertCustomerAvailable(input.customerId)

  let user
  try {
    user = await prisma.user.create({
      data: {
        name: input.name,
        username: input.username,
        email: input.email ?? null,
        // An email typed in by Admin is trusted.
        emailVerifiedAt: input.email ? new Date() : null,
        passwordHash: input.temporaryPassword ? await hashPassword(input.temporaryPassword) : null,
        mustChangePassword: !!input.temporaryPassword,
        role: input.role,
        customerId: input.customerId ?? null,
      },
      include: withIdentities,
    })
  } catch (err) {
    if (isUniqueViolation(err)) {
      throw new AppError(409, 'That username or email is already in use', 'DUPLICATE')
    }
    throw err
  }

  await logAudit({
    userId: actor.id,
    action: 'USER_CREATED',
    entity: 'User',
    entityId: user.id,
    newValue: { username: user.username, role: user.role, email: user.email },
  })

  // If the email fails, the user still exists; Admin can use "resend invite".
  let inviteSent = false
  if (input.email) {
    try {
      await sendInvite(user, meta.ip)
      inviteSent = true
    } catch (err) {
      console.error('Could not send invite email:', err.message)
    }
  }

  return { user: toAdminUser(user), inviteSent }
}

export async function updateUser(id, changes, actor) {
  const current = await getUserOrThrow(id)

  const next = {
    role: changes.role ?? current.role,
    isActive: changes.isActive ?? current.isActive,
    email: changes.email ?? current.email,
    customerId: changes.customerId === undefined ? current.customerId : changes.customerId,
  }

  // Account shape rules (same as when creating)
  if (next.role === 'CUSTOMER') {
    if (!next.customerId) {
      throw new AppError(400, 'Customer logins must be linked to a customer', 'VALIDATION_ERROR')
    }
  } else {
    next.customerId = null
    if (!next.email) {
      throw new AppError(400, 'Email is required for staff accounts', 'VALIDATION_ERROR')
    }
  }

  // Protect yourself and the last Admin from lock-out.
  if (id === actor.id) {
    if (changes.isActive === false) {
      throw new AppError(400, 'You cannot deactivate your own account', 'FORBIDDEN_CHANGE')
    }
    if (changes.role && changes.role !== current.role) {
      throw new AppError(400, 'You cannot change your own role', 'FORBIDDEN_CHANGE')
    }
  }
  const losesAdmin =
    current.role === 'ADMIN' && current.isActive && (next.role !== 'ADMIN' || !next.isActive)
  if (losesAdmin) {
    const otherAdmins = await prisma.user.count({
      where: { role: 'ADMIN', isActive: true, id: { not: id } },
    })
    if (otherAdmins === 0) {
      throw new AppError(409, 'At least one active Admin is required', 'LAST_ADMIN')
    }
  }

  if (next.role === 'CUSTOMER' && next.customerId !== current.customerId) {
    await assertCustomerAvailable(next.customerId, id)
  }

  const emailChanged = next.email !== current.email
  let updated
  try {
    updated = await prisma.user.update({
      where: { id },
      data: {
        name: changes.name ?? current.name,
        role: next.role,
        isActive: next.isActive,
        customerId: next.customerId,
        ...(emailChanged ? { email: next.email, emailVerifiedAt: new Date() } : {}),
      },
      include: withIdentities,
    })
  } catch (err) {
    if (isUniqueViolation(err)) {
      throw new AppError(409, 'That email or customer is already in use', 'DUPLICATE')
    }
    throw err
  }

  // Role and active status are read from the database on every request, so they
  // take effect immediately; ending sessions on deactivation just tidies up.
  if (current.isActive && !next.isActive) await revokeAllSessionsForUser(id)

  await logAudit({
    userId: actor.id,
    action: 'USER_UPDATED',
    entity: 'User',
    entityId: id,
    oldValue: {
      name: current.name,
      role: current.role,
      isActive: current.isActive,
      email: current.email,
      customerId: current.customerId,
    },
    newValue: {
      name: updated.name,
      role: updated.role,
      isActive: updated.isActive,
      email: updated.email,
      customerId: updated.customerId,
    },
  })

  return toAdminUser(updated)
}

export async function resendInvite(id, actor, meta) {
  const user = await getUserOrThrow(id)
  if (!user.isActive) throw new AppError(400, 'This user is deactivated', 'INVALID_STATE')
  if (!user.email) throw new AppError(400, 'This user has no email address', 'INVALID_STATE')
  if (user.passwordHash) {
    throw new AppError(400, 'This user already has a password. Send a reset link instead.', 'INVALID_STATE')
  }
  await sendInvite(user, meta.ip)
  await logAudit({ userId: actor.id, action: 'INVITE_RESENT', entity: 'User', entityId: id })
}

export async function sendResetLinkToUser(id, actor, meta) {
  const user = await getUserOrThrow(id)
  if (!user.isActive) throw new AppError(400, 'This user is deactivated', 'INVALID_STATE')
  if (!user.email || !user.emailVerifiedAt) {
    throw new AppError(400, 'This user has no verified email. Set a temporary password instead.', 'INVALID_STATE')
  }
  await sendResetLink(user, meta.ip)
  await logAudit({ userId: actor.id, action: 'RESET_LINK_SENT_BY_ADMIN', entity: 'User', entityId: id })
}

export async function unlockUser(id, actor) {
  await getUserOrThrow(id)
  await prisma.user.update({ where: { id }, data: { failedLoginCount: 0, lockedUntil: null } })
  await logAudit({ userId: actor.id, action: 'USER_UNLOCKED', entity: 'User', entityId: id })
}

// For people with no email (some customers): Admin hands them a password to
// be changed at first login. Ends all their sessions.
export async function setTemporaryPassword(id, password, actor) {
  if (id === actor.id) {
    throw new AppError(400, 'Use "change password" for your own account', 'FORBIDDEN_CHANGE')
  }
  await getUserOrThrow(id)
  await prisma.user.update({
    where: { id },
    data: {
      passwordHash: await hashPassword(password),
      mustChangePassword: true,
      passwordChangedAt: new Date(),
      failedLoginCount: 0,
      lockedUntil: null,
    },
  })
  await revokeAllSessionsForUser(id)
  await logAudit({ userId: actor.id, action: 'TEMP_PASSWORD_SET', entity: 'User', entityId: id })
}

export async function revokeSessions(id, actor) {
  await getUserOrThrow(id)
  await revokeAllSessionsForUser(id)
  await logAudit({ userId: actor.id, action: 'SESSIONS_REVOKED', entity: 'User', entityId: id })
}
