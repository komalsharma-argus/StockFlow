import { P } from './permissions.js'

// One entry per page that exists. A new module adds its own line here.
// "description" is shown on the dashboard's list of pages.
export const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', end: true },
  {
    to: '/users',
    label: 'Users',
    permission: P.USERS_MANAGE,
    description: 'Create logins, send invitations, unlock accounts, change roles and deactivate users.',
  },
  {
    to: '/account',
    label: 'Account',
    description: 'Change your password, email address and Google login.',
  },
]
