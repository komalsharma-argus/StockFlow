import axios from 'axios'

export const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:5000').replace(/\/$/, '')

// withCredentials makes the browser send the session cookie to the API.
export const api = axios.create({ baseURL: API_URL, withCredentials: true })

// Calls where a 401 is a normal answer, not "your session ended".
const QUIET_401 = ['/auth/login', '/auth/me', '/auth/logout']

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url ?? ''
    if (error.response?.status === 401 && !QUIET_401.some((p) => url.startsWith(p))) {
      window.dispatchEvent(new Event('auth:session-expired'))
    }
    return Promise.reject(error)
  },
)

export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (!error?.response) return 'Cannot reach the server. Check your connection and try again.'
  return error.response.data?.error?.message ?? fallback
}

export const getErrorCode = (error) => error?.response?.data?.error?.code

// Validation errors come back as { details: [{ path, message }] }.
export function getFieldErrors(error) {
  const details = error?.response?.data?.error?.details
  if (!Array.isArray(details)) return {}
  return Object.fromEntries(details.map((d) => [d.path, d.message]))
}
