import { useCallback, useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Plus, RefreshCw, Search } from 'lucide-react'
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
    <div className="mx-auto max-w-6xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Users</h1>
          <p className="text-sm opacity-70">Staff and customer logins. {data.total} in total.</p>
        </div>
        <div className="flex gap-2">
          <button type="button" className="btn btn-ghost btn-square" onClick={load} aria-label="Refresh" disabled={loading}>
            <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
          </button>
          <button type="button" className="btn btn-primary" onClick={() => setCreateOpen(true)}>
            <Plus size={18} /> Add user
          </button>
        </div>
      </div>

      <div className="card bg-base-100 shadow-sm">
        <div className="card-body gap-4 p-4">
          <div className="grid gap-3 sm:grid-cols-[1fr_12rem_10rem]">
            <label className="input w-full">
              <Search size={16} className="opacity-60" />
              <input type="search" placeholder="Search name, username or email" value={search} onChange={(e) => setSearch(e.target.value)} />
            </label>
            <select className="select w-full" value={role} onChange={(e) => { setRole(e.target.value); setPage(1) }} aria-label="Filter by role">
              <option value="">All roles</option>
              {ROLE_OPTIONS.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </select>
            <select className="select w-full" value={active} onChange={(e) => { setActive(e.target.value); setPage(1) }} aria-label="Filter by status">
              <option value="">Any status</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </div>

          <Alert type="error">{error}</Alert>

          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Last login</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {loading && data.items.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center">
                      <Spinner />
                    </td>
                  </tr>
                ) : data.items.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center opacity-60">
                      No users match these filters.
                    </td>
                  </tr>
                ) : (
                  data.items.map((u) => (
                    <tr key={u.id} className="hover">
                      <td>
                        <div className="font-medium">{u.name}</div>
                        <div className="text-xs opacity-60">{u.username}</div>
                      </td>
                      <td>
                        {u.email ? (
                          <div className="flex items-center gap-2">
                            <span className="text-sm">{u.email}</span>
                            {!u.emailVerified && <span className="badge badge-warning badge-soft badge-xs">Unconfirmed</span>}
                          </div>
                        ) : (
                          <span className="text-sm opacity-50">None</span>
                        )}
                      </td>
                      <td>
                        <RoleBadge role={u.role} />
                      </td>
                      <td>
                        <UserStatus user={u} />
                      </td>
                      <td className="whitespace-nowrap text-sm opacity-70">{formatDate(u.lastLoginAt)}</td>
                      <td className="text-right">
                        <button type="button" className="btn btn-sm btn-outline" onClick={() => setSelected(u)}>
                          Manage
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between text-sm">
            <span className="opacity-70">
              Page {page} of {totalPages}
            </span>
            <div className="join">
              <button type="button" className="btn btn-sm join-item" onClick={() => setPage((p) => p - 1)} disabled={page <= 1 || loading} aria-label="Previous page">
                <ChevronLeft size={16} />
              </button>
              <button type="button" className="btn btn-sm join-item" onClick={() => setPage((p) => p + 1)} disabled={page >= totalPages || loading} aria-label="Next page">
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>

      <CreateUserModal open={createOpen} onClose={() => setCreateOpen(false)} onCreated={handleCreated} />
      <UserDetailModal user={selected} onClose={() => setSelected(null)} onChanged={load} />
    </div>
  )
}
