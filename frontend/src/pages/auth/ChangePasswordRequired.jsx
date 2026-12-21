import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import AuthLayout from '../../layouts/AuthLayout.jsx'
import Alert from '../../components/Alert.jsx'
import FormField from '../../components/FormField.jsx'
import PasswordInput from '../../components/PasswordInput.jsx'
import { useAuth } from '../../auth/AuthContext.jsx'
import * as authApi from '../../api/auth.js'
import { getErrorMessage, getFieldErrors } from '../../api/client.js'

const MIN_LENGTH = 10

// Shown right after logging in with a temporary password.
export default function ChangePasswordRequired() {
  const { user, refresh, logout } = useAuth()
  const navigate = useNavigate()

  const [current, setCurrent] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [fieldError, setFieldError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setFieldError('')

    if (password.length < MIN_LENGTH) return setFieldError(`Password must be at least ${MIN_LENGTH} characters`)
    if (password !== confirm) return setFieldError('The two passwords do not match')

    setBusy(true)
    try {
      await authApi.changePassword({ currentPassword: current, newPassword: password })
      await refresh() // mustChangePassword is now false, so the app opens
      navigate('/', { replace: true })
    } catch (err) {
      const fields = getFieldErrors(err)
      if (fields.newPassword) setFieldError(fields.newPassword)
      else setError(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout
      title="Choose a new password"
      subtitle={`Hello ${user.name}. You signed in with a temporary password, so please set your own before continuing.`}
      footer={
        <button type="button" className="link link-primary" onClick={logout}>
          Log out
        </button>
      }
    >
      <Alert type="error">{error}</Alert>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <FormField label="Temporary password" htmlFor="current">
          <PasswordInput id="current" value={current} onChange={setCurrent} autoComplete="current-password" />
        </FormField>
        <FormField label="New password" htmlFor="new" hint={`At least ${MIN_LENGTH} characters`} error={fieldError}>
          <PasswordInput id="new" value={password} onChange={setPassword} autoComplete="new-password" invalid={!!fieldError} />
        </FormField>
        <FormField label="Confirm new password" htmlFor="confirm">
          <PasswordInput id="confirm" value={confirm} onChange={setConfirm} autoComplete="new-password" />
        </FormField>
        <button type="submit" className="btn btn-primary w-full" disabled={busy || !current || !password || !confirm}>
          {busy && <span className="loading loading-spinner loading-xs" />}
          Save and continue
        </button>
      </form>
    </AuthLayout>
  )
}
