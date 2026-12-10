import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { validate } from '../../middleware/validate.js'
import { requireAuth } from '../../middleware/auth.js'
import { loginSchema, changePasswordSchema } from './auth.schemas.js'
import * as controller from './auth.controller.js'

const router = Router()

// Slows down password guessing from one IP (on top of the per-account lockout).
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { code: 'RATE_LIMITED', message: 'Too many attempts. Try again later.' } },
})

router.post('/login', loginLimiter, validate(loginSchema), controller.login)
router.post('/logout', controller.logout)

// These stay reachable while a temporary password is still active.
router.get('/me', requireAuth({ allowPasswordChange: true }), controller.me)
router.post(
  '/change-password',
  requireAuth({ allowPasswordChange: true }),
  validate(changePasswordSchema),
  controller.changePassword,
)

export default router
