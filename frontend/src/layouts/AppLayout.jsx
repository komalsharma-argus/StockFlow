import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { NAV_ITEMS } from '../config/navigation.js'
import { ROLE_LABELS } from '../config/roles.js'
import ThemeToggle from '../components/ThemeToggle.jsx'

// Fixed text sidebar on wide screens, slide-in on phones. No icons, no avatar, no dropdown.
export default function AppLayout() {
  const { user, logout, canAny } = useAuth()
  const navigate = useNavigate()

  const items = NAV_ITEMS.filter((item) => !item.permission || canAny(item.permission))

  const closeDrawer = () => {
    const toggle = document.getElementById('app-drawer')
    if (toggle) toggle.checked = false
  }

  const handleLogout = async () => {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="drawer lg:drawer-open">
      <input id="app-drawer" type="checkbox" className="drawer-toggle" />

      <div className="drawer-content min-h-screen">
        <header className="flex items-center justify-between border-b border-base-300 px-4 py-3 lg:hidden">
          <span className="wordmark text-lg font-bold">StockFlow</span>
          <label htmlFor="app-drawer" className="cursor-pointer text-sm underline">
            Menu
          </label>
        </header>
        <main className="mx-auto max-w-5xl px-5 py-8 sm:px-8">
          <Outlet />
        </main>
      </div>

      <div className="drawer-side z-30">
        <label htmlFor="app-drawer" aria-label="Close menu" className="drawer-overlay" />
        <aside className="flex min-h-full w-60 flex-col border-r border-base-300 bg-base-200 px-5 py-6">
          <p className="wordmark border-b-2 border-base-content pb-2 text-lg font-bold">StockFlow</p>

          <nav className="mt-6 flex flex-col text-sm">
            {items.map(({ to, label, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={closeDrawer}
                className={({ isActive }) =>
                  `border-l-2 py-1.5 pl-3 ${isActive ? 'border-base-content font-semibold' : 'border-transparent opacity-75 hover:opacity-100'}`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="mt-auto space-y-1 border-t border-base-300 pt-4 text-sm">
            <p className="font-medium">{user.name}</p>
            <p className="text-xs uppercase tracking-wider opacity-60">{ROLE_LABELS[user.role] ?? user.role}</p>
            <p className="flex gap-4 pt-2">
              <button type="button" className="underline" onClick={handleLogout}>
                Log out
              </button>
              <ThemeToggle />
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}
