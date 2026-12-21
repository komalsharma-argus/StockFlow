import { useState } from 'react'
import Modal from '../../components/Modal.jsx'
import Alert from '../../components/Alert.jsx'
import FormField from '../../components/FormField.jsx'
import PasswordInput from '../../components/PasswordInput.jsx'
import { ROLE_LABELS, ROLE_OPTIONS } from '../../config/roles.js'
import * as usersApi from '../../api/users.js'
import { getErrorMessage, getFieldErrors } from '../../api/client.js'

export default function CreateUserModal({ open, onClose, onCreated }) {
  return (
    <Modal open={open} onClose={onClose} title="Add a user" wide>
      <CreateUserForm onClose={onClose} onCreated={onCreated} />
    </Modal>
  )
}

function CreateUserForm({ onClose, onCreated }) {
  const [form, setForm] = useState({
    name: '',
    username: '',
    role: 'MANAGER',
    email: '',
    customerId: '',
    method: 'invite', // customers only: 'invite' (email) or 'password' (temporary password)
    temporaryPassword: '',
  })
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }))
  const isCustomer = form.role === 'CUSTOMER'
  // Staff always get an emailed invitation; customers can use a temporary password instead.
  const method = isCustomer ? form.method : 'invite'

  const submit = async (e) => {
    e.preventDefault()
    setErrors({})
    setError('')

    const body = {
      name: form.name.trim(),
      username: form.username.trim().toLowerCase(),
      role: form.role,
      ...(isCustomer ? { customerId: form.customerId.trim() } : {}),
      ...(method === 'invite' ? { email: form.email.trim().toLowerCase() } : { temporaryPassword: form.temporaryPassword }),
    }

    setBusy(true)
    try {
      const { data } = await usersApi.createUser(body)
      onCreated(data)
    } catch (err) {
      const fields = getFieldErrors(err)
      if (Object.keys(fields).length > 0) setErrors(fields)
      else setError(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <Alert type="error">{error}</Alert>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Full name" htmlFor="cu-name" error={errors.name}>
          <input id="cu-name" className="input w-full" value={form.name} onChange={(e) => set('name')(e.target.value)} autoFocus />
        </FormField>
        <FormField
          label="Username"
          htmlFor="cu-username"
          error={errors.username}
          hint="Used to log in. Lowercase letters, numbers, dots, dashes, underscores."
        >
          <input id="cu-username" className="input w-full" value={form.username} onChange={(e) => set('username')(e.target.value)} autoCapitalize="none" />
        </FormField>
      </div>

      <FormField label="Role" htmlFor="cu-role" error={errors.role}>
        <select id="cu-role" className="select w-full" value={form.role} onChange={(e) => set('role')(e.target.value)}>
          {ROLE_OPTIONS.map((r) => (
            <option key={r} value={r}>
              {ROLE_LABELS[r]}
            </option>
          ))}
        </select>
      </FormField>

      {isCustomer && (
        <>
          <FormField
            label="Customer record id"
            htmlFor="cu-customer"
            error={errors.customerId}
            hint="Paste the id of the customer this login belongs to. A customer picker will arrive with the Customers module."
          >
            <input id="cu-customer" className="input w-full font-mono text-sm" value={form.customerId} onChange={(e) => set('customerId')(e.target.value)} />
          </FormField>

          <div className="space-y-2">
            <p className="text-sm font-medium">How should they get access?</p>
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input type="radio" className="radio radio-sm" checked={form.method === 'invite'} onChange={() => set('method')('invite')} />
              Email an invitation (they set their own password)
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input type="radio" className="radio radio-sm" checked={form.method === 'password'} onChange={() => set('method')('password')} />
              No email: I will give them a temporary password
            </label>
          </div>
        </>
      )}

      {method === 'invite' ? (
        <FormField
          label="Email address"
          htmlFor="cu-email"
          error={errors.email}
          hint="An invitation with their username and a set-password link is sent here. It can also be their Google sign-in address."
        >
          <input id="cu-email" type="email" className="input w-full" value={form.email} onChange={(e) => set('email')(e.target.value)} autoComplete="off" />
        </FormField>
      ) : (
        <FormField label="Temporary password" htmlFor="cu-temp" error={errors.temporaryPassword} hint="At least 10 characters. They must change it at first login.">
          <PasswordInput id="cu-temp" value={form.temporaryPassword} onChange={set('temporaryPassword')} autoComplete="new-password" />
        </FormField>
      )}

      <div className="flex justify-end gap-2 pt-2">
        <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy && <span className="loading loading-spinner loading-xs" />}
          Create user
        </button>
      </div>
    </form>
  )
}
