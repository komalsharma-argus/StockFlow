import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext.jsx'
import { useToast } from '../../components/Toast.jsx'
import Alert from '../../components/Alert.jsx'
import FormField from '../../components/FormField.jsx'
import PasswordInput from '../../components/PasswordInput.jsx'
import RoleBadge from '../../components/RoleBadge.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import * as authApi from '../../api/auth.js'
import { API_URL, getErrorCode, getErrorMessage, getFieldErrors } from '../../api/client.js'

const MIN_LENGTH = 10

const GOOGLE_LINK_ERRORS = {
  google_cancelled: 'Connecting Google was cancelled.',
  already_linked: 'A Google account is already connected to your login.',
  google_already_linked: 'That Google account is already connected to another user.',
  google_email_unverified: 'Google reports that this email address is not verified.',
  link_session_mismatch: 'Your session changed while connecting. Please try again.',
  google_failed: 'Connecting Google did not work. Please try again.',
}

// A clearly separate block: a heavy rule on top, the title and a one-line explanation on
// the left, and the form on the right (stacked on phones). No box, no shadow.
function Section({ title, description, children }) {
  return (
    <section className="grid gap-x-10 gap-y-4 border-t-2 border-base-content pt-5 md:grid-cols-[13rem_1fr]">
      <div>
        <h2 className="text-lg font-semibold">{title}</h2>
        {description && <p className="mt-1 text-sm opacity-70">{description}</p>}
      </div>
      <div className="max-w-md space-y-4">{children}</div>
    </section>
  )
}

function ChangePasswordCard({ user, refresh }) {
  const toast = useToast()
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
      await authApi.changePassword({ currentPassword: user.hasPassword ? current : undefined, newPassword: password })
      toast.success(user.hasPassword ? 'Password changed. Other devices were logged out.' : 'Password set.')
      setCurrent('')
      setPassword('')
      setConfirm('')
      await refresh()
    } catch (err) {
      const fields = getFieldErrors(err)
      if (fields.newPassword) setFieldError(fields.newPassword)
      else setError(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Section
      title={user.hasPassword ? 'Change password' : 'Set a password'}
      description={
        user.hasPassword
          ? 'Choose a new password. You will be logged out on your other devices.'
          : 'You log in with Google only. A password gives you a second way in.'
      }
    >
      <Alert type="error">{error}</Alert>
      <form onSubmit={submit} className="space-y-4" noValidate>
        {user.hasPassword && (
          <FormField label="Current password" htmlFor="acc-current">
            <PasswordInput id="acc-current" value={current} onChange={setCurrent} autoComplete="current-password" />
          </FormField>
        )}
        <FormField label="New password" htmlFor="acc-new" hint={`At least ${MIN_LENGTH} characters`} error={fieldError}>
          <PasswordInput id="acc-new" value={password} onChange={setPassword} autoComplete="new-password" invalid={!!fieldError} />
        </FormField>
        <FormField label="Confirm new password" htmlFor="acc-confirm">
          <PasswordInput id="acc-confirm" value={confirm} onChange={setConfirm} autoComplete="new-password" />
        </FormField>
        <button type="submit" className="btn btn-primary" disabled={busy || !password || !confirm || (user.hasPassword && !current)}>
          {user.hasPassword ? 'Change password' : 'Set password'}
        </button>
      </form>
    </Section>
  )
}

function EmailCard({ user }) {
  const [email, setEmail] = useState('')
  const [current, setCurrent] = useState('')
  const [error, setError] = useState('')
  const [fieldError, setFieldError] = useState('')
  const [sentTo, setSentTo] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setFieldError('')
    setBusy(true)
    try {
      await authApi.requestEmailChange(email.trim(), user.hasPassword ? current : undefined)
      setSentTo(email.trim())
      setEmail('')
      setCurrent('')
    } catch (err) {
      const fields = getFieldErrors(err)
      if (fields.email) setFieldError(fields.email)
      else setError(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Section
      title="Email address"
      description="Used to reset your password. A new address takes effect only after you confirm it from your inbox."
    >
      <div className="flex flex-wrap items-baseline gap-2 text-sm">
        {user.email ? (
          <>
            <span className="font-medium">{user.email}</span>
            <span className="opacity-60">({user.emailVerified ? 'confirmed' : 'not confirmed'})</span>
          </>
        ) : (
          <span className="opacity-70">No email address yet. You need one to reset your own password.</span>
        )}
      </div>

      {sentTo ? (
        <Alert type="success">
          If {sentTo} can be used, we sent it a confirmation link. Your email changes only after you open that link (valid 24 hours).
        </Alert>
      ) : null}
      <Alert type="error">{error}</Alert>

      <form onSubmit={submit} className="space-y-4" noValidate>
        <FormField label={user.email ? 'New email address' : 'Email address'} htmlFor="acc-email" error={fieldError}>
          <input
            id="acc-email"
            type="email"
            className={`input w-full ${fieldError ? 'input-error' : ''}`}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
        </FormField>
        {user.hasPassword && (
          <FormField label="Current password" htmlFor="acc-email-pw" hint="We ask again to protect your account.">
            <PasswordInput id="acc-email-pw" value={current} onChange={setCurrent} autoComplete="current-password" />
          </FormField>
        )}
        <button type="submit" className="btn btn-primary" disabled={busy || !email || (user.hasPassword && !current)}>
          Send confirmation link
        </button>
      </form>
    </Section>
  )
}

function GoogleCard({ user, refresh }) {
  const toast = useToast()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const disconnect = async () => {
    setBusy(true)
    setError('')
    try {
      await authApi.unlinkGoogle()
      setConfirmOpen(false)
      toast.success('Google account disconnected.')
      await refresh()
    } catch (err) {
      setConfirmOpen(false)
      setError(
        getErrorCode(err) === 'NO_OTHER_LOGIN'
          ? 'Set a password first (above), otherwise you would have no way to log in.'
          : getErrorMessage(err),
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <Section title="Google sign-in" description="Log in with your Google account instead of a password.">
      <Alert type="error">{error}</Alert>
      {user.googleLinked ? (
        <>
          <p className="text-sm">
            Connected{user.googleEmail ? <> as <span className="font-medium">{user.googleEmail}</span></> : null}. You can use
            "Continue with Google" on the login page.
          </p>
          <div>
            <button type="button" className="btn btn-outline btn-error" onClick={() => setConfirmOpen(true)}>
              Disconnect Google
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="text-sm opacity-70">Connect your Google account to log in with one click.</p>
          <div>
            {/* A normal link: the browser goes to Google and comes back here. */}
            <a href={`${API_URL}/auth/google/link`} className="btn btn-outline">
              Connect Google
            </a>
          </div>
        </>
      )}
      <ConfirmDialog
        open={confirmOpen}
        title="Disconnect Google?"
        message="You will need your username and password to log in. You can connect Google again later."
        confirmLabel="Disconnect"
        danger
        busy={busy}
        onConfirm={disconnect}
        onCancel={() => setConfirmOpen(false)}
      />
    </Section>
  )
}

export default function Account() {
  const { user, refresh } = useAuth()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const [googleAvailable, setGoogleAvailable] = useState(false)
  const handled = useRef(false)

  useEffect(() => {
    authApi
      .providers()
      .then(({ data }) => setGoogleAvailable(!!data.google))
      .catch(() => setGoogleAvailable(false))
  }, [])

  // The backend returns here after "Connect Google" with ?google=linked or ?google_error=...
  useEffect(() => {
    if (handled.current) return
    const linked = params.get('google')
    const failed = params.get('google_error')
    if (!linked && !failed) return
    handled.current = true

    if (linked === 'linked') {
      toast.success('Google account connected.')
      refresh()
    }
    if (failed) toast.error(GOOGLE_LINK_ERRORS[failed] ?? 'Connecting Google did not work.')
    setParams({}, { replace: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="max-w-3xl space-y-12">
      <h1 className="text-2xl font-semibold">Account</h1>

      <Section title="Profile">
        <dl className="grid grid-cols-[6rem_1fr] gap-y-2 text-sm">
          <dt className="opacity-60">Name</dt>
          <dd>{user.name}</dd>
          <dt className="opacity-60">Username</dt>
          <dd>{user.username}</dd>
          <dt className="opacity-60">Role</dt>
          <dd>
            <RoleBadge role={user.role} />
          </dd>
        </dl>
      </Section>

      <ChangePasswordCard user={user} refresh={refresh} />
      <EmailCard user={user} />
      {googleAvailable && <GoogleCard user={user} refresh={refresh} />}
    </div>
  )
}
