import { prisma } from '../../lib/prisma.js'
import { env } from '../../config/env.js'
import { AppError } from '../../lib/errors.js'
import { ROLES } from '../users/users.schemas.js'
import { pendingInviteWhere, lockedWhere } from '../users/userFilters.js'

const DAY = 24 * 60 * 60 * 1000

const ROLE_LABELS = {
  ADMIN: 'Admin',
  MANAGER: 'Manager',
  BILLING_CLERK: 'Billing Clerk',
  ACCOUNTANT: 'Accountant',
  CUSTOMER_SUPPORT: 'Customer Support',
  CUSTOMER: 'Customer',
}

const WHO = { id: true, name: true, role: true, customer: { select: { name: true } } }

const person = (u) => ({
  userId: u.id,
  name: u.name,
  customerName: u.customer?.name ?? null,
  role: u.role,
  roleLabel: ROLE_LABELS[u.role] ?? u.role,
})

// Lower number = shown first in "Needs attention".
const PRIORITY = { locked: 0, invite_expired: 1, unconfirmed: 2, invite_pending: 3 }

// Everything the Admin dashboard shows except the sign-in chart (which has its own
// call, because the 7 / 14 / 30 day buttons reload only that part).
export async function getAdminSummary() {
  const now = new Date()
  const weekAgo = new Date(now.getTime() - 7 * DAY)
  const dayAgo = new Date(now.getTime() - DAY)
  const unconfirmedWhere = { isActive: true, email: { not: null }, emailVerifiedAt: null }

  const [
    roleRows,
    newThisWeek,
    inactiveOrLocked,
    pendingCount,
    lockedCount,
    unconfirmedCount,
    lockedUsers,
    unconfirmedUsers,
    pendingUsers,
    recent,
  ] = await Promise.all([
    prisma.user.groupBy({ by: ['role', 'isActive'], _count: { _all: true } }),
    prisma.user.count({ where: { createdAt: { gte: weekAgo } } }),
    prisma.user.count({ where: { OR: [{ isActive: false }, lockedWhere(now)] } }),
    prisma.user.count({ where: pendingInviteWhere }),
    prisma.user.count({ where: lockedWhere(now) }),
    prisma.user.count({ where: unconfirmedWhere }),
    prisma.user.findMany({
      where: lockedWhere(now),
      select: { ...WHO, lockedUntil: true },
      orderBy: { lockedUntil: 'desc' },
      take: 10,
    }),
    prisma.user.findMany({
      where: unconfirmedWhere,
      select: { ...WHO, createdAt: true },
      orderBy: { createdAt: 'desc' },
      take: 10,
    }),
    prisma.user.findMany({
      where: pendingInviteWhere,
      select: { ...WHO, createdAt: true },
      orderBy: { createdAt: 'asc' },
      take: 30,
    }),
    prisma.user.findMany({
      where: { lastLoginAt: { gte: dayAgo } },
      select: { ...WHO, lastLoginAt: true },
      orderBy: { lastLoginAt: 'desc' },
      take: 8,
    }),
  ])

  // ----- users by role -----
  const byRole = ROLES.map((role) => {
    const count = (isActive) =>
      roleRows.find((r) => r.role === role && r.isActive === isActive)?._count._all ?? 0
    const active = count(true)
    const inactive = count(false)
    return { role, label: ROLE_LABELS[role] ?? role, total: active + inactive, active, inactive }
  })
  const total = byRole.reduce((sum, r) => sum + r.total, 0)
  const active = byRole.reduce((sum, r) => sum + r.active, 0)

  // ----- needs attention -----
  // For each pending invitation, look at its newest link to tell "pending" from "expired".
  const tokens = pendingUsers.length
    ? await prisma.userToken.findMany({
        where: { userId: { in: pendingUsers.map((u) => u.id) }, purpose: 'INVITE' },
        orderBy: { createdAt: 'desc' },
        select: { userId: true, createdAt: true, expiresAt: true },
      })
    : []
  const newestInvite = new Map()
  for (const t of tokens) if (!newestInvite.has(t.userId)) newestInvite.set(t.userId, t)

  const items = [
    ...lockedUsers.map((u) => ({
      ...person(u),
      kind: 'locked',
      detail: 'Locked after repeated wrong passwords',
      at: new Date(u.lockedUntil.getTime() - env.lockoutMinutes * 60 * 1000),
    })),
    ...pendingUsers.map((u) => {
      const invite = newestInvite.get(u.id)
      const expired = !invite || invite.expiresAt <= now
      return {
        ...person(u),
        kind: expired ? 'invite_expired' : 'invite_pending',
        detail: !invite
          ? 'No invitation link on record'
          : expired
            ? 'Invitation link has expired'
            : 'Invitation not accepted yet',
        at: invite?.createdAt ?? u.createdAt,
      }
    }),
    ...unconfirmedUsers.map((u) => ({
      ...person(u),
      kind: 'unconfirmed',
      detail: 'Email address is not confirmed',
      at: u.createdAt,
    })),
  ].sort((a, b) => PRIORITY[a.kind] - PRIORITY[b.kind] || b.at - a.at)

  return {
    generatedAt: now,
    tiles: {
      total: { value: total, newThisWeek },
      active: { value: active, percentOfTotal: total ? Math.round((active / total) * 100) : 0 },
      pendingInvitations: { value: pendingCount, oldestAt: pendingUsers[0]?.createdAt ?? null },
      lockedOrInactive: { value: inactiveOrLocked, locked: lockedCount, inactive: total - active },
    },
    byRole,
    needsAttention: {
      count: lockedCount + pendingCount + unconfirmedCount,
      items: items.slice(0, 8),
    },
    recentSignIns: recent.map((u) => ({ ...person(u), at: u.lastLoginAt })),
  }
}

// Sign-ins per day for the last 7, 14 or 30 days, in the business's time zone,
// with days that had none filled in as zero.
export async function getSignIns(days) {
  if (![7, 14, 30].includes(days)) {
    throw new AppError(400, 'days must be 7, 14 or 30', 'VALIDATION_ERROR')
  }

  const tz = env.timezone
  const dayKey = new Intl.DateTimeFormat('en-CA', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  const now = new Date()

  const keys = []
  for (let i = days - 1; i >= 0; i--) {
    const key = dayKey.format(new Date(now.getTime() - i * DAY))
    if (!keys.includes(key)) keys.push(key)
  }

  const since = new Date(now.getTime() - (days + 1) * DAY)
  // "createdAt" is stored in UTC without a zone: mark it as UTC first, then convert.
  const rows = await prisma.$queryRaw`
    SELECT to_char((("createdAt" AT TIME ZONE 'UTC') AT TIME ZONE ${tz})::date, 'YYYY-MM-DD') AS day,
           COUNT(*)::int AS count
    FROM "AuditLog"
    WHERE action = 'LOGIN' AND "createdAt" >= ${since}
    GROUP BY 1`

  const counts = new Map(rows.map((r) => [r.day, Number(r.count)]))
  const points = keys.map((date) => ({ date, count: counts.get(date) ?? 0 }))
  const total = points.reduce((sum, p) => sum + p.count, 0)
  const peak = points.reduce((best, p) => (p.count > best.count ? p : best), points[0])

  return {
    days,
    timezone: tz,
    points,
    total,
    average: Math.round((total / points.length) * 10) / 10,
    peak,
  }
}
