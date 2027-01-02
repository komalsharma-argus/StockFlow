import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../Icon.jsx'
import { useAuth } from '../../auth/AuthContext.jsx'
import { useClickOutside } from '../../hooks/useClickOutside.js'
import { NAV_ITEMS } from '../../config/navigation.js'
import { ROLE_LABELS } from '../../config/roles.js'
import { P } from '../../config/permissions.js'
import * as usersApi from '../../api/users.js'

// Header search. Pages are matched here in the browser; users (Admin only) are
// looked up through GET /users?search=. Press "/" anywhere to jump into the box.
export default function SearchBox() {
  const navigate = useNavigate()
  const { canAny, can } = useAuth()
  const canSearchUsers = can(P.USERS_MANAGE)

  const wrapRef = useRef(null)
  const inputRef = useRef(null)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [users, setUsers] = useState([])
  const [active, setActive] = useState(0)

  const term = query.trim().toLowerCase()

  const pages = useMemo(
    () =>
      NAV_ITEMS.filter((item) => !item.permission || canAny(item.permission)).filter(
        (item) => !term || item.label.toLowerCase().includes(term),
      ),
    [canAny, term],
  )

  // Wait for typing to pause, then ask the server (Admin only, two letters or more).
  useEffect(() => {
    if (!canSearchUsers || term.length < 2) {
      setUsers([])
      return
    }
    let cancelled = false
    const timer = setTimeout(() => {
      usersApi
        .listUsers({ search: term, pageSize: 5 })
        .then(({ data }) => !cancelled && setUsers(data.items))
        .catch(() => !cancelled && setUsers([]))
    }, 250)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [term, canSearchUsers])

  // One flat list so the arrow keys move through pages and users together.
  const results = useMemo(
    () => [
      ...pages.map((p) => ({ key: `page:${p.to}`, group: 'Pages', label: p.label, hint: '', icon: p.icon, to: p.to })),
      ...users.map((u) => ({
        key: `user:${u.id}`,
        group: 'Users',
        label: u.name,
        hint: `${u.username} · ${ROLE_LABELS[u.role] ?? u.role}`,
        icon: 'person',
        to: `/users?user=${u.id}`,
      })),
    ],
    [pages, users],
  )

  useEffect(() => setActive(0), [results.length, term])

  const close = useCallback(() => setOpen(false), [])
  useClickOutside(wrapRef, close, open)

  // "/" focuses the search box, unless you are already typing somewhere.
  useEffect(() => {
    const onKey = (e) => {
      const el = e.target
      const typing = el instanceof HTMLElement && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName))
      if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey) {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const choose = (result) => {
    setOpen(false)
    setQuery('')
    inputRef.current?.blur()
    navigate(result.to)
  }

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      setOpen(false)
      inputRef.current?.blur()
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setOpen(true)
      setActive((i) => Math.min(i + 1, results.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Enter' && results[active]) {
      e.preventDefault()
      choose(results[active])
    }
  }

  let lastGroup = ''

  return (
    <div ref={wrapRef} className="relative mx-auto w-full min-w-0 max-w-xl flex-1">
      <label className="relative flex w-full items-center">
        <span className="sr-only">{canSearchUsers ? 'Search users and pages' : 'Search pages'}</span>
        <Icon name="search" size={18} className="pointer-events-none absolute left-3 text-muted" />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder={canSearchUsers ? 'Search users and pages' : 'Search pages'}
          autoComplete="off"
          role="combobox"
          aria-expanded={open}
          className="w-full min-w-0 rounded border border-base-300 bg-base-200 py-1.5 pl-9 pr-9 text-[13px] placeholder:text-muted focus:border-primary focus:bg-lowest focus:outline-none"
        />
        <kbd className="pointer-events-none absolute right-2.5 hidden rounded-sm border border-base-300 px-1.5 text-xs font-bold text-muted sm:inline-block">/</kbd>
      </label>

      {open && (
        <div className="absolute left-0 right-0 top-full z-40 mt-1 max-h-96 overflow-y-auto rounded border border-base-300 bg-lowest py-1">
          {results.length === 0 && <p className="px-3 py-2 text-[13px] text-muted">Nothing found.</p>}
          {results.map((r, index) => {
            const heading = r.group !== lastGroup ? r.group : null
            lastGroup = r.group
            return (
              <div key={r.key}>
                {heading && <p className="px-3 pb-1 pt-2 text-xs font-bold uppercase tracking-wider text-muted">{heading}</p>}
                <button
                  type="button"
                  onMouseEnter={() => setActive(index)}
                  onClick={() => choose(r)}
                  className={`flex w-full items-center gap-3 px-3 py-1.5 text-left text-[13px] ${index === active ? 'bg-base-200' : ''}`}
                >
                  <Icon name={r.icon} size={18} className="text-muted" />
                  <span className="font-bold">{r.label}</span>
                  {r.hint && <span className="truncate text-muted">{r.hint}</span>}
                </button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
