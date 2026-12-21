import { useEffect, useRef, useState } from 'react'
import Modal from '../../components/Modal.jsx'
import Alert from '../../components/Alert.jsx'
import FormField from '../../components/FormField.jsx'
import PasswordInput from '../../components/PasswordInput.jsx'
import RoleBadge from '../../components/RoleBadge.jsx'
import { useAuth } from '../../auth/AuthContext.jsx'
import { ROLE_LABELS, ROLE_OPTIONS } from '../../config/roles.js'
import * as usersApi from '../../api/users.js'
import { getErrorMessage } from '../../api/client.js'
import UserStatus from './UserStatus.jsx'

export default function UserDetailModal({ user, onClose, onChanged }) {
  return (
    <Modal open={!!user} onClose={onClose} title={user ? user.name : ''} wide>
      {user && <Detail key={user.id} initial={user} onChanged={onChanged} />}
    </Modal>
  )
}

// A button that asks "sure?" with a second click instead of opening another dialog.
function ConfirmButton({ label, confirmLabel = 'Click again to confirm', onConfirm, disabled, busy }) {
  const [armed, setArmed] = useState(false)
  const timer = useRef(null)

  useEffect(() => () => clearTimeout(timer.current), [])

  const click = () => {
    if (!armed) {
      setArmed(true)
      timer.current = setTimeout(() => setArmed(false), 4000)
      return
    }
    clearTimeout(timer.current)
    setArmed(false)
    onConfirm()
  }

  return (
    <button type="button" className={`btn btn-sm ${armed ? 'btn-error' : 'btn-outline'}`} onClick={click} disabled={disabled || busy}>
      {busy && <span className="loading loading-spinner loading-xs" />}
      {armed ? confirmLabel : label}
    </button>
  )
}

const toForm = (u) => ({
  name: u.name,
  email: u.email ?? '',
  role: u.role,
  isActive: u.isActive,
  customerId: u.customerId ?? '',
})

function Detail({ initial, onChanged }) {
  const { user: me } = useAuth()
  const [u, setU] = useState(initial)
  const [form, setForm] = useState(toForm(initial))
  const [notice, setNotice] = useState(null) // { type, text }
  const [busy, setBusy] = useState('')
  const [tempOpen, setTempOpen] = useState(false)
  const [tempPassword, setTempPassword] = useState('')

  const isSelf = me.id === u.id
  const locked = u.lockedUntil && new Date(u.lockedUntil) > new Date()

  const reload = async () => {
    const { data } = await usersApi.getUser(u.id)
    setU(data.user)
    setForm(toForm(data.user))
  }

  // Runs one action, shows the result inside this dialog, and refreshes the list behind it.
  const run = async (key, action, successText) => {
    setBusy(key)
    setNotice(null)
    try {
      await action()
      setNotice({ type: 'success', text: successText })
      await reload()
      onChanged()
    } catch (err) {
      setNotice({ type: 'error', text: getErrorMessage(err) })
    } finally {
      setBusy('')
    }
  }

  const changes = {}
  if (form.name.trim() && form.name.trim() !== u.name) changes.name = form.name.trim()
  if (form.email.trim() && form.email.trim().toLowerCase() !== (u.email ?? '')) changes.email = form.email.trim().toLowerCase()
  if (form.role !== u.role) changes.role = form.role
  if (form.isActive !== u.isActive) changes.isActive = form.isActive
  if (form.role === 'CUSTOMER' && form.customerId.trim() && form.customerId.trim() !== (u.customerId ?? '')) {
    changes.customerId = form.customerId.trim()
  }
  const hasChanges = Object.keys(changes).length > 0

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <RoleBadge role={u.role} />
        <UserStatus user={u} />
        {u.googleLinked && <span className="badge badge-outline badge-sm">Google linked</span>}
        <span className="text-xs opacity-60">@{u.username}</span>
      </div>

      <Alert type={notice?.type ?? 'info'}>{notice?.text}</Alert>

      <section className="space-y-4">
        <h4 className="text-sm font-semibold uppercase tracking-wide opacity-60">Details</h4>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Full name" htmlFor="ud-name">
            <input id="ud-name" className="input w-full" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </FormField>
          <FormField label="Email" htmlFor="ud-email" hint="Entered by you, so it counts as confirmed.">
            <input id="ud-email" type="email" className="input w-full" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </FormField>
          <FormField label="Role" htmlFor="ud-role" hint={isSelf ? 'You cannot change your own role.' : undefined}>
            <select id="ud-role" className="select w-full" value={form.role} disabled={isSelf} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              {ROLE_OPTIONS.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </select>
          </FormField>
          {form.role === 'CUSTOMER' && (
            <FormField label="Customer record id" htmlFor="ud-customer">
              <input id="ud-customer" className="input w-full font-mono text-sm" value={form.customerId} onChange={(e) => setForm({ ...form, customerId: e.target.value })} />
            </FormField>
          )}
        </div>

        <label className="flex cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            className="toggle toggle-success"
            checked={form.isActive}
            disabled={isSelf}
            onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
          />
          <span className="text-sm">
            Account is active
            {isSelf && <span className="ml-2 text-xs opacity-60">(you cannot deactivate yourself)</span>}
          </span>
        </label>

        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-ghost" onClick={() => setForm(toForm(u))} disabled={!hasChanges || busy === 'save'}>
            Reset
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={!hasChanges || !!busy}
            onClick={() => run('save', () => usersApi.updateUser(u.id, changes), 'Changes saved.')}
          >
            {busy === 'save' && <span className="loading loading-spinner loading-xs" />}
            Save changes
          </button>
        </div>
      </section>

      <section className="space-y-3 border-t border-base-300 pt-4">
        <h4 className="text-sm font-semibold uppercase tracking-wide opacity-60">Account actions</h4>

        <div className="flex flex-wrap gap-2">
          {!u.hasPassword && u.email && u.isActive && (
            <button
              type="button"
              className="btn btn-sm btn-outline"
              disabled={!!busy}
              onClick={() => run('invite', () => usersApi.resendInvite(u.id), `Invitation sent to ${u.email}.`)}
            >
              {busy === 'invite' && <span className="loading loading-spinner loading-xs" />}
              Resend invitation
            </button>
          )}

          {u.email && u.emailVerified && u.isActive && (
            <button
              type="button"
              className="btn btn-sm btn-outline"
              disabled={!!busy}
              onClick={() => run('reset', () => usersApi.sendResetLink(u.id), `Password reset link sent to ${u.email}.`)}
            >
              {busy === 'reset' && <span className="loading loading-spinner loading-xs" />}
              Send password reset link
            </button>
          )}

          {locked && (
            <button
              type="button"
              className="btn btn-sm btn-outline"
              disabled={!!busy}
              onClick={() => run('unlock', () => usersApi.unlockUser(u.id), 'Account unlocked.')}
            >
              {busy === 'unlock' && <span className="loading loading-spinner loading-xs" />}
              Unlock account
            </button>
          )}

          {!isSelf && (
            <button type="button" className="btn btn-sm btn-outline" disabled={!!busy} onClick={() => setTempOpen((v) => !v)}>
              Set temporary password
            </button>
          )}

          <ConfirmButton
            label="Log out everywhere"
            busy={busy === 'sessions'}
            disabled={!!busy}
            onConfirm={() => run('sessions', () => usersApi.revokeSessions(u.id), 'All sessions ended.')}
          />
        </div>

        {tempOpen && !isSelf && (
          <div className="space-y-3 rounded-box bg-base-200 p-4">
            <p className="text-sm">
              Use this for people without an email address. They will be logged out everywhere and must change the password at their next
              login.
            </p>
            <FormField label="Temporary password" htmlFor="ud-temp" hint="At least 10 characters">
              <PasswordInput id="ud-temp" value={tempPassword} onChange={setTempPassword} autoComplete="new-password" />
            </FormField>
            <div className="flex justify-end">
              <button
                type="button"
                className="btn btn-sm btn-primary"
                disabled={tempPassword.length < 10 || !!busy}
                onClick={async () => {
                  await run('temp', () => usersApi.setTemporaryPassword(u.id, tempPassword), 'Temporary password set.')
                  setTempPassword('')
                  setTempOpen(false)
                }}
              >
                {busy === 'temp' && <span className="loading loading-spinner loading-xs" />}
                Save temporary password
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
