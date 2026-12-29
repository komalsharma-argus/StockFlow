import { env } from '../../config/env.js'
import * as authService from './auth.service.js'
import * as googleService from './google.service.js'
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
export async function me(req, res, next) {
  try {
    const account = await googleService.getAccountInfo(req.user.id)
    res.json({ user: { ...req.user, ...account }, permissions: permissionsFor(req.user.role) })
  } catch (err) {
    next(err)
  }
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

// Always the same answer, whether or not the email belongs to an account.
export function forgotPassword(req, res) {
  authService.requestPasswordReset(req.body, requestMeta(req))
  res.status(202).json({
    message: 'If an account with that email exists, a reset link has been sent.',
  })
}

export async function validateResetToken(req, res, next) {
  try {
    res.json({ valid: await authService.isResetTokenValid(req.body.token) })
  } catch (err) {
    next(err)
  }
}

export async function resetPassword(req, res, next) {
  try {
    await authService.resetPassword(req.body, requestMeta(req))
    res.status(204).end()
  } catch (err) {
    next(err)
  }
}

export async function validateInviteToken(req, res, next) {
  try {
    res.json({ valid: await authService.isInviteTokenValid(req.body.token) })
  } catch (err) {
    next(err)
  }
}

export async function acceptInvite(req, res, next) {
  try {
    await authService.acceptInvite(req.body, requestMeta(req))
    res.status(204).end()
  } catch (err) {
    next(err)
  }
}

export async function requestEmailChange(req, res, next) {
  try {
    await authService.requestEmailChange(
      { userId: req.user.id, email: req.body.email, currentPassword: req.body.currentPassword },
      requestMeta(req),
    )
    res.status(202).json({
      message: 'If the address can be used, a verification link has been sent to it.',
    })
  } catch (err) {
    next(err)
  }
}

export async function verifyEmail(req, res, next) {
  try {
    await authService.verifyEmail(req.body, requestMeta(req))
    res.status(204).end()
  } catch (err) {
    next(err)
  }
}

export async function updateProfile(req, res, next) {
  try {
    const user = await authService.updateProfile(
      { userId: req.user.id, name: req.body.name },
      requestMeta(req),
    )
    res.json({ user })
  } catch (err) {
    next(err)
  }
}