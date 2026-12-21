import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import * as authApi from '../api/auth.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [permissions, setPermissions] = useState([])
  const [loading, setLoading] = useState(true)

  const apply = (data) => {
    setUser(data?.user ?? null)
    setPermissions(data?.permissions ?? [])
  }

  // Asks the server who is logged in (the session cookie decides).
  const refresh = useCallback(async () => {
    try {
      const { data } = await authApi.me()
      apply(data)
    } catch {
      apply(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  // Any API call that comes back 401 means the session ended.
  useEffect(() => {
    const onExpired = () => apply(null)
    window.addEventListener('auth:session-expired', onExpired)
    return () => window.removeEventListener('auth:session-expired', onExpired)
  }, [])

  const login = useCallback(
    async (username, password) => {
      await authApi.login(username, password)
      await refresh()
    },
    [refresh],
  )

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } finally {
      apply(null)
    }
  }, [])

  const value = useMemo(
    () => ({
      user,
      permissions,
      loading,
      login,
      logout,
      refresh,
      can: (permission) => permissions.includes(permission),
      // true if the user has at least one of the given permissions
      canAny: (list) => [].concat(list).some((p) => permissions.includes(p)),
    }),
    [user, permissions, loading, login, logout, refresh],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
