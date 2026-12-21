import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthLayout from '../../layouts/AuthLayout.jsx'
import Alert from '../../components/Alert.jsx'
import FormField from '../../components/FormField.jsx'
import PasswordInput from '../../components/PasswordInput.jsx'
import { Spinner } from '../../components/Spinner.jsx'
import { useHashToken } from '../../hooks/useHashToken.js'
import { getErrorCode, getErrorMessage, getFieldErrors } from '../../api/client.js'

const MIN_LENGTH = 10

export default function TokenPasswordForm({
  title,
  subtitle,
  validate, // (token) => Promise  -> { data: { valid } }
  submit, // (token, newPassword) => Promise
  successNotice,
  invalidTitle,
  invalidMessage,
  invalidAction, // { to, label }
}) {
  const token = useHashToken()
  const navigate = useNavigate()

  const [status, setStatus] = useState(token ? 'checking' : 'invalid')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [fieldError, setFieldError] = useState('')
  const [busy, setBusy] = useState(false)

  // Check the link before showing the form, so an expired link is explained at once.
  useEffect(() => {
    if (!token) return
    let cancelled = false
    validate(token)
      .then(({ data }) => !cancelled && setStatus(data.valid ? 'ready' : 'invalid'))
      .catch(() => !cancelled && setStatus('invalid'))
    return () => {
      cancelled = true
    }
  }, [token, validate])

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setFieldError('')

    if (password.length < MIN_LENGTH) {
      setFieldError(`Password must be at least ${MIN_LENGTH} characters`)
      return
    }
    if (password !== confirm) {
      setFieldError('The two passwords do not match')
      return
    }

    setBusy(true)
    try {
      await submit(token, password)
      navigate('/login', { replace: true, state: { notice: successNotice } })
    } catch (err) {
      if (getErrorCode(err) === 'INVALID_TOKEN') {
        setStatus('invalid')
      } else {
        const fields = getFieldErrors(err)
        if (fields.newPassword) setFieldError(fields.newPassword)
        else setError(getErrorMessage(err))
      }
    } finally {
      setBusy(false)
    }
  }

  if (status === 'checking') {
    return (
      <AuthLayout title={title}>
        <div className="flex justify-center py-6">
          <Spinner size="lg" />
        </div>
      </AuthLayout>
    )
  }

  if (status === 'invalid') {
    return (
      <AuthLayout title={invalidTitle}>
        <Alert type="error">{invalidMessage}</Alert>
        {invalidAction ? (
          <Link to={invalidAction.to} className="btn btn-primary w-full">
            {invalidAction.label}
          </Link>
        ) : (
          <Link to="/login" className="btn btn-outline w-full">
            Go to log in
          </Link>
        )}
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title={title} subtitle={subtitle}>
      <Alert type="error">{error}</Alert>
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <FormField label="New password" htmlFor="new-password" hint={`At least ${MIN_LENGTH} characters`} error={fieldError}>
          <PasswordInput id="new-password" value={password} onChange={setPassword} autoComplete="new-password" invalid={!!fieldError} />
        </FormField>
        <FormField label="Confirm new password" htmlFor="confirm-password">
          <PasswordInput id="confirm-password" value={confirm} onChange={setConfirm} autoComplete="new-password" />
        </FormField>
        <button type="submit" className="btn btn-primary w-full" disabled={busy || !password || !confirm}>
          {busy && <span className="loading loading-spinner loading-xs" />}
          Save password
        </button>
      </form>
    </AuthLayout>
  )
}
