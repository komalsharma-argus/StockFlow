import TokenPasswordForm from './TokenPasswordForm.jsx'
import { resetPassword, validateResetToken } from '../../api/auth.js'

export default function ResetPassword() {
  return (
    <TokenPasswordForm
      title="Choose a new password"
      subtitle="You will be logged out everywhere else once it is changed."
      validate={validateResetToken}
      submit={resetPassword}
      successNotice="Your password has been changed. Log in with the new password."
      invalidTitle="This link no longer works"
      invalidMessage="The reset link is invalid, has expired, or was already used. Reset links work once and last one hour."
      invalidAction={{ to: '/forgot-password', label: 'Request a new link' }}
    />
  )
}
