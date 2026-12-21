import TokenPasswordForm from './TokenPasswordForm.jsx'
import { acceptInvite, validateInviteToken } from '../../api/auth.js'

// "Sign up" in StockFlow: Admin creates the account and emails an invite link.
export default function SetPassword() {
  return (
    <TokenPasswordForm
      title="Welcome to StockFlow"
      subtitle="Set a password to finish creating your account."
      validate={validateInviteToken}
      submit={acceptInvite}
      successNotice="Your password is set. Log in with your username and password."
      invalidTitle="This invitation no longer works"
      invalidMessage="The invitation link is invalid, has expired, or was already used. Ask your Admin to send you a new invitation."
    />
  )
}
