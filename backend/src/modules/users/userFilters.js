// Shared by the users list, its summary strip and the admin dashboard, so every
// screen counts "invitation pending" and "locked" the same way.

// Active, emailed an invitation, and has not set a password or linked Google yet.
export const pendingInviteWhere = {
  isActive: true,
  passwordHash: null,
  email: { not: null },
  identities: { none: {} },
}

export const lockedWhere = (now = new Date()) => ({ lockedUntil: { gt: now } })

export const USER_STATUSES = ['active', 'inactive', 'pending', 'locked']

export function statusWhere(status, now = new Date()) {
  switch (status) {
    case 'active':
      return { isActive: true }
    case 'inactive':
      return { isActive: false }
    case 'pending':
      return pendingInviteWhere
    case 'locked':
      return lockedWhere(now)
    default:
      return null
  }
}
