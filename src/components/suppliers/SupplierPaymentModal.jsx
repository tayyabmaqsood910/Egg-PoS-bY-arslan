import React, { useState } from 'react';
import { X, CreditCard, Banknote, Save, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useApp } from '../../hooks/useApp';
import { formatCurrency } from '../../utils/formatters';

export const SupplierPaymentModal = ({ supplier, onClose }) => {
  const { suppliers, recordSupplierPayment, currencySymbol } = useApp();

  const [selectedSupplierId, setSelectedSupplierId] = useState(
    supplier?.id || (suppliers[0]?.id || '')
  );
  const targetSupplier = suppliers.find((s) => s.id === selectedSupplierId) || supplier;

  const currentPayable = Number(targetSupplier?.currentPayable) || 0;

  const [amount, setAmount] = useState(currentPayable > 0 ? currentPayable : '');
  const [paymentMode, setPaymentMode] = useState('Bank Transfer (RTGS / NEFT)');
  const [reference, setReference] = useState(`UTR-${Date.now().toString().slice(-6)}`);
  const [notes, setNotes] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [submitting, setSubmitting] = useState(false);

  const numAmount = parseFloat(amount) || 0;
  const projectedPayable = Math.max(0, currentPayable - numAmount);

  const handlePayFull = () => setAmount(currentPayable);
  const handlePayHalf = () => setAmount(Math.round(currentPayable / 2));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!targetSupplier) {
      alert('Please select a supplier');
      return;
    }
    if (numAmount <= 0) {
      alert('Please enter a valid payment amount');
      return;
    }

    setSubmitting(true);
    try {
      await recordSupplierPayment({
        supplierId: targetSupplier.id,
        amount: numAmount,
        paymentMode,
        referenceNumber: reference,
        notes,
        date: new Date(date).toISOString(),
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-border overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-background">
          <div className="flex items-center space-x-2">
            <span className="p-2 bg-secondary-100 text-secondary-800 rounded-xl">
              <CreditCard className="w-5 h-5" />
            </span>
            <div>
              <h3 className="font-bold text-eggtext text-base">
                Record Payment to Farm
              </h3>
              <p className="text-xs text-eggtext-muted">
                Deduct from farm payables ledger & log cash/bank settlement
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
          {/* Supplier Info */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-eggtext-muted mb-1">
              Poultry Farm / Supplier
            </label>
            <select
              value={selectedSupplierId}
              onChange={(e) => {
                setSelectedSupplierId(e.target.value);
                const sup = suppliers.find((s) => s.id === e.target.value);
                if (sup) setAmount(sup.currentPayable || '');
              }}
              className="w-full px-3 py-2 text-sm font-semibold bg-background border border-border rounded-xl focus:outline-none focus:border-secondary text-eggtext"
            >
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} &bull; Outstanding: {formatCurrency(s.currentPayable || 0, currencySymbol)}
                </option>
              ))}
            </select>
          </div>

          {/* Current Payable Snapshot Card */}
          <div className="p-3.5 rounded-xl bg-secondary-50/50 border border-secondary-200 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-secondary-900 block">
                Total Currently Owed
              </span>
              <span className="text-xl font-black text-secondary-900">
                {formatCurrency(currentPayable, currencySymbol)}
              </span>
            </div>
            <div className="text-right">
              <span className="text-[10px] font-bold uppercase tracking-wider text-eggtext-muted block">
                Remaining After Payment
              </span>
              <span className={`text-base font-extrabold ${projectedPayable > 0 ? 'text-danger' : 'text-success-600'}`}>
                {formatCurrency(projectedPayable, currencySymbol)}
              </span>
            </div>
          </div>

          {/* Amount Paid Input */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-bold text-eggtext uppercase tracking-wider">
                Payment Amount ({currencySymbol}) *
              </label>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handlePayFull}
                  className="text-[11px] font-bold px-2 py-0.5 rounded bg-success-50 text-success-700 border border-success-200 hover:bg-success-100 transition"
                >
                  Pay Full ({formatCurrency(currentPayable, currencySymbol)})
                </button>
                {currentPayable > 1000 && (
                  <button
                    type="button"
                    onClick={handlePayHalf}
                    className="text-[11px] font-bold px-2 py-0.5 rounded bg-primary-50 text-primary-800 border border-primary-200 hover:bg-primary-100 transition"
                  >
                    50%
                  </button>
                )}
              </div>
            </div>
            <input
              type="number"
              step="any"
              min="1"
              required
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-3 py-2 text-xl font-black bg-white border border-border rounded-xl focus:outline-none focus:border-secondary text-secondary-900"
            />
          </div>

          {/* Payment Mode & Date */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-eggtext-muted mb-1">
                Payment Channel *
              </label>
              <select
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value)}
                className="w-full px-2.5 py-2 text-xs font-bold bg-background border border-border rounded-xl focus:outline-none focus:border-secondary text-eggtext"
              >
                <option value="Bank Transfer (RTGS / NEFT)">Bank (RTGS / NEFT)</option>
                <option value="Cash">Cash at Mandi</option>
                <option value="Online UPI / IMPS">Online UPI / IMPS</option>
                <option value="Cheque">Bank Cheque</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-eggtext-muted mb-1">
                Payment Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-2.5 py-2 text-xs font-bold bg-background border border-border rounded-xl focus:outline-none focus:border-secondary text-eggtext"
              />
            </div>
          </div>

          {/* Reference / UTR Number */}
          <div>
            <label className="block text-xs font-semibold text-eggtext-muted mb-1">
              Reference / UTR / Cheque / Voucher Number
            </label>
            <input
              type="text"
              placeholder="e.g. RTGS-HDFC-9912 or Cash Voucher"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:outline-none focus:border-secondary text-eggtext"
            />
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold text-eggtext-muted mb-1">
              Remarks / Notes (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. Inward consignment payment"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:outline-none focus:border-secondary text-eggtext"
            />
          </div>

          {/* Submit Button */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={submitting || numAmount <= 0}
              className="w-full py-3 px-4 bg-secondary text-white rounded-xl font-bold text-sm hover:bg-secondary-600 transition shadow-md flex items-center justify-center space-x-2 disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>
                {submitting
                  ? 'Recording Payment...'
                  : `Confirm & Record Payment (${formatCurrency(numAmount, currencySymbol)})`}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
