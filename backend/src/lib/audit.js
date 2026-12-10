import { prisma } from './prisma.js'

// Best-effort logging for auth events. For stock and billing changes, write the
// audit row inside the same database transaction as the change instead.
export async function logAudit({ userId = null, action, entity, entityId, oldValue, newValue }) {
  try {
    await prisma.auditLog.create({
      data: { userId, action, entity, entityId: String(entityId), oldValue, newValue },
    })
  } catch (err) {
    console.error('Audit log write failed:', err)
  }
}
