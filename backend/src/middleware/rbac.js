import { AppError } from '../lib/errors.js'
import { hasPermission } from '../config/permissions.js'

// Use after requireAuth. Passes if the user's role has ANY of the permissions.
//   router.post('/', requireAuth(), requirePermission(P.INVOICE_CREATE), handler)
export const requirePermission = (...permissions) => (req, res, next) => {
  const allowed = permissions.some((p) => hasPermission(req.user.role, p))
  if (!allowed) {
    return next(new AppError(403, 'You do not have permission to do this', 'FORBIDDEN'))
  }
  next()
}
