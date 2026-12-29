import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { validate } from '../../middleware/validate.js'
import { requireAuth } from '../../middleware/auth.js'
import {
  loginSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  validateResetTokenSchema,
  resetPasswordSchema,
  tokenBodySchema,
  acceptInviteSchema,
  requestEmailChangeSchema,
  profileSchema,
} from './auth.schemas.js'
import * as controller from './auth.controller.js'
import * as google from './google.controller.js'

const router = Router()

const limiter = (limit, windowMinutes = 15) =>
  rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: { code: 'RATE_LIMITED', message: 'Too many attempts. Try again later.' } },
  })

// Slows down password guessing from one IP (on top of the per-account lockout).
router.post('/login', limiter(20), validate(loginSchema), controller.login)
router.post('/logout', controller.logout)

// These stay reachable while a temporary password is still active.
router.get('/me', requireAuth({ allowPasswordChange: true }), controller.me)
router.patch('/profile', requireAuth(), validate(profileSchema), controller.updateProfile)
router.post(
  '/change-password',
  requireAuth({ allowPasswordChange: true }),
  validate(changePasswordSchema),
  controller.changePassword,
)

// Forgot / reset password. Public routes, so they are rate limited.
router.post('/forgot-password', limiter(5), validate(forgotPasswordSchema), controller.forgotPassword)
router.post(
  '/reset-password/validate',
  limiter(30),
  validate(validateResetTokenSchema),
  controller.validateResetToken,
)
router.post('/reset-password', limiter(10), validate(resetPasswordSchema), controller.resetPassword)

// Invite links: a new user sets their first password.
router.post('/invite/validate', limiter(30), validate(tokenBodySchema), controller.validateInviteToken)
router.post('/invite/accept', limiter(10), validate(acceptInviteSchema), controller.acceptInvite)

// Add or change your own email (logged in), then confirm it from the inbox (public link).
router.post(
  '/email',
  requireAuth(),
  limiter(10),
  validate(requestEmailChangeSchema),
  controller.requestEmailChange,
)
router.post('/email/verify', limiter(10), validate(tokenBodySchema), controller.verifyEmail)

// Google sign-in. The browser navigates to these (they are not fetch calls).
router.get('/providers', google.providers)
router.get('/google', limiter(20), google.requireGoogleConfigured, google.start)
router.get(
  '/google/link',
  limiter(20),
  google.requireGoogleConfigured,
  requireAuth(),
  google.startLink,
)
router.get('/google/callback', limiter(30), google.requireGoogleConfigured, google.callback)
router.delete('/google', requireAuth(), google.unlink)

export default router