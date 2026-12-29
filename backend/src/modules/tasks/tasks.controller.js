import { parseUuid } from '../../lib/ids.js'
import * as tasks from './tasks.service.js'

// Wraps a handler so errors reach the error handler.
const handle = (fn) => async (req, res, next) => {
  try {
    await fn(req, res)
  } catch (err) {
    next(err)
  }
}

export const list = handle(async (req, res) => {
  const filter = ['open', 'done'].includes(req.query.filter) ? req.query.filter : 'all'
  res.json(await tasks.listTasks(req.user.id, filter))
})

export const create = handle(async (req, res) => {
  res.status(201).json({ task: await tasks.createTask(req.user.id, req.body) })
})

export const update = handle(async (req, res) => {
  const id = parseUuid(req.params.id, 'task id')
  res.json({ task: await tasks.updateTask(req.user.id, id, req.body) })
})

export const remove = handle(async (req, res) => {
  await tasks.deleteTask(req.user.id, parseUuid(req.params.id, 'task id'))
  res.status(204).end()
})

export const getNote = handle(async (req, res) => {
  res.json(await tasks.getNote(req.user.id))
})

export const saveNote = handle(async (req, res) => {
  res.json(await tasks.saveNote(req.user.id, req.body.content))
})
