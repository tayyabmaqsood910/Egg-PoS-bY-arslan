import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { dbService } from '../services/dbService';
import { APP_CONSTANTS } from '../constants/appConstants';
import { isSupabaseConfigured, subscribeToTable } from '../services/supabaseClient';
import { crateRateFromStored } from '../utils/eggRates';

const AppContext = createContext(null);

export const AppProvider = ({ children }) => {
  const [data, setData] = useState(() => dbService.getRawState());
  const [notification, setNotification] = useState(null);
  const [activeReceiptBill, setActiveReceiptBill] = useState(null);

  // Refresh all state from dbService
  const refreshData = useCallback(() => {
    const raw = dbService.getRawState();
    setData({ ...raw });
  }, []);

  // Show toast notification
  const showToast = useCallback((message, type = 'success') => {
    setNotification({ message, type, id: Date.now() });
    setTimeout(() => {
      setNotification((prev) => (prev?.id === prev?.id ? null : prev));
    }, 4000);
  }, []);

  // Listen to multi-device / multi-tab broadcast updates
  useEffect(() => {
    const unsubscribeBroadcast = dbService.onSyncChange(() => {
      refreshData();
      showToast('Data synchronized across devices/windows!', 'info');
    });

    // Also wire Supabase realtime subscriptions if configured
    let unsubInvoices = null;
    let unsubPayments = null;
    let unsubStock = null;

    if (isSupabaseConfigured()) {
      dbService.syncWithCloud().then(() => {
        refreshData();
      }).catch((err) => {
        console.warn('Startup cloud sync failed', err);
      });

      unsubInvoices = subscribeToTable('invoices', async () => {
        try {
          await dbService.pullFromCloud();
          refreshData();
          showToast('Realtime: Invoices updated from cloud', 'info');
        } catch (e) { /* ignore */ }
      });
      unsubPayments = subscribeToTable('payments', async () => {
        try {
          await dbService.pullFromCloud();
          refreshData();
          showToast('Realtime: Payments updated from cloud', 'info');
        } catch (e) { /* ignore */ }
      });
      unsubStock = subscribeToTable('stock_transactions', async () => {
        try {
          await dbService.pullFromCloud();
          refreshData();
          showToast('Realtime: Stock updated from cloud', 'info');
        } catch (e) { /* ignore */ }
      });
    }

    return () => {
      unsubscribeBroadcast();
      if (unsubInvoices) unsubInvoices();
      if (unsubPayments) unsubPayments();
      if (unsubStock) unsubStock();
    };
  }, [refreshData, showToast]);

  // Actions
  const createBill = async (billData) => {
    const newBill = await dbService.createBill(billData);
    refreshData();
    showToast(`Bill ${newBill.billNumber} created successfully!`, 'success');
    return newBill;
  };

  const updateBill = async (billId, billData) => {
    const updated = await dbService.updateBill(billId, billData);
    refreshData();
    showToast(`Bill ${updated.billNumber} updated`, 'success');
    return updated;
  };

  const deleteBill = async (billId) => {
    await dbService.deleteBill(billId);
    refreshData();
    showToast('Invoice deleted', 'info');
  };

  const deleteLedgerEntry = async (entryId) => {
    await dbService.deleteLedgerEntry(entryId);
    refreshData();
    showToast('Ledger entry removed', 'info');
  };

  const deleteStockHistoryEntry = async (entryId) => {
    await dbService.deleteStockHistoryEntry(entryId);
    refreshData();
    showToast('Stock transaction removed', 'info');
  };

  const recordPayment = async (paymentData) => {
    const payment = await dbService.recordPayment(paymentData);
    refreshData();
    showToast(`Payment of ${APP_CONSTANTS.currencySymbol}${paymentData.amount} recorded!`, 'success');
    return payment;
  };

  const recordSupplierPurchase = async (purchaseData) => {
    const purchase = await dbService.recordSupplierPurchase(purchaseData);
    refreshData();
    showToast(`Purchased ${purchaseData.cratesCount} crates inward logged!`, 'success');
    return purchase;
  };

  const logWastage = async (wastageData) => {
    const log = await dbService.logWastage(wastageData);
    refreshData();
    showToast(`${wastageData.brokenPieces} broken eggs logged as wastage`, 'warning');
    return log;
  };

  const recordExpense = async (expenseData) => {
    const exp = await dbService.recordExpense(expenseData);
    refreshData();
    showToast(`Expense of ${APP_CONSTANTS.currencySymbol}${expenseData.amount} deducted from balance`, 'success');
    return exp;
  };

  const deleteExpense = async (id) => {
    await dbService.deleteExpense(id);
    refreshData();
    showToast('Expense removed and balance restored', 'info');
  };

  const recordCashAddition = async (cashData) => {
    const entry = await dbService.recordCashAddition(cashData);
    refreshData();
    showToast(`Added ${APP_CONSTANTS.currencySymbol}${cashData.amount} to cash balance!`, 'success');
    return entry;
  };

  const deleteCashAddition = async (id) => {
    await dbService.deleteCashAddition(id);
    refreshData();
    showToast('Cash addition removed', 'info');
  };

  const updateOpeningCashBalance = async (amount) => {
    const updated = await dbService.updateOpeningCashBalance(amount);
    refreshData();
    showToast(`Opening cash balance updated to ${APP_CONSTANTS.currencySymbol}${amount}`, 'success');
    return updated;
  };

  const saveCustomer = async (customerData) => {
    const cust = await dbService.saveCustomer(customerData);
    refreshData();
    showToast(`Customer ${cust.name} saved!`, 'success');
    return cust;
  };

  const deleteCustomer = async (id) => {
    await dbService.deleteCustomer(id);
    refreshData();
    showToast('Customer removed', 'info');
  };

  const saveSupplier = async (supplierData) => {
    const sup = await dbService.saveSupplier(supplierData);
    refreshData();
    showToast(`Supplier ${sup.name} saved!`, 'success');
    return sup;
  };

  const deleteSupplier = async (id) => {
    await dbService.deleteSupplier(id);
    refreshData();
    showToast('Farm / supplier removed', 'info');
  };

  const recordSupplierPayment = async (paymentData) => {
    const payment = await dbService.recordSupplierPayment(paymentData);
    refreshData();
    showToast(`Payment of ${APP_CONSTANTS.currencySymbol}${paymentData.amount} paid to farm recorded!`, 'success');
    return payment;
  };

  const deleteSupplierLedgerEntry = async (entryId) => {
    await dbService.deleteSupplierLedgerEntry(entryId);
    refreshData();
    showToast('Supplier entry removed and balance updated', 'info');
  };

  const updateBusinessProfile = async (updates) => {
    const updated = await dbService.updateBusinessProfile(updates);
    refreshData();
    showToast('Business settings updated!', 'success');
    return updated;
  };

  const updateEggRates = async (newRates) => {
    const updated = await dbService.updateEggRates(newRates);
    refreshData();
    showToast('Daily egg retail and wholesale rates updated!', 'success');
    return updated;
  };

  const resetDatabase = async () => {
    await dbService.resetToSeedData();
    refreshData();
    showToast('Database reset to clean state', 'info');
  };

  const resetOperationalDataKeepCustomers = async () => {
    await dbService.resetOperationalDataKeepCustomers();
    refreshData();
    showToast('All balances and transactions reset. Customer list kept.', 'info');
  };

  const saveStaffMember = async (staffData) => {
    const list = await dbService.saveStaffMember(staffData);
    refreshData();
    showToast('Staff account saved', 'success');
    return list;
  };

  // Unit settings helpers
  const eggsPerTray = data.business?.eggsPerTray || APP_CONSTANTS.defaultEggsPerTray;
  const traysPerCrate = data.business?.traysPerCrate || APP_CONSTANTS.defaultTraysPerCrate;
  const eggsPerCrate = eggsPerTray * traysPerCrate;
  const currencySymbol = data.business?.currencySymbol || APP_CONSTANTS.currencySymbol;

  // Rate helpers (Wholesale Sale Price & Retail Price)
  const rates = data.business?.rates || {
    wholesalePerEgg: 0,
    retailPerEgg: 0,
    farmPurchasePerEgg: 0,
    lastUpdated: new Date().toISOString(),
    varieties: {},
  };

  const wholesalePerCrate = crateRateFromStored(rates, eggsPerCrate, 'wholesale');
  const retailPerCrate = crateRateFromStored(rates, eggsPerCrate, 'retail');
  const farmPurchasePerCrate = crateRateFromStored(rates, eggsPerCrate, 'farmPurchase');

  const wholesalePerEgg = eggsPerCrate ? wholesalePerCrate / eggsPerCrate : 0;
  const retailPerEgg = eggsPerCrate ? retailPerCrate / eggsPerCrate : 0;
  const farmPurchasePerEgg = eggsPerCrate ? farmPurchasePerCrate / eggsPerCrate : 0;

  const wholesalePerTray = traysPerCrate ? wholesalePerCrate / traysPerCrate : 0;
  const retailPerTray = traysPerCrate ? retailPerCrate / traysPerCrate : 0;

  const retailMarkup = Number((retailPerEgg - wholesalePerEgg).toFixed(2));
  const retailMarkupPercent = wholesalePerEgg > 0 ? ((retailMarkup / wholesalePerEgg) * 100).toFixed(1) : '0';

  // Outstanding receivables
  const totalReceivables = (data.customers || []).reduce(
    (sum, c) => sum + (Number(c.currentDue) || 0),
    0
  );

  // Total payables
  const totalPayables = (data.suppliers || []).reduce(
    (sum, s) => sum + (Number(s.currentPayable) || 0),
    0
  );

  return (
    <AppContext.Provider
      value={{
        business: data.business,
        customers: data.customers || [],
        suppliers: data.suppliers || [],
        supplierPurchases: data.supplierPurchases || [],
        supplierLedger: data.supplierLedger || [],
        stock: data.stock || { totalEggs: 0, brokenEggsToday: 0 },
        stockHistory: data.stockHistory || [],
        wastageLogs: data.wastageLogs || [],
        bills: data.bills || [],
        payments: data.payments || [],
        customerTransactions: data.customerTransactions || [],
        generalLedger: data.generalLedger || [],
        expenses: data.expenses || [],
        cashAdditions: data.cashAdditions || [],
        cashSummary: data.cashSummary || {},
        remainingCashBalance: data.remainingCashBalance ?? (data.cashSummary?.remainingBalance || 0),
        cashbookLedger: data.cashbookLedger || [],
        staff: data.staff || [],
        activeSessions: data.activeSessions || [],
        eggsPerTray,
        traysPerCrate,
        eggsPerCrate,
        currencySymbol,
        rates,
        wholesalePerEgg,
        wholesalePerTray,
        wholesalePerCrate,
        retailPerEgg,
        retailPerTray,
        retailPerCrate,
        farmPurchasePerEgg,
        farmPurchasePerCrate,
        retailMarkup,
        retailMarkupPercent,
        updateEggRates,
        totalReceivables,
        totalPayables,
        notification,
        activeReceiptBill,
        setActiveReceiptBill,
        showToast,
        createBill,
        updateBill,
        deleteBill,
        deleteLedgerEntry,
        deleteStockHistoryEntry,
        recordPayment,
        recordSupplierPurchase,
        logWastage,
        recordExpense,
        deleteExpense,
        recordCashAddition,
        deleteCashAddition,
        updateOpeningCashBalance,
        saveCustomer,
        deleteCustomer,
        saveSupplier,
        deleteSupplier,
        recordSupplierPayment,
        deleteSupplierLedgerEntry,
        updateBusinessProfile,
        refreshData,
        resetDatabase,
        resetOperationalDataKeepCustomers,
        saveStaffMember,
        pushToCloud: dbService.pushToCloud,
        pullFromCloud: dbService.pullFromCloud,
        syncWithCloud: dbService.syncWithCloud,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within an AppProvider');
  return context;
};
