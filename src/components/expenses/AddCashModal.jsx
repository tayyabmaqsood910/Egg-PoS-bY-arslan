import React, { useState } from 'react';
import { X, PlusCircle, Save, Wallet, ArrowUpRight, DollarSign } from 'lucide-react';
import { useApp } from '../../hooks/useApp';
import { useLanguage } from '../../hooks/useLanguage';
import { PAYMENT_MODES } from '../../constants/appConstants';
import { formatCurrency } from '../../utils/formatters';

const CASH_SOURCES = [
  { id: 'Opening Till Balance', en: 'Opening Till Balance', ur: 'ابتدائی کاؤنٹر نقد بیلنس' },
  { id: 'Bank Cash Withdrawal', en: 'Bank Cash Withdrawal', ur: 'بینک سے نقد نکلوائی' },
  { id: 'Owner Capital / Top-up', en: 'Owner Capital / Top-up', ur: 'مالک کی طرف سے نقد سرمایہ' },
  { id: 'Counter Cash Adjustment', en: 'Counter Cash Adjustment', ur: 'کاؤنٹر نقد بیلنس درستگی' },
  { id: 'Other Cash Inflow', en: 'Other Cash Inflow', ur: 'دیگر نقد آمد' },
];

export const AddCashModal = ({ onClose }) => {
  const { recordCashAddition, currencySymbol, remainingCashBalance, updateOpeningCashBalance } = useApp();
  const { isUrdu } = useLanguage();

  const [source, setSource] = useState(CASH_SOURCES[0].id);
  const [amount, setAmount] = useState('');
  const [paymentMode, setPaymentMode] = useState('Cash');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [submitting, setSubmitting] = useState(false);

  const addAmt = Number(amount) || 0;
  const currentBal = remainingCashBalance ?? 0;
  const newBalanceAfterAddition = currentBal + addAmt;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!addAmt || addAmt <= 0) {
      alert(isUrdu ? 'براہ کرم درست رقم درج کریں۔' : 'Please enter a valid amount');
      return;
    }
    setSubmitting(true);
    try {
      await recordCashAddition({
        source,
        amount: addAmt,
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
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-gradient-to-r from-success-50/50 via-surface to-background">
          <div className="flex items-center space-x-2.5 rtl:space-x-reverse">
            <span className="p-2 bg-success-100 text-success-800 rounded-xl shadow-xs">
              <PlusCircle className="w-5 h-5" />
            </span>
            <div>
              <h3 className="font-bold text-eggtext text-base">
                {isUrdu ? 'نقد رقم شامل کریں (Add Cash to Register)' : 'Add Cash to Register / Starting Balance'}
              </h3>
              <p className="text-[11px] text-eggtext-muted">
                {isUrdu ? 'کاؤنٹر نقد میں اضافہ کریں تاکہ اخراجات منہا کرنے کے لیے بیلنس موجود رہے' : 'Top up register float or set cash reserves for daily operations'}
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
          {/* Dynamic Balance Preview Card */}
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

            {addAmt > 0 && (
              <div className="flex items-center justify-between text-xs text-success-700 font-semibold pt-1 border-t border-dashed border-slate-200">
                <span className="flex items-center gap-1">
                  <ArrowUpRight className="w-3.5 h-3.5" />
                  {isUrdu ? 'اضافہ رقم (Cash Inflow):' : 'Adding to Balance:'}
                </span>
                <span>+ {formatCurrency(addAmt, currencySymbol)}</span>
              </div>
            )}

            <div className="flex items-center justify-between pt-2 border-t border-slate-200">
              <span className="text-xs font-bold text-eggtext">
                {isUrdu ? 'نیا کل بقایا بیلنس (New Total Balance):' : 'New Remaining Balance:'}
              </span>
              <span className="text-sm font-extrabold text-success-700">
                {formatCurrency(newBalanceAfterAddition, currencySymbol)}
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-eggtext-muted mb-1">
              {isUrdu ? 'رقم کی نوعیت / ذریعہ آمد *' : 'Cash Source / Type *'}
            </label>
            <select
              value={source}
              onChange={(e) => setSource(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:outline-none focus:border-primary text-eggtext font-medium"
            >
              {CASH_SOURCES.map((s) => (
                <option key={s.id} value={s.id}>
                  {isUrdu ? s.ur : s.en}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-eggtext-muted mb-1">
                {isUrdu ? `رقم کا اندراج (${currencySymbol}) *` : `Amount to Add (${currencySymbol}) *`}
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
                className="w-full px-3 py-2 text-base font-bold bg-background border border-border rounded-xl focus:outline-none focus:border-primary text-success-700"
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
                  {mode}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-eggtext-muted mb-1">
              {isUrdu ? 'تفصیل و نوٹ (اختیاری)' : 'Particulars / Note (Optional)'}
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                isUrdu
                  ? 'مثال: حبیب بینک سے صبح کے لین دین کے لیے رقم نکلوائی گئی'
                  : 'e.g. Habib Bank Mandi branch withdrawal slip #4021'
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
              className="flex items-center space-x-2 rtl:space-x-reverse px-5 py-2.5 bg-success-700 text-white rounded-xl text-xs font-bold hover:bg-success-800 transition shadow-sm disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>
                {submitting
                  ? (isUrdu ? 'اضافہ ہو رہا ہے...' : 'Adding...')
                  : (isUrdu ? 'بیلنس میں جمع کریں (Add to Balance)' : 'Save & Add to Balance')}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
