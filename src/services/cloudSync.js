import { getSupabaseClient, isSupabaseConfigured } from './supabaseClient.js';

const ID_MAP_KEY = 'eggledger_cloud_id_map';
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const loadIdMap = () => {
  try {
    const raw = localStorage.getItem(ID_MAP_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    /* ignore */
  }
  return {
    business: null,
    customers: {},
    suppliers: {},
    supplierPurchases: {},
    invoices: {},
    invoiceItems: {},
    payments: {},
    stock: {},
    expenses: {},
  };
};

const saveIdMap = (map) => {
  try {
    localStorage.setItem(ID_MAP_KEY, JSON.stringify(map));
  } catch (e) {
    console.warn('Could not persist cloud id map', e);
  }
};

const isUuid = (value) => typeof value === 'string' && UUID_RE.test(value);

const newUuid = () =>
  (typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        const v = c === 'x' ? r : (r & 0x3) | 0x8;
        return v.toString(16);
      }));

const cloudId = (map, bucket, localId) => {
  if (!localId) return newUuid();
  if (isUuid(localId)) return localId;
  if (!map[bucket]) map[bucket] = {};
  if (!map[bucket][localId]) map[bucket][localId] = newUuid();
  return map[bucket][localId];
};

const localIdFor = (map, bucket, uuid) => {
  if (!uuid) return uuid;
  const entries = Object.entries(map[bucket] || {});
  const found = entries.find(([, cloud]) => cloud === uuid);
  return found ? found[0] : uuid;
};

const rememberMapping = (map, bucket, localId, uuid) => {
  if (!localId || !uuid || localId === uuid) return;
  if (!map[bucket]) map[bucket] = {};
  map[bucket][localId] = uuid;
};

const throwIfError = (error, label) => {
  if (!error) return;
  const hint = /row-level security|RLS|permission denied|42501/i.test(error.message || '')
    ? ' Run the “Allow app sync” SQL on Cloud Sync, then try again.'
    : '';
  throw new Error(`${label}: ${error.message}${hint}`);
};

const normalizeUnit = (unit) => {
  const u = String(unit || 'piece').toLowerCase();
  if (u === 'crate' || u === 'tray' || u === 'piece') return u;
  return 'piece';
};

const normalizeStockType = (type) => {
  if (type === 'inwardPurchase' || type === 'outwardSale' || type === 'breakageWastage') return type;
  if (String(type).toLowerCase().includes('waste') || String(type).toLowerCase().includes('break')) {
    return 'breakageWastage';
  }
  if (String(type).toLowerCase().includes('in')) return 'inwardPurchase';
  return 'outwardSale';
};

export const getCloudClientOrThrow = () => {
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase is not connected. Save Project URL and Anon Key first.');
  }
  const client = getSupabaseClient();
  if (!client) throw new Error('Supabase client is not ready. Save credentials again.');
  return client;
};

const ensureBusinessId = async (client, state, map) => {
  if (map.business && isUuid(map.business)) {
    const { data } = await client.from('businesses').select('id').eq('id', map.business).maybeSingle();
    if (data?.id) return data.id;
  }

  const { data: existing, error: listError } = await client
    .from('businesses')
    .select('id, name')
    .limit(5);
  throwIfError(listError, 'Could not read businesses');

  if (existing?.length) {
    map.business = existing[0].id;
    return existing[0].id;
  }

  const id = isUuid(state.business?.id) ? state.business.id : newUuid();
  const biz = state.business || {};
  const { data: inserted, error } = await client
    .from('businesses')
    .insert({
      id,
      name: biz.name || 'Egg POS Trading Co.',
      tagline: biz.tagline || '',
      phone: biz.phone || '',
      address: biz.address || '',
      city: biz.city || '',
      gstin: biz.gstin || '',
      upi_id: biz.upiId || '',
      bank_details: biz.bankDetails || '',
      receipt_footer_note: biz.receiptFooterNote || '',
      eggs_per_tray: biz.eggsPerTray || 30,
      trays_per_crate: biz.traysPerCrate || 12,
      currency_symbol: biz.currencySymbol || 'Rs. ',
      currency_code: biz.currencyCode || 'PKR',
    })
    .select('id')
    .single();
  throwIfError(error, 'Could not create business in Supabase');
  map.business = inserted.id;
  return inserted.id;
};

export const pushStateToSupabase = async (state) => {
  const client = getCloudClientOrThrow();
  const map = loadIdMap();
  const counts = {
    businesses: 0,
    customers: 0,
    suppliers: 0,
    invoices: 0,
    invoice_items: 0,
    payments: 0,
    stock_transactions: 0,
    expenses: 0,
    settings: 0,
  };

  const businessId = await ensureBusinessId(client, state, map);

  const biz = state.business || {};
  const { error: bizErr } = await client.from('businesses').upsert({
    id: businessId,
    name: biz.name || 'Egg POS Trading Co.',
    tagline: biz.tagline || '',
    phone: biz.phone || '',
    address: biz.address || '',
    city: biz.city || '',
    gstin: biz.gstin || '',
    upi_id: biz.upiId || '',
    bank_details: biz.bankDetails || '',
    receipt_footer_note: biz.receiptFooterNote || '',
    eggs_per_tray: biz.eggsPerTray || 30,
    trays_per_crate: biz.traysPerCrate || 12,
    currency_symbol: biz.currencySymbol || 'Rs. ',
    currency_code: biz.currencyCode || 'PKR',
  });
  throwIfError(bizErr, 'Could not save business');
  counts.businesses = 1;

  const { error: settingsErr } = await client.from('settings').upsert({
    business_id: businessId,
    config: {
      rates: biz.rates || {},
      openingCashBalance: biz.openingCashBalance || 0,
      staff: state.staff || [],
      stock: state.stock || {},
    },
    updated_at: new Date().toISOString(),
  }, { onConflict: 'business_id' });
  if (settingsErr) {
    const payload = {
      business_id: businessId,
      config: {
        rates: biz.rates || {},
        openingCashBalance: biz.openingCashBalance || 0,
        staff: state.staff || [],
        stock: state.stock || {},
      },
      updated_at: new Date().toISOString(),
    };
    const { data: existingSetting } = await client.from('settings').select('id').eq('business_id', businessId).maybeSingle();
    const retry = existingSetting?.id
      ? await client.from('settings').update(payload).eq('id', existingSetting.id)
      : await client.from('settings').insert(payload);
    throwIfError(retry.error, 'Could not save settings');
  }
  counts.settings = 1;

  const customerRows = (state.customers || []).map((c) => {
    const id = cloudId(map, 'customers', c.id);
    return {
      id,
      business_id: businessId,
      name: c.name || 'Customer',
      shop_name: c.shopName || '',
      phone: c.phone || '',
      address: c.address || '',
      city: c.city || '',
      opening_balance: Number(c.openingBalance) || 0,
      current_due: Number(c.currentDue) || 0,
      credit_limit: Number(c.creditLimit) || 0,
      default_rate_type: c.defaultRateType || 'wholesale',
      egg_type_preference: c.eggTypePreference || '',
      last_billed_at: c.lastBilledAt || null,
    };
  });
  if (customerRows.length) {
    const { error } = await client.from('customers').upsert(customerRows);
    throwIfError(error, 'Could not save customers');
    counts.customers = customerRows.length;
  }

  const supplierRows = (state.suppliers || []).map((s) => {
    const id = cloudId(map, 'suppliers', s.id);
    return {
      id,
      business_id: businessId,
      name: s.name || 'Farm',
      contact_person: s.contactPerson || '',
      phone: s.phone || '',
      farm_location: s.farmLocation || '',
      current_payable: Number(s.currentPayable) || 0,
    };
  });
  if (supplierRows.length) {
    const { error } = await client.from('suppliers').upsert(supplierRows);
    throwIfError(error, 'Could not save suppliers');
    counts.suppliers = supplierRows.length;
  }

  const purchaseRows = (state.supplierPurchases || []).map((p) => {
    const id = cloudId(map, 'supplierPurchases', p.id);
    const supplierId = p.supplierId ? cloudId(map, 'suppliers', p.supplierId) : null;
    return {
      id,
      business_id: businessId,
      supplier_id: supplierId,
      supplier_name: p.supplierName || 'Farm',
      crates_count: Number(p.cratesCount) || 0,
      total_eggs: Number(p.totalEggs) || 0,
      rate_per_crate: Number(p.ratePerCrate) || 0,
      rate_per_egg: Number(p.ratePerEgg) || 0,
      total_amount: Number(p.totalAmount) || 0,
      paid_amount: Number(p.paidAmount) || 0,
      due_amount: Number(p.dueAmount) || 0,
      payment_status: p.paymentStatus || 'UNPAID',
      reference_number: p.referenceNumber || '',
      vehicle_number: p.vehicleNumber || '',
      batch_lot: p.batchLot || '',
      notes: p.notes || '',
      created_at: p.date || p.createdAt || new Date().toISOString(),
    };
  }).filter((p) => p.supplier_id);
  if (purchaseRows.length) {
    try {
      const { error } = await client.from('supplier_purchases').upsert(purchaseRows);
      if (!error) counts.supplier_purchases = purchaseRows.length;
    } catch (e) {
      console.warn('Could not sync supplier_purchases (run migration 004 in Supabase)', e);
    }
  }

  const invoiceRows = (state.bills || []).map((b) => {
    const id = cloudId(map, 'invoices', b.id);
    const customerId = b.customerId ? cloudId(map, 'customers', b.customerId) : null;
    const status = b.paymentStatus
      || ((Number(b.balanceDue) || 0) <= 0 ? 'PAID' : (Number(b.paidAmount) || 0) > 0 ? 'PARTIAL' : 'UNPAID');
    return {
      id,
      business_id: businessId,
      customer_id: customerId,
      bill_number: b.billNumber || id,
      customer_name: b.customerName || '',
      customer_phone: b.customerPhone || '',
      subtotal: Number(b.subtotal) || 0,
      discount: Number(b.discount) || 0,
      grand_total: Number(b.grandTotal) || 0,
      paid_amount: Number(b.paidAmount) || 0,
      balance_due: Number(b.balanceDue) || 0,
      payment_mode: b.paymentMode || 'Cash',
      payment_status: status,
      notes: b.notes || '',
      created_at: b.createdAt || new Date().toISOString(),
    };
  });
  if (invoiceRows.length) {
    const { error } = await client.from('invoices').upsert(invoiceRows);
    throwIfError(error, 'Could not save invoices');
    counts.invoices = invoiceRows.length;
  }

  const itemRows = [];
  (state.bills || []).forEach((b) => {
    const invoiceId = cloudId(map, 'invoices', b.id);
    (b.items || []).forEach((item, index) => {
      const localItemId = item.id || `${b.id}_item_${index}`;
      itemRows.push({
        id: cloudId(map, 'invoiceItems', localItemId),
        invoice_id: invoiceId,
        egg_type: item.eggType || item.variety || 'White Commercial (Standard)',
        unit_type: normalizeUnit(item.unitType),
        quantity: Number(item.quantity) || 0,
        rate_per_egg: Number(item.ratePerEgg) || 0,
        rate_per_unit: Number(item.ratePerUnit) || 0,
        broken_eggs_count: Number(item.brokenEggsCount) || 0,
        total_price: Number(item.totalPrice || item.lineTotal) || 0,
      });
    });
  });
  if (itemRows.length) {
    const { error } = await client.from('invoice_items').upsert(itemRows);
    throwIfError(error, 'Could not save invoice items');
    counts.invoice_items = itemRows.length;
  }

  const paymentRows = (state.payments || []).map((p) => ({
    id: cloudId(map, 'payments', p.id),
    business_id: businessId,
    customer_id: p.customerId ? cloudId(map, 'customers', p.customerId) : null,
    amount: Number(p.amount) || 0,
    payment_mode: p.paymentMode || 'Cash',
    reference: p.reference || '',
    notes: p.notes || '',
    created_at: p.createdAt || p.date || new Date().toISOString(),
  })).filter((p) => p.customer_id);
  if (paymentRows.length) {
    const { error } = await client.from('payments').upsert(paymentRows);
    throwIfError(error, 'Could not save payments');
    counts.payments = paymentRows.length;
  }

  const stockRows = (state.stockHistory || []).map((s) => ({
    id: cloudId(map, 'stock', s.id),
    business_id: businessId,
    transaction_type: normalizeStockType(s.type),
    pieces_changed: Number(s.piecesChanged) || 0,
    crates_equivalent: Number(s.cratesEquivalent) || 0,
    trays_equivalent: Number(s.traysEquivalent) || 0,
    reference_number: s.referenceNumber || '',
    source_or_destination: s.sourceOrDestination || '',
    running_stock_pieces: Number(s.runningStockPieces) || 0,
    created_at: s.timestamp || s.createdAt || new Date().toISOString(),
  }));
  if (stockRows.length) {
    const { error } = await client.from('stock_transactions').upsert(stockRows);
    throwIfError(error, 'Could not save stock');
    counts.stock_transactions = stockRows.length;
  }

  const expenseRows = (state.expenses || []).map((e) => ({
    id: cloudId(map, 'expenses', e.id),
    business_id: businessId,
    category: e.category || 'Other',
    amount: Number(e.amount) || 0,
    payment_mode: e.paymentMode || 'Cash',
    note: e.note || e.notes || '',
    expense_date: e.date || e.expenseDate || e.createdAt || new Date().toISOString(),
  }));
  if (expenseRows.length) {
    const { error } = await client.from('expenses').upsert(expenseRows);
    throwIfError(error, 'Could not save expenses');
    counts.expenses = expenseRows.length;
  }

  saveIdMap(map);
  return { businessId, counts };
};

export const pullStateFromSupabase = async () => {
  const client = getCloudClientOrThrow();
  const map = loadIdMap();

  const { data: businesses, error: bizErr } = await client.from('businesses').select('*').limit(5);
  throwIfError(bizErr, 'Could not read businesses');
  if (!businesses?.length) {
    return { empty: true, patch: null, counts: {} };
  }

  const bizRow = map.business
    ? businesses.find((b) => b.id === map.business) || businesses[0]
    : businesses[0];
  map.business = bizRow.id;

  const [customersRes, suppliersRes, invoicesRes, itemsRes, paymentsRes, stockRes, expensesRes, settingsRes] =
    await Promise.all([
      client.from('customers').select('*').eq('business_id', bizRow.id),
      client.from('suppliers').select('*').eq('business_id', bizRow.id),
      client.from('invoices').select('*').eq('business_id', bizRow.id),
      client.from('invoice_items').select('*'),
      client.from('payments').select('*').eq('business_id', bizRow.id),
      client.from('stock_transactions').select('*').eq('business_id', bizRow.id),
      client.from('expenses').select('*').eq('business_id', bizRow.id),
      client.from('settings').select('*').eq('business_id', bizRow.id).maybeSingle(),
    ]);

  [
    [customersRes.error, 'customers'],
    [suppliersRes.error, 'suppliers'],
    [invoicesRes.error, 'invoices'],
    [itemsRes.error, 'invoice items'],
    [paymentsRes.error, 'payments'],
    [stockRes.error, 'stock'],
    [expensesRes.error, 'expenses'],
    [settingsRes.error, 'settings'],
  ].forEach(([error, label]) => throwIfError(error, `Could not read ${label}`));

  (customersRes.data || []).forEach((row) => {
    const local = localIdFor(map, 'customers', row.id);
    rememberMapping(map, 'customers', local, row.id);
  });
  (suppliersRes.data || []).forEach((row) => {
    const local = localIdFor(map, 'suppliers', row.id);
    rememberMapping(map, 'suppliers', local, row.id);
  });

  const customers = (customersRes.data || []).map((row) => ({
    id: localIdFor(map, 'customers', row.id),
    cloudId: row.id,
    name: row.name,
    shopName: row.shop_name || '',
    phone: row.phone || '',
    address: row.address || '',
    city: row.city || '',
    openingBalance: Number(row.opening_balance) || 0,
    currentDue: Number(row.current_due) || 0,
    creditLimit: Number(row.credit_limit) || 0,
    defaultRateType: row.default_rate_type || 'wholesale',
    eggTypePreference: row.egg_type_preference || '',
    lastBilledAt: row.last_billed_at || null,
    totalOrders: 0,
  }));

  const suppliers = (suppliersRes.data || []).map((row) => ({
    id: localIdFor(map, 'suppliers', row.id),
    cloudId: row.id,
    name: row.name,
    contactPerson: row.contact_person || '',
    phone: row.phone || '',
    farmLocation: row.farm_location || '',
    currentPayable: Number(row.current_payable) || 0,
  }));

  const itemsByInvoice = {};
  (itemsRes.data || []).forEach((row) => {
    if (!itemsByInvoice[row.invoice_id]) itemsByInvoice[row.invoice_id] = [];
    itemsByInvoice[row.invoice_id].push({
      id: localIdFor(map, 'invoiceItems', row.id),
      eggType: row.egg_type,
      unitType: normalizeUnit(row.unit_type),
      quantity: Number(row.quantity) || 0,
      ratePerEgg: Number(row.rate_per_egg) || 0,
      ratePerUnit: Number(row.rate_per_unit) || 0,
      brokenEggsCount: Number(row.broken_eggs_count) || 0,
      totalPrice: Number(row.total_price) || 0,
    });
  });

  const bills = (invoicesRes.data || []).map((row) => {
    rememberMapping(map, 'invoices', localIdFor(map, 'invoices', row.id), row.id);
    return {
      id: localIdFor(map, 'invoices', row.id),
      cloudId: row.id,
      billNumber: row.bill_number,
      customerId: row.customer_id ? localIdFor(map, 'customers', row.customer_id) : '',
      customerName: row.customer_name,
      customerPhone: row.customer_phone || '',
      items: itemsByInvoice[row.id] || [],
      subtotal: Number(row.subtotal) || 0,
      discount: Number(row.discount) || 0,
      grandTotal: Number(row.grand_total) || 0,
      paidAmount: Number(row.paid_amount) || 0,
      balanceDue: Number(row.balance_due) || 0,
      paymentMode: row.payment_mode || 'Cash',
      paymentStatus: row.payment_status,
      notes: row.notes || '',
      createdAt: row.created_at,
    };
  });

  const payments = (paymentsRes.data || []).map((row) => ({
    id: localIdFor(map, 'payments', row.id),
    cloudId: row.id,
    customerId: row.customer_id ? localIdFor(map, 'customers', row.customer_id) : '',
    amount: Number(row.amount) || 0,
    paymentMode: row.payment_mode || 'Cash',
    reference: row.reference || '',
    notes: row.notes || '',
    createdAt: row.created_at,
    date: row.created_at,
  }));

  const stockHistory = (stockRes.data || []).map((row) => ({
    id: localIdFor(map, 'stock', row.id),
    timestamp: row.created_at,
    type: row.transaction_type,
    piecesChanged: Number(row.pieces_changed) || 0,
    cratesEquivalent: Number(row.crates_equivalent) || 0,
    traysEquivalent: Number(row.trays_equivalent) || 0,
    referenceNumber: row.reference_number || '',
    sourceOrDestination: row.source_or_destination || '',
    runningStockPieces: Number(row.running_stock_pieces) || 0,
  }));

  const expenses = (expensesRes.data || []).map((row) => ({
    id: localIdFor(map, 'expenses', row.id),
    category: row.category,
    amount: Number(row.amount) || 0,
    paymentMode: row.payment_mode || 'Cash',
    note: row.note || '',
    date: row.expense_date || row.created_at,
    createdAt: row.created_at || row.expense_date,
  }));

  let supplierPurchases = [];
  try {
    const { data: purchasesData } = await client
      .from('supplier_purchases')
      .select('*')
      .eq('business_id', bizRow.id);
    if (purchasesData?.length) {
      supplierPurchases = purchasesData.map((row) => {
        const local = localIdFor(map, 'supplierPurchases', row.id);
        rememberMapping(map, 'supplierPurchases', local, row.id);
        return {
          id: local,
          supplierId: localIdFor(map, 'suppliers', row.supplier_id),
          supplierName: row.supplier_name || 'Farm',
          cratesCount: Number(row.crates_count) || 0,
          totalEggs: Number(row.total_eggs) || 0,
          ratePerCrate: Number(row.rate_per_crate) || 0,
          ratePerEgg: Number(row.rate_per_egg) || 0,
          totalAmount: Number(row.total_amount) || 0,
          paidAmount: Number(row.paid_amount) || 0,
          dueAmount: Number(row.due_amount) || 0,
          paymentStatus: row.payment_status || 'UNPAID',
          referenceNumber: row.reference_number || '',
          vehicleNumber: row.vehicle_number || '',
          batchLot: row.batch_lot || '',
          notes: row.notes || '',
          date: row.created_at,
        };
      });
    }
  } catch (e) {
    console.warn('Could not pull supplier_purchases', e);
  }

  const cfg = settingsRes.data?.config || {};
  const lastStock = stockHistory[0]?.runningStockPieces;
  const patch = {
    business: {
      id: bizRow.id,
      name: bizRow.name,
      tagline: bizRow.tagline || '',
      phone: bizRow.phone || '',
      address: bizRow.address || '',
      city: bizRow.city || '',
      gstin: bizRow.gstin || '',
      upiId: bizRow.upi_id || '',
      bankDetails: bizRow.bank_details || '',
      receiptFooterNote: bizRow.receipt_footer_note || '',
      eggsPerTray: bizRow.eggs_per_tray || 30,
      traysPerCrate: bizRow.trays_per_crate || 12,
      currencySymbol: bizRow.currency_symbol || 'Rs. ',
      currencyCode: bizRow.currency_code || 'PKR',
      openingCashBalance: cfg.openingCashBalance || 0,
      rates: cfg.rates || {},
    },
    customers,
    suppliers,
    bills,
    payments,
    stockHistory,
    expenses,
    supplierPurchases: supplierPurchases.length ? supplierPurchases : undefined,
    stock: {
      ...(cfg.stock || {}),
      totalEggs: cfg.stock?.totalEggs ?? lastStock ?? 0,
    },
    staff: Array.isArray(cfg.staff) && cfg.staff.length ? cfg.staff : undefined,
  };

  saveIdMap(map);
  return {
    empty: false,
    patch,
    counts: {
      customers: customers.length,
      suppliers: suppliers.length,
      invoices: bills.length,
      payments: payments.length,
      stock_transactions: stockHistory.length,
      expenses: expenses.length,
    },
  };
};

export const countCloudRows = async () => {
  const client = getCloudClientOrThrow();
  const tables = ['businesses', 'customers', 'suppliers', 'invoices', 'payments', 'expenses', 'settings'];
  const counts = {};
  await Promise.all(
    tables.map(async (table) => {
      const { count, error } = await client.from(table).select('*', { count: 'exact', head: true });
      throwIfError(error, `Could not count ${table}`);
      counts[table] = count || 0;
    })
  );
  return counts;
};

export const probeCloudWrite = async () => {
  const client = getCloudClientOrThrow();
  const { error } = await client.from('businesses').upsert({
    name: 'EggLedger Write Probe',
    tagline: 'sync-probe',
  }).select('id').limit(1);
  throwIfError(error, 'Cloud write is blocked by RLS');
};

