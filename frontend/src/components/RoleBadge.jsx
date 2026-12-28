import { ROLE_LABELS } from '../config/roles.js'

// A role is just a label, so it is printed as one.
export default function RoleBadge({ role }) {
  return <span className="text-xs font-semibold uppercase tracking-wider opacity-70">{ROLE_LABELS[role] ?? role}</span>
}
