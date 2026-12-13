import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Receipt,
  User,
  Plus,
  Minus,
  Trash2,
  Printer,
  Share2,
  Save,
  RotateCcw,
  Store,
  DollarSign,
  AlertCircle,
  CheckCircle,
  HelpCircle,
  UserCheck,
  UserPlus,
  ShoppingBag,
  Sparkles,
  Phone,
  MapPin,
  Tag,
  ArrowRight,
  Check,
  X,
  CreditCard,
  Banknote,
  Clock,
  Pencil,
} from 'lucide-react';
import { useApp } from '../hooks/useApp';
import { useLanguage } from '../hooks/useLanguage';
import { useAuth } from '../hooks/useAuth';
import { formatCurrency, eggBreakdown } from '../utils/formatters';
import { money2, unitPrice, lineTotalFromCrate, crateFromUnitPrice } from '../utils/eggRates';
import { receiptService } from '../services/receiptService';
import { PAYMENT_MODES } from '../constants/appConstants';
import { RoleGuard } from '../components/common/RoleGuard';
import { USER_ROLES } from '../constants/roles';

const EGG_VARIETIES = [
  'White Commercial (Standard)',
  'White Large Grade A',
  'Brown Country Eggs',
  'Double Yolk Mandi Premium',
  'Desi / Free-Range Organic',
  'Kadaknath Black Meat Eggs',
];

const EGG_VARIETY_LABELS_UR = {
  'White Commercial (Standard)': 'سفید کمرشل (اسٹینڈرڈ)',
  'White Large Grade A': 'سفید بڑا گریڈ A',
  'Brown Country Eggs': 'براؤن دیسی انڈے',
  'Double Yolk Mandi Premium': 'ڈبل زردی اسپیشل منڈی',
  'Desi / Free-Range Organic': 'اصیل دیسی آرگینک',
  'Kadaknath Black Meat Eggs': 'کڑک ناتھ کالے انڈے',
};

const PAYMENT_MODES_UR = {
  'Cash': 'نقد (کیش)',
  'UPI / Online': 'آن لائن / ایزی پیسہ / جاز کیش',
  'Bank Transfer (RTGS/NEFT)': 'بینک ٹرانسفر',
  'Cheque': 'چیک',
};

export const BillingPage = ({ preselectedCustomerId = null, onInvoiceSaved }) => {
  const {
    customers,
    business,
    eggsPerTray,
    traysPerCrate,
    eggsPerCrate,
    currencySymbol,
    createBill,
    updateBill,
    deleteBill,
    bills,
    saveCustomer,
    setActiveReceiptBill,
    wholesalePerCrate,
    retailPerCrate,
  } = useApp();

  const { t, isUrdu } = useLanguage();
  const { isOwner, canEditSavedInvoices } = useAuth();
  const [editingBillId, setEditingBillId] = useState(null);

  // 1. Customer Mode: 'walkin' | 'existing' | 'new'
  const [customerMode, setCustomerMode] = useState(
    preselectedCustomerId ? 'existing' : 'walkin'
  );

  // Selected existing customer
  const [selectedCustomerId, setSelectedCustomerId] = useState(
    preselectedCustomerId || (customers.find((c) => c.id !== 'cust_walkin')?.id || customers[0]?.id || '')
  );

  // Walk-in optional details
  const [walkinName, setWalkinName] = useState('');
  const [walkinPhone, setWalkinPhone] = useState('');

  // Quick New Customer inline form
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newCustShop, setNewCustShop] = useState('');
  const [newCustCity, setNewCustCity] = useState('');
  const [isSavingCustomer, setIsSavingCustomer] = useState(false);

  // 2. Active Rate Tier: 'wholesale' | 'retail'
  const [activeRateTier, setActiveRateTier] = useState('wholesale');

  // 3. Line Items
  const [items, setItems] = useState([]);
  const crateForTier = (tier) =>
    money2(tier === 'retail' ? retailPerCrate : wholesalePerCrate);

  // 4. Payment & Discount
  const [discount, setDiscount] = useState(0);
  const [paymentType, setPaymentType] = useState('full_cash'); // 'full_cash' | 'credit' | 'partial'
  const [paidAmount, setPaidAmount] = useState(0);
  const [paymentMode, setPaymentMode] = useState('Cash');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Current selected customer object
  const selectedCustomer = useMemo(() => {
    if (customerMode === 'walkin') {
      const walkin = customers.find((c) => c.id === 'cust_walkin' || c.name.includes('Walk-in'));
      return walkin || { id: 'cust_walkin', name: isUrdu ? 'عام نقد گاہک' : 'Cash Walk-in Counter', currentDue: 0 };
    }
    return customers.find((c) => c.id === selectedCustomerId) || customers[0];
  }, [customers, selectedCustomerId, customerMode, isUrdu]);

  // Sync rate tier with customer preference when customer changes
  useEffect(() => {
    if (customerMode === 'existing' && selectedCustomer) {
      const tier = selectedCustomer.defaultRateType === 'retail' ? 'retail' : 'wholesale';
      setActiveRateTier(tier);
      applyGlobalRateTier(tier);
    }
  }, [selectedCustomerId, customerMode]);

  // Apply wholesale or retail rate across all items
  const applyGlobalRateTier = (tier) => {
    setActiveRateTier(tier);
    const crateRate = crateForTier(tier);
    const eggRate = eggsPerCrate ? crateRate / eggsPerCrate : 0;

    setItems((prev) =>
      prev.map((item) => {
        const ratePerUnit = unitPrice(item.unitType, crateRate, eggsPerTray, traysPerCrate);
        return {
          ...item,
          crateRate,
          ratePerEgg: eggRate,
          ratePerUnit,
          totalPrice: lineTotalFromCrate(item.quantity, item.unitType, crateRate, eggsPerTray, traysPerCrate),
        };
      })
    );
  };

  // Recalculate row on change
  const handleItemChange = (index, field, value) => {
    setItems((prev) => {
      const updated = [...prev];
      const item = { ...updated[index] };

      if (field === 'eggType') {
        item.eggType = value;
      } else if (field === 'unitType') {
        item.unitType = value;
        const crateRate = item.crateRate != null ? item.crateRate : crateForTier(activeRateTier);
        item.crateRate = crateRate;
        item.ratePerEgg = eggsPerCrate ? crateRate / eggsPerCrate : 0;
        item.ratePerUnit = unitPrice(value, crateRate, eggsPerTray, traysPerCrate);
        item.totalPrice = lineTotalFromCrate(item.quantity, value, crateRate, eggsPerTray, traysPerCrate);
      } else if (field === 'quantity') {
        const val = Math.max(0, parseFloat(value) || 0);
        item.quantity = val;
        const crateRate = item.crateRate != null ? item.crateRate : crateForTier(activeRateTier);
        item.totalPrice = lineTotalFromCrate(val, item.unitType, crateRate, eggsPerTray, traysPerCrate);
      } else if (field === 'ratePerUnit') {
        const val = Math.max(0, parseFloat(value) || 0);
        item.ratePerUnit = val;
        const crateRate = crateFromUnitPrice(item.unitType, val, eggsPerTray, traysPerCrate);
        item.crateRate = crateRate;
        item.ratePerEgg = eggsPerCrate ? crateRate / eggsPerCrate : val;
        item.totalPrice = money2(item.quantity * val);
      }

      updated[index] = item;
      return updated;
    });
  };

  // Adjust quantity with +/- buttons
  const stepQuantity = (index, delta) => {
    setItems((prev) => {
      const updated = [...prev];
      const item = { ...updated[index] };
      const newQty = Math.max(0, (item.quantity || 0) + delta);
      item.quantity = newQty;
      const crateRate = item.crateRate != null ? item.crateRate : crateForTier(activeRateTier);
      item.totalPrice = lineTotalFromCrate(newQty, item.unitType, crateRate, eggsPerTray, traysPerCrate);
      updated[index] = item;
      return updated;
    });
  };

  const addItemRow = () => {
    const crateRate = crateForTier(activeRateTier);
    const rateEgg = eggsPerCrate ? crateRate / eggsPerCrate : 0;
    const rateUnit = unitPrice('crate', crateRate, eggsPerTray, traysPerCrate);
    setItems((prev) => [
      ...prev,
      {
        id: `item_${Date.now()}`,
        eggType: EGG_VARIETIES[0],
        unitType: 'crate',
        quantity: 0,
        crateRate,
        ratePerEgg: rateEgg,
        ratePerUnit: rateUnit,
        totalPrice: 0,
      },
    ]);
  };

  const removeItemRow = (index) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  // Totals with strict boundary sanitization
  const subtotal = useMemo(() => {
    return items.reduce((sum, item) => sum + (Number(item.totalPrice) || 0), 0);
  }, [items]);

  const sanitizedDiscount = useMemo(() => {
    return Math.min(subtotal, Math.max(0, Number(discount) || 0));
  }, [subtotal, discount]);

  const grandTotal = useMemo(() => {
    return Math.max(0, subtotal - sanitizedDiscount);
  }, [subtotal, sanitizedDiscount]);

  // Keep paid amount synced if paymentType is 'full_cash' or 'credit'
  useEffect(() => {
    if (paymentType === 'full_cash') {
      setPaidAmount(grandTotal);
    } else if (paymentType === 'credit') {
      setPaidAmount(0);
    }
  }, [paymentType, grandTotal]);

  const balanceDue = useMemo(() => {
    const cleanPaid = Math.min(grandTotal, Math.max(0, Number(paidAmount) || 0));
    return Math.max(0, grandTotal - cleanPaid);
  }, [grandTotal, paidAmount]);

  const currentCustomerDue = customerMode === 'walkin' ? 0 : (selectedCustomer?.currentDue || 0);
  const projectedCustomerDue = currentCustomerDue + balanceDue;

  // Handle Quick Add New Customer
  const handleQuickAddCustomer = async (e) => {
    e.preventDefault();
    if (!newCustName.trim()) {
      alert(isUrdu ? 'براہ کرم گاہک کا نام درج کریں' : 'Please enter customer name');
      return;
    }
    setIsSavingCustomer(true);
    try {
      const created = await saveCustomer({
        name: newCustName.trim(),
        phone: newCustPhone.trim(),
        shopName: newCustShop.trim(),
        city: newCustCity.trim() || (isUrdu ? 'مقامی منڈی' : 'Local Mandi'),
        defaultRateType: activeRateTier,
        openingBalance: 0,
      });
      setSelectedCustomerId(created.id);
      setCustomerMode('existing');
      setNewCustName('');
      setNewCustPhone('');
      setNewCustShop('');
      setNewCustCity('');
    } catch (err) {
      console.error(err);
      alert(isUrdu ? 'گاہک محفوظ نہیں ہو سکا' : 'Failed to save customer');
    } finally {
      setIsSavingCustomer(false);
    }
  };

  // Reset bill
  const handleResetBill = () => {
    setItems([]);
    setDiscount(0);
    setPaymentType('full_cash');
    setPaidAmount(0);
    setNotes('');
    setEditingBillId(null);
  };

  // Save invoice
  const handleSaveInvoice = useCallback(async (actionType = 'print') => {
    if (!items || items.length === 0) {
      alert(isUrdu ? 'براہ کرم کم از کم ایک آئٹم شامل کریں' : 'Please add at least one line item');
      return;
    }

    const hasInvalidItem = items.some(
      (it) => !it.quantity || it.quantity <= 0 || it.ratePerUnit === undefined || it.ratePerUnit < 0
    );
    if (hasInvalidItem) {
      alert(isUrdu ? 'براہ کرم تمام آئٹمز کی درست تعداد اور ریٹ درج کریں' : 'Please ensure all items have valid positive quantities and rates');
      return;
    }

    if (customerMode === 'walkin' && (balanceDue > 0 || paymentType === 'credit')) {
      alert(
        isUrdu
          ? 'واک ان کاؤنٹر کے لیے ادھار بل کی اجازت نہیں ہے۔ ادھار کے لیے باقاعدہ گاہک کھاتہ منتخب کریں یا نیا گاہک درج کریں۔'
          : 'Credit sales are not allowed for Walk-in counter. Please select an existing customer or register a new customer account.'
      );
      return;
    }

    setSubmitting(true);
    try {
      let custId = selectedCustomer?.id || 'cust_walkin';
      let custName = selectedCustomer?.name || (isUrdu ? 'عام نقد گاہک' : 'Cash Walk-in Counter');
      let custPhone = selectedCustomer?.phone || '';

      if (customerMode === 'walkin') {
        custId = 'cust_walkin';
        custName = walkinName.trim() ? `${walkinName.trim()} (${isUrdu ? 'نقد' : 'Walk-in'})` : (isUrdu ? 'عام نقد گاہک' : 'Cash Walk-in Counter');
        custPhone = walkinPhone.trim();
      }

      const cleanPaid = Math.min(grandTotal, Math.max(0, Number(paidAmount) || 0));
      const cleanDue = Math.max(0, grandTotal - cleanPaid);
      const paymentStatus =
        cleanDue <= 0 ? 'PAID' : cleanPaid > 0 ? 'PARTIAL' : 'UNPAID';

      const billPayload = {
        customerId: custId,
        customerName: custName,
        customerPhone: custPhone,
        items,
        subtotal,
        discount: sanitizedDiscount,
        grandTotal,
        paidAmount: cleanPaid,
        balanceDue: cleanDue,
        paymentMode: cleanDue === grandTotal ? (isUrdu ? 'مکمل ادھار' : 'Full Credit') : paymentMode,
        paymentStatus,
        notes: (notes || '').trim(),
      };

      const savedBill = editingBillId
        ? await updateBill(editingBillId, billPayload)
        : await createBill(billPayload);

      if (actionType === 'print') {
        setActiveReceiptBill(savedBill);
      } else if (actionType === 'share') {
        const url = receiptService.generateWhatsAppInvoiceUrl({
          bill: savedBill,
          business,
        });
        window.open(url, '_blank');
      }

      handleResetBill();
      if (onInvoiceSaved) onInvoiceSaved(savedBill);
    } catch (err) {
      alert(err.message || (isUrdu ? 'بل محفوظ نہیں ہو سکا' : 'Could not save invoice'));
    } finally {
      setSubmitting(false);
    }
  }, [
    items,
    selectedCustomer,
    customerMode,
    walkinName,
    walkinPhone,
    subtotal,
    discount,
    sanitizedDiscount,
    paymentType,
    grandTotal,
    paidAmount,
    balanceDue,
    paymentMode,
    notes,
    createBill,
    updateBill,
    editingBillId,
    business,
    setActiveReceiptBill,
    onInvoiceSaved,
    isUrdu,
  ]);

  const handleEditSavedInvoice = (bill) => {
    if (!canEditSavedInvoices) return;
    setEditingBillId(bill.id);
    const isWalkin = !bill.customerId || bill.customerId === 'cust_walkin';
    setCustomerMode(isWalkin ? 'walkin' : 'existing');
    if (isWalkin) {
      setWalkinName(bill.customerName || '');
      setWalkinPhone(bill.customerPhone || '');
    } else {
      setSelectedCustomerId(bill.customerId);
    }
    setItems(bill.items || []);
    setDiscount(bill.discount || 0);
    setPaidAmount(bill.paidAmount || 0);
    setPaymentMode(bill.paymentMode || 'Cash');
    setNotes(bill.notes || '');
    const due = Number(bill.balanceDue) || 0;
    const paid = Number(bill.paidAmount) || 0;
    setPaymentType(due <= 0 ? 'full_cash' : paid > 0 ? 'partial' : 'credit');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteSavedInvoice = async (bill) => {
    if (!isOwner) return;
    if (!window.confirm(isUrdu ? `بل ${bill.billNumber} حذف کریں؟` : `Delete invoice ${bill.billNumber}?`)) return;
    try {
      await deleteBill(bill.id);
    } catch (err) {
      alert(err.message);
    }
  };

  // F4 shortcut
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'F4') {
        e.preventDefault();
        handleSaveInvoice('print');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleSaveInvoice]);

  return (
    <div className="space-y-5">
      {/* Top Header & Fast Live Rate Reference */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-border shadow-soft">
        <div>
          <h2 className="text-xl font-bold text-eggtext flex items-center gap-2 rtl:space-x-reverse">
            <Receipt className="w-5 h-5 text-primary shrink-0" />
            <span>{isUrdu ? 'انڈہ سیل کاؤنٹر (بلنگ و انوائس)' : 'Egg Sales Counter (POS)'}</span>
          </h2>
          <p className="text-xs text-eggtext-muted mt-0.5">
            {isUrdu ? 'عام نقد گاہکوں اور ادھار کھاتہ داروں کے لیے آسان اور تیز ترین بلنگ' : 'Quick, easy mandi billing for walk-in cash customers & wholesale khata accounts'}
          </p>
        </div>

        {/* Live Rate Reference Badges */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="px-3 py-1.5 rounded-xl bg-primary-50 border border-primary-200 text-xs flex items-center gap-1.5 rtl:space-x-reverse">
            <span className="w-2 h-2 rounded-full bg-primary-500"></span>
            <span className="text-eggtext-muted">{isUrdu ? 'تھوک ریٹ:' : 'Sale (Wholesale):'}</span>
            <strong className="text-primary-900 font-bold">{formatCurrency(wholesalePerCrate, currencySymbol)}/{isUrdu ? 'پیٹی' : 'crate'}</strong>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-secondary-50 border border-secondary-200 text-xs flex items-center gap-1.5 rtl:space-x-reverse">
            <span className="w-2 h-2 rounded-full bg-secondary-500"></span>
            <span className="text-eggtext-muted">{isUrdu ? 'پرچون ریٹ:' : 'Retail Rate:'}</span>
            <strong className="text-secondary-900 font-bold">{formatCurrency(retailPerCrate, currencySymbol)}/{isUrdu ? 'پیٹی' : 'crate'}</strong>
          </div>
          <button
            type="button"
            onClick={handleResetBill}
            title={isUrdu ? 'فارم کلیئر کریں' : 'Clear and reset form'}
            className="p-1.5 text-eggtext-muted hover:text-eggtext hover:bg-background rounded-xl border border-border transition"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* LEFT 2 COLUMNS: 1. Customer Selection + 2. Items Table */}
        <div className="lg:col-span-2 space-y-5">
          {/* STEP 1: CUSTOMER SELECTION (Walk-in vs Existing vs New) */}
          <div className="egg-card p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-eggtext-muted flex items-center gap-1.5 rtl:space-x-reverse">
                <User className="w-4 h-4 text-primary" />
                <span>{isUrdu ? '1. گاہک منتخب کریں' : '1. Select Customer Type'}</span>
              </span>

              {/* 3 Clear Customer Options (Walk-in, Khata, New) */}
              <div className="flex items-center p-1 bg-background rounded-xl border border-border">
                <button
                  type="button"
                  onClick={() => {
                    setCustomerMode('walkin');
                    setPaymentType('full_cash');
                  }}
                  className={`flex items-center space-x-1.5 rtl:space-x-reverse px-3 py-1.5 rounded-lg text-xs font-bold transition ${customerMode === 'walkin'
                    ? 'bg-primary text-white shadow-xs'
                    : 'text-eggtext-muted hover:text-eggtext'
                    }`}
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>{isUrdu ? 'عام گاہک (نقد)' : 'Walk-in (Cash)'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setCustomerMode('existing')}
                  className={`flex items-center space-x-1.5 rtl:space-x-reverse px-3 py-1.5 rounded-lg text-xs font-bold transition ${customerMode === 'existing'
                    ? 'bg-secondary text-white shadow-xs'
                    : 'text-eggtext-muted hover:text-eggtext'
                    }`}
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>{isUrdu ? 'کھاتہ دار گاہک' : 'Khata Account'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setCustomerMode('new')}
                  className={`flex items-center space-x-1.5 rtl:space-x-reverse px-3 py-1.5 rounded-lg text-xs font-bold transition ${customerMode === 'new'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'text-eggtext-muted hover:text-eggtext'
                    }`}
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>{isUrdu ? '+ نیا گاہک' : '+ New Customer'}</span>
                </button>
              </div>
            </div>

            {/* TAB CONTENT: Walk-in Mode */}
            {customerMode === 'walkin' && (
              <div className="p-4 rounded-xl bg-primary-50/40 border border-primary-200/60 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2 rtl:space-x-reverse">
                    <span className="w-2.5 h-2.5 rounded-full bg-success-500 animate-pulse"></span>
                    <span className="text-xs font-bold text-primary-900">
                      {isUrdu ? 'عام کاؤنٹر گاہک (نقد ادا شدہ)' : 'Cash Walk-in Counter Selected'}
                    </span>
                  </div>
                  <span className="text-[11px] font-semibold text-success-700 bg-success-50 px-2 py-0.5 rounded-md border border-success-200">
                    {isUrdu ? 'مکمل نقد موصول' : 'Auto-Set: Paid Full Cash'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-[11px] font-semibold text-eggtext-muted mb-1">
                      {isUrdu ? 'گاہک کا نام (اختیاری رسید کے لیے)' : 'Customer Name (Optional for receipt)'}
                    </label>
                    <input
                      type="text"
                      placeholder={isUrdu ? 'مثلاً اسلم خان / ڈرائیور' : 'e.g. Aslam Khan / Driver'}
                      value={walkinName}
                      onChange={(e) => setWalkinName(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-border rounded-xl focus:outline-none focus:border-primary text-eggtext"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-eggtext-muted mb-1">
                      {isUrdu ? 'موبائل نمبر (واٹس ایپ بل کے لیے)' : 'Mobile Number (Optional for WhatsApp)'}
                    </label>
                    <input
                      type="text"
                      placeholder="0300 1234567"
                      value={walkinPhone}
                      onChange={(e) => setWalkinPhone(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-border rounded-xl focus:outline-none focus:border-primary text-eggtext"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* TAB CONTENT: Existing Khata Account */}
            {customerMode === 'existing' && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-eggtext-muted mb-1">
                      {isUrdu ? 'رجسٹرڈ گاہک یا دکان دار منتخب کریں:' : 'Select Registered Khata Customer / Bakery'}
                    </label>
                    <select
                      value={selectedCustomerId}
                      onChange={(e) => setSelectedCustomerId(e.target.value)}
                      className="w-full px-3 py-2.5 bg-background border border-border rounded-xl text-sm font-semibold text-eggtext focus:outline-none focus:border-primary"
                    >
                      {customers
                        .filter((c) => c.id !== 'cust_walkin')
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}{c.address ? ` — ${c.address}` : c.shopName && c.shopName !== c.name ? ` (${c.shopName})` : ''} &bull; {isUrdu ? 'ادھار' : 'Due'}: {currencySymbol}{c.currentDue || 0}
                          </option>
                        ))}
                    </select>
                  </div>

                  {/* Customer Status Snapshot */}
                  {selectedCustomer && (
                    <div className="p-2.5 rounded-xl bg-background border border-border flex flex-col justify-center text-xs">
                      <span className="text-[10px] uppercase font-bold text-eggtext-muted">
                        {isUrdu ? 'سابقہ واجب الادا ادھار' : 'Current Khata Due'}
                      </span>
                      <span className={`text-base font-extrabold ${selectedCustomer.currentDue > 0 ? 'text-danger' : 'text-success-600'}`}>
                        {formatCurrency(selectedCustomer.currentDue || 0, currencySymbol)}
                      </span>
                      <span className="text-[10px] text-eggtext-muted mt-0.5 truncate">
                        {selectedCustomer.city || (isUrdu ? 'مقامی منڈی' : 'Mandi Area')} &bull; {selectedCustomer.phone || (isUrdu ? 'فون نہیں' : 'No phone')}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB CONTENT: + New Customer Inline Form */}
            {customerMode === 'new' && (
              <form onSubmit={handleQuickAddCustomer} className="p-4 rounded-xl bg-amber-50/50 border border-amber-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-900 flex items-center gap-1.5 rtl:space-x-reverse">
                    <UserPlus className="w-4 h-4 text-amber-700" />
                    <span>{isUrdu ? 'نیا گاہک درج کریں (فوری کھاتہ میں محفوظ ہوگا)' : 'Quick Add New Customer (Saved instantly to Khata)'}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setCustomerMode('existing')}
                    className="text-[11px] text-eggtext-muted hover:text-eggtext"
                  >
                    {isUrdu ? 'منسوخ' : 'Cancel'}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                  <div className="sm:col-span-1">
                    <label className="block text-[10px] font-bold text-amber-900 uppercase mb-0.5">
                      {isUrdu ? 'نام *' : 'Name *'}
                    </label>
                    <input
                      type="text"
                      required
                      placeholder={isUrdu ? 'مثلاً مدینہ بیکرز' : 'e.g. Madina Bakers'}
                      value={newCustName}
                      onChange={(e) => setNewCustName(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-amber-300 rounded-lg focus:outline-none focus:border-amber-600 text-eggtext font-medium"
                    />
                  </div>

                  <div className="sm:col-span-1">
                    <label className="block text-[10px] font-bold text-amber-900 uppercase mb-0.5">
                      {isUrdu ? 'موبائل نمبر' : 'Phone Number'}
                    </label>
                    <input
                      type="text"
                      placeholder="0300 1234567"
                      value={newCustPhone}
                      onChange={(e) => setNewCustPhone(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-amber-300 rounded-lg focus:outline-none focus:border-amber-600 text-eggtext"
                    />
                  </div>

                  <div className="sm:col-span-1">
                    <label className="block text-[10px] font-bold text-amber-900 uppercase mb-0.5">
                      {isUrdu ? 'دکان / کاروبار' : 'Shop / Business'}
                    </label>
                    <input
                      type="text"
                      placeholder={isUrdu ? 'مثلاً سپر مارٹ' : 'e.g. Super Mart'}
                      value={newCustShop}
                      onChange={(e) => setNewCustShop(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-amber-300 rounded-lg focus:outline-none focus:border-amber-600 text-eggtext"
                    />
                  </div>

                  <div className="sm:col-span-1 flex items-end">
                    <button
                      type="submit"
                      disabled={isSavingCustomer}
                      className="w-full py-1.5 px-3 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-lg transition shadow-xs flex items-center justify-center space-x-1 rtl:space-x-reverse"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{isSavingCustomer ? (isUrdu ? 'محفوظ...' : 'Saving...') : (isUrdu ? 'درج اور منتخب کریں' : 'Add & Select')}</span>
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>

          {/* STEP 2: EGG PRICING TIER & LINE ITEMS */}
          <div className="egg-card p-5 space-y-4">
            {/* Rate Tier Selector Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-eggtext-muted flex items-center gap-1.5 rtl:space-x-reverse">
                <Tag className="w-4 h-4 text-primary" />
                <span>{isUrdu ? '2. بلنگ ریٹ کی قسم' : '2. Billing Price Tier'}</span>
              </span>

              {/* 2-Way Rate Toggle (Wholesale vs Retail) */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => applyGlobalRateTier('wholesale')}
                  className={`flex items-center space-x-2 rtl:space-x-reverse px-3 py-1.5 rounded-xl text-xs font-bold transition border ${activeRateTier === 'wholesale'
                    ? 'bg-primary text-white border-primary shadow-xs'
                    : 'bg-background border-border text-eggtext hover:border-primary'
                    }`}
                >
                  <Store className="w-3.5 h-3.5" />
                  <span>
                    {isUrdu ? 'تھوک ریٹ' : 'Wholesale Sale'} ({formatCurrency(wholesalePerCrate, currencySymbol)}/{isUrdu ? 'پیٹی' : 'crate'})
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => applyGlobalRateTier('retail')}
                  className={`flex items-center space-x-2 rtl:space-x-reverse px-3 py-1.5 rounded-xl text-xs font-bold transition border ${activeRateTier === 'retail'
                    ? 'bg-secondary text-white border-secondary shadow-xs'
                    : 'bg-background border-border text-eggtext hover:border-secondary'
                    }`}
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>
                    {isUrdu ? 'پرچون ریٹ' : 'Retail Price'} ({formatCurrency(retailPerCrate, currencySymbol)}/{isUrdu ? 'پیٹی' : 'crate'})
                  </span>
                </button>
              </div>
            </div>

            {/* Wholesale Conversion Guide Banner */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 bg-primary-50/70 rounded-xl border border-primary-200/60 text-xs text-primary-950">
              <span className="font-bold flex items-center space-x-1.5 rtl:space-x-reverse">
                <span>🥚</span>
                <span>{isUrdu ? 'انڈوں کا پیمانہ:' : 'Standard Wholesale Ratios:'}</span>
              </span>
              <div className="flex flex-wrap items-center gap-2 font-medium">
                <span className="px-2 py-0.5 bg-white rounded-lg border border-primary-200/80 font-bold shadow-2xs">
                  1 {isUrdu ? 'پیٹی' : 'Crate'} ({traysPerCrate} {isUrdu ? 'ٹرے' : 'trays'}) = {eggsPerCrate} {isUrdu ? 'انڈے' : 'eggs'}
                </span>
                <span className="px-2 py-0.5 bg-white rounded-lg border border-primary-200/80 font-bold shadow-2xs">
                  1 {isUrdu ? 'ٹرے' : 'Tray'} = {eggsPerTray} {isUrdu ? 'انڈے' : 'eggs'}
                </span>
                <span className="px-2 py-0.5 bg-white rounded-lg border border-primary-200/80 font-bold shadow-2xs">
                  6 {isUrdu ? 'ٹرے' : 'Trays'} = {eggsPerTray * 6} {isUrdu ? 'انڈے' : 'eggs'}
                </span>
              </div>
            </div>

            {/* Line Items Table */}
            <div className="space-y-3">
              {/* Table Header */}
              <div className="hidden sm:grid grid-cols-12 gap-3 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-eggtext-muted">
                <div className="col-span-4">{isUrdu ? 'انڈے کی قسم' : 'Egg Variety'}</div>
                <div className="col-span-3">{isUrdu ? 'یونٹ (پیٹی/ٹرے/دانہ)' : 'Unit'}</div>
                <div className="col-span-2 text-center">{isUrdu ? 'تعداد' : 'Quantity'}</div>
                <div className="col-span-2 text-right rtl:text-left">{isUrdu ? 'ریٹ فی یونٹ' : 'Rate / Unit'}</div>
                <div className="col-span-1 text-right rtl:text-left">{isUrdu ? 'کل رقم' : 'Total'}</div>
              </div>

              {/* Rows */}
              {items.length === 0 ? (
                <div className="p-8 text-center bg-white rounded-xl border border-dashed border-border shadow-xs">
                  <div className="w-12 h-12 rounded-2xl bg-primary-50 text-primary flex items-center justify-center text-xl mx-auto mb-2">
                    🥚
                  </div>
                  <h4 className="text-xs font-bold text-eggtext">
                    {isUrdu ? 'بل میں کوئی انڈہ شامل نہیں ہے (0 آئٹمز)' : 'Invoice cart is empty (0 items)'}
                  </h4>
                  <p className="text-[11px] text-eggtext-muted mt-0.5">
                    {isUrdu ? 'نیچے بٹن دبا کر انڈے کی پیٹی یا ٹرے شامل کریں' : 'Click the button below to add egg crates or trays'}
                  </p>
                  <button
                    type="button"
                    onClick={addItemRow}
                    className="mt-3 inline-flex items-center space-x-1.5 rtl:space-x-reverse px-4 py-2 bg-primary text-white text-xs font-bold rounded-xl hover:bg-primary-600 transition shadow-xs cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{isUrdu ? '+ نیا آئٹم شامل کریں' : '+ Add Item (نیا آئٹم)'}</span>
                  </button>
                </div>
              ) : (
                items.map((item, index) => {
                  const totalPieces =
                    item.unitType === 'crate'
                      ? item.quantity * eggsPerCrate
                      : item.unitType === 'tray'
                        ? item.quantity * eggsPerTray
                        : item.quantity;

                  return (
                    <div
                      key={item.id}
                      className="p-3.5 rounded-xl border border-border bg-white hover:border-primary-300 transition space-y-2.5 shadow-xs"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                        {/* Variety */}
                        <div className="sm:col-span-4">
                          <label className="block text-[10px] font-bold text-eggtext-muted uppercase mb-1 sm:hidden">
                            {isUrdu ? 'انڈے کی قسم' : 'Egg Variety'}
                          </label>
                          <select
                            value={item.eggType}
                            onChange={(e) => handleItemChange(index, 'eggType', e.target.value)}
                            className="w-full px-2.5 py-2 text-xs font-semibold bg-background border border-border rounded-xl focus:outline-none focus:border-primary text-eggtext"
                          >
                            {EGG_VARIETIES.map((v) => (
                              <option key={v} value={v}>
                                {isUrdu ? EGG_VARIETY_LABELS_UR[v] || v : v}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Unit Select (Crate, Tray, Piece) */}
                        <div className="sm:col-span-3">
                          <label className="block text-[10px] font-bold text-eggtext-muted uppercase mb-1 sm:hidden">
                            {isUrdu ? 'یونٹ' : 'Unit'}
                          </label>
                          <select
                            value={item.unitType}
                            onChange={(e) => handleItemChange(index, 'unitType', e.target.value)}
                            className="w-full px-2.5 py-2 text-xs font-bold bg-background border border-border rounded-xl focus:outline-none focus:border-primary text-eggtext"
                          >
                            <option value="crate">
                              {isUrdu ? `پیٹی (${eggsPerCrate} انڈے / ${traysPerCrate} ٹرے)` : `Crate (${eggsPerCrate} eggs / ${traysPerCrate} trays)`}
                            </option>
                            <option value="tray">
                              {isUrdu ? `ٹرے (${eggsPerTray} انڈے)` : `Tray (${eggsPerTray} eggs)`}
                            </option>
                            <option value="piece">
                              {isUrdu ? 'کھلا دانہ' : 'Loose Pieces'}
                            </option>
                          </select>
                        </div>

                        {/* Quantity with +/- Stepper */}
                        <div className="sm:col-span-2">
                          <label className="block text-[10px] font-bold text-eggtext-muted uppercase mb-1 sm:hidden">
                            {isUrdu ? 'تعداد' : 'Quantity'}
                          </label>
                          <div className="flex items-center rtl:flex-row-reverse">
                            <button
                              type="button"
                              onClick={() => stepQuantity(index, -1)}
                              className="w-7 h-8 flex items-center justify-center bg-background border border-r-0 rtl:border-r rtl:border-l-0 border-border rounded-l-lg rtl:rounded-l-none rtl:rounded-r-lg text-eggtext hover:bg-border/60 transition"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <input
                              type="number"
                              min="0"
                              value={item.quantity}
                              onChange={(e) => handleItemChange(index, 'quantity', e.target.value)}
                              className="w-full h-8 px-1 text-xs font-bold bg-white border-y border-border text-center text-eggtext focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => stepQuantity(index, 1)}
                              className="w-7 h-8 flex items-center justify-center bg-background border border-l-0 rtl:border-l rtl:border-r-0 border-border rounded-r-lg rtl:rounded-r-none rtl:rounded-l-lg text-eggtext hover:bg-border/60 transition"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        </div>

                        {/* Rate per Unit */}
                        <div className="sm:col-span-2">
                          <label className="block text-[10px] font-bold text-eggtext-muted uppercase mb-1 sm:hidden">
                            {isUrdu ? 'ریٹ فی یونٹ' : 'Rate / Unit'}
                          </label>
                          <input
                            type="number"
                            step="any"
                            value={item.ratePerUnit}
                            onChange={(e) => handleItemChange(index, 'ratePerUnit', e.target.value)}
                            className="w-full px-2 py-1.5 text-xs font-bold bg-background border border-border rounded-xl focus:outline-none focus:border-primary text-eggtext text-right rtl:text-left"
                          />
                        </div>

                        {/* Line Total & Remove */}
                        <div className="sm:col-span-1 flex items-center justify-between sm:justify-end gap-1">
                          <span className="text-xs font-extrabold text-primary-800 text-right sm:hidden">
                            {isUrdu ? 'کل:' : 'Total:'} {formatCurrency(item.totalPrice, currencySymbol)}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeItemRow(index)}
                            className="p-1.5 text-danger-400 hover:text-danger rounded-lg transition"
                            title={isUrdu ? 'آئٹم ہٹائیں' : 'Remove item'}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Clean Sub-Row: Total Summary Badge */}
                      <div className="flex items-center justify-between text-[11px] text-eggtext-muted pt-1 border-t border-border/40">
                        <div className="flex items-center space-x-2 rtl:space-x-reverse">
                          <span className="font-semibold text-eggtext">
                            = {totalPieces.toLocaleString()} {isUrdu ? 'دانے' : 'pieces'}
                          </span>
                          <span>&bull;</span>
                          <span>
                            (@ {formatCurrency(item.unitType === 'crate' ? (item.crateRate ?? item.ratePerUnit) : item.ratePerUnit, currencySymbol)}
                            /{item.unitType === 'crate' ? (isUrdu ? 'پیٹی' : 'crate') : item.unitType === 'tray' ? (isUrdu ? 'ٹرے' : 'tray') : (isUrdu ? 'دانہ' : 'egg')})
                          </span>
                          {item.unitType === 'crate' && (
                            <span className="text-eggtext-muted">
                              ({item.quantity * traysPerCrate} {isUrdu ? 'ٹرے' : 'trays'})
                            </span>
                          )}
                        </div>

                        <div className="hidden sm:block text-right rtl:text-left">
                          <span className="text-xs font-black text-primary-800">
                            {formatCurrency(item.totalPrice, currencySymbol)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}

              {/* Add Row Button */}
              {items.length > 0 && (
                <button
                  type="button"
                  onClick={addItemRow}
                  className="w-full py-2.5 px-4 rounded-xl border border-dashed border-primary-300 text-primary-700 bg-primary-50/30 hover:bg-primary-50 text-xs font-bold flex items-center justify-center space-x-1.5 rtl:space-x-reverse transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{isUrdu ? '+ مزید انڈہ آئٹم شامل کریں' : '+ Add Another Egg Item'}</span>
                </button>
              )}
            </div>

            {/* Notes */}
            <div className="pt-2">
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={isUrdu ? 'بل پر ریمارکس / ڈرائیور نام / گاڑی نمبر (اختیاری)' : 'Bill note / tempo driver / remarks (optional)'}
                className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:outline-none focus:border-primary text-eggtext"
              />
            </div>
          </div>
        </div>

        {/* RIGHT 1 COLUMN: CHECKOUT & PAYMENT REGISTER */}
        <div className="space-y-5">
          <div className="egg-card p-5 space-y-4">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-border pb-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-eggtext-muted flex items-center gap-1.5 rtl:space-x-reverse">
                <Banknote className="w-4 h-4 text-primary" />
                <span>{isUrdu ? 'ادائیگی اور بل فائنل کریں' : 'Payment & Checkout'}</span>
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary-100 text-primary-800 uppercase">
                {activeRateTier === 'wholesale' ? (isUrdu ? 'تھوک' : 'Wholesale') : (isUrdu ? 'پرچون' : 'Retail')}
              </span>
            </div>

            {/* Bill Totals Summary */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs text-eggtext-muted">
                <span>{isUrdu ? `کل رقم (${items.length} آئٹمز):` : `Subtotal (${items.length} items):`}</span>
                <span className="font-semibold text-eggtext">
                  {formatCurrency(subtotal, currencySymbol)}
                </span>
              </div>

              {/* Discount */}
              <div className="flex items-center justify-between text-xs">
                <span className="text-eggtext-muted">{isUrdu ? 'رعایت / ڈسکاؤنٹ:' : 'Discount / Concession:'}</span>
                <div className="w-24">
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={discount}
                    onChange={(e) => setDiscount(e.target.value)}
                    className="w-full px-2 py-1 text-right rtl:text-left text-xs bg-background border border-border rounded-lg text-danger font-bold focus:outline-none"
                    placeholder="0"
                  />
                </div>
              </div>

              {/* Grand Total */}
              <div className="p-3.5 bg-gradient-to-r from-primary-50/50 to-secondary-50/30 rounded-xl border border-primary-200 flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase font-bold text-eggtext-muted block">
                    {isUrdu ? 'صافی کل بل (Grand Total)' : 'Total Amount to Pay'}
                  </span>
                  <span className="text-2xl font-black text-primary-800">
                    {formatCurrency(grandTotal, currencySymbol)}
                  </span>
                </div>
                <div className="text-right rtl:text-left">
                  <span className="text-[10px] text-eggtext-muted block">{isUrdu ? 'کل انڈے' : 'Total Eggs'}</span>
                  <span className="text-xs font-bold text-eggtext">
                    {items.reduce((sum, it) => {
                      const pcs =
                        it.unitType === 'crate'
                          ? it.quantity * eggsPerCrate
                          : it.unitType === 'tray'
                            ? it.quantity * eggsPerTray
                            : it.quantity;
                      return sum + pcs;
                    }, 0).toLocaleString()} {isUrdu ? 'دانے' : 'pcs'}
                  </span>
                </div>
              </div>
            </div>

            {/* Payment Method 1-Tap Options */}
            <div className="space-y-2 pt-1 border-t border-border">
              <span className="text-[11px] font-bold text-eggtext uppercase tracking-wider block">
                {isUrdu ? 'رقم کی وصولی:' : 'Payment Received'}
              </span>

              {/* 3 Clear Payment Choice Pills */}
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => setPaymentType('full_cash')}
                  className={`py-2 px-1 rounded-xl text-xs font-bold flex flex-col items-center justify-center transition border ${paymentType === 'full_cash'
                    ? 'bg-success-600 text-white border-success-600 shadow-xs'
                    : 'bg-background border-border text-eggtext hover:border-success-500'
                    }`}
                >
                  <span>{isUrdu ? '💵 مکمل نقد' : '💵 Paid Full'}</span>
                  <span className="text-[9px] font-normal opacity-90">{isUrdu ? 'پورے پیسے ملے' : 'Cash / Paid'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentType('credit')}
                  className={`py-2 px-1 rounded-xl text-xs font-bold flex flex-col items-center justify-center transition border ${paymentType === 'credit'
                    ? 'bg-danger text-white border-danger shadow-xs'
                    : 'bg-background border-border text-eggtext hover:border-danger'
                    }`}
                >
                  <span>{isUrdu ? '📋 کھاتہ (ادھار)' : '📋 Put Khata'}</span>
                  <span className="text-[9px] font-normal opacity-90">{isUrdu ? 'بعد میں دیں گے' : 'Pay Later'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentType('partial')}
                  className={`py-2 px-1 rounded-xl text-xs font-bold flex flex-col items-center justify-center transition border ${paymentType === 'partial'
                    ? 'bg-primary text-white border-primary shadow-xs'
                    : 'bg-background border-border text-eggtext hover:border-primary'
                    }`}
                >
                  <span>{isUrdu ? '⚡ کچھ رقم' : '⚡ Partial'}</span>
                  <span className="text-[9px] font-normal opacity-90">{isUrdu ? 'جزوی وصولی' : 'Custom Amt'}</span>
                </button>
              </div>

              {/* Amount Input (when partial or custom) */}
              {paymentType === 'partial' && (
                <div className="pt-2 space-y-1">
                  <label className="block text-[11px] font-semibold text-eggtext-muted">
                    {isUrdu ? `وصول شدہ نقد رقم درج کریں (${currencySymbol}):` : `Enter Cash / Paid Amount (${currencySymbol})`}
                  </label>
                  <input
                    type="number"
                    min="0"
                    max={grandTotal}
                    step="any"
                    value={paidAmount}
                    onChange={(e) => setPaidAmount(parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 text-sm font-bold bg-background border border-border rounded-xl focus:outline-none focus:border-primary text-eggtext"
                  />
                </div>
              )}

              {/* Payment Mode Selector (when paying money) */}
              {paidAmount > 0 && (
                <div className="pt-1 flex items-center justify-between text-xs">
                  <span className="text-eggtext-muted">{isUrdu ? 'ادائیگی کا چینل:' : 'Payment Channel:'}</span>
                  <select
                    value={paymentMode}
                    onChange={(e) => setPaymentMode(e.target.value)}
                    className="px-2 py-1 bg-background border border-border rounded-lg text-xs font-semibold text-eggtext focus:outline-none"
                  >
                    {PAYMENT_MODES.map((m) => (
                      <option key={m} value={m}>
                        {isUrdu ? PAYMENT_MODES_UR[m] || m : m}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Dues & Balance Snapshot */}
            <div className="p-3 rounded-xl bg-background border border-border text-xs space-y-1.5">
              <div className="flex justify-between items-center">
                <span className="text-eggtext-muted">{isUrdu ? 'اس بل پر باقی ادھار:' : 'Balance Due on this Bill:'}</span>
                <span className={`font-extrabold ${balanceDue > 0 ? 'text-danger' : 'text-success-600'}`}>
                  {formatCurrency(balanceDue, currencySymbol)}
                </span>
              </div>

              {customerMode === 'existing' && (
                <div className="flex justify-between items-center pt-1 border-t border-border/50 text-[11px]">
                  <span className="text-eggtext-muted">{isUrdu ? 'گاہک کا کل نیا ادھار:' : 'Customer Khata Balance:'}</span>
                  <span className={`font-bold ${projectedCustomerDue > 0 ? 'text-danger' : 'text-success-600'}`}>
                    {formatCurrency(projectedCustomerDue, currencySymbol)}
                  </span>
                </div>
              )}
            </div>

            {/* Primary Action Button */}
            <div className="space-y-2 pt-1">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleSaveInvoice('print')}
                className="w-full py-3.5 px-4 bg-primary text-white rounded-xl font-bold text-sm hover:bg-primary-600 transition shadow-md flex items-center justify-center space-x-2 rtl:space-x-reverse disabled:opacity-50 cursor-pointer active:scale-[0.99]"
              >
                <Printer className="w-5 h-5 shrink-0" />
                <span>{isUrdu ? 'بل محفوظ کریں اور رسید پرنٹ کریں (F4)' : 'Save & Print Thermal Bill (F4)'}</span>
              </button>

              {/* Secondary Actions Side-by-Side */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleSaveInvoice('share')}
                  className="py-2.5 px-2 bg-[#25D366] text-white rounded-xl font-semibold text-xs hover:bg-[#20ba5a] transition flex items-center justify-center space-x-1.5 rtl:space-x-reverse disabled:opacity-50 cursor-pointer shadow-xs active:scale-[0.98]"
                >
                  <Share2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{isUrdu ? 'واٹس ایپ بل' : 'WhatsApp'}</span>
                </button>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleSaveInvoice('save')}
                  className="py-2.5 px-2 bg-surface border border-border text-eggtext rounded-xl font-semibold text-xs hover:bg-background transition flex items-center justify-center space-x-1.5 rtl:space-x-reverse disabled:opacity-50 cursor-pointer shadow-xs active:scale-[0.98]"
                >
                  <Save className="w-3.5 h-3.5 shrink-0" />
                  <span>{isUrdu ? 'صرف محفوظ کریں' : 'Save Only'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="egg-card p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-sm text-eggtext">
            {isUrdu ? 'محفوظ شدہ انوائسز' : 'Saved Invoices'}
          </h3>
          {editingBillId && (
            <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
              {isUrdu ? 'ترمیم جاری' : 'Editing saved bill'}
            </span>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left rtl:text-right text-xs">
            <thead>
              <tr className="border-b border-border bg-background text-[11px] text-eggtext-muted uppercase font-semibold">
                <th className="py-2 px-3">{isUrdu ? 'بل #' : 'Bill #'}</th>
                <th className="py-2 px-3">{isUrdu ? 'گاہک' : 'Customer'}</th>
                <th className="py-2 px-3 text-right rtl:text-left">{isUrdu ? 'رقم' : 'Amount'}</th>
                <th className="py-2 px-3">{isUrdu ? 'حیثیت' : 'Status'}</th>
                <th className="py-2 px-3 text-right rtl:text-left">{isUrdu ? 'عمل' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {(bills || []).slice(0, 20).map((bill) => (
                <tr key={bill.id} className="hover:bg-primary-50/20">
                  <td className="py-2.5 px-3 font-semibold">{bill.billNumber}</td>
                  <td className="py-2.5 px-3">{bill.customerName}</td>
                  <td className="py-2.5 px-3 text-right rtl:text-left font-bold">
                    {formatCurrency(bill.grandTotal, currencySymbol)}
                  </td>
                  <td className="py-2.5 px-3">{bill.paymentStatus}</td>
                  <td className="py-2.5 px-3">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => setActiveReceiptBill(bill)}
                        className="p-1.5 text-primary hover:bg-primary-50 rounded-lg"
                        title={isUrdu ? 'رسید' : 'View'}
                      >
                        <Receipt className="w-3.5 h-3.5" />
                      </button>
                      <RoleGuard allow={[USER_ROLES.OWNER]}>
                        <button
                          type="button"
                          onClick={() => handleEditSavedInvoice(bill)}
                          className="p-1.5 text-eggtext-muted hover:text-primary hover:bg-primary-50 rounded-lg"
                          title={isUrdu ? 'ترمیم' : 'Edit'}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSavedInvoice(bill)}
                          className="p-1.5 text-danger-400 hover:text-danger hover:bg-danger-50 rounded-lg"
                          title={isUrdu ? 'حذف' : 'Delete'}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </RoleGuard>
                    </div>
                  </td>
                </tr>
              ))}
              {(!bills || bills.length === 0) && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-eggtext-muted">
                    {isUrdu ? 'ابھی کوئی محفوظ بل نہیں' : 'No saved invoices yet'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
