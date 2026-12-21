import { ROLE_BADGE_CLASS, ROLE_LABELS } from '../config/roles.js'

export default function RoleBadge({ role }) {
  return <span className={`badge ${ROLE_BADGE_CLASS[role] ?? 'badge-neutral'}`}>{ROLE_LABELS[role] ?? role}</span>
}
