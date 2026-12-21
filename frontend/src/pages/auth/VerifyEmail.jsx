import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import AuthLayout from '../../layouts/AuthLayout.jsx'
import Alert from '../../components/Alert.jsx'
import { Spinner } from '../../components/Spinner.jsx'
import { useAuth } from '../../auth/AuthContext.jsx'
import { useHashToken } from '../../hooks/useHashToken.js'
import * as authApi from '../../api/auth.js'

export default function VerifyEmail() {
  const token = useHashToken()
  const { user, refresh } = useAuth()
  const [status, setStatus] = useState(token ? 'working' : 'invalid')
  const started = useRef(false)

  useEffect(() => {
    // The link works only once, and React runs effects twice in development, so guard it.
    if (!token || started.current) return
    started.current = true
    authApi
      .verifyEmail(token)
      .then(() => {
        setStatus('success')
        if (user) refresh()
      })
      .catch(() => setStatus('invalid'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  const next = user ? (
    <Link to="/account" className="btn btn-primary w-full">
      Back to my account
    </Link>
  ) : (
    <Link to="/login" className="btn btn-primary w-full">
      Go to log in
    </Link>
  )

  if (status === 'working') {
    return (
      <AuthLayout title="Confirming your email">
        <div className="flex justify-center py-6">
          <Spinner size="lg" />
        </div>
      </AuthLayout>
    )
  }

  if (status === 'success') {
    return (
      <AuthLayout title="Email confirmed">
        <Alert type="success">Your email address is confirmed. You can now use it to reset your password and to sign in with Google.</Alert>
        {next}
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title="This link no longer works">
      <Alert type="error">The confirmation link is invalid, has expired, or was already used. Request a new one from your account page.</Alert>
      {next}
    </AuthLayout>
  )
}
