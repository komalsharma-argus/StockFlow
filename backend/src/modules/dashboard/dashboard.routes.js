import { Router } from 'express'
import { requireAuth } from '../../middleware/auth.js'
import { requirePermission } from '../../middleware/rbac.js'
import { P } from '../../config/permissions.js'
import * as controller from './dashboard.controller.js'

const router = Router()

// Numbers about users and sign-ins: Admin only. Other roles' dashboards are built
// from their own account and tasks (/auth/me and /me/tasks).
router.use(requireAuth(), requirePermission(P.USERS_MANAGE))

router.get('/admin', controller.adminSummary)
router.get('/admin/sign-ins', controller.adminSignIns)

export default router
