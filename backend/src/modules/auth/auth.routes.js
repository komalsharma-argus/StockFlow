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
} from './auth.schemas.js'
import * as controller from './auth.controller.js'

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

export default router
