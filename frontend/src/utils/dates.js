const pad = (n) => String(n).padStart(2, '0')

// Today's date as the user's own calendar sees it: "2026-12-19".
// (Not toISOString(), which would use UTC and be wrong for part of the day in India.)
export const localDateString = (date = new Date()) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

const parse = (str) => {
  const [y, m, d] = str.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const addDays = (str, days) => {
  const date = parse(str)
  date.setDate(date.getDate() + days)
  return localDateString(date)
}

// "20 Dec"
export const formatShortDate = (str) =>
  parse(str).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

// "Today, 19 Dec, Saturday", the format the design uses.
export function todayLine(now = new Date()) {
  const day = now.toLocaleDateString('en-GB', { day: 'numeric' })
  const month = now.toLocaleDateString('en-GB', { month: 'short' })
  const weekday = now.toLocaleDateString('en-GB', { weekday: 'long' })
  return `Today, ${day} ${month}, ${weekday}`
}

export const firstName = (name = '') => name.trim().split(/\s+/)[0] || ''

// Short relative times: "Just now", "12m ago", "3h ago", "4d ago", then the date.
export function relativeTime(value, now = new Date()) {
  const date = new Date(value)
  const seconds = Math.max(0, Math.round((now - date) / 1000))
  if (seconds < 60) return 'Just now'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days}d ago`
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

// What to print next to a task's due date, and how to colour it.
//   { text: 'Today', tone: 'today' } | { text: '18 Dec', tone: 'overdue' } | { text: '20 Dec', tone: 'normal' }
export function dueInfo(dueDate, today = localDateString()) {
  if (!dueDate) return null
  if (dueDate === today) return { text: 'Today', tone: 'today' }
  if (dueDate === addDays(today, 1)) return { text: 'Tomorrow', tone: 'normal' }
  return { text: formatShortDate(dueDate), tone: dueDate < today ? 'overdue' : 'normal' }
}
