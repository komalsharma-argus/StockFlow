import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from './AuthContext.jsx'
import { FullPageSpinner } from '../components/Spinner.jsx'
import Forbidden from '../pages/Forbidden.jsx'

// Wrap routes that need a login. Optionally also require a permission
// (a string, or a list where having any one is enough).
export default function ProtectedRoute({ permission }) {
  const { user, loading, canAny } = useAuth()
  const location = useLocation()

  if (loading) return <FullPageSpinner />
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />

  // A temporary password must be replaced before anything else.
  const onForcedPage = location.pathname === '/change-password-required'
  if (user.mustChangePassword && !onForcedPage) {
    return <Navigate to="/change-password-required" replace />
  }
  if (!user.mustChangePassword && onForcedPage) return <Navigate to="/" replace />

  if (permission && !canAny(permission)) return <Forbidden />
  return <Outlet />
}
