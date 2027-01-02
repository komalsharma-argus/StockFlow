import { useEffect, useRef, useState } from 'react'
import Icon from '../Icon.jsx'
import { useTasks } from '../../tasks/TasksContext.jsx'
import * as tasksApi from '../../api/tasks.js'
import { getErrorMessage } from '../../api/client.js'
import { addDays, dueInfo, localDateString } from '../../utils/dates.js'

const DUE_CHOICES = [
  { value: 'none', label: 'No date' },
  { value: 'today', label: 'Today' },
  { value: 'tomorrow', label: 'Tomorrow' },
  { value: 'week', label: 'In a week' },
  { value: 'custom', label: 'Pick a date…' },
]

function dueDateFor(choice, custom) {
  const today = localDateString()
  if (choice === 'today') return today
  if (choice === 'tomorrow') return addDays(today, 1)
  if (choice === 'week') return addDays(today, 7)
  if (choice === 'custom') return custom || null
  return null
}

const TONE = { today: 'font-bold text-secondary', overdue: 'font-bold text-error', normal: 'text-muted' }

function TaskRow({ task, onChange, onRemove }) {
  const due = dueInfo(task.dueDate)
  return (
    <li className="group flex items-start gap-3 border-b border-base-300 px-4 py-2.5">
      <input
        type="checkbox"
        className="checkbox checkbox-sm mt-0.5 shrink-0"
        checked={task.done}
        onChange={(e) => onChange(task.id, { done: e.target.checked })}
        aria-label={`Mark "${task.title}" as ${task.done ? 'not done' : 'done'}`}
      />
      <div className="min-w-0 flex-1">
        <p className={`break-words text-[13px] ${task.done ? 'text-muted line-through' : ''}`}>{task.title}</p>
        <p className="flex items-center gap-3 text-xs">
          {due && <span className={TONE[due.tone]}>{due.text}</span>}
          <button type="button" onClick={() => onRemove(task.id)} className="text-muted underline opacity-0 focus:opacity-100 group-hover:opacity-100">
            Delete
          </button>
        </p>
      </div>
      <button
        type="button"
        onClick={() => onChange(task.id, { important: !task.important })}
        aria-label={task.important ? 'Remove star' : 'Mark as important'}
        aria-pressed={task.important}
        className={`shrink-0 ${task.important ? 'text-secondary' : 'text-muted/60 hover:text-muted'}`}
      >
        <Icon name="star" size={18} />
      </button>
    </li>
  )
}

// Slide-over at the right: a task list on top, a free-text scratchpad below.
export default function NotesPanel({ open, onClose }) {
  const { tasks, openCount, loading, error: loadError, add, update, remove } = useTasks()

  const [title, setTitle] = useState('')
  const [choice, setChoice] = useState('none')
  const [customDate, setCustomDate] = useState('')
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

  const [note, setNote] = useState('')
  const [noteState, setNoteState] = useState('loading') // loading | idle | saving | saved | error
  const noteRef = useRef('')
  const saveTimer = useRef(null)
  const noteLoaded = useRef(false)

  const flush = async () => {
    if (!saveTimer.current) return
    clearTimeout(saveTimer.current)
    saveTimer.current = null
    try {
      await tasksApi.saveNote(noteRef.current)
      setNoteState('saved')
    } catch {
      setNoteState('error')
    }
  }

  // Load the scratchpad the first time the panel opens.
  useEffect(() => {
    if (!open || noteLoaded.current) return
    noteLoaded.current = true
    tasksApi
      .getNote()
      .then(({ data }) => {
        setNote(data.content)
        noteRef.current = data.content
        setNoteState('idle')
      })
      .catch(() => setNoteState('error'))
  }, [open])

  // Escape closes the panel, and anything still unsaved is sent first.
  const close = async () => {
    await flush()
    onClose()
  }
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && close()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const onNoteChange = (value) => {
    setNote(value)
    noteRef.current = value
    setNoteState('saving')
    clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => {
      saveTimer.current = 'sending'
      tasksApi
        .saveNote(noteRef.current)
        .then(() => setNoteState('saved'))
        .catch(() => setNoteState('error'))
        .finally(() => {
          if (saveTimer.current === 'sending') saveTimer.current = null
        })
    }, 800)
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!title.trim()) return
    setFormError('')
    setBusy(true)
    try {
      await add({ title: title.trim(), dueDate: dueDateFor(choice, customDate) })
      setTitle('')
      setChoice('none')
      setCustomDate('')
    } catch (err) {
      setFormError(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const run = (action) => action().catch((err) => setFormError(getErrorMessage(err)))

  if (!open) return null

  const noteStatus = { loading: '', idle: '', saving: 'Saving…', saved: 'Saved', error: 'Not saved' }[noteState]

  return (
    <>
      <button type="button" aria-label="Close notes" className="fixed inset-0 z-40 cursor-default" onClick={close} />
      <aside
        role="dialog"
        aria-label="Notes and tasks"
        className="sf-slide-in fixed inset-y-0 right-0 z-50 flex w-full max-w-[22rem] flex-col border-l border-base-300 bg-base-100"
      >
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-base-300 px-4">
          <p className="flex items-baseline gap-2">
            <span className="font-heading text-[15px] font-bold">Notes and tasks</span>
            <span className="text-xs font-bold text-primary">{openCount} open</span>
          </p>
          <button type="button" onClick={close} aria-label="Close" className="inline-flex h-8 w-8 items-center justify-center rounded text-muted hover:bg-base-200">
            <Icon name="close" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          <form onSubmit={submit} className="space-y-2 border-b border-base-300 p-4">
            <div className="flex gap-2">
              <input
                className="input input-sm min-w-0 flex-1"
                placeholder="Add a task…"
                value={title}
                maxLength={200}
                onChange={(e) => setTitle(e.target.value)}
                aria-label="New task"
              />
              <button type="submit" className="btn btn-primary btn-sm" disabled={busy || !title.trim()}>
                Add
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <label htmlFor="task-due" className="font-bold text-muted">
                Due (optional):
              </label>
              <select id="task-due" className="select select-xs w-auto" value={choice} onChange={(e) => setChoice(e.target.value)}>
                {DUE_CHOICES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
              {choice === 'custom' && (
                <input type="date" className="input input-xs w-auto" value={customDate} onChange={(e) => setCustomDate(e.target.value)} aria-label="Due date" />
              )}
            </div>
            {(formError || loadError) && <p className="text-xs text-error">{formError || loadError}</p>}
          </form>

          {loading ? (
            <p className="px-4 py-3 text-[13px] text-muted">Loading…</p>
          ) : tasks.length === 0 ? (
            <p className="border-b border-base-300 px-4 py-3 text-[13px] text-muted">No tasks yet. Add the first one above.</p>
          ) : (
            <ul>
              {tasks.map((t) => (
                <TaskRow key={t.id} task={t} onChange={(id, changes) => run(() => update(id, changes))} onRemove={(id) => run(() => remove(id))} />
              ))}
            </ul>
          )}

          <div className="p-4">
            <div className="mb-1.5 flex items-baseline justify-between">
              <label htmlFor="scratchpad" className="text-xs font-bold uppercase tracking-wider text-muted">
                Scratchpad notes
              </label>
              <span className={`text-xs font-bold ${noteState === 'error' ? 'text-error' : 'text-primary'}`}>{noteStatus}</span>
            </div>
            <textarea
              id="scratchpad"
              className="textarea h-56 w-full resize-y text-[13px]"
              placeholder="Anything you want to remember…"
              value={note}
              disabled={noteState === 'loading'}
              maxLength={10000}
              onChange={(e) => onNoteChange(e.target.value)}
            />
          </div>
        </div>
      </aside>
    </>
  )
}
