import { APP_CONSTANTS } from '../constants/appConstants.js';
import { supabase, isSupabaseConfigured } from './supabaseClient.js';
import { pushStateToSupabase, pullStateFromSupabase } from './cloudSync.js';
import {
  assertOwner,
  assertCanDelete,
  assertCanUpdateRow,
  stampCreatedBy,
  getSessionUser,
} from './accessControl.js';
import { isOwnerRole } from '../constants/roles.js';

const STORAGE_KEY = APP_CONSTANTS.keyDataPrefix || 'eggledger_db_v2';

// BroadcastChannel for instant multi-window / multi-device synchronization in browser
const syncChannel = typeof window !== 'undefined' && 'BroadcastChannel' in window
  ? new BroadcastChannel('eggledger_realtime_sync')
  : null;

// Clean initial template data matching Wholesale Egg Trading Domain
const SEED_DATA = {
  business: {
    id: 'biz_01',
    name: 'Egg POS Trading Co.',
    tagline: 'Wholesale Mandi Commission Agent & Egg Supplier',
    phone: '',
    address: '',
    city: '',
    gstin: '',
    upiId: '',
    bankDetails: '',
    receiptFooterNote: 'Thank you for your business! Please check egg trays on delivery.',
    eggsPerTray: 30,
    traysPerCrate: 12,
    currencySymbol: 'Rs. ',
    currencyCode: 'PKR',
    openingCashBalance: 0,
    defaultRateType: 'wholesale',
    rates: {
      wholesalePerEgg: 0,
      retailPerEgg: 0,
      farmPurchasePerEgg: 0,
      lastUpdated: new Date().toISOString(),
      varieties: {
        'White Commercial (Standard)': { wholesale: 0, retail: 0, purchase: 0 },
        'White Large Grade A': { wholesale: 0, retail: 0, purchase: 0 },
        'Brown Country Eggs': { wholesale: 0, retail: 0, purchase: 0 },
        'Double Yolk Mandi Premium': { wholesale: 0, retail: 0, purchase: 0 },
        'Desi / Free-Range Organic': { wholesale: 0, retail: 0, purchase: 0 },
        'Kadaknath Black Meat Eggs': { wholesale: 0, retail: 0, purchase: 0 },
      },
    },
  },
  staff: [
    {
      id: 'stf_01',
      name: 'Owner',
      phone: '',
      email: 'owner@eggledger.com',
      role: 'owner',
      pin: '1111',
      canEditPastBills: true,
      canDeleteBills: true,
      isActive: true,
    },
    {
      id: 'stf_02',
      name: 'Cashier',
      phone: '',
      email: 'cashier@eggledger.com',
      role: 'cashier',
      pin: '2222',
      canEditPastBills: false,
      canDeleteBills: false,
      isActive: true,
    },
  ],
  customers: [
    {
      id: 'cust_walkin',
      name: 'Cash Walk-in Counter',
      shopName: 'Walk-in / Retail Counter',
      phone: '',
      address: '',
      city: 'Local Counter',
      openingBalance: 0,
      currentDue: 0,
      creditLimit: 0,
      defaultRateType: 'retail',
      eggTypePreference: 'White Commercial (Standard)',
      lastBilledAt: null,
      totalOrders: 0,
    },
    {
      id: 'cust_ghousia_bakers',
      name: 'Ghousia Bakers',
      shopName: 'Ghousia Bakers',
      phone: '',
      address: 'Main Road',
      city: 'Faisalabad',
      openingBalance: 0,
      currentDue: 0,
      creditLimit: 100000,
      defaultRateType: 'wholesale',
      eggTypePreference: 'White Commercial (Standard)',
      lastBilledAt: null,
      totalOrders: 0,
    },
    {
      id: 'cust_ideal_sweets_nawabanwala',
      name: 'Ideal Sweets',
      shopName: 'Ideal Sweets Nawabanwala',
      phone: '',
      address: 'Nawabanwala',
      city: 'Nawabanwala',
      openingBalance: 0,
      currentDue: 0,
      creditLimit: 100000,
      defaultRateType: 'wholesale',
      eggTypePreference: 'White Commercial (Standard)',
      lastBilledAt: null,
      totalOrders: 0,
    },
    {
      id: 'cust_roha_bakers',
      name: 'Roha Bakers',
      shopName: 'Roha Bakers',
      phone: '',
      address: 'Main Market',
      city: 'Faisalabad',
      openingBalance: 0,
      currentDue: 0,
      creditLimit: 100000,
      defaultRateType: 'wholesale',
      eggTypePreference: 'White Commercial (Standard)',
      lastBilledAt: null,
      totalOrders: 0,
    },
    {
      id: 'cust_new_roha_bakers',
      name: 'New Roha Bakers',
      shopName: 'New Roha Bakers',
      phone: '',
      address: 'Main Market',
      city: 'Faisalabad',
      openingBalance: 0,
      currentDue: 0,
      creditLimit: 100000,
      defaultRateType: 'wholesale',
      eggTypePreference: 'White Commercial (Standard)',
      lastBilledAt: null,
      totalOrders: 0,
    },
    {
      id: 'cust_punjab_bakers_nawalty_pull',
      name: 'Punjab Bakers (Nawalty Pull)',
      shopName: 'Punjab Bakers Nawalty Pull',
      phone: '',
      address: 'Nawalty Pull',
      city: 'Faisalabad',
      openingBalance: 0,
      currentDue: 0,
      creditLimit: 100000,
      defaultRateType: 'wholesale',
      eggTypePreference: 'White Commercial (Standard)',
      lastBilledAt: null,
      totalOrders: 0,
    },
    {
      id: 'cust_punjab_bakers_nawabanwala',
      name: 'Punjab Bakers (Nawabanwala)',
      shopName: 'Punjab Bakers Nawabanwala',
      phone: '',
      address: 'Nawabanwala',
      city: 'Nawabanwala',
      openingBalance: 0,
      currentDue: 0,
      creditLimit: 100000,
      defaultRateType: 'wholesale',
      eggTypePreference: 'White Commercial (Standard)',
      lastBilledAt: null,
      totalOrders: 0,
    },
    {
      id: 'cust_nasir_sweets_dtype_goal',
      name: 'Nasir Sweets',
      shopName: 'Nasir Sweets & Bakers',
      phone: '',
      address: 'D Type Goal',
      city: 'D-Type Colony',
      openingBalance: 0,
      currentDue: 0,
      creditLimit: 100000,
      defaultRateType: 'wholesale',
      eggTypePreference: 'White Commercial (Standard)',
      lastBilledAt: null,
      totalOrders: 0,
    },
    {
      id: 'cust_cake_palace_korian_road',
      name: 'Cake Palace Sweets & Bakers',
      shopName: 'Cake Palace Sweets & Bakers',
      phone: '',
      address: 'Korian Road',
      city: 'Korian Road',
      openingBalance: 0,
      currentDue: 0,
      creditLimit: 100000,
      defaultRateType: 'wholesale',
      eggTypePreference: 'White Commercial (Standard)',
      lastBilledAt: null,
      totalOrders: 0,
    },
    {
      id: 'cust_ideal_bakers_bota_chowk',
      name: 'Ideal Bakers (Bota Chowk)',
      shopName: 'Ideal Bakers',
      phone: '',
      address: 'Bota Chowk',
      city: 'Bota Chowk',
      openingBalance: 0,
      currentDue: 0,
      creditLimit: 100000,
      defaultRateType: 'wholesale',
      eggTypePreference: 'White Commercial (Standard)',
      lastBilledAt: null,
      totalOrders: 0,
    },
    {
      id: 'cust_main_tauseef_salesman',
      name: 'Main Tauseef (Salesman)',
      shopName: 'Distribution Salesman',
      phone: '',
      address: 'Route Supply',
      city: 'Faisalabad',
      openingBalance: 0,
      currentDue: 0,
      creditLimit: 100000,
      defaultRateType: 'wholesale',
      eggTypePreference: 'White Commercial (Standard)',
      lastBilledAt: null,
      totalOrders: 0,
    },
    {
      id: 'cust_hafiz_saifullah_salesman',
      name: 'Hafiz Saifullah (Salesman)',
      shopName: 'Distribution Salesman',
      phone: '',
      address: 'Route Supply',
      city: 'Faisalabad',
      openingBalance: 0,
      currentDue: 0,
      creditLimit: 100000,
      defaultRateType: 'wholesale',
      eggTypePreference: 'White Commercial (Standard)',
      lastBilledAt: null,
      totalOrders: 0,
    },
    {
      id: 'cust_irfan_kiryana_korian_road',
      name: 'Irfan Kiryana Store',
      shopName: 'Irfan Kiryana',
      phone: '',
      address: 'Korian Road',
      city: 'Korian Road',
      openingBalance: 0,
      currentDue: 0,
      creditLimit: 100000,
      defaultRateType: 'wholesale',
      eggTypePreference: 'White Commercial (Standard)',
      lastBilledAt: null,
      totalOrders: 0,
    },
    {
      id: 'cust_shamma_bakers_fouji_chowk',
      name: 'Shamma Bakers (Fouji Chowk)',
      shopName: 'Shamma Bakers',
      phone: '',
      address: 'Fouji Chowk',
      city: 'Fouji Chowk',
      openingBalance: 0,
      currentDue: 0,
      creditLimit: 100000,
      defaultRateType: 'wholesale',
      eggTypePreference: 'White Commercial (Standard)',
      lastBilledAt: null,
      totalOrders: 0,
    },
  ],
  suppliers: [],
  supplierPurchases: [],
  supplierLedger: [],
  cashAdditions: [],
  expenses: [],
  stock: {
    totalEggs: 0,
    brokenEggsToday: 0,
    totalInwardToday: 0,
    totalDispatchedToday: 0,
    lastUpdatedAt: new Date().toISOString(),
  },
  stockHistory: [],
  wastageLogs: [],
  bills: [],
  payments: [],
  customerTransactions: [],
  generalLedger: [],
  activeSessions: [],
};

// Reconcile supplier payables dynamically from ledger to prevent calculation desyncs
const reconcileSuppliers = (data) => {
  if (!data || !data.suppliers) return data;
  const supplierLedger = data.supplierLedger || [];
  const updatedSuppliers = data.suppliers.map((sup) => {
    const entries = supplierLedger.filter((l) => l.supplierId === sup.id);
    if (entries.length > 0) {
      const totalPurchases = entries.reduce((sum, e) => sum + (Number(e.purchaseAmount) || 0), 0);
      const totalPaid = entries.reduce((sum, e) => sum + (Number(e.paymentAmount) || 0), 0);
      return {
        ...sup,
        currentPayable: Math.max(0, totalPurchases - totalPaid),
      };
    }
    return sup;
  });
  return { ...data, suppliers: updatedSuppliers };
};

// Reconcile and calculate running remaining balance for expenses and cash movements
const reconcileExpensesWithBalance = (data) => {
  if (!data) return data;
  const openingBalance = data.business?.openingCashBalance !== undefined ? (Number(data.business.openingCashBalance) || 0) : 0;
  const cashAdditions = data.cashAdditions || [];
  const payments = data.payments || [];
  const bills = data.bills || [];
  const expenses = data.expenses || [];

  // Build timeline of events that impact cash / till balance
  const timeline = [];

  // 1. Initial opening balance if positive and no cash additions recorded
  if (openingBalance > 0 && cashAdditions.length === 0) {
    timeline.push({
      date: new Date().toISOString(),
      type: 'in',
      amount: openingBalance,
      category: 'Initial Balance',
      particulars: 'Opening Counter Cash Balance',
      paymentMode: 'Cash',
    });
  }

  // 2. Direct Cash Additions / Top-ups
  cashAdditions.forEach((ca) => {
    timeline.push({
      id: ca.id,
      date: ca.date || new Date().toISOString(),
      type: 'in',
      amount: Number(ca.amount) || 0,
      category: 'Cash In',
      particulars: ca.source ? `${ca.source}${ca.note ? ` - ${ca.note}` : ''}` : (ca.note || 'Cash Top-up'),
      paymentMode: ca.paymentMode || 'Cash',
      isCashAddition: true,
    });
  });

  // 3. Customer Cash Payments
  payments.forEach((p) => {
    const isCash = !p.paymentMode || p.paymentMode.toLowerCase().includes('cash');
    if (isCash) {
      timeline.push({
        id: p.id,
        date: p.date || new Date().toISOString(),
        type: 'in',
        amount: Number(p.amount) || 0,
        category: 'Customer Payment',
        particulars: `Payment: ${p.customerName || 'Customer'}${p.notes ? ` (${p.notes})` : ''}`,
        paymentMode: p.paymentMode || 'Cash',
        isPayment: true,
      });
    }
  });

  // 4. Paid on Cash Counter Bills
  bills.forEach((b) => {
    const isCash = !b.paymentMode || b.paymentMode.toLowerCase().includes('cash');
    const paid = Number(b.paidAmount) || 0;
    if (isCash && paid > 0) {
      timeline.push({
        id: b.id,
        date: b.createdAt || new Date().toISOString(),
        type: 'in',
        amount: paid,
        category: 'Cash Sale',
        particulars: `Bill #${b.billNumber} (${b.customerName || 'Walk-in'})`,
        paymentMode: b.paymentMode || 'Cash',
        isBill: true,
      });
    }
  });

  // 5. Operational Expenses (Deductions)
  expenses.forEach((e) => {
    timeline.push({
      id: e.id,
      date: e.date || new Date().toISOString(),
      type: 'out',
      amount: Number(e.amount) || 0,
      category: e.category || 'Expense',
      particulars: e.note ? `${e.category}: ${e.note}` : e.category,
      paymentMode: e.paymentMode || 'Cash',
      isExpense: true,
      originalExpense: e,
    });
  });

  // Sort timeline chronologically (oldest to newest)
  timeline.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  let currentBalance = 0;
  const expenseRemainingMap = {};
  const cashbook = [];

  timeline.forEach((item) => {
    if (item.type === 'in') {
      currentBalance += item.amount;
    } else {
      currentBalance -= item.amount;
    }
    item.runningBalance = currentBalance;

    if (item.isExpense) {
      expenseRemainingMap[item.id] = currentBalance;
    }

    cashbook.push({
      id: item.id || `cb_${Date.now()}_${Math.random()}`,
      date: item.date,
      type: item.type,
      category: item.category,
      particulars: item.particulars,
      paymentMode: item.paymentMode,
      inAmount: item.type === 'in' ? item.amount : 0,
      outAmount: item.type === 'out' ? item.amount : 0,
      runningBalance: currentBalance,
      isExpense: Boolean(item.isExpense),
      isCashAddition: Boolean(item.isCashAddition),
    });
  });

  const updatedExpenses = expenses.map((e) => ({
    ...e,
    remainingBalance: expenseRemainingMap[e.id] !== undefined ? expenseRemainingMap[e.id] : currentBalance,
  }));

  const totalInflow = timeline.filter((t) => t.type === 'in').reduce((s, t) => s + t.amount, 0);
  const totalExpenses = expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);

  const todayStr = new Date().toISOString().slice(0, 10);
  const todayExpenses = expenses
    .filter((e) => e.date?.startsWith(todayStr))
    .reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const todayCashIn = timeline
    .filter((t) => t.type === 'in' && t.date?.startsWith(todayStr))
    .reduce((s, t) => s + t.amount, 0);

  const cashSummary = {
    openingBalance,
    totalInflow,
    totalExpenses,
    remainingBalance: currentBalance,
    todayExpenses,
    todayCashIn,
  };

  return {
    ...data,
    expenses: updatedExpenses,
    cashSummary,
    remainingCashBalance: currentBalance,
    cashbookLedger: cashbook.slice().reverse(), // Newest first
  };
};

// Load persisted state or fallback to SEED_DATA
const loadDatabase = () => {
  if (typeof window === 'undefined') return reconcileSuppliers(reconcileExpensesWithBalance(SEED_DATA));
  try {
    // Purge legacy demo key if present in browser
    if (localStorage.getItem('eggledger_db_v2')) {
      localStorage.removeItem('eggledger_db_v2');
    }

    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const hasDemoCustomers = Array.isArray(parsed.customers) && parsed.customers.some((c) => c.id === 'cust_01' || c.name === 'Irfan Sheikh');
      const hasDemoSuppliers = Array.isArray(parsed.suppliers) && parsed.suppliers.some((s) => s.id === 'sup_01' || s.name?.includes('Namakkal'));

      if (!hasDemoCustomers && !hasDemoSuppliers) {
        const business = {
          ...SEED_DATA.business,
          ...parsed.business,
          openingCashBalance: parsed.business?.openingCashBalance ?? SEED_DATA.business.openingCashBalance ?? 0,
          rates: {
            ...SEED_DATA.business.rates,
            ...(parsed.business?.rates || {}),
          },
        };
        // Auto-upgrade legacy default 7 trays per crate to corrected 12 trays (= 360 eggs)
        if (business.traysPerCrate === 7 || !business.traysPerCrate) {
          business.traysPerCrate = 12;
        }

        // Auto-merge standard customers so newly added customers appear immediately
        const existingCustIds = new Set((parsed.customers || []).map((c) => c.id));
        const mergedCustomers = [...(parsed.customers || [])];
        SEED_DATA.customers.forEach((c) => {
          if (!existingCustIds.has(c.id)) {
            mergedCustomers.push(c);
          }
        });

        const merged = { ...SEED_DATA, ...parsed, business, customers: mergedCustomers };
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
        } catch (e) { }
        return reconcileSuppliers(reconcileExpensesWithBalance(merged));
      }
    }
  } catch (err) {
    console.error('Failed reading eggledger database from localStorage', err);
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_DATA));
  } catch (e) { }
  return reconcileSuppliers(reconcileExpensesWithBalance(SEED_DATA));
};

// In-memory working database
let dbState = loadDatabase();

// Save state and broadcast change to other tabs/devices
let cloudPushTimer = null;
const persistDatabase = (state, { skipCloudPush = false } = {}) => {
  const reconciled = reconcileExpensesWithBalance(reconcileSuppliers(state));
  dbState = reconciled;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(reconciled));
    localStorage.setItem(APP_CONSTANTS.keyLastSyncTime, new Date().toISOString());
    if (syncChannel) {
      syncChannel.postMessage({ type: 'DATABASE_UPDATED', timestamp: Date.now() });
    }
  } catch (err) {
    console.error('Failed persisting eggledger database', err);
  }
  if (!skipCloudPush && isSupabaseConfigured()) {
    clearTimeout(cloudPushTimer);
    cloudPushTimer = setTimeout(() => {
      pushStateToSupabase(dbState).catch((err) => {
        console.warn('Cloud push failed', err);
      });
    }, 1200);
  }
};

export const dbService = {
  // Subscribe to changes (supports multi-device broadcast)
  onSyncChange: (callback) => {
    if (!syncChannel) return () => { };
    const handler = (event) => {
      if (event.data?.type === 'DATABASE_UPDATED') {
        dbState = loadDatabase();
        callback(dbState);
      }
    };
    syncChannel.addEventListener('message', handler);
    return () => syncChannel.removeEventListener('message', handler);
  },

  getRawState: () => reconcileExpensesWithBalance(dbState),

  // Business & Settings
  getBusinessProfile: async () => {
    return { ...dbState.business };
  },

  updateBusinessProfile: async (updates) => {
    assertOwner('update business settings');
    const updated = { ...dbState.business, ...updates };
    persistDatabase({ ...dbState, business: updated });
    return updated;
  },

  updateEggRates: async (newRates) => {
    assertOwner('update egg rates');
    const currentRates = dbState.business?.rates || SEED_DATA.business.rates;
    const updatedRates = {
      ...currentRates,
      ...newRates,
      lastUpdated: new Date().toISOString(),
    };
    const updatedBusiness = {
      ...dbState.business,
      rates: updatedRates,
    };
    persistDatabase({ ...dbState, business: updatedBusiness });
    return updatedRates;
  },

  // Staff & Roles
  getStaffMembers: async () => {
    return [...dbState.staff];
  },

  saveStaffMember: async (staffData) => {
    const session = getSessionUser();
    if (session && !isOwnerRole(session.role)) {
      throw new Error('Permission denied: only the business owner can manage staff accounts.');
    }
    const list = [...dbState.staff];
    const index = list.findIndex((s) => s.id === staffData.id);
    if (index >= 0) {
      list[index] = { ...list[index], ...staffData };
    } else {
      list.push({ ...staffData, id: staffData.id || `stf_${Date.now()}` });
    }
    persistDatabase({ ...dbState, staff: list });
    return list;
  },

  // Customers
  getCustomers: async () => {
    return [...dbState.customers];
  },

  getCustomerById: async (id) => {
    return dbState.customers.find((c) => c.id === id) || null;
  },

  saveCustomer: async (customerData) => {
    const list = [...dbState.customers];
    const index = list.findIndex((c) => c.id === customerData.id);
    let updatedCustomer;
    if (index >= 0) {
      assertCanUpdateRow(list[index], 'edit this customer');
      updatedCustomer = { ...list[index], ...customerData };
      list[index] = updatedCustomer;
    } else {
      updatedCustomer = stampCreatedBy({
        ...customerData,
        id: customerData.id || `cust_${Date.now()}`,
        currentDue: Number(customerData.openingBalance) || 0,
        totalOrders: 0,
        lastBilledAt: null,
        createdAt: new Date().toISOString(),
      });
      list.push(updatedCustomer);
    }
    persistDatabase({ ...dbState, customers: list });
    return updatedCustomer;
  },

  deleteCustomer: async (id) => {
    assertCanDelete('delete customers');
    const cust = dbState.customers.find((c) => c.id === id);
    if (cust && (cust.currentDue || 0) > 0) {
      throw new Error(`Cannot delete customer "${cust.name}" who still has an outstanding balance of ${cust.currentDue}. Please settle dues first.`);
    }
    const list = dbState.customers.filter((c) => c.id !== id);
    persistDatabase({ ...dbState, customers: list });
    return true;
  },

  // Customer Transaction History & Ledger
  getCustomerTransactions: async (customerId) => {
    return dbState.customerTransactions.filter((tx) => tx.customerId === customerId);
  },

  // Suppliers
  getSuppliers: async () => {
    return [...dbState.suppliers];
  },

  getSupplierById: async (id) => {
    return dbState.suppliers.find((s) => s.id === id) || null;
  },

  saveSupplier: async (supplierData) => {
    const list = [...dbState.suppliers];
    const index = list.findIndex((s) => s.id === supplierData.id);
    let updatedSupplier;
    if (index >= 0) {
      updatedSupplier = { ...list[index], ...supplierData };
      list[index] = updatedSupplier;
    } else {
      updatedSupplier = {
        ...supplierData,
        id: supplierData.id || `sup_${Date.now()}`,
        currentPayable: Number(supplierData.currentPayable) || 0,
        totalPurchasesCount: 0,
        lastPurchasedAt: null,
      };
      list.push(updatedSupplier);
    }
    persistDatabase({ ...dbState, suppliers: list });
    return updatedSupplier;
  },

  deleteSupplier: async (id) => {
    assertCanDelete('delete suppliers');
    const supplier = dbState.suppliers.find((s) => s.id === id);
    if (!supplier) return true;
    if ((supplier.currentPayable || 0) > 0) {
      throw new Error(
        `Cannot delete farm "${supplier.name}" while ${supplier.currentPayable} is still payable. Settle the farm first.`
      );
    }
    persistDatabase({
      ...dbState,
      suppliers: dbState.suppliers.filter((s) => s.id !== id),
      supplierPurchases: dbState.supplierPurchases.filter((p) => p.supplierId !== id),
      supplierLedger: dbState.supplierLedger.filter((l) => l.supplierId !== id),
    });
    return true;
  },

  getSupplierPurchases: async (supplierId) => {
    if (!supplierId) return [...dbState.supplierPurchases];
    return dbState.supplierPurchases.filter((p) => p.supplierId === supplierId);
  },

  getSupplierLedger: async (supplierId) => {
    if (!supplierId) return [...dbState.supplierLedger];
    return dbState.supplierLedger.filter((l) => l.supplierId === supplierId);
  },

  // Record Supplier Purchase (Stock Inward)
  recordSupplierPurchase: async (purchaseData) => {
    const refNumber = purchaseData.referenceNumber || `PUR-${(purchaseData.supplierName || 'FARM').split(' ')[0]}-${Date.now().toString().slice(-4)}`;
    const newPurchase = {
      ...purchaseData,
      id: purchaseData.id || `pur_${Date.now()}`,
      referenceNumber: refNumber,
      date: purchaseData.date || new Date().toISOString(),
    };

    // 1. Add to purchases list
    const purchases = [newPurchase, ...dbState.supplierPurchases];

    // 2. Update Supplier Payable
    const suppliers = dbState.suppliers.map((sup) => {
      if (sup.id === newPurchase.supplierId) {
        const dueDelta = (Number(newPurchase.totalAmount) || 0) - (Number(newPurchase.paidAmount) || 0);
        return {
          ...sup,
          currentPayable: (sup.currentPayable || 0) + dueDelta,
          totalPurchasesCount: (sup.totalPurchasesCount || 0) + 1,
          lastPurchasedAt: newPurchase.date,
        };
      }
      return sup;
    });

    // 3. Update Stock (Inward)
    const eggsPerTray = dbState.business.eggsPerTray || APP_CONSTANTS.defaultEggsPerTray;
    const traysPerCrate = dbState.business.traysPerCrate || APP_CONSTANTS.defaultTraysPerCrate;
    const piecesInward = Number(newPurchase.totalEggs) || (Number(newPurchase.cratesCount) * eggsPerTray * traysPerCrate);

    const stock = {
      ...dbState.stock,
      totalEggs: dbState.stock.totalEggs + piecesInward,
      totalInwardToday: dbState.stock.totalInwardToday + piecesInward,
      lastUpdatedAt: new Date().toISOString(),
    };

    // 4. Stock Movement Log
    const movementLog = {
      id: `sm_${Date.now()}`,
      timestamp: newPurchase.date,
      type: 'inwardPurchase',
      piecesChanged: piecesInward,
      cratesEquivalent: newPurchase.cratesCount,
      traysEquivalent: Math.round(piecesInward / eggsPerTray),
      referenceNumber: refNumber,
      sourceOrDestination: newPurchase.supplierName,
      runningStockPieces: stock.totalEggs,
    };
    const stockHistory = [movementLog, ...dbState.stockHistory];

    // 5. Supplier Ledger Entry
    const epc = eggsPerTray * traysPerCrate;
    const crateRate = newPurchase.ratePerCrate || (newPurchase.ratePerEgg && epc ? Math.round(newPurchase.ratePerEgg * epc) : 0);
    const rateDetail = crateRate > 0 
      ? ` @ Rs.${crateRate}/crate (${newPurchase.ratePerEgg ? `Rs.${newPurchase.ratePerEgg}/egg` : ''})`
      : (newPurchase.ratePerEgg ? ` (@ Rs.${newPurchase.ratePerEgg}/egg)` : '');
    const supLedgerEntry = {
      id: `sl_${Date.now()}`,
      supplierId: newPurchase.supplierId,
      date: newPurchase.date,
      particulars: `Farm Inward: ${newPurchase.cratesCount} Crates${rateDetail} - ${piecesInward.toLocaleString()} eggs`,
      referenceNumber: movementLog.referenceNumber,
      purchaseAmount: Number(newPurchase.totalAmount) || 0,
      paymentAmount: Number(newPurchase.paidAmount) || 0,
      runningBalance: (suppliers.find((s) => s.id === newPurchase.supplierId)?.currentPayable) || 0,
    };
    const supplierLedger = [supLedgerEntry, ...dbState.supplierLedger];

    // 6. General Ledger
    const genLedgerEntry = {
      id: `led_${Date.now()}`,
      date: newPurchase.date,
      category: 'purchase',
      particulars: `Purchase from ${newPurchase.supplierName}: ${newPurchase.cratesCount} Crates`,
      referenceNumber: movementLog.referenceNumber,
      debit: Number(newPurchase.totalAmount) || 0,
      credit: 0,
      runningBalance: Number(newPurchase.totalAmount) || 0,
      paymentMode: newPurchase.paymentStatus === 'PAID' ? 'Cash/Bank' : 'Credit',
    };
    const generalLedger = [genLedgerEntry, ...dbState.generalLedger];

    persistDatabase({
      ...dbState,
      supplierPurchases: purchases,
      suppliers,
      stock,
      stockHistory,
      supplierLedger,
      generalLedger,
    });

    return newPurchase;
  },

  // Record Payment to Supplier (Farm Producer Settlement)
  recordSupplierPayment: async ({ supplierId, amount, paymentMode, referenceNumber, notes, date }) => {
    const payAmount = Number(amount) || 0;
    const now = date || new Date().toISOString();
    const ref = referenceNumber || `PAY-FARM-${Date.now().toString().slice(-5)}`;

    const supplier = dbState.suppliers.find((s) => s.id === supplierId);
    if (!supplier) throw new Error('Supplier not found');

    const supLedgerEntry = {
      id: `sl_${Date.now()}`,
      supplierId,
      date: now,
      particulars: `Payment to Farm (${paymentMode || 'Bank Transfer'})${notes ? ` - ${notes}` : ''}`,
      referenceNumber: ref,
      purchaseAmount: 0,
      paymentAmount: payAmount,
      runningBalance: Math.max(0, (supplier.currentPayable || 0) - payAmount),
    };

    const supplierLedger = [supLedgerEntry, ...dbState.supplierLedger];

    // Reconcile supplier payable
    const entries = supplierLedger.filter((l) => l.supplierId === supplierId);
    const totalPurchases = entries.reduce((sum, e) => sum + (Number(e.purchaseAmount) || 0), 0);
    const totalPaid = entries.reduce((sum, e) => sum + (Number(e.paymentAmount) || 0), 0);
    const newPayable = Math.max(0, totalPurchases - totalPaid);

    const suppliers = dbState.suppliers.map((s) => {
      if (s.id === supplierId) {
        return { ...s, currentPayable: newPayable };
      }
      return s;
    });

    // General Ledger
    const genLedgerEntry = {
      id: `led_${Date.now()}`,
      date: now,
      category: 'supplier_payment',
      particulars: `Farm Payment to ${supplier.name}: ${ref}`,
      referenceNumber: ref,
      debit: 0,
      credit: payAmount,
      runningBalance: newPayable,
      paymentMode: paymentMode || 'Bank Transfer',
    };
    const generalLedger = [genLedgerEntry, ...dbState.generalLedger];

    persistDatabase({
      ...dbState,
      suppliers,
      supplierLedger,
      generalLedger,
    });

    return supLedgerEntry;
  },

  // Delete Supplier Ledger Entry (undo erroneous entries and reverse stock & general ledger)
  deleteSupplierLedgerEntry: async (entryId) => {
    const entryToDelete = dbState.supplierLedger.find((l) => l.id === entryId);
    if (!entryToDelete) return;

    const supplierLedger = dbState.supplierLedger.filter((l) => l.id !== entryId);

    // If it was a purchase, also remove from purchases and reverse inventory!
    let supplierPurchases = dbState.supplierPurchases;
    let stock = { ...dbState.stock };
    let stockHistory = [...(dbState.stockHistory || [])];

    if (entryToDelete.referenceNumber) {
      const matchedPurchase = supplierPurchases.find(
        (p) => p.referenceNumber === entryToDelete.referenceNumber ||
          p.id === entryToDelete.referenceNumber
      );

      if (matchedPurchase) {
        const eggsToRevert = Number(matchedPurchase.totalEggs) || 0;
        if (eggsToRevert > 0) {
          stock.totalEggs = Math.max(0, stock.totalEggs - eggsToRevert);
          stock.totalInwardToday = Math.max(0, (stock.totalInwardToday || 0) - eggsToRevert);
          stock.lastUpdatedAt = new Date().toISOString();

          stockHistory.unshift({
            id: `sm_${Date.now()}_rev`,
            timestamp: new Date().toISOString(),
            type: 'purchaseReversal',
            piecesChanged: -eggsToRevert,
            cratesEquivalent: -(matchedPurchase.cratesCount || 0),
            traysEquivalent: -Math.round(eggsToRevert / (dbState.business?.eggsPerTray || 30)),
            referenceNumber: `REV-${entryToDelete.referenceNumber}`,
            sourceOrDestination: `Consignment Reversal: ${matchedPurchase.supplierName}`,
            runningStockPieces: stock.totalEggs,
          });
        }
      }

      supplierPurchases = supplierPurchases.filter(
        (p) => !p.referenceNumber || p.referenceNumber !== entryToDelete.referenceNumber
      );
    }

    // Also remove from generalLedger
    const generalLedger = (dbState.generalLedger || []).filter(
      (item) => item.referenceNumber !== entryToDelete.referenceNumber && item.id !== `led_${entryId}`
    );

    // Reconcile supplier payable
    const suppliers = dbState.suppliers.map((s) => {
      if (s.id === entryToDelete.supplierId) {
        const entries = supplierLedger.filter((l) => l.supplierId === s.id);
        const totalPurchases = entries.reduce((sum, e) => sum + (Number(e.purchaseAmount) || 0), 0);
        const totalPaid = entries.reduce((sum, e) => sum + (Number(e.paymentAmount) || 0), 0);
        return { ...s, currentPayable: Math.max(0, totalPurchases - totalPaid) };
      }
      return s;
    });

    persistDatabase({
      ...dbState,
      suppliers,
      supplierLedger,
      supplierPurchases,
      stock,
      stockHistory,
      generalLedger,
    });
  },

  // Record Bill / Invoice (Stock Outward + Khata update)
  createBill: async (billData) => {
    const eggsPerTray = dbState.business.eggsPerTray || APP_CONSTANTS.defaultEggsPerTray;
    const traysPerCrate = dbState.business.traysPerCrate || APP_CONSTANTS.defaultTraysPerCrate;
    const eggsPerCrate = eggsPerTray * traysPerCrate;

    const newBill = stampCreatedBy({
      ...billData,
      id: billData.id || `bill_${Date.now()}`,
      billNumber: billData.billNumber || `BILL-${1050 + dbState.bills.length}`,
      createdAt: billData.createdAt || new Date().toISOString(),
    });

    // Calculate total pieces sold
    let totalPiecesSold = 0;
    (newBill.items || []).forEach((item) => {
      const qty = parseFloat(item.quantity) || 0;
      if (item.unitType === 'crate') totalPiecesSold += qty * eggsPerCrate;
      else if (item.unitType === 'tray') totalPiecesSold += qty * eggsPerTray;
      else totalPiecesSold += qty;
    });

    // 1. Add bill
    const bills = [newBill, ...dbState.bills];

    // 2. Customer Due Balance update
    const netAddedDue = (Number(newBill.grandTotal) || 0) - (Number(newBill.paidAmount) || 0);
    const customers = dbState.customers.map((cust) => {
      if (cust.id === newBill.customerId) {
        return {
          ...cust,
          currentDue: (cust.currentDue || 0) + netAddedDue,
          totalOrders: (cust.totalOrders || 0) + 1,
          lastBilledAt: newBill.createdAt,
        };
      }
      return cust;
    });

    const targetCustomer = customers.find((c) => c.id === newBill.customerId);

    // 3. Deduct Stock (Outward)
    const stock = {
      ...dbState.stock,
      totalEggs: Math.max(0, dbState.stock.totalEggs - totalPiecesSold),
      totalDispatchedToday: dbState.stock.totalDispatchedToday + totalPiecesSold,
      lastUpdatedAt: new Date().toISOString(),
    };

    // 4. Stock Movement Log
    const movementLog = {
      id: `sm_${Date.now()}`,
      timestamp: newBill.createdAt,
      type: 'outwardSale',
      piecesChanged: -totalPiecesSold,
      cratesEquivalent: Math.floor(totalPiecesSold / eggsPerCrate),
      traysEquivalent: Math.floor(totalPiecesSold / eggsPerTray),
      referenceNumber: newBill.billNumber,
      sourceOrDestination: newBill.customerName,
      runningStockPieces: stock.totalEggs,
    };
    const stockHistory = [movementLog, ...dbState.stockHistory];

    // 5. Customer Transaction (Khata)
    const newTransactions = [...dbState.customerTransactions];
    newTransactions.unshift({
      id: `tx_${Date.now()}_bill`,
      customerId: newBill.customerId,
      type: 'bill',
      amount: newBill.grandTotal,
      date: newBill.createdAt,
      reference: `Bill #${newBill.billNumber}`,
      runningBalance: targetCustomer ? targetCustomer.currentDue : newBill.grandTotal,
      notes: newBill.notes || '',
    });

    if (newBill.paidAmount > 0) {
      newTransactions.unshift({
        id: `tx_${Date.now()}_pay`,
        customerId: newBill.customerId,
        type: 'payment',
        amount: newBill.paidAmount,
        date: newBill.createdAt,
        reference: `Paid on Bill #${newBill.billNumber}`,
        runningBalance: targetCustomer ? targetCustomer.currentDue : 0,
        notes: `Payment mode: ${newBill.paymentMode}`,
      });
    }

    // 6. General Ledger
    const generalLedger = [...dbState.generalLedger];
    generalLedger.unshift({
      id: `led_${Date.now()}_sale`,
      date: newBill.createdAt,
      customerId: newBill.customerId,
      customerName: newBill.customerName,
      category: 'sale',
      particulars: `Sale: Bill #${newBill.billNumber}`,
      referenceNumber: newBill.billNumber,
      debit: newBill.grandTotal,
      credit: 0,
      runningBalance: targetCustomer ? targetCustomer.currentDue : 0,
      paymentMode: newBill.paymentMode,
    });

    if (newBill.paidAmount > 0) {
      generalLedger.unshift({
        id: `led_${Date.now()}_pay`,
        date: newBill.createdAt,
        customerId: newBill.customerId,
        customerName: newBill.customerName,
        category: 'payment',
        particulars: `Payment for Bill #${newBill.billNumber}`,
        referenceNumber: `RCPT-${newBill.billNumber.replace('BILL-', '')}`,
        debit: 0,
        credit: newBill.paidAmount,
        runningBalance: targetCustomer ? targetCustomer.currentDue : 0,
        paymentMode: newBill.paymentMode,
      });
    }

    persistDatabase({
      ...dbState,
      bills,
      customers,
      stock,
      stockHistory,
      customerTransactions: newTransactions,
      generalLedger,
    });

    return newBill;
  },

  updateBill: async (billId, billData) => {
    const existing = dbState.bills.find((b) => b.id === billId);
    if (!existing) throw new Error('Invoice not found.');
    assertCanUpdateRow(existing, 'edit this invoice');
    await dbService.deleteBill(billId, { skipOwnerCheck: true });
    return dbService.createBill({
      ...billData,
      id: existing.id,
      billNumber: existing.billNumber,
      createdAt: existing.createdAt,
      createdByUserId: existing.createdByUserId,
    });
  },

  deleteBill: async (billId, { skipOwnerCheck = false } = {}) => {
    if (!skipOwnerCheck) assertCanDelete('delete invoices');
    const bill = dbState.bills.find((b) => b.id === billId);
    if (!bill) return false;

    const eggsPerTray = dbState.business.eggsPerTray || APP_CONSTANTS.defaultEggsPerTray;
    const traysPerCrate = dbState.business.traysPerCrate || APP_CONSTANTS.defaultTraysPerCrate;
    const eggsPerCrate = eggsPerTray * traysPerCrate;

    let totalPiecesSold = 0;
    (bill.items || []).forEach((item) => {
      const qty = parseFloat(item.quantity) || 0;
      if (item.unitType === 'crate') totalPiecesSold += qty * eggsPerCrate;
      else if (item.unitType === 'tray') totalPiecesSold += qty * eggsPerTray;
      else totalPiecesSold += qty;
    });

    const netAddedDue = (Number(bill.grandTotal) || 0) - (Number(bill.paidAmount) || 0);
    const customers = dbState.customers.map((cust) => {
      if (cust.id === bill.customerId) {
        return {
          ...cust,
          currentDue: Math.max(0, (cust.currentDue || 0) - netAddedDue),
          totalOrders: Math.max(0, (cust.totalOrders || 0) - 1),
        };
      }
      return cust;
    });

    const stock = {
      ...dbState.stock,
      totalEggs: (dbState.stock.totalEggs || 0) + totalPiecesSold,
      lastUpdatedAt: new Date().toISOString(),
    };

    const bills = dbState.bills.filter((b) => b.id !== billId);
    const billRef = bill.billNumber;
    const stockHistory = dbState.stockHistory.filter((s) => s.referenceNumber !== billRef);
    const customerTransactions = dbState.customerTransactions.filter(
      (tx) => !String(tx.reference || '').includes(billRef)
    );
    const generalLedger = dbState.generalLedger.filter(
      (row) => row.referenceNumber !== billRef && !String(row.referenceNumber || '').includes(billRef)
    );

    persistDatabase({
      ...dbState,
      bills,
      customers,
      stock,
      stockHistory,
      customerTransactions,
      generalLedger,
    });
    return true;
  },

  deleteLedgerEntry: async (entryId) => {
    assertCanDelete('delete ledger entries');
    const generalLedger = dbState.generalLedger.filter((row) => row.id !== entryId);
    persistDatabase({ ...dbState, generalLedger });
    return true;
  },

  deleteStockHistoryEntry: async (entryId) => {
    assertCanDelete('delete stock transactions');
    const entry = dbState.stockHistory.find((s) => s.id === entryId);
    if (!entry) return false;
    const stock = {
      ...dbState.stock,
      totalEggs: Math.max(0, (dbState.stock.totalEggs || 0) - (Number(entry.piecesChanged) || 0)),
      lastUpdatedAt: new Date().toISOString(),
    };
    const stockHistory = dbState.stockHistory.filter((s) => s.id !== entryId);
    persistDatabase({ ...dbState, stock, stockHistory });
    return true;
  },

  // Record Customer Payment
  recordPayment: async ({ customerId, amount, paymentMode, notes, reference }) => {
    const payAmount = Number(amount) || 0;
    const ref = reference || `RCPT-${Date.now().toString().slice(-5)}`;
    const now = new Date().toISOString();

    const customer = dbState.customers.find((c) => c.id === customerId);
    if (!customer) throw new Error('Customer not found');

    const updatedCustomerDue = Math.max(0, customer.currentDue - payAmount);

    const customers = dbState.customers.map((c) => {
      if (c.id === customerId) {
        return { ...c, currentDue: updatedCustomerDue };
      }
      return c;
    });

    const paymentRecord = stampCreatedBy({
      id: `pay_${Date.now()}`,
      customerId,
      customerName: customer.name,
      amount: payAmount,
      paymentMode: paymentMode || 'Cash',
      date: now,
      createdAt: now,
      reference: ref,
      notes: notes || '',
      recordedBy: getSessionUser()?.name || 'Logged User',
    });

    const payments = [paymentRecord, ...dbState.payments];

    const customerTransactions = [
      {
        id: `tx_${Date.now()}`,
        customerId,
        type: 'payment',
        amount: payAmount,
        date: now,
        reference: `Payment ${ref} (${paymentMode})`,
        runningBalance: updatedCustomerDue,
        notes: notes || '',
      },
      ...dbState.customerTransactions,
    ];

    const generalLedger = [
      {
        id: `led_${Date.now()}`,
        date: now,
        customerId,
        customerName: customer.name,
        category: 'payment',
        particulars: `Payment: ${paymentMode} from ${customer.name}`,
        referenceNumber: ref,
        debit: 0,
        credit: payAmount,
        runningBalance: updatedCustomerDue,
        paymentMode,
      },
      ...dbState.generalLedger,
    ];

    persistDatabase({
      ...dbState,
      customers,
      payments,
      customerTransactions,
      generalLedger,
    });

    return paymentRecord;
  },

  // Log Breakage / Wastage
  logWastage: async ({ brokenPieces, cause, batchLotNumber, reportedBy }) => {
    const pieces = Number(brokenPieces) || 0;
    const now = new Date().toISOString();

    const newLog = stampCreatedBy({
      id: `wst_${Date.now()}`,
      timestamp: now,
      createdAt: now,
      brokenPieces: pieces,
      cause: cause || 'Handling crack',
      batchLotNumber: batchLotNumber || 'LOT-GENERAL',
      reportedBy: reportedBy || getSessionUser()?.name || 'Staff',
    });

    const stock = {
      ...dbState.stock,
      totalEggs: Math.max(0, dbState.stock.totalEggs - pieces),
      brokenEggsToday: (dbState.stock.brokenEggsToday || 0) + pieces,
      lastUpdatedAt: now,
    };

    const movementLog = {
      id: `sm_${Date.now()}`,
      timestamp: now,
      type: 'breakageWastage',
      piecesChanged: -pieces,
      cratesEquivalent: 0,
      traysEquivalent: Math.floor(pieces / 30),
      referenceNumber: `WST-${Date.now().toString().slice(-4)}`,
      sourceOrDestination: `Wastage: ${cause || 'Crack'}`,
      runningStockPieces: stock.totalEggs,
    };

    persistDatabase({
      ...dbState,
      stock,
      wastageLogs: [newLog, ...dbState.wastageLogs],
      stockHistory: [movementLog, ...dbState.stockHistory],
    });

    return newLog;
  },

  // Stock
  getStock: async () => {
    return { ...dbState.stock };
  },

  getStockHistory: async () => {
    return [...dbState.stockHistory];
  },

  getWastageLogs: async () => {
    return [...dbState.wastageLogs];
  },

  // Expenses & Cash Remaining Balance Tracking
  getExpenses: async () => {
    const reconciled = reconcileExpensesWithBalance(dbState);
    return [...reconciled.expenses];
  },

  getCashSummary: async () => {
    const reconciled = reconcileExpensesWithBalance(dbState);
    return reconciled.cashSummary;
  },

  getCashAdditions: async () => {
    return [...(dbState.cashAdditions || [])];
  },

  getCashbookLedger: async () => {
    const reconciled = reconcileExpensesWithBalance(dbState);
    return [...reconciled.cashbookLedger];
  },

  recordExpense: async (expenseData) => {
    const expAmount = Number(expenseData.amount) || 0;
    const now = expenseData.date || new Date().toISOString();
    const newExpense = stampCreatedBy({
      ...expenseData,
      id: expenseData.id || `exp_${Date.now()}`,
      amount: expAmount,
      date: now,
      createdAt: now,
    });

    const expenses = [newExpense, ...dbState.expenses];

    // Predict running balance for General Ledger entry
    const tempReconciled = reconcileExpensesWithBalance({ ...dbState, expenses });
    const computedBal = tempReconciled.remainingCashBalance;

    const generalLedger = [
      {
        id: `led_${Date.now()}_exp`,
        date: newExpense.date,
        category: 'expense',
        particulars: `Expense: ${newExpense.category}${newExpense.note ? ` - ${newExpense.note}` : ''}`,
        referenceNumber: `EXP-${Date.now().toString().slice(-4)}`,
        debit: expAmount,
        credit: 0,
        runningBalance: computedBal,
        paymentMode: newExpense.paymentMode || 'Cash',
      },
      ...dbState.generalLedger,
    ];

    persistDatabase({ ...dbState, expenses, generalLedger });
    const saved = dbState.expenses.find((e) => e.id === newExpense.id) || newExpense;
    return saved;
  },

  deleteExpense: async (expenseId) => {
    assertCanDelete('delete expenses');
    const expenses = (dbState.expenses || []).filter((e) => e.id !== expenseId);
    const generalLedger = (dbState.generalLedger || []).filter((item) => {
      if (item.category === 'expense' && (item.referenceNumber?.includes(expenseId.slice(-4)) || item.particulars?.includes(expenseId))) {
        return false;
      }
      return true;
    });

    persistDatabase({ ...dbState, expenses, generalLedger });
    return true;
  },

  recordCashAddition: async ({ amount, source, note, paymentMode, date }) => {
    const amt = Number(amount) || 0;
    const now = date || new Date().toISOString();
    const newEntry = {
      id: `cin_${Date.now()}`,
      amount: amt,
      source: source || 'Cash Addition / Top-up',
      note: note || '',
      paymentMode: paymentMode || 'Cash',
      date: now,
      referenceNumber: `CASH-IN-${Date.now().toString().slice(-4)}`,
    };

    const cashAdditions = [newEntry, ...(dbState.cashAdditions || [])];
    const tempReconciled = reconcileExpensesWithBalance({ ...dbState, cashAdditions });
    const computedBal = tempReconciled.remainingCashBalance;

    const generalLedger = [
      {
        id: `led_${Date.now()}_cash`,
        date: now,
        category: 'cash_in',
        particulars: `Cash Added: ${newEntry.source}${newEntry.note ? ` - ${newEntry.note}` : ''}`,
        referenceNumber: newEntry.referenceNumber,
        debit: 0,
        credit: amt,
        runningBalance: computedBal,
        paymentMode: newEntry.paymentMode,
      },
      ...dbState.generalLedger,
    ];

    persistDatabase({ ...dbState, cashAdditions, generalLedger });
    return newEntry;
  },

  deleteCashAddition: async (additionId) => {
    assertCanDelete('delete cash additions');
    const addition = (dbState.cashAdditions || []).find((c) => c.id === additionId);
    const cashAdditions = (dbState.cashAdditions || []).filter((c) => c.id !== additionId);
    const generalLedger = (dbState.generalLedger || []).filter((item) => {
      if (addition && (item.referenceNumber === addition.referenceNumber || item.id === `led_${additionId}`)) {
        return false;
      }
      return true;
    });
    persistDatabase({ ...dbState, cashAdditions, generalLedger });
    return true;
  },

  updateOpeningCashBalance: async (amount) => {
    assertOwner('update opening cash balance');
    const num = Number(amount) || 0;
    const business = {
      ...dbState.business,
      openingCashBalance: num,
    };
    persistDatabase({ ...dbState, business });
    return business;
  },

  // General Ledger
  getGeneralLedger: async () => {
    return [...dbState.generalLedger];
  },

  // Bills
  getBills: async () => {
    return [...dbState.bills];
  },

  getBillById: async (id) => {
    return dbState.bills.find((b) => b.id === id || b.billNumber === id) || null;
  },

  // Active Sessions (Module 1 & 12)
  getActiveSessions: async () => {
    return [...dbState.activeSessions];
  },

  // Profit Summary Calculation (Module 11)
  getProfitSummary: async (period = 'Monthly') => {
    assertOwner('view profit reports');
    const now = new Date();
    let startDate = null;

    if (period === 'Daily') {
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    } else if (period === 'Weekly') {
      startDate = new Date(now.getTime() - 7 * 24 * 3600 * 1000);
    } else if (period === 'Monthly') {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    }

    const filterItem = (item, dateKey = 'date') => {
      if (!startDate) return true;
      const d = new Date(item[dateKey] || item.createdAt || item.timestamp);
      return !isNaN(d) && d >= startDate;
    };

    const filteredBills = dbState.bills.filter((b) => filterItem(b, 'createdAt'));
    const filteredPurchases = dbState.supplierPurchases.filter((p) => filterItem(p, 'date'));
    const filteredExpenses = dbState.expenses.filter((e) => filterItem(e, 'date'));
    const filteredWastage = (dbState.wastageLogs || []).filter((w) => filterItem(w, 'timestamp'));

    const totalSales = filteredBills.reduce((sum, b) => sum + (Number(b.grandTotal) || 0), 0);
    const totalPurchases = filteredPurchases.reduce((sum, p) => sum + (Number(p.totalAmount) || 0), 0);
    const totalExpenses = filteredExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
    const netProfit = totalSales - totalPurchases - totalExpenses;
    const marginPercent = totalSales > 0 ? (netProfit / totalSales) * 100 : 0;

    let totalEggsSold = 0;
    const eggsPerTray = dbState.business.eggsPerTray || 30;
    const eggsPerCrate = eggsPerTray * (dbState.business.traysPerCrate || APP_CONSTANTS.defaultTraysPerCrate);
    const varietySales = {};

    filteredBills.forEach((b) => {
      (b.items || []).forEach((item) => {
        const qty = parseFloat(item.quantity) || 0;
        let pcs = qty;
        if (item.unitType === 'crate') pcs = qty * eggsPerCrate;
        else if (item.unitType === 'tray') pcs = qty * eggsPerTray;

        totalEggsSold += pcs;

        const variety = item.eggType || 'White Commercial (Standard)';
        if (!varietySales[variety]) {
          varietySales[variety] = { pcs: 0, revenue: 0, crateCount: 0, trayCount: 0 };
        }
        varietySales[variety].pcs += pcs;
        varietySales[variety].revenue += Number(item.totalPrice) || (pcs * (item.ratePerEgg || 0));
        varietySales[variety].crateCount += Math.floor(pcs / eggsPerCrate);
        varietySales[variety].trayCount += Math.floor((pcs % eggsPerCrate) / eggsPerTray);
      });
    });

    const totalBrokenEggs = filteredWastage.reduce((sum, w) => sum + (Number(w.brokenPieces) || 0), 0);
    const avgCostPerEgg = dbState.business.rates?.farmPurchasePerEgg || 0;
    const estimatedSpoilageLoss = totalBrokenEggs * avgCostPerEgg;

    return {
      totalSales,
      totalPurchases,
      totalExpenses,
      netProfit,
      marginPercent,
      totalEggsSold,
      varietySales,
      totalBrokenEggs,
      estimatedSpoilageLoss,
      billCount: filteredBills.length,
      purchaseCount: filteredPurchases.length,
      expenseCount: filteredExpenses.length,
    };
  },

  // Top Customers Analytics (Module 11)
  getTopCustomersByVolume: async (period = 'Monthly') => {
    assertOwner('view sales reports');
    const now = new Date();
    let startDate = null;

    if (period === 'Daily') {
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    } else if (period === 'Weekly') {
      startDate = new Date(now.getTime() - 7 * 24 * 3600 * 1000);
    } else if (period === 'Monthly') {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    }

    const filteredBills = dbState.bills.filter((b) => {
      if (!startDate) return true;
      const d = new Date(b.createdAt);
      return !isNaN(d) && d >= startDate;
    });

    const targetBills = filteredBills.length > 0 ? filteredBills : dbState.bills; // fallback to all if period has no bills yet

    const counts = {};
    const amounts = {};
    const eggsPerTray = dbState.business.eggsPerTray || 30;
    const eggsPerCrate = eggsPerTray * (dbState.business.traysPerCrate || APP_CONSTANTS.defaultTraysPerCrate);

    targetBills.forEach((b) => {
      let billEggs = 0;
      (b.items || []).forEach((item) => {
        const q = parseFloat(item.quantity) || 0;
        if (item.unitType === 'crate') billEggs += q * eggsPerCrate;
        else if (item.unitType === 'tray') billEggs += q * eggsPerTray;
        else billEggs += q;
      });
      counts[b.customerId] = (counts[b.customerId] || 0) + billEggs;
      amounts[b.customerId] = (amounts[b.customerId] || 0) + (Number(b.grandTotal) || 0);
    });

    const list = dbState.customers.map((c) => ({
      customer: c,
      totalVolumeEggs: counts[c.id] || 0,
      totalAmount: amounts[c.id] || 0,
    }));

    return list.sort((a, b) => b.totalVolumeEggs - a.totalVolumeEggs).slice(0, 5);
  },

  getTopCustomersByDue: async () => {
    assertOwner('view due reports');
    const list = dbState.customers.filter((c) => c.id !== 'cust_walkin' && (c.currentDue || 0) > 0);
    return list.sort((a, b) => (b.currentDue || 0) - (a.currentDue || 0)).slice(0, 5);
  },

  // Reset database to initial seed data
  resetToSeedData: async () => {
    assertOwner('reset the database');
    persistDatabase(SEED_DATA);
    return SEED_DATA;
  },

  resetOperationalDataKeepCustomers: async () => {
    assertOwner('reset operational data');
    const now = new Date().toISOString();
    const customers = (dbState.customers || []).map((c) => ({
      ...c,
      currentDue: 0,
      openingBalance: 0,
      totalOrders: 0,
      lastBilledAt: null,
    }));
    const suppliers = (dbState.suppliers || []).map((s) => ({
      ...s,
      currentPayable: 0,
      totalPurchasesCount: 0,
      lastPurchasedAt: null,
    }));
    persistDatabase({
      ...dbState,
      customers,
      suppliers,
      supplierPurchases: [],
      supplierLedger: [],
      cashAdditions: [],
      expenses: [],
      stock: {
        totalEggs: 0,
        brokenEggsToday: 0,
        totalInwardToday: 0,
        totalDispatchedToday: 0,
        lastUpdatedAt: now,
      },
      stockHistory: [],
      wastageLogs: [],
      bills: [],
      payments: [],
      customerTransactions: [],
      generalLedger: [],
      business: {
        ...dbState.business,
        openingCashBalance: 0,
      },
    });
    return true;
  },

  // Export full JSON backup
  exportBackupJson: () => {
    return JSON.stringify(dbState, null, 2);
  },

  // Import JSON backup with structural validation and schema sanitization
  importBackupJson: (jsonString) => {
    assertOwner('restore a database backup');
    try {
      if (!jsonString || typeof jsonString !== 'string') throw new Error('Empty backup data');
      const data = JSON.parse(jsonString);

      if (!data || typeof data !== 'object') throw new Error('Invalid JSON format');
      if (!data.business || typeof data.business !== 'object') throw new Error('Missing business settings');

      // Prevent prototype pollution
      delete data.__proto__;
      delete data.constructor;
      delete data.prototype;

      const safeData = {
        ...SEED_DATA,
        ...data,
        business: {
          ...SEED_DATA.business,
          ...data.business,
          rates: {
            ...SEED_DATA.business.rates,
            ...(data.business?.rates || {}),
          },
        },
        staff: Array.isArray(data.staff) && data.staff.length > 0 ? data.staff : SEED_DATA.staff,
        customers: Array.isArray(data.customers) ? data.customers : [],
        suppliers: Array.isArray(data.suppliers) ? data.suppliers : [],
        supplierPurchases: Array.isArray(data.supplierPurchases) ? data.supplierPurchases : [],
        supplierLedger: Array.isArray(data.supplierLedger) ? data.supplierLedger : [],
        bills: Array.isArray(data.bills) ? data.bills : [],
        customerTransactions: Array.isArray(data.customerTransactions) ? data.customerTransactions : [],
        generalLedger: Array.isArray(data.generalLedger) ? data.generalLedger : [],
        expenses: Array.isArray(data.expenses) ? data.expenses : [],
        cashAdditions: Array.isArray(data.cashAdditions) ? data.cashAdditions : [],
        wastageLogs: Array.isArray(data.wastageLogs) ? data.wastageLogs : [],
        stockHistory: Array.isArray(data.stockHistory) ? data.stockHistory : [],
        activeSessions: Array.isArray(data.activeSessions) ? data.activeSessions : SEED_DATA.activeSessions,
        stock: {
          ...SEED_DATA.stock,
          ...(data.stock || {}),
        },
      };

      persistDatabase(safeData);
      return true;
    } catch (e) {
      console.error('Backup import error', e);
      return false;
    }
  },

  pushToCloud: async () => {
    return pushStateToSupabase(dbState);
  },

  pullFromCloud: async () => {
    const result = await pullStateFromSupabase();
    if (result.empty || !result.patch) {
      return result;
    }
    const patch = result.patch;
    persistDatabase({
      ...dbState,
      business: { ...dbState.business, ...patch.business },
      customers: patch.customers?.length ? patch.customers : dbState.customers,
      suppliers: patch.suppliers?.length ? patch.suppliers : dbState.suppliers,
      bills: patch.bills?.length ? patch.bills : dbState.bills,
      payments: patch.payments?.length ? patch.payments : dbState.payments,
      stockHistory: patch.stockHistory?.length ? patch.stockHistory : dbState.stockHistory,
      expenses: patch.expenses?.length ? patch.expenses : dbState.expenses,
      stock: { ...dbState.stock, ...(patch.stock || {}) },
      staff: patch.staff?.length ? patch.staff : dbState.staff,
    }, { skipCloudPush: true });
    return result;
  },

  syncWithCloud: async () => {
    const pulled = await dbService.pullFromCloud();
    const pushed = await dbService.pushToCloud();
    return { pulled, pushed };
  },
};
