import { api } from './client.js'

export const login = (username, password) => api.post('/auth/login', { username, password })
export const logout = () => api.post('/auth/logout')
export const me = () => api.get('/auth/me')
export const providers = () => api.get('/auth/providers')

export const forgotPassword = (email) => api.post('/auth/forgot-password', { email })
export const validateResetToken = (token) => api.post('/auth/reset-password/validate', { token })
export const resetPassword = (token, newPassword) =>
  api.post('/auth/reset-password', { token, newPassword })

export const validateInviteToken = (token) => api.post('/auth/invite/validate', { token })
export const acceptInvite = (token, newPassword) =>
  api.post('/auth/invite/accept', { token, newPassword })

export const verifyEmail = (token) => api.post('/auth/email/verify', { token })
export const requestEmailChange = (email, currentPassword) =>
  api.post('/auth/email', { email, ...(currentPassword ? { currentPassword } : {}) })

export const changePassword = ({ currentPassword, newPassword }) =>
  api.post('/auth/change-password', {
    ...(currentPassword ? { currentPassword } : {}),
    newPassword,
  })

export const unlinkGoogle = () => api.delete('/auth/google')
