import { env } from '../../config/env.js'
import * as authService from './auth.service.js'
import { permissionsFor } from '../../config/permissions.js'
import {
  sessionCookieOptions,
  clearCookieOptions,
  revokeSessionByToken,
} from '../../lib/session.js'

const requestMeta = (req) => ({ ip: req.ip, userAgent: req.get('user-agent') })

export async function login(req, res, next) {
  try {
    const { token, session, user } = await authService.login(req.body, requestMeta(req))
    res.cookie(env.cookieName, token, sessionCookieOptions(session.absoluteExpiresAt))
    res.json({ user, permissions: permissionsFor(user.role) })
  } catch (err) {
    next(err)
  }
}

export async function logout(req, res, next) {
  try {
    const token = req.cookies?.[env.cookieName]
    if (token) await revokeSessionByToken(token)
    res.clearCookie(env.cookieName, clearCookieOptions())
    res.status(204).end()
  } catch (err) {
    next(err)
  }
}

// The React app calls this on page load to find out who is logged in.
export function me(req, res) {
  res.json({ user: req.user, permissions: permissionsFor(req.user.role) })
}

export async function changePassword(req, res, next) {
  try {
    await authService.changePassword({
      userId: req.user.id,
      sessionId: req.session.id,
      currentPassword: req.body.currentPassword,
      newPassword: req.body.newPassword,
    })
    res.status(204).end()
  } catch (err) {
    next(err)
  }
}
