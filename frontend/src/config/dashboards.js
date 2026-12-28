// What each role is responsible for. Pages are listed from config/navigation.js,
// so a page appears on the dashboard as soon as it exists.
export const DASHBOARDS = {
  ADMIN: {
    title: 'Admin',
    summary: 'Manages users and access, approves adjustments, and sees all records and settings.',
  },
  MANAGER: {
    title: 'Manager',
    summary: 'Receives stock, runs transfers, counts and blends, and approves adjustments and purchase orders within set limits.',
  },
  BILLING_CLERK: {
    title: 'Billing Clerk',
    summary: 'Creates orders and invoices and records cash received at the counter.',
  },
  ACCOUNTANT: {
    title: 'Accountant',
    summary: 'Read-only access to finance and GST records.',
    readOnly: true,
  },
  CUSTOMER_SUPPORT: {
    title: 'Customer Support',
    summary: 'Takes orders on calls and follows up on overdue payments.',
  },
  CUSTOMER: {
    title: 'Customer',
    summary: 'Views your own invoices and balance, and sends order requests.',
  },
}
