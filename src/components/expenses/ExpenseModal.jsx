import React, { useState } from 'react';
import { X, TrendingDown, Save, AlertCircle, ArrowDownRight, Wallet } from 'lucide-react';
import { useApp } from '../../hooks/useApp';
import { useLanguage } from '../../hooks/useLanguage';
import { EXPENSE_CATEGORIES, PAYMENT_MODES } from '../../constants/appConstants';
import { formatCurrency } from '../../utils/formatters';

const EXPENSE_CATEGORIES_UR = {
  'Transport / Diesel': 'ٹرانسپورٹ اور ڈیزل',
  'Packaging Trays': 'کاغذی ٹرے اور پیکنگ',
  'Labor / Loading': 'مزدوری اور لوڈنگ',
  'Mandi Toll & Tax': 'منڈی ٹیکس و پرچی',
  'Warehouse Electricity': 'گودام بجلی کا بل',
  'Vehicle Maintenance': 'گاڑی کی مرمت',
  'Tea & Refreshments': 'چائے اور کھانا',
  'Miscellaneous': 'متفرق اخراجات',
};

const PAYMENT_MODES_UR = {
  'Cash': 'نقد (Cash)',
  'UPI / Online': 'آن لائن / یو پی آئی',
  'Bank Transfer (RTGS/NEFT)': 'بینک ٹرانسفر (RTGS)',
  'Cheque': 'بینک چیک',
};

export const ExpenseModal = ({ onClose }) => {
  const { recordExpense, currencySymbol, remainingCashBalance } = useApp();
  const { isUrdu } = useLanguage();

  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [amount, setAmount] = useState('');
  const [paymentMode, setPaymentMode] = useState(PAYMENT_MODES[0]);
  const [note, setNote] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [submitting, setSubmitting] = useState(false);

  const expAmt = Number(amount) || 0;
  const currentBal = remainingCashBalance ?? 0;
  const balanceAfterDeduction = currentBal - expAmt;
  const isNegative = balanceAfterDeduction < 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!expAmt || expAmt <= 0) {
      alert(isUrdu ? 'براہ کرم درست خرچے کی رقم درج کریں۔' : 'Please enter a valid expense amount');
      return;
    }
    setSubmitting(true);
    try {
      await recordExpense({
        category,
        amount: expAmt,
        paymentMode,
        note,
        date: new Date(date).toISOString(),
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-border overflow-hidden animate-fadeIn">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-gradient-to-r from-danger-50/40 via-surface to-background">
          <div className="flex items-center space-x-2.5 rtl:space-x-reverse">
            <span className="p-2 bg-danger-100 text-danger rounded-xl shadow-xs">
              <TrendingDown className="w-5 h-5" />
            </span>
            <div>
              <h3 className="font-bold text-eggtext text-base">
                {isUrdu ? 'نیا کاروباری خرچہ درج کریں (Record Expense)' : 'Record Mandi Operational Expense'}
              </h3>
              <p className="text-[11px] text-eggtext-muted">
                {isUrdu ? 'رقم براہ راست بقایا بیلنس سے منہا ہو جائے گی' : 'Amount will be deducted from your remaining balance'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-eggtext-muted hover:text-eggtext rounded-lg transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Dynamic Balance Deduction Preview Card */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-eggtext-muted flex items-center gap-1.5">
                <Wallet className="w-3.5 h-3.5 text-secondary" />
                {isUrdu ? 'موجودہ بقایا بیلنس (Current Balance):' : 'Current Remaining Balance:'}
              </span>
              <span className="font-bold text-eggtext">
                {formatCurrency(currentBal, currencySymbol)}
              </span>
            </div>

            {expAmt > 0 && (
              <div className="flex items-center justify-between text-xs text-danger font-semibold pt-1 border-t border-dashed border-slate-200">
                <span className="flex items-center gap-1">
                  <ArrowDownRight className="w-3.5 h-3.5" />
                  {isUrdu ? 'منہا خرچہ (Deduct Expense):' : 'Expense to Deduct:'}
                </span>
                <span>- {formatCurrency(expAmt, currencySymbol)}</span>
              </div>
            )}

            <div className="flex items-center justify-between pt-2 border-t border-slate-200">
              <span className="text-xs font-bold text-eggtext">
                {isUrdu ? 'کٹوتی کے بعد نیا بقایا (New Remaining Balance):' : 'Remaining Balance After Expense:'}
              </span>
              <span
                className={`text-sm font-extrabold ${
                  isNegative ? 'text-danger' : 'text-success-700'
                }`}
              >
                {formatCurrency(balanceAfterDeduction, currencySymbol)}
              </span>
            </div>

            {isNegative && (
              <div className="flex items-center space-x-1.5 rtl:space-x-reverse text-[11px] text-danger bg-danger-50 p-2 rounded-lg">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>
                  {isUrdu
                    ? 'انتباہ: یہ خرچہ موجودہ بیلنس سے زائد ہے۔ نقد کھاتہ منفی ہو جائے گا۔'
                    : 'Warning: This expense exceeds current balance. Balance will become negative.'}
                </span>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-eggtext-muted mb-1">
              {isUrdu ? 'خرچے کی نوعیت / زمرہ *' : 'Expense Category *'}
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:outline-none focus:border-primary text-eggtext font-medium"
            >
              {EXPENSE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {isUrdu ? EXPENSE_CATEGORIES_UR[cat] || cat : cat}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-eggtext-muted mb-1">
                {isUrdu ? `خرچے کی رقم (${currencySymbol}) *` : `Expense Amount (${currencySymbol}) *`}
              </label>
              <input
                type="number"
                step="any"
                min="1"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                autoFocus
                className="w-full px-3 py-2 text-base font-bold bg-background border border-border rounded-xl focus:outline-none focus:border-primary text-danger"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-eggtext-muted mb-1">
                {isUrdu ? 'تاریخ *' : 'Date *'}
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:outline-none focus:border-primary text-eggtext"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-eggtext-muted mb-1">
              {isUrdu ? 'ادائیگی کا ذریعہ *' : 'Payment Mode *'}
            </label>
            <select
              value={paymentMode}
              onChange={(e) => setPaymentMode(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:outline-none focus:border-primary text-eggtext"
            >
              {PAYMENT_MODES.map((mode) => (
                <option key={mode} value={mode}>
                  {isUrdu ? PAYMENT_MODES_UR[mode] || mode : mode}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-eggtext-muted mb-1">
              {isUrdu ? 'تفصیل و نوٹ (اخراجات کی تفصیل)' : 'Particulars / Note'}
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                isUrdu
                  ? 'مثال: ٹیمپو کا ڈیزل، حمالی مزدور، نئی انڈہ ٹرے کا بنڈل وغیرہ'
                  : 'e.g. Tempo diesel fuel for morning delivery KA-04-E'
              }
              className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:outline-none focus:border-primary text-eggtext"
            />
          </div>

          {/* Actions */}
          <div className="pt-4 border-t border-border flex items-center justify-end space-x-3 rtl:space-x-reverse">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-eggtext-muted hover:text-eggtext rounded-xl"
            >
              {isUrdu ? 'منسوخ' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={submitting || !amount || Number(amount) <= 0}
              className="flex items-center space-x-2 rtl:space-x-reverse px-5 py-2.5 bg-danger text-white rounded-xl text-xs font-bold hover:bg-danger-600 transition shadow-sm disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>
                {submitting
                  ? (isUrdu ? 'درج ہو رہا ہے...' : 'Recording...')
                  : (isUrdu ? 'خرچہ منہا کریں (Deduct & Save)' : 'Deduct & Save Expense')}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
