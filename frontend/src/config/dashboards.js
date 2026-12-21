import {
  Users, Warehouse, ShoppingCart, FileText, Receipt, Wallet, TrendingUp, ShieldCheck,
  Settings, Phone, Search, Package, ArrowLeftRight, ClipboardList, Truck, Undo2,
  Layers, Download, Calculator, Bell, Boxes,
} from 'lucide-react'
import { P } from './permissions.js'

// One dashboard per role. A tile is a module that role will use.
//   status 'live'  -> the page exists (needs a `to` path)
//   status 'soon'  -> backend and page not built yet; shown so people see what is coming
// Tiles are also filtered by permission, so they can never show more than the
// role's permissions allow.
export const DASHBOARDS = {
  ADMIN: {
    title: 'Admin dashboard',
    tagline: 'People, stock, sales, money and compliance in one place.',
    tiles: [
      { title: 'Users & access', description: 'Invite staff and customers, set roles, unlock or deactivate accounts.', icon: Users, permission: P.USERS_MANAGE, status: 'live', to: '/users' },
      { title: 'Inventory', description: 'Stock by godown, batches, expiry and low-stock alerts.', icon: Warehouse, permission: P.STOCK_VIEW, status: 'soon' },
      { title: 'Purchasing', description: 'Purchase orders, supplier bills and payments.', icon: ShoppingCart, permission: P.PO_VIEW, status: 'soon' },
      { title: 'Sales & billing', description: 'Orders, invoices, credit notes and discounts.', icon: FileText, permission: P.INVOICE_VIEW, status: 'soon' },
      { title: 'Payments & ledgers', description: 'Receipts, advances, customer and supplier ledgers, ageing.', icon: Wallet, permission: P.CUSTOMER_LEDGER_VIEW, status: 'soon' },
      { title: 'Profit & reports', description: 'Margins by product and customer, shrinkage, valuation.', icon: TrendingUp, permission: P.REPORT_PROFIT, status: 'soon' },
      { title: 'GST & compliance', description: 'GST summaries, HSN reports and e-way bill data.', icon: ShieldCheck, permission: P.REPORT_GST, status: 'soon' },
      { title: 'Audit log', description: 'Who changed what, and when.', icon: ClipboardList, permission: P.AUDIT_VIEW, status: 'soon' },
      { title: 'Settings', description: 'Approval limits, reason codes, invoice series.', icon: Settings, permission: P.SETTINGS_MANAGE, status: 'soon' },
    ],
  },

  MANAGER: {
    title: 'Manager dashboard',
    tagline: 'Receiving, godowns, counts, blends and purchase orders.',
    tiles: [
      { title: 'Stock & godowns', description: 'Current stock per godown and batch.', icon: Warehouse, permission: P.STOCK_VIEW, status: 'soon' },
      { title: 'Goods receipt', description: 'Record incoming stock with cost and expiry.', icon: Package, permission: P.GRN_CREATE, status: 'soon' },
      { title: 'Godown transfers', description: 'Dispatch, track in-transit stock and receive.', icon: ArrowLeftRight, permission: P.TRANSFER_MANAGE, status: 'soon' },
      { title: 'Adjustments & counts', description: 'Damage, spoilage, miscounts and physical counts.', icon: ClipboardList, permission: P.ADJUSTMENT_RAISE, status: 'soon' },
      { title: 'Blends', description: 'Mix products into stored blends with recipes and wastage.', icon: Layers, permission: P.BLEND_MANAGE, status: 'soon' },
      { title: 'Purchase orders', description: 'Create orders and approve up to your limit.', icon: ShoppingCart, permission: P.PO_CREATE, status: 'soon' },
      { title: 'Returns', description: 'Process customer returns and send goods back to suppliers.', icon: Undo2, permission: P.RETURN_PROCESS, status: 'soon' },
      { title: 'Customers & suppliers', description: 'Manage contact and account details.', icon: Users, permission: P.CUSTOMER_MANAGE, status: 'soon' },
      { title: 'Alerts', description: 'Low stock, near expiry and late transfers.', icon: Bell, permission: P.DASHBOARD_VIEW, status: 'soon' },
    ],
  },

  BILLING_CLERK: {
    title: 'Billing dashboard',
    tagline: 'Create invoices fast and record counter payments.',
    tiles: [
      { title: 'New invoice', description: 'Tier prices, slab discounts and GST applied automatically.', icon: FileText, permission: P.INVOICE_CREATE, status: 'soon' },
      { title: 'Sales orders', description: 'Confirm phone and portal orders into invoices.', icon: ShoppingCart, permission: P.ORDER_VIEW, status: 'soon' },
      { title: 'Customers', description: 'Look up customers and add basic details.', icon: Users, permission: P.CUSTOMER_VIEW, status: 'soon' },
      { title: 'Counter receipts', description: 'Record cash received at the counter.', icon: Receipt, permission: P.RECEIPT_RECORD, status: 'soon' },
      { title: 'Credit notes & returns', description: 'Correct invoices and request customer returns.', icon: Undo2, permission: P.CREDIT_NOTE_CREATE, status: 'soon' },
      { title: 'Stock availability', description: 'Quantities across godowns (no cost prices).', icon: Boxes, permission: P.STOCK_VIEW, status: 'soon' },
      { title: 'E-way bill data', description: 'Fields prepared for the portal upload.', icon: Truck, permission: P.EWAY_PREPARE, status: 'soon' },
    ],
  },

  ACCOUNTANT: {
    title: 'Accountant dashboard',
    tagline: 'Read-only access to finance and GST data.',
    readOnly: true,
    tiles: [
      { title: 'Sales & purchase registers', description: 'Every invoice and purchase bill.', icon: FileText, permission: P.REPORT_SALES, status: 'soon' },
      { title: 'GST reports', description: 'GSTR-1 and GSTR-3B style summaries, HSN summary.', icon: ShieldCheck, permission: P.REPORT_GST, status: 'soon' },
      { title: 'Profit & margins', description: 'By product, customer and category.', icon: TrendingUp, permission: P.REPORT_PROFIT, status: 'soon' },
      { title: 'Stock valuation', description: 'Value of stock at batch cost.', icon: Calculator, permission: P.REPORT_VALUATION, status: 'soon' },
      { title: 'Ledgers & ageing', description: 'Customer and supplier balances.', icon: Wallet, permission: P.CUSTOMER_LEDGER_VIEW, status: 'soon' },
      { title: 'Finance audit trail', description: 'Finance-related changes only.', icon: ClipboardList, permission: P.AUDIT_VIEW_FINANCE, status: 'soon' },
      { title: 'Data export', description: 'Excel and CSV exports for filing.', icon: Download, permission: P.DATA_EXPORT, status: 'soon' },
    ],
  },

  CUSTOMER_SUPPORT: {
    title: 'Customer support dashboard',
    tagline: 'Take orders on calls and follow up on overdue payments.',
    tiles: [
      { title: 'Take an order', description: 'Enter a phone order as a sales order for billing to confirm.', icon: Phone, permission: P.ORDER_CREATE, status: 'soon' },
      { title: 'Customer lookup', description: 'Contact details, tier, credit limit and outstanding.', icon: Search, permission: P.CUSTOMER_VIEW, status: 'soon' },
      { title: 'Overdue follow-ups', description: 'Customers past their credit days, with call notes and promised dates.', icon: Bell, permission: P.FOLLOWUP_LOG, status: 'soon' },
      { title: 'Stock availability', description: 'Check quantity while on the phone.', icon: Boxes, permission: P.STOCK_VIEW, status: 'soon' },
      { title: 'Orders & invoices', description: 'Look up past orders and invoices.', icon: FileText, permission: P.INVOICE_VIEW, status: 'soon' },
    ],
  },

  CUSTOMER: {
    title: 'Customer portal',
    tagline: 'Your invoices, balance and orders.',
    tiles: [
      { title: 'My invoices', description: 'View and download your invoices.', icon: FileText, permission: P.PORTAL_VIEW_OWN, status: 'soon' },
      { title: 'My ledger', description: 'Your statement and outstanding balance.', icon: Wallet, permission: P.PORTAL_VIEW_OWN, status: 'soon' },
      { title: 'Place an order request', description: 'Send an order for our team to confirm.', icon: ShoppingCart, permission: P.PORTAL_ORDER_REQUEST, status: 'soon' },
    ],
  },
}
