import { api } from './client.js'

export const listTasks = (filter) => api.get('/me/tasks', { params: filter ? { filter } : undefined })
export const createTask = (body) => api.post('/me/tasks', body)
export const updateTask = (id, body) => api.patch(`/me/tasks/${id}`, body)
export const deleteTask = (id) => api.delete(`/me/tasks/${id}`)

export const getNote = () => api.get('/me/notes')
export const saveNote = (content) => api.put('/me/notes', { content })
