import { useState } from 'react'
import { Link } from 'react-router-dom'
import AuthLayout from '../../layouts/AuthLayout.jsx'
import Alert from '../../components/Alert.jsx'
import FormField from '../../components/FormField.jsx'
import * as authApi from '../../api/auth.js'
import { getErrorMessage, getFieldErrors } from '../../api/client.js'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [fieldError, setFieldError] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setFieldError('')
    setBusy(true)
    try {
      await authApi.forgotPassword(email.trim())
      setSent(true)
    } catch (err) {
      const fields = getFieldErrors(err)
      if (fields.email) setFieldError(fields.email)
      else setError(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const back = (
    <Link to="/login" className="link link-primary">
      Back to log in
    </Link>
  )

  if (sent) {
    return (
      <AuthLayout title="Check your email" footer={back}>
        <Alert type="success">
          If an account with that email exists, we have sent a link to reset the password. It works once and expires after an hour.
        </Alert>
        <p className="text-sm opacity-70">
          Nothing arrived? Check your spam folder. If your account has no email address on it, ask your Admin to reset your
          password.
        </p>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title="Forgot your password?" subtitle="Enter the email address on your account and we will send you a reset link." footer={back}>
      <Alert type="error">{error}</Alert>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <FormField label="Email address" htmlFor="email" error={fieldError}>
          <input
            id="email"
            type="email"
            className={`input w-full ${fieldError ? 'input-error' : ''}`}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            autoFocus
          />
        </FormField>
        <button type="submit" className="btn btn-primary w-full" disabled={busy || !email}>
          {busy && <span className="loading loading-spinner loading-xs" />}
          Send reset link
        </button>
      </form>
    </AuthLayout>
  )
}
