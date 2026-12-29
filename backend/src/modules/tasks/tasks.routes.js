import { Router } from 'express'
import { requireAuth } from '../../middleware/auth.js'
import { validate } from '../../middleware/validate.js'
import { createTaskSchema, updateTaskSchema, noteSchema } from './tasks.schemas.js'
import * as controller from './tasks.controller.js'

// Mounted at /me. Everything here belongs to the logged-in user, whatever their role,
// so it needs a login but no special permission.
const router = Router()
router.use(requireAuth())

router.get('/tasks', controller.list)
router.post('/tasks', validate(createTaskSchema), controller.create)
router.patch('/tasks/:id', validate(updateTaskSchema), controller.update)
router.delete('/tasks/:id', controller.remove)

router.get('/notes', controller.getNote)
router.put('/notes', validate(noteSchema), controller.saveNote)

export default router
