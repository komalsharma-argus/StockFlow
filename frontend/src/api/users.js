import { api } from './client.js'

export const listUsers = (params) => api.get('/users', { params })
export const getUser = (id) => api.get(`/users/${id}`)
export const createUser = (body) => api.post('/users', body)
export const updateUser = (id, body) => api.patch(`/users/${id}`, body)
export const resendInvite = (id) => api.post(`/users/${id}/resend-invite`)
export const sendResetLink = (id) => api.post(`/users/${id}/send-reset-link`)
export const unlockUser = (id) => api.post(`/users/${id}/unlock`)
export const setTemporaryPassword = (id, password) =>
  api.post(`/users/${id}/temporary-password`, { password })
export const revokeSessions = (id) => api.post(`/users/${id}/revoke-sessions`)

export const getUserSummary = () => api.get('/users/summary')
