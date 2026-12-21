import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Boxes, LogOut, Menu, UserCog } from 'lucide-react'
import { useAuth } from '../auth/AuthContext.jsx'
import { NAV_ITEMS } from '../config/navigation.js'
import RoleBadge from '../components/RoleBadge.jsx'
import ThemeToggle from '../components/ThemeToggle.jsx'

// Shell for every logged-in page: sidebar on large screens, slide-in menu on phones.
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

      <div className="drawer-content flex min-h-screen flex-col bg-base-200">
        <header className="navbar sticky top-0 z-20 bg-base-100 shadow-sm">
          <div className="flex-none lg:hidden">
            <label htmlFor="app-drawer" className="btn btn-square btn-ghost" aria-label="Open menu">
              <Menu size={20} />
            </label>
          </div>
          <div className="flex-1 px-2 font-semibold lg:hidden">StockFlow</div>
          <div className="hidden flex-1 lg:block" />

          <div className="flex flex-none items-center gap-1">
            <ThemeToggle />
            <div className="dropdown dropdown-end">
              <div tabIndex={0} role="button" className="btn btn-ghost gap-2">
                <span className="hidden text-sm sm:inline">{user.name}</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-content">
                  {user.name.charAt(0).toUpperCase()}
                </span>
              </div>
              <ul
                tabIndex={0}
                className="menu dropdown-content z-30 mt-2 w-60 rounded-box bg-base-100 p-2 shadow"
              >
                <li className="menu-title">
                  <span className="block normal-case">{user.username}</span>
                </li>
                <li className="px-3 pb-2">
                  <RoleBadge role={user.role} />
                </li>
                <li>
                  <NavLink to="/account">
                    <UserCog size={16} /> My account
                  </NavLink>
                </li>
                <li>
                  <button type="button" onClick={handleLogout}>
                    <LogOut size={16} /> Log out
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>

      <div className="drawer-side z-30">
        <label htmlFor="app-drawer" aria-label="Close menu" className="drawer-overlay" />
        <aside className="flex min-h-full w-64 flex-col bg-base-100 p-4">
          <div className="mb-4 flex items-center gap-2 px-2 text-xl font-bold">
            <Boxes className="text-primary" size={26} />
            StockFlow
          </div>
          <ul className="menu w-full gap-1 p-0">
            {items.map(({ to, label, icon: Icon, end }) => (
              <li key={to}>
                <NavLink to={to} end={end} onClick={closeDrawer} className={({ isActive }) => (isActive ? 'menu-active' : '')}>
                  <Icon size={18} />
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
          <div className="mt-auto px-2 pt-6">
            <RoleBadge role={user.role} />
          </div>
        </aside>
      </div>
    </div>
  )
}
