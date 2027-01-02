import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Icon from '../Icon.jsx'
import { useAuth } from '../../auth/AuthContext.jsx'
import { useClickOutside } from '../../hooks/useClickOutside.js'
import { ROLE_LABELS } from '../../config/roles.js'

// Person icon in the header. Opens: name, role, Account, Log out.
export default function ProfileMenu() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const ref = useRef(null)
  const [open, setOpen] = useState(false)

  const close = useCallback(() => setOpen(false), [])
  useClickOutside(ref, close, open)

  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const roleLine =
    user.role === 'CUSTOMER' && user.customerName
      ? `${ROLE_LABELS.CUSTOMER} · ${user.customerName}`
      : (ROLE_LABELS[user.role] ?? user.role)

  const handleLogout = async () => {
    setOpen(false)
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label="Open profile menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-9 w-9 items-center justify-center rounded text-muted transition-colors duration-100 hover:bg-base-200 hover:text-base-content"
      >
        <Icon name="person" />
      </button>

      {open && (
        <div className="absolute right-0 z-40 mt-1 w-56 rounded border border-base-300 bg-lowest py-1">
          <div className="border-b border-base-300 px-3 py-2">
            <p className="truncate text-sm font-bold">{user.name}</p>
            <p className="truncate text-xs font-bold text-muted">{roleLine}</p>
          </div>
          <Link to="/account" onClick={close} className="block px-3 py-2 text-[13px] hover:bg-base-200">
            Account
          </Link>
          <button type="button" onClick={handleLogout} className="block w-full px-3 py-2 text-left text-[13px] hover:bg-base-200">
            Log out
          </button>
        </div>
      )}
    </div>
  )
}
