export const TRANSLATIONS = {
  en: {
    // App & Layout
    appName: 'EggLedger',
    appTagline: 'Wholesale Mandi POS & Khata',
    newInvoiceBtn: 'New Egg Invoice',
    syncActive: 'Sync Active',
    activeSessions: 'active sessions',
    switchRole: 'Switch Role',
    role: 'Role',
    owner: 'Owner',
    cashier: 'Cashier',
    language: 'Language',
    urdu: 'اردو',
    english: 'English',
    bilingual: 'Bilingual',

    // Navigation
    navDashboard: 'Dashboard',
    navBilling: 'Billing / POS',
    navCustomers: 'Customers (Khata)',
    navLedger: 'Overall Ledger',
    navStock: 'Stock & Wastage',
    navSuppliers: 'Suppliers & Farms',
    navPayments: 'Payments & Reminders',
    navExpenses: 'Expenses',
    navReports: 'Reports & P&L',
    navSettings: 'Settings',
    navSupabase: 'Supabase Cloud Sync',

    // Common Actions
    save: 'Save',
    cancel: 'Cancel',
    delete: 'Delete',
    edit: 'Edit',
    search: 'Search',
    filter: 'Filter',
    print: 'Print',
    share: 'Share',
    export: 'Export',
    refresh: 'Refresh',
    back: 'Back',
    close: 'Close',
    add: 'Add',
    all: 'All',
    viewAll: 'View All',
    actions: 'Actions',
    status: 'Status',
    date: 'Date',
    time: 'Time',
    notes: 'Notes / Remarks',
    confirm: 'Confirm',
    yes: 'Yes',
    no: 'No',

    // Units & Mandi Terms
    piece: 'Piece',
    pieces: 'Pieces / Eggs',
    tray: 'Tray (30 eggs)',
    trays: 'Trays',
    crate: 'Crate / Peti',
    crates: 'Crates / Peti',
    eggs: 'Eggs',
    rate: 'Rate',
    ratePerEgg: 'Rate / Egg',
    ratePerUnit: 'Rate / Unit',
    wholesaleRate: 'Wholesale Rate',
    retailRate: 'Retail Rate',
    purchaseRate: 'Farm Purchase Rate',
    wholesale: 'Wholesale',
    retail: 'Retail',

    // Dashboard
    todaySales: "Today's Sales",
    todayCollection: "Today's Cash Collection",
    marketReceivables: 'Total Outstanding Dues (Udhaar)',
    inStockEggs: 'In-Stock Eggs',
    rateBoardTitle: "Today's Mandi Egg Rates",
    updateRates: 'Update Rates',
    quickActions: 'Quick Actions',
    newBill: 'New Bill (F2)',
    addCustomer: 'Add Customer',
    recordPurchase: 'Log Farm Purchase',
    logWastage: 'Log Wastage',
    last7DaysSales: 'Sales Trend (Last 7 Days)',
    lowStockAlert: 'Low Stock Alert',
    cratesLeft: 'crates remaining in warehouse',
    recentTransactions: 'Recent Transactions',
    noRecentTransactions: 'No recent transactions yet',
    quickKhataSummary: 'Top Khata Balances',

    // Billing / POS
    selectCustomer: 'Select Customer',
    walkinCustomer: 'Walk-in Cash Customer',
    registeredCustomer: 'Registered Khata Customer',
    addNewCustomer: 'Add New Customer',
    customerName: 'Customer Name',
    customerPhone: 'Phone Number',
    shopName: 'Shop / Business Name',
    areaCity: 'Area / City',
    pricingTier: 'Pricing Tier',
    lineItems: 'Egg Line Items',
    eggType: 'Egg Variety',
    unitType: 'Unit (Peti / Tray / Pc)',
    quantity: 'Quantity',
    unitPrice: 'Unit Price',
    lineTotal: 'Total',
    addItem: '+ Add Another Item',
    clearAll: 'Clear / Reset',
    orderSummary: 'Bill Summary',
    subtotal: 'Subtotal',
    discount: 'Discount',
    grandTotal: 'Grand Total (صافی رقم)',
    amountPaid: 'Amount Paid (وصول رقم)',
    balanceDue: 'Balance Due (بقایا جات)',
    paymentMode: 'Payment Mode',
    saveAndPrint: 'Save & Print (Thermal)',
    saveOnly: 'Save Invoice',
    shareWhatsApp: 'Send WhatsApp Bill',
    billNumber: 'Bill #',
    cash: 'Cash',
    online: 'Online / UPI / EasyPaisa',
    bankTransfer: 'Bank Transfer',
    cheque: 'Cheque',

    // Egg Varieties
    whiteStandard: 'White Commercial (Standard)',
    whiteLarge: 'White Large Grade A',
    brownCountry: 'Brown Country Eggs',
    doubleYolk: 'Double Yolk Mandi Premium',
    desiOrganic: 'Desi / Free-Range Organic',
    kadaknath: 'Kadaknath Black Meat Eggs',

    // Customers & Khata
    customerListTitle: 'Customer Accounts & Khata (گاہک کھاتہ)',
    searchCustomers: 'Search customer by name, shop, phone, city...',
    currentDue: 'Current Due (ادھار)',
    receivePayment: 'Receive Payment',
    viewKhata: 'View Statement',
    sendReminder: 'WhatsApp Reminder',
    noCustomersFound: 'No customers found',
    newCustomerTitle: 'Add New Customer (نیا گاہک)',
    address: 'Address / Market Location',
    creditLimit: 'Credit Limit',

    // Stock & Wastage
    stockTitle: 'Inventory Stock & Wastage (اسٹاک رجسٹر)',
    totalEggsInStock: 'Total Stock Available',
    brokenEggsToday: "Broken / Cracked Today (ٹوٹ پھوٹ)",
    recordInward: '+ Inward Stock Purchase',
    recordBroken: '+ Log Broken Eggs',
    stockHistory: 'Stock Movement Log',
    inwardStock: 'Inward (آمد)',
    outwardStock: 'Sale (فروخت)',
    wastageStock: 'Wastage (ٹوٹ پھوٹ)',

    // Suppliers & Farms
    supplierListTitle: 'Suppliers & Poultry Farms (سپلائر کھاتہ)',
    searchSuppliers: 'Search supplier or poultry farm...',
    paySupplier: 'Pay Farm / Supplier',
    totalPayables: 'Total Payable to Farms',
    newPurchaseTitle: 'Record Farm Inward Purchase (خریداری آمد)',
    supplierName: 'Supplier / Farm Name',
    cratesInward: 'Crates Inward',
    vehicleNo: 'Vehicle / Driver #',

    // Payments & Dues
    paymentsDueTitle: 'Market Receivables & Dues (بقایا جات و تقاضا)',
    overdueWarning: 'Overdue accounts requiring collection follow-up',
    totalPending: 'Total Outstanding Balance',
    customerCount: 'Customers with Due Balances',

    // Expenses
    expensesTitle: 'Daily Mandi Expenses (روزمرہ اخراجات)',
    addExpense: '+ New Expense',
    totalExpensesToday: "Today's Expenses",
    expenseCategory: 'Category',
    expenseAmount: 'Amount',

    // Reports
    reportsTitle: 'Reports & Profit/Loss (کاروباری رپورٹ و منافع)',
    netProfit: 'Estimated Gross Profit',
    totalRevenue: 'Total Revenue',
    totalCost: 'Cost of Goods Sold',

    // Settings
    settingsTitle: 'System & Business Settings (ترتیبات)',
    businessProfile: 'Business Profile',
    eggConversions: 'Egg Unit & Peti Conversions',
    rateSettings: 'Default Mandi Rates',
    backupRestore: 'Data Backup & Restore',
    exportJson: 'Export Backup (JSON)',
    importJson: 'Import Backup (JSON)',
    resetData: 'Reset Database (Clean State)',
    languagePref: 'System Language',
    chooseUrdu: 'Urdu (اردو) - مکمل اردو میں استعمال کریں',
    chooseEnglish: 'English - Standard English Interface',

    // Receipts
    receiptTitle: 'CASH MEMO / INVOICE',
    receiptSub: 'Authorized Wholesale Egg Mandi Supplier',
    printReceipt: 'Print Thermal Receipt (80mm)',
    downloadPdf: 'Download PDF',
    thankYou: 'Thank you for your business! Goods once sold will not be returned.',
  },

  ur: {
    // App & Layout
    appName: 'ایگ لیجر',
    appTagline: 'ہول سیل انڈہ منڈی پی او ایس اور کھاتہ رجسٹر',
    newInvoiceBtn: '+ نیا انڈہ بل بنائیں',
    syncActive: 'ڈیٹا سنک آن ہے',
    activeSessions: 'ایکٹو سیشنز',
    switchRole: 'رول تبدیل کریں',
    role: 'عہدہ',
    owner: 'مالک / سیٹھ',
    cashier: 'کیشئر / منشی',
    language: 'زبان',
    urdu: 'اردو',
    english: 'English',
    bilingual: 'بامعنی اردو',

    // Navigation
    navDashboard: 'ڈیش بورڈ',
    navBilling: 'بلنگ / کیش کاؤنٹر',
    navCustomers: 'گاہک کھاتہ رجسٹر',
    navLedger: 'روزنامچہ و لیجر',
    navStock: 'اسٹاک و ٹوٹ پھوٹ',
    navSuppliers: 'فارم و سپلائرز',
    navPayments: 'وصولیاں و بقایا جات',
    navExpenses: 'روزانہ اخراجات',
    navReports: 'رپورٹس و نفع نقصان',
    navSettings: 'ترتیبات (سیٹنگز)',
    navSupabase: 'کلاؤڈ آن لائن سنک',

    // Common Actions
    save: 'محفوظ کریں',
    cancel: 'منسوخ کریں',
    delete: 'حذف کریں',
    edit: 'تبدیل کریں',
    search: 'تلاش کریں',
    filter: 'فلٹر',
    print: 'پرنٹ کریں',
    share: 'شیئر کریں',
    export: 'ایکسپورٹ فائل',
    refresh: 'ریفریش',
    back: 'واپس جائیں',
    close: 'بند کریں',
    add: 'شامل کریں',
    all: 'سب',
    viewAll: 'تمام دیکھیں',
    actions: 'کارروائی',
    status: 'حالت',
    date: 'تاریخ',
    time: 'وقت',
    notes: 'تفصیل / نوٹ',
    confirm: 'تصدیق کریں',
    yes: 'ہاں',
    no: 'نہیں',

    // Units & Mandi Terms
    piece: 'دانہ',
    pieces: 'انڈے / دانے',
    tray: 'ٹرے (30 انڈے)',
    trays: 'ٹرے',
    crate: 'پیٹی / کریٹ',
    crates: 'پیٹی / کریٹ',
    eggs: 'انڈے',
    rate: 'ریٹ',
    ratePerEgg: 'ریٹ فی دانہ',
    ratePerUnit: 'ریٹ فی یونٹ',
    wholesaleRate: 'ہول سیل ریٹ',
    retailRate: 'پرچون ریٹ',
    purchaseRate: 'فارم خریداری ریٹ',
    wholesale: 'ہول سیل (تھوک)',
    retail: 'پرچون (ریٹیل)',

    // Dashboard
    todaySales: 'آج کی کل فروخت',
    todayCollection: 'آج کی کل وصولی (کیش)',
    marketReceivables: 'مارکیٹ کا کل ادھار (بقایا جات)',
    inStockEggs: 'موجودہ گودام اسٹاک',
    rateBoardTitle: 'آج کے سرکاری / منڈی انڈہ ریٹ',
    updateRates: 'ریٹ تبدیل کریں',
    quickActions: 'فوری بٹنز',
    newBill: 'نیا بل بنائیں (F2)',
    addCustomer: 'نیا گاہک درج کریں',
    recordPurchase: 'فارم آمد درج کریں',
    logWastage: 'ٹوٹے انڈے درج کریں',
    last7DaysSales: 'گزشتہ 7 دنوں کی فروخت',
    lowStockAlert: 'کم اسٹاک کی اطلاع',
    cratesLeft: 'پیٹیاں گودام میں باقی ہیں',
    recentTransactions: 'حالیہ بل اور ٹرانزیکشنز',
    noRecentTransactions: 'ابھی تک کوئی لین دین درج نہیں ہوا',
    quickKhataSummary: 'زیادہ ادھار والے گاہک',

    // Billing / POS
    selectCustomer: 'گاہک منتخب کریں',
    walkinCustomer: 'عام گاہک (نقد کیش)',
    registeredCustomer: 'رجسٹرڈ کھاتہ دار گاہک',
    addNewCustomer: '+ نیا گاہک درج کریں',
    customerName: 'گاہک کا نام',
    customerPhone: 'موبائل نمبر',
    shopName: 'دکان / بیکری کا نام',
    areaCity: 'علاقہ / شہر',
    pricingTier: 'ریٹ کی قسم',
    lineItems: 'آئٹمز و انڈوں کی تفصیل',
    eggType: 'انڈے کی قسم',
    unitType: 'یونٹ (پیٹی / ٹرے / دانہ)',
    quantity: 'تعداد',
    unitPrice: 'یونٹ قیمت',
    lineTotal: 'کل قیمت',
    addItem: '+ مزید آئٹم شامل کریں',
    clearAll: 'کلیئر / نیا شروع کریں',
    orderSummary: 'بل کا خلاصہ',
    subtotal: 'کل رقم',
    discount: 'رعایت (ڈسکاؤنٹ)',
    grandTotal: 'صافی کل بل (Grand Total)',
    amountPaid: 'موصول رقم (نقد ادا شدہ)',
    balanceDue: 'باقی رقم (ادھار / واجب الادا)',
    paymentMode: 'ادائیگی کا ذریعہ',
    saveAndPrint: 'بل محفوظ اور تھرمل پرنٹ (80mm)',
    saveOnly: 'بل محفوظ کریں',
    shareWhatsApp: 'واٹس ایپ پر بل بھیجیں',
    billNumber: 'بل نمبر',
    cash: 'نقد (کیش)',
    online: 'آن لائن / ایزی پیسہ / جاز کیش',
    bankTransfer: 'بینک ٹرانسفر',
    cheque: 'چیک',

    // Egg Varieties
    whiteStandard: 'سفید کمرشل (اسٹینڈرڈ)',
    whiteLarge: 'سفید بڑا گریڈ A',
    brownCountry: 'براؤن دیسی انڈے',
    doubleYolk: 'ڈبل زردی اسپیشل منڈی',
    desiOrganic: 'اصیل دیسی آرگینک',
    kadaknath: 'کڑک ناتھ کالے انڈے',

    // Customers & Khata
    customerListTitle: 'گاہکوں کا کھاتہ رجسٹر (Khata)',
    searchCustomers: 'گاہک کا نام، دکان، فون یا شہر تلاش کریں...',
    currentDue: 'واجب الادا ادھار',
    receivePayment: 'ادائیگی وصول کریں',
    viewKhata: 'کھاتہ اسٹیٹمنٹ دیکھیں',
    sendReminder: 'واٹس ایپ تقاضا بھیجیں',
    noCustomersFound: 'کوئی گاہک نہیں ملا',
    newCustomerTitle: 'نیا گاہک درج کریں',
    address: 'پتہ / مارکیٹ لوکیشن',
    creditLimit: 'ادھار کی حد (کریڈٹ لمیٹ)',

    // Stock & Wastage
    stockTitle: 'گودام اسٹاک و ٹوٹ پھوٹ رجسٹر',
    totalEggsInStock: 'کل دستیاب اسٹاک',
    brokenEggsToday: 'آج کے ٹوٹے انڈے (نقصان)',
    recordInward: '+ فارم سے انڈوں کی آمد',
    recordBroken: '+ ٹوٹ پھوٹ درج کریں',
    stockHistory: 'اسٹاک آمد و رفت ریکارڈ',
    inwardStock: 'آمد (خریداری)',
    outwardStock: 'فروخت (سیل)',
    wastageStock: 'ٹوٹ پھوٹ (ضائع)',

    // Suppliers & Farms
    supplierListTitle: 'پولٹری فارم و سپلائرز کھاتہ',
    searchSuppliers: 'سپلائر یا پولٹری فارم تلاش کریں...',
    paySupplier: 'فارم کو ادائیگی کریں',
    totalPayables: 'فارمز کو کل واجب الادا رقم',
    newPurchaseTitle: 'فارم سے مال کی آمد درج کریں',
    supplierName: 'سپلائر / فارم کا نام',
    cratesInward: 'آمد شدہ پیٹیاں',
    vehicleNo: 'گاڑی نمبر / ڈرائیور کا نام',

    // Payments & Dues
    paymentsDueTitle: 'مارکیٹ بقایا جات اور تقاضے',
    overdueWarning: 'جن گاہکوں سے ادھار رقم وصول کرنی ہے',
    totalPending: 'مارکیٹ کا کل بقایا ادھار',
    customerCount: 'بقایا رکھنے والے گاہک',

    // Expenses
    expensesTitle: 'روزمرہ منڈی اخراجات',
    addExpense: '+ نیا خرچہ درج کریں',
    totalExpensesToday: 'آج کے کل اخراجات',
    expenseCategory: 'خرچے کی قسم',
    expenseAmount: 'رقم',

    // Reports
    reportsTitle: 'کاروباری رپورٹس اور نفع و نقصان',
    netProfit: 'تخمینہ منافع',
    totalRevenue: 'کل آمدنی (سیل)',
    totalCost: 'خریداری لاگت',

    // Settings
    settingsTitle: 'کاروباری ترتیبات (سیٹنگز)',
    businessProfile: 'دکان / فرم کی معلومات',
    eggConversions: 'پیٹی اور ٹرے کی گنتی کے اصول',
    rateSettings: 'روزانہ کے منڈی ریٹ سیٹ کریں',
    backupRestore: 'ڈیٹا بیک اپ اور بحالی',
    exportJson: 'بیک اپ فائل ڈاؤن لوڈ کریں (JSON)',
    importJson: 'بیک اپ بحال کریں (JSON)',
    resetData: 'تمام ڈیٹا ری سیٹ کریں',
    languagePref: 'سسٹم کی زبان (Language)',
    chooseUrdu: 'اردو (Urdu) - آسان اور مکمل اردو میں استعمال کریں',
    chooseEnglish: 'English - انگریزی انٹرفیس',

    // Receipts
    receiptTitle: 'کیش میمو / بل انوائس',
    receiptSub: 'ہول سیل انڈہ کمیشن ایجنٹ و سپلائر',
    printReceipt: 'تھرمل رسید پرنٹ کریں (80mm)',
    downloadPdf: 'پی ڈی ایف ڈاؤن لوڈ کریں',
    thankYou: 'آپ کے تعاون کا شکریہ! بکا ہوا مال واپس نہیں ہو گا۔',
  },
};

export const getTranslation = (lang, key, fallback = '') => {
  const dictionary = TRANSLATIONS[lang] || TRANSLATIONS.en;
  if (dictionary && dictionary[key] !== undefined) {
    return dictionary[key];
  }
  const fallbackDict = TRANSLATIONS.en;
  return fallbackDict[key] !== undefined ? fallbackDict[key] : fallback || key;
};

/**
 * Format Egg Breakdown in Urdu or English
 * e.g. "12 پیٹی + 3 ٹرے + 15 دانے" in Urdu
 * or "12 Crates + 3 Trays + 15 Pcs" in English
 */
export const formatEggBreakdownI18n = (totalEggs, eggsPerTray = 30, traysPerCrate = 12, lang = 'en') => {
  const pieces = Math.max(0, parseInt(totalEggs, 10) || 0);
  const eggsPerCrate = eggsPerTray * traysPerCrate;

  const crates = Math.floor(pieces / eggsPerCrate);
  const remAfterCrates = pieces % eggsPerCrate;
  const trays = Math.floor(remAfterCrates / eggsPerTray);
  const loosePcs = remAfterCrates % eggsPerTray;

  if (lang === 'ur') {
    const parts = [];
    if (crates > 0) parts.push(`${crates} پیٹی`);
    if (trays > 0) parts.push(`${trays} ٹرے`);
    if (loosePcs > 0 || parts.length === 0) parts.push(`${loosePcs} دانے`);
    return parts.join(' + ');
  }

  const parts = [];
  if (crates > 0) parts.push(`${crates} Crates`);
  if (trays > 0) parts.push(`${trays} Trays`);
  if (loosePcs > 0 || parts.length === 0) parts.push(`${loosePcs} Pcs`);
  return parts.join(' + ');
};

/**
 * Format unit name in selected language
 */
export const formatUnitNameI18n = (unitType, lang = 'en') => {
  const u = (unitType || '').toLowerCase();
  if (lang === 'ur') {
    if (u === 'crate') return 'پیٹی';
    if (u === 'tray') return 'ٹرے';
    return 'دانہ';
  }
  if (u === 'crate') return 'Crate';
  if (u === 'tray') return 'Tray';
  return 'Piece';
};
