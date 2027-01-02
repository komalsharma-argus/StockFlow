import { NavLink } from 'react-router-dom'
import Icon from '../Icon.jsx'
import { useAuth } from '../../auth/AuthContext.jsx'
import { NAV_ITEMS } from '../../config/navigation.js'

// The 64px icon-only rail. Only pages the user may open are shown.
export default function IconRail() {
  const { canAny } = useAuth()
  const items = NAV_ITEMS.filter((item) => !item.permission || canAny(item.permission))

  return (
    <aside aria-label="Primary navigation" className="hidden w-16 shrink-0 border-r border-base-300 bg-base-100 py-3 md:block">
      <nav className="flex flex-col gap-2">
        {items.map(({ to, label, icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            aria-label={label}
            className={({ isActive }) =>
              `group relative flex h-11 w-full items-center justify-center border-l-2 transition-colors duration-100 ${
                isActive
                  ? 'border-primary bg-primary-soft/50 text-primary'
                  : 'border-transparent text-muted hover:bg-base-200 hover:text-base-content'
              }`
            }
          >
            <Icon name={icon} />
            <span
              role="tooltip"
              className="pointer-events-none absolute left-14 z-50 ml-1 whitespace-nowrap rounded border border-base-300 bg-lowest px-2 py-1 text-xs font-bold opacity-0 transition-opacity duration-150 group-hover:opacity-100"
            >
              {label}
            </span>
          </NavLink>
        ))}
      </nav>
    </aside>
  )
}
