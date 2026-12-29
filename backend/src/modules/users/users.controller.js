import { AppError } from '../../lib/errors.js'
import * as users from './users.service.js'
import { ROLES } from './users.schemas.js'
import { USER_STATUSES } from './userFilters.js'

const requestMeta = (req) => ({ ip: req.ip, userAgent: req.get('user-agent') })

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function parseId(req) {
  const id = req.params.id
  if (!UUID_PATTERN.test(id)) throw new AppError(400, 'Invalid user id', 'VALIDATION_ERROR')
  return id.toLowerCase()
}

// Wraps a handler so errors reach the error handler.
const handle = (fn) => async (req, res, next) => {
  try {
    await fn(req, res)
  } catch (err) {
    next(err)
  }
}

export const list = handle(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1)
  const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize) || 20))
  const role = ROLES.includes(req.query.role) ? req.query.role : undefined
  const active =
    req.query.active === 'true' ? true : req.query.active === 'false' ? false : undefined

  const status = USER_STATUSES.includes(req.query.status) ? req.query.status : undefined

  res.json(await users.listUsers({ search: req.query.search, role, active, status, page, pageSize }))
})

export const summary = handle(async (req, res) => {
  res.json(await users.getUserSummary())
})

export const get = handle(async (req, res) => {
  res.json({ user: await users.getUser(parseId(req)) })
})

export const create = handle(async (req, res) => {
  const result = await users.createUser(req.body, req.user, requestMeta(req))
  res.status(201).json(result)
})

export const update = handle(async (req, res) => {
  res.json({ user: await users.updateUser(parseId(req), req.body, req.user) })
})

export const resendInvite = handle(async (req, res) => {
  await users.resendInvite(parseId(req), req.user, requestMeta(req))
  res.status(204).end()
})

export const sendResetLink = handle(async (req, res) => {
  await users.sendResetLinkToUser(parseId(req), req.user, requestMeta(req))
  res.status(204).end()
})

export const unlock = handle(async (req, res) => {
  await users.unlockUser(parseId(req), req.user)
  res.status(204).end()
})

export const setTemporaryPassword = handle(async (req, res) => {
  await users.setTemporaryPassword(parseId(req), req.body.password, req.user)
  res.status(204).end()
})

export const revokeSessions = handle(async (req, res) => {
  await users.revokeSessions(parseId(req), req.user)
  res.status(204).end()
})