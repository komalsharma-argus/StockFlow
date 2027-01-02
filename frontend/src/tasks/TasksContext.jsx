import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import * as tasksApi from '../api/tasks.js'
import { sortTasks } from './sortTasks.js'
import { getErrorMessage } from '../api/client.js'

const TasksContext = createContext(null)

// One shared copy of the user's tasks: the header dot, the notes panel and the
// dashboards all read from here, so they never disagree.
export function TasksProvider({ children }) {
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const latest = useRef(tasks)
  latest.current = tasks

  const reload = useCallback(async () => {
    try {
      const { data } = await tasksApi.listTasks()
      setTasks(sortTasks(data.tasks))
      setError('')
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    reload()
  }, [reload])

  const add = useCallback(async ({ title, dueDate = null }) => {
    const { data } = await tasksApi.createTask({ title, dueDate })
    setTasks((list) => sortTasks([data.task, ...list]))
    return data.task
  }, [])

  // Changes the screen at once, then confirms with the server; puts it back if that fails.
  const update = useCallback(async (id, changes) => {
    const previous = latest.current
    setTasks((list) =>
      sortTasks(
        list.map((t) =>
          t.id === id
            ? { ...t, ...changes, ...(changes.done !== undefined ? { doneAt: changes.done ? new Date().toISOString() : null } : {}) }
            : t,
        ),
      ),
    )
    try {
      const { data } = await tasksApi.updateTask(id, changes)
      setTasks((list) => sortTasks(list.map((t) => (t.id === id ? data.task : t))))
    } catch (err) {
      setTasks(previous)
      throw err
    }
  }, [])

  const remove = useCallback(async (id) => {
    const previous = latest.current
    setTasks((list) => list.filter((t) => t.id !== id))
    try {
      await tasksApi.deleteTask(id)
    } catch (err) {
      setTasks(previous)
      throw err
    }
  }, [])

  const value = useMemo(() => {
    const open = tasks.filter((t) => !t.done)
    const nextDue =
      open
        .filter((t) => t.dueDate)
        .sort((a, b) => (a.dueDate < b.dueDate ? -1 : a.dueDate > b.dueDate ? 1 : b.important - a.important))[0] ?? null
    return { tasks, openCount: open.length, nextDue, loading, error, add, update, remove, reload }
  }, [tasks, loading, error, add, update, remove, reload])

  return <TasksContext.Provider value={value}>{children}</TasksContext.Provider>
}

export function useTasks() {
  const ctx = useContext(TasksContext)
  if (!ctx) throw new Error('useTasks must be used inside <TasksProvider>')
  return ctx
}
