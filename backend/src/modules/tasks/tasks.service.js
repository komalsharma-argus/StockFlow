import { prisma } from '../../lib/prisma.js'
import { AppError } from '../../lib/errors.js'

const MAX_TASKS = 500

const dateString = (date) => (date ? date.toISOString().slice(0, 10) : null)
const toDate = (value) => (value ? new Date(`${value}T00:00:00Z`) : null)

export const toTask = (t) => ({
  id: t.id,
  title: t.title,
  done: t.done,
  important: t.important,
  dueDate: dateString(t.dueDate),
  doneAt: t.doneAt,
  createdAt: t.createdAt,
})

// Open tasks first, starred before plain, soonest due first, undated last.
const ORDER = [
  { done: 'asc' },
  { important: 'desc' },
  { dueDate: { sort: 'asc', nulls: 'last' } },
  { createdAt: 'desc' },
]

// filter: 'all' | 'open' | 'done'. Also returns what the header dot and the
// dashboard tile need: how many are open and which one is due next.
export async function listTasks(userId, filter = 'all') {
  const where = {
    userId,
    ...(filter === 'open' ? { done: false } : filter === 'done' ? { done: true } : {}),
  }

  const [tasks, openCount, next] = await Promise.all([
    prisma.task.findMany({ where, orderBy: ORDER, take: MAX_TASKS }),
    prisma.task.count({ where: { userId, done: false } }),
    prisma.task.findFirst({
      where: { userId, done: false, dueDate: { not: null } },
      orderBy: [{ dueDate: 'asc' }, { important: 'desc' }],
    }),
  ])

  return { tasks: tasks.map(toTask), openCount, nextDue: next ? toTask(next) : null }
}

export async function createTask(userId, input) {
  const existing = await prisma.task.count({ where: { userId } })
  if (existing >= MAX_TASKS) {
    throw new AppError(400, `You have ${MAX_TASKS} tasks. Delete some before adding more.`, 'TASK_LIMIT')
  }

  const task = await prisma.task.create({
    data: {
      userId,
      title: input.title,
      important: input.important ?? false,
      dueDate: toDate(input.dueDate),
    },
  })
  return toTask(task)
}

export async function updateTask(userId, id, changes) {
  // The user id is part of the lookup, so nobody can touch someone else's task.
  const current = await prisma.task.findFirst({ where: { id, userId } })
  if (!current) throw new AppError(404, 'Task not found', 'NOT_FOUND')

  const data = {}
  if (changes.title !== undefined) data.title = changes.title
  if (changes.important !== undefined) data.important = changes.important
  if (changes.dueDate !== undefined) data.dueDate = toDate(changes.dueDate)
  if (changes.done !== undefined && changes.done !== current.done) {
    data.done = changes.done
    data.doneAt = changes.done ? new Date() : null
  }

  const task = await prisma.task.update({ where: { id }, data })
  return toTask(task)
}

export async function deleteTask(userId, id) {
  const result = await prisma.task.deleteMany({ where: { id, userId } })
  if (result.count === 0) throw new AppError(404, 'Task not found', 'NOT_FOUND')
}

export async function getNote(userId) {
  const note = await prisma.userNote.findUnique({ where: { userId } })
  return { content: note?.content ?? '', updatedAt: note?.updatedAt ?? null }
}

export async function saveNote(userId, content) {
  const note = await prisma.userNote.upsert({
    where: { userId },
    create: { userId, content },
    update: { content },
  })
  return { content: note.content, updatedAt: note.updatedAt }
}
