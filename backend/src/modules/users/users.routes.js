import { Router } from 'express'
import { requireAuth } from '../../middleware/auth.js'
import { requirePermission } from '../../middleware/rbac.js'
import { validate } from '../../middleware/validate.js'
import { P } from '../../config/permissions.js'
import { createUserSchema, updateUserSchema, temporaryPasswordSchema } from './users.schemas.js'
import * as controller from './users.controller.js'

const router = Router()

// Everything here is Admin only.
router.use(requireAuth(), requirePermission(P.USERS_MANAGE))

router.get('/', controller.list)
router.get('/summary', controller.summary)
router.post('/', validate(createUserSchema), controller.create)
router.get('/:id', controller.get)
router.patch('/:id', validate(updateUserSchema), controller.update)

router.post('/:id/resend-invite', controller.resendInvite)
router.post('/:id/send-reset-link', controller.sendResetLink)
router.post('/:id/unlock', controller.unlock)
router.post('/:id/temporary-password', validate(temporaryPasswordSchema), controller.setTemporaryPassword)
router.post('/:id/revoke-sessions', controller.revokeSessions)

export default router
