import { z } from 'zod'

// A calendar date without a time, such as 2026-12-20. Sent by the browser in the
// user's own date, so "today" never depends on the server's clock or time zone.
const dateOnly = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use the format YYYY-MM-DD')
  .refine((value) => {
    const date = new Date(`${value}T00:00:00Z`)
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  }, 'That date does not exist')

const title = z.string().trim().min(1, 'Write something for the task').max(200, 'Keep it under 200 characters')

export const createTaskSchema = z.object({
  title,
  dueDate: dateOnly.nullable().optional(),
  important: z.boolean().optional(),
})

export const updateTaskSchema = z
  .object({
    title: title.optional(),
    done: z.boolean().optional(),
    important: z.boolean().optional(),
    dueDate: dateOnly.nullable().optional(),
  })
  .refine((d) => Object.keys(d).length > 0, 'Provide at least one field to change')

export const noteSchema = z.object({
  content: z.string().max(10000, 'Notes can be up to 10,000 characters'),
})
