import { useEffect } from 'react'
import { NavLink } from 'react-router-dom'
import Icon from '../Icon.jsx'
import { useAuth } from '../../auth/AuthContext.jsx'
import { NAV_ITEMS } from '../../config/navigation.js'

// On phones the rail becomes a slide-in list with the icon and the name.
export default function MobileNav({ open, onClose }) {
  const { canAny } = useAuth()
  const items = NAV_ITEMS.filter((item) => !item.permission || canAny(item.permission))

  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-40 md:hidden">
      <button type="button" aria-label="Close menu" className="absolute inset-0 bg-base-content/30" onClick={onClose} />
      <nav className="sf-slide-in-left absolute inset-y-0 left-0 w-60 border-r border-base-300 bg-base-100 pt-16" aria-label="Primary navigation">
        {items.map(({ to, label, icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onClose}
            className={({ isActive }) =>
              `flex h-11 items-center gap-3 border-l-2 px-4 ${
                isActive ? 'border-primary bg-primary-soft/50 text-primary' : 'border-transparent text-muted hover:bg-base-200'
              }`
            }
          >
            <Icon name={icon} />
            <span className="font-bold">{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
