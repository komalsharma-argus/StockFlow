// Same order the server uses: open first, starred first, soonest due first, newest first.
export function sortTasks(list) {
  const byDue = (a, b) => {
    if (!a.dueDate && !b.dueDate) return 0
    if (!a.dueDate) return 1
    if (!b.dueDate) return -1
    return a.dueDate < b.dueDate ? -1 : a.dueDate > b.dueDate ? 1 : 0
  }
  return [...list].sort(
    (a, b) =>
      a.done - b.done ||
      b.important - a.important ||
      byDue(a, b) ||
      (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0),
  )
}
