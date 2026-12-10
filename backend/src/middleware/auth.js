import { env } from '../config/env.js'
import { AppError } from '../lib/errors.js'
import { findValidSession, clearCookieOptions } from '../lib/session.js'
import { toPublicUser } from '../modules/auth/auth.service.js'

// Protects a route. Sets req.user and req.session.
// Users with a temporary password can only reach routes that pass
// { allowPasswordChange: true } (me, logout, change-password).
export function requireAuth({ allowPasswordChange = false } = {}) {
  return async (req, res, next) => {
    try {
      const token = req.cookies?.[env.cookieName]
      if (!token) throw new AppError(401, 'Please log in', 'UNAUTHENTICATED')

      const session = await findValidSession(token)
      if (!session) {
        res.clearCookie(env.cookieName, clearCookieOptions())
        throw new AppError(401, 'Your session has expired. Please log in again', 'UNAUTHENTICATED')
      }

      if (session.user.mustChangePassword && !allowPasswordChange) {
        throw new AppError(403, 'You must change your password first', 'PASSWORD_CHANGE_REQUIRED')
      }

      req.user = toPublicUser(session.user)
      req.session = { id: session.id }
      next()
    } catch (err) {
      next(err)
    }
  }
}
