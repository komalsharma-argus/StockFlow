import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import Alert from '../components/Alert.jsx'
import { DASHBOARDS } from '../config/dashboards.js'
import { NAV_ITEMS } from '../config/navigation.js'

// One short page per role: who you are, anything that needs doing on your account,
// and a plain list of the pages that exist for you.
export default function Dashboard() {
  const { user, canAny } = useAuth()
  const config = DASHBOARDS[user.role]

  const pages = NAV_ITEMS.filter((item) => item.to !== '/' && (!item.permission || canAny(item.permission)))
  const needsEmail = !user.emailVerified

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-semibold">{config?.title ?? 'Dashboard'}</h1>
      <p className="mt-1 text-sm opacity-70">
        Signed in as {user.name}. {config?.summary}
      </p>

      <div className="mt-6 space-y-3">
        {needsEmail && (
          <Alert type="warning">
            Your account has no confirmed email address, so you cannot reset your own password.{' '}
            <Link to="/account" className="link">
              Add and confirm one
            </Link>
            .
          </Alert>
        )}
        {config?.readOnly && <Alert>Your access is read-only. You can view and export records but not change them.</Alert>}
      </div>

      <h2 className="mb-1 mt-10 text-sm font-semibold uppercase tracking-widest opacity-60">Pages</h2>
      <ul className="border-t-2 border-base-content">
        {pages.map((page) => (
          <li key={page.to} className="border-b border-base-300 py-3">
            <Link to={page.to} className="link font-medium">
              {page.label}
            </Link>
            <p className="mt-0.5 text-sm opacity-70">{page.description}</p>
          </li>
        ))}
      </ul>
    </div>
  )
}
