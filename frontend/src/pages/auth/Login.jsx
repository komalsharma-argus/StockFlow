import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import AuthLayout from '../../layouts/AuthLayout.jsx'
import Alert from '../../components/Alert.jsx'
import FormField from '../../components/FormField.jsx'
import PasswordInput from '../../components/PasswordInput.jsx'
import { useAuth } from '../../auth/AuthContext.jsx'
import * as authApi from '../../api/auth.js'
import { API_URL, getErrorMessage } from '../../api/client.js'

// The backend sends the browser back here with ?error=<code> when Google sign-in fails.
const GOOGLE_ERRORS = {
  no_account: 'No StockFlow account matches that Google account. Ask your Admin to add your Gmail address to your user.',
  account_disabled: 'This account has been deactivated. Please contact your Admin.',
  account_conflict: 'This account is already linked to a different Google account.',
  google_email_unverified: 'Google reports that this email address is not verified.',
  google_cancelled: 'Google sign-in was cancelled.',
  google_failed: 'Google sign-in did not work. Please try again.',
}

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [params] = useSearchParams()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [googleEnabled, setGoogleEnabled] = useState(false)

  const urlError = GOOGLE_ERRORS[params.get('error')] ?? ''
  const notice = location.state?.notice ?? ''
  const from = location.state?.from?.pathname ?? '/'

  useEffect(() => {
    authApi
      .providers()
      .then(({ data }) => setGoogleEnabled(!!data.google))
      .catch(() => setGoogleEnabled(false))
  }, [])

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await login(username.trim(), password)
      navigate(from, { replace: true })
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout title="Log in" subtitle="Use your username and password, or your Google account.">
      <Alert type="success">{notice}</Alert>
      <Alert type="error">{urlError || error}</Alert>

      <form onSubmit={submit} className="space-y-4" noValidate>
        <FormField label="Username" htmlFor="username">
          <input
            id="username"
            className="input w-full"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            autoCapitalize="none"
            autoFocus
          />
        </FormField>

        <FormField label="Password" htmlFor="password">
          <PasswordInput id="password" value={password} onChange={setPassword} autoComplete="current-password" />
        </FormField>

        <div className="text-right text-sm">
          <Link to="/forgot-password" className="link link-primary">
            Forgot password?
          </Link>
        </div>

        <button type="submit" className="btn btn-primary w-full" disabled={busy || !username || !password}>
          {busy && <span className="loading loading-spinner loading-xs" />}
          Log in
        </button>
      </form>

      {googleEnabled && (
        <>
          <div className="divider my-0 text-xs">OR</div>
          <a href={`${API_URL}/auth/google`} className="btn btn-outline w-full">
            Continue with Google
          </a>
        </>
      )}
    </AuthLayout>
  )
}
