// One place that says what each role may do. Routes ask for a permission
// (requirePermission(P.INVOICE_CREATE)), never for a role name.
// Limits (Manager adjustment / PO limits) and "own data only" rules are
// enforced in the services, not here.

export const P = {
  // Inventory
  STOCK_VIEW: 'stock:view',
  STOCK_VIEW_COST: 'stock:view_cost',
  PRODUCT_MANAGE: 'product:manage',
  GRN_CREATE: 'grn:create',
  TRANSFER_MANAGE: 'transfer:manage',
  ADJUSTMENT_RAISE: 'adjustment:raise',
  ADJUSTMENT_APPROVE: 'adjustment:approve',
  COUNT_MANAGE: 'count:manage',
  COUNT_APPROVE: 'count:approve',
  BLEND_MANAGE: 'blend:manage',
  RETURN_REQUEST: 'return:request',
  RETURN_PROCESS: 'return:process',

  // Purchasing
  PO_VIEW: 'po:view',
  PO_CREATE: 'po:create',
  PO_APPROVE: 'po:approve',
  PURCHASE_BILL_VIEW: 'purchase_bill:view',
  PURCHASE_BILL_DRAFT: 'purchase_bill:draft',
  PURCHASE_BILL_CONFIRM: 'purchase_bill:confirm',
  SUPPLIER_PAYMENT_RECORD: 'supplier_payment:record',
  SUPPLIER_MANAGE: 'supplier:manage',
  SUPPLIER_LEDGER_VIEW: 'supplier_ledger:view',

  // Sales
  ORDER_VIEW: 'order:view',
  ORDER_CREATE: 'order:create',
  INVOICE_VIEW: 'invoice:view',
  INVOICE_CREATE: 'invoice:create',
  INVOICE_CANCEL: 'invoice:cancel',
  CREDIT_NOTE_CREATE: 'credit_note:create',
  CREDIT_NOTE_APPROVE: 'credit_note:approve',
  DISCOUNT_BEYOND_TIER: 'discount:beyond_tier',

  // Customers and payments
  CUSTOMER_VIEW: 'customer:view',
  CUSTOMER_CREATE_BASIC: 'customer:create_basic',
  CUSTOMER_MANAGE: 'customer:manage',
  CUSTOMER_CREDIT_SETTINGS: 'customer:credit_settings',
  RECEIPT_RECORD: 'receipt:record',
  RECEIPT_REVERSE: 'receipt:reverse',
  CUSTOMER_LEDGER_VIEW: 'customer_ledger:view',
  FOLLOWUP_LOG: 'followup:log',

  // Reports
  DASHBOARD_VIEW: 'dashboard:view',
  REPORT_SALES: 'report:sales',
  REPORT_PURCHASE: 'report:purchase',
  REPORT_PROFIT: 'report:profit',
  REPORT_VALUATION: 'report:valuation',
  REPORT_SHRINKAGE: 'report:shrinkage',
  REPORT_GST: 'report:gst',
  EWAY_PREPARE: 'eway:prepare',

  // System
  USERS_MANAGE: 'users:manage',
  SETTINGS_MANAGE: 'settings:manage',
  AUDIT_VIEW: 'audit:view',
  AUDIT_VIEW_FINANCE: 'audit:view_finance',
  DATA_EXPORT: 'data:export',
  DATA_BACKUP: 'data:backup',

  // Customer portal (own data only)
  PORTAL_VIEW_OWN: 'portal:view_own',
  PORTAL_ORDER_REQUEST: 'portal:order_request',
}

const ALL = Object.values(P)

const ROLE_PERMISSIONS = {
  ADMIN: ALL,

  MANAGER: [
    P.STOCK_VIEW, P.PRODUCT_MANAGE, P.GRN_CREATE, P.TRANSFER_MANAGE,
    P.ADJUSTMENT_RAISE, P.ADJUSTMENT_APPROVE, // approval limited in service
    P.COUNT_MANAGE, P.BLEND_MANAGE, P.RETURN_REQUEST, P.RETURN_PROCESS,
    P.PO_VIEW, P.PO_CREATE, P.PO_APPROVE, // approval limited in service
    P.PURCHASE_BILL_VIEW, P.PURCHASE_BILL_DRAFT,
    P.SUPPLIER_MANAGE, P.SUPPLIER_LEDGER_VIEW,
    P.ORDER_VIEW, P.ORDER_CREATE, P.INVOICE_VIEW, P.INVOICE_CREATE,
    P.CREDIT_NOTE_APPROVE, P.DISCOUNT_BEYOND_TIER, // capped in service
    P.CUSTOMER_VIEW, P.CUSTOMER_MANAGE, P.CUSTOMER_LEDGER_VIEW,
    P.DASHBOARD_VIEW, P.REPORT_SALES, P.REPORT_PURCHASE, P.REPORT_SHRINKAGE,
    P.EWAY_PREPARE,
  ],

  BILLING_CLERK: [
    P.STOCK_VIEW, // quantity only, no cost
    P.ORDER_VIEW, P.ORDER_CREATE, P.INVOICE_VIEW, P.INVOICE_CREATE,
    P.CREDIT_NOTE_CREATE, P.RETURN_REQUEST,
    P.CUSTOMER_VIEW, P.CUSTOMER_CREATE_BASIC,
    P.RECEIPT_RECORD, // cash at the counter
    P.CUSTOMER_LEDGER_VIEW,
    P.DASHBOARD_VIEW, P.REPORT_SALES, // own sales only (service)
    P.EWAY_PREPARE,
  ],

  // External CA: read-only on finance and GST data.
  ACCOUNTANT: [
    P.STOCK_VIEW, P.STOCK_VIEW_COST,
    P.PO_VIEW, P.PURCHASE_BILL_VIEW, P.SUPPLIER_LEDGER_VIEW,
    P.ORDER_VIEW, P.INVOICE_VIEW,
    P.CUSTOMER_VIEW, P.CUSTOMER_LEDGER_VIEW,
    P.DASHBOARD_VIEW, P.REPORT_SALES, P.REPORT_PURCHASE, P.REPORT_PROFIT,
    P.REPORT_VALUATION, P.REPORT_SHRINKAGE, P.REPORT_GST,
    P.AUDIT_VIEW_FINANCE, P.DATA_EXPORT, P.EWAY_PREPARE,
  ],

  // Takes orders on calls and follows up on overdue payments. No invoicing,
  // no receipts, no cost prices.
  CUSTOMER_SUPPORT: [
    P.STOCK_VIEW,
    P.ORDER_VIEW, P.ORDER_CREATE, P.INVOICE_VIEW,
    P.CUSTOMER_VIEW, P.CUSTOMER_LEDGER_VIEW, P.FOLLOWUP_LOG,
    P.DASHBOARD_VIEW,
  ],

  CUSTOMER: [P.PORTAL_VIEW_OWN, P.PORTAL_ORDER_REQUEST],
}

export const permissionsFor = (role) => ROLE_PERMISSIONS[role] ?? []
export const hasPermission = (role, permission) => permissionsFor(role).includes(permission)
