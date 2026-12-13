export const APP_CONSTANTS = {
  appName: 'EggLedger',
  appTagline: 'Wholesale Egg Trading & Billing POS',
  version: '2.0.0-react',

  // Currency defaults
  currencySymbol: 'Rs. ',
  currencyCode: 'PKR',

  // Standard wholesale egg conversion factors (1 crate = 12 trays = 360 eggs, 1 tray = 30 eggs, 6 trays = 180 eggs)
  defaultEggsPerTray: 30,
  defaultTraysPerCrate: 12, // 1 crate (12 trays) = 360 eggs
  halfCrateTrays: 6,        // 6 trays = 180 eggs (half crate)
  largeCrateTrays: 12,     // 12 trays = 360 eggs

  // Storage keys
  keyAuthToken: 'eggledger_auth_token',
  keyUser: 'eggledger_current_user',
  keyActiveBusiness: 'eggledger_active_business',
  keyActiveDeviceId: 'eggledger_device_id',
  keyActiveSessions: 'eggledger_active_sessions',
  keyDataPrefix: 'eggledger_db_v4',

  // Supabase Table Names
  tables: {
    businesses: 'businesses',
    users: 'users',
    customers: 'customers',
    suppliers: 'suppliers',
    invoices: 'invoices',
    invoiceItems: 'invoice_items',
    payments: 'payments',
    stockTransactions: 'stock_transactions',
    expenses: 'expenses',
    settings: 'settings',
  },
};

export const UNIT_TYPES = {
  PIECE: 'piece',
  TRAY: 'tray',
  CRATE: 'crate',
};

export const PAYMENT_MODES = ['Cash', 'UPI / Online', 'Bank Transfer (RTGS/NEFT)', 'Cheque'];

export const EXPENSE_CATEGORIES = [
  'Transport / Diesel',
  'Packaging Trays',
  'Labor / Loading',
  'Mandi Toll & Tax',
  'Warehouse Electricity',
  'Vehicle Maintenance',
  'Tea & Refreshments',
  'Miscellaneous',
];
