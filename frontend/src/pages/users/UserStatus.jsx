// Small badges that summarise an account's state at a glance.
export default function UserStatus({ user }) {
  const locked = user.lockedUntil && new Date(user.lockedUntil) > new Date()
  const invitePending = user.isActive && !user.hasPassword && !user.googleLinked && !!user.email

  return (
    <div className="flex flex-wrap gap-1">
      {user.isActive ? (
        <span className="badge badge-success badge-soft badge-sm">Active</span>
      ) : (
        <span className="badge badge-ghost badge-sm">Inactive</span>
      )}
      {locked && <span className="badge badge-warning badge-soft badge-sm">Locked</span>}
      {invitePending && <span className="badge badge-info badge-soft badge-sm">Invite pending</span>}
      {user.mustChangePassword && <span className="badge badge-warning badge-soft badge-sm">Temp password</span>}
    </div>
  )
}
