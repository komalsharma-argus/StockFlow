import { P } from './permissions.js'

// One entry per page that exists. A new module adds its own line here.
// icon: a Material Symbols name. description: used by the old dashboard list.
export const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: 'dashboard', end: true },
  {
    to: '/users',
    label: 'Users',
    icon: 'group',
    permission: P.USERS_MANAGE,
    description: 'Create logins, send invitations, unlock accounts, change roles and deactivate users.',
  },
  {
    to: '/account',
    label: 'Account',
    icon: 'manage_accounts',
    description: 'Change your password, email address and Google login.',
  },
]
