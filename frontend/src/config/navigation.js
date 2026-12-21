import { LayoutDashboard, Users, UserCog } from 'lucide-react'
import { P } from './permissions.js'

// Only pages that really exist appear here. Each new module adds its own entry.
export const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/users', label: 'Users', icon: Users, permission: P.USERS_MANAGE },
  { to: '/account', label: 'My account', icon: UserCog },
]
