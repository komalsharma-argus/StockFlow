// Plain-text summary of an account's state.
export default function UserStatus({ user }) {
  const locked = user.lockedUntil && new Date(user.lockedUntil) > new Date()
  const invitePending = user.isActive && !user.hasPassword && !user.googleLinked && !!user.email

  const parts = [user.isActive ? 'Active' : 'Inactive']
  if (locked) parts.push('locked')
  if (invitePending) parts.push('invitation pending')
  if (user.mustChangePassword) parts.push('temporary password')

  return <span>{parts.join(', ')}</span>
}
