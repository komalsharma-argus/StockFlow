import { useCallback, useEffect, useState } from 'react'
import { useToast } from '../../components/Toast.jsx'
import Alert from '../../components/Alert.jsx'
import RoleBadge from '../../components/RoleBadge.jsx'
import { Spinner } from '../../components/Spinner.jsx'
import { ROLE_LABELS, ROLE_OPTIONS } from '../../config/roles.js'
import * as usersApi from '../../api/users.js'
import { getErrorMessage } from '../../api/client.js'
import UserStatus from './UserStatus.jsx'
import CreateUserModal from './CreateUserModal.jsx'
import UserDetailModal from './UserDetailModal.jsx'

const PAGE_SIZE = 15

const formatDate = (value) => (value ? new Date(value).toLocaleString() : 'Never')

export default function UsersPage() {
  const toast = useToast()

  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [role, setRole] = useState('')
  const [active, setActive] = useState('')
  const [page, setPage] = useState(1)

  const [data, setData] = useState({ items: [], total: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [createOpen, setCreateOpen] = useState(false)
  const [selected, setSelected] = useState(null)

  // Wait until typing pauses before asking the server.
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim())
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [search])

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { data: result } = await usersApi.listUsers({
        search: debouncedSearch || undefined,
        role: role || undefined,
        active: active || undefined,
        page,
        pageSize: PAGE_SIZE,
      })
      setData(result)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [debouncedSearch, role, active, page])

  useEffect(() => {
    load()
  }, [load])

  const totalPages = Math.max(1, Math.ceil(data.total / PAGE_SIZE))

  const handleCreated = (result) => {
    setCreateOpen(false)
    load()
    if (result.user.email && result.inviteSent) {
      toast.success(`User created. An invitation was emailed to ${result.user.email}.`)
    } else if (result.user.email) {
      toast.warning('User created, but the invitation email could not be sent. Open the user and choose "Resend invitation".')
    } else {
      toast.success('User created. Give them the temporary password you set.')
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Users</h1>
          <p className="mt-1 text-sm opacity-70">Staff and customer logins. {data.total} in total.</p>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <button type="button" className="underline" onClick={load} disabled={loading}>
            Refresh
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setCreateOpen(true)}>
            Add user
          </button>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        <input
          type="search"
          className="input input-sm w-64"
          placeholder="Search name, username or email"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="select select-sm w-44"
          value={role}
          onChange={(e) => {
            setRole(e.target.value)
            setPage(1)
          }}
          aria-label="Filter by role"
        >
          <option value="">All roles</option>
          {ROLE_OPTIONS.map((r) => (
            <option key={r} value={r}>
              {ROLE_LABELS[r]}
            </option>
          ))}
        </select>
        <select
          className="select select-sm w-36"
          value={active}
          onChange={(e) => {
            setActive(e.target.value)
            setPage(1)
          }}
          aria-label="Filter by status"
        >
          <option value="">Any status</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
      </div>

      <div className="mt-4">
        <Alert type="error">{error}</Alert>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="ledger">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Status</th>
              <th>Last login</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {data.items.map((u) => (
              <tr key={u.id}>
                <td>
                  <div className="font-medium">{u.name}</div>
                  <div className="font-mono text-xs opacity-60">{u.username}</div>
                </td>
                <td>
                  {u.email ?? <span className="opacity-50">none</span>}
                  {u.email && !u.emailVerified && <span className="opacity-60"> (unconfirmed)</span>}
                </td>
                <td>
                  <RoleBadge role={u.role} />
                </td>
                <td>
                  <UserStatus user={u} />
                </td>
                <td className="whitespace-nowrap">{formatDate(u.lastLoginAt)}</td>
                <td className="text-right">
                  <button type="button" className="link" onClick={() => setSelected(u)}>
                    Manage
                  </button>
                </td>
              </tr>
            ))}
            {!loading && data.items.length === 0 && (
              <tr>
                <td colSpan={6} className="py-8 opacity-60">
                  No users match these filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {loading && (
        <div className="mt-3">
          <Spinner />
        </div>
      )}

      <div className="mt-4 flex items-center gap-4 text-sm">
        <span className="opacity-70">
          Page {page} of {totalPages}
        </span>
        <button type="button" className="underline disabled:no-underline disabled:opacity-40" onClick={() => setPage((p) => p - 1)} disabled={page <= 1 || loading}>
          Previous
        </button>
        <button type="button" className="underline disabled:no-underline disabled:opacity-40" onClick={() => setPage((p) => p + 1)} disabled={page >= totalPages || loading}>
          Next
        </button>
      </div>

      <CreateUserModal open={createOpen} onClose={() => setCreateOpen(false)} onCreated={handleCreated} />
      <UserDetailModal user={selected} onClose={() => setSelected(null)} onChanged={load} />
    </div>
  )
}
