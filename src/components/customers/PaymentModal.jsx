import React, { useState } from 'react';
import { X, CreditCard, Check, ArrowRight } from 'lucide-react';
import { useApp } from '../../hooks/useApp';
import { PAYMENT_MODES } from '../../constants/appConstants';
import { formatCurrency } from '../../utils/formatters';

export const PaymentModal = ({ customer, onClose }) => {
  const { customers, recordPayment, currencySymbol } = useApp();

  const [selectedCustomerId, setSelectedCustomerId] = useState(
    customer?.id || (customers[0]?.id || '')
  );
  const [amount, setAmount] = useState('');
  const [paymentMode, setPaymentMode] = useState(PAYMENT_MODES[0]);
  const [reference, setReference] = useState(`RCPT-${Date.now().toString().slice(-5)}`);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const activeCustomer = customers.find((c) => c.id === selectedCustomerId);
  const currentDue = activeCustomer?.currentDue || 0;
  const payAmt = Number(amount) || 0;
  const remainingDue = Math.max(0, currentDue - payAmt);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!payAmt || payAmt <= 0) {
      alert('Please enter a valid payment amount greater than 0');
      return;
    }
    setSubmitting(true);
    try {
      await recordPayment({
        customerId: selectedCustomerId,
        amount: payAmt,
        paymentMode,
        reference,
        notes,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-border overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-background">
          <div className="flex items-center space-x-2">
            <span className="p-1.5 bg-secondary-100 text-secondary-800 rounded-lg">
              <CreditCard className="w-5 h-5" />
            </span>
            <h3 className="font-semibold text-eggtext text-base">Record Customer Payment</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-eggtext-muted hover:text-eggtext rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Customer Selector */}
          <div>
            <label className="block text-xs font-semibold text-eggtext-muted mb-1">
              Select Customer *
            </label>
            <select
              value={selectedCustomerId}
              onChange={(e) => setSelectedCustomerId(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-background border border-border rounded-xl focus:outline-none focus:border-secondary text-eggtext"
            >
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} {c.shopName ? `(${c.shopName})` : ''} — Due: {formatCurrency(c.currentDue, currencySymbol)}
                </option>
              ))}
            </select>
          </div>

          {/* Running Balance Simulation Preview */}
          <div className="p-3.5 rounded-xl bg-background border border-border flex items-center justify-between text-xs">
            <div>
              <span className="text-eggtext-muted block text-[10px] uppercase font-semibold">
                Current Due
              </span>
              <span className="text-sm font-bold text-danger">
                {formatCurrency(currentDue, currencySymbol)}
              </span>
            </div>
            <ArrowRight className="w-4 h-4 text-eggtext-muted" />
            <div className="text-right">
              <span className="text-eggtext-muted block text-[10px] uppercase font-semibold">
                Balance After Payment
              </span>
              <span
                className={`text-sm font-bold ${
                  remainingDue > 0 ? 'text-amber-800' : 'text-success-600'
                }`}
              >
                {formatCurrency(remainingDue, currencySymbol)}
              </span>
            </div>
          </div>

          {/* Amount Input */}
          <div>
            <label className="block text-xs font-semibold text-eggtext-muted mb-1">
              Payment Amount Received ({currencySymbol}) *
            </label>
            <div className="relative">
              <input
                type="number"
                step="any"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full px-3 py-2.5 text-base font-bold bg-background border border-border rounded-xl focus:outline-none focus:border-secondary text-eggtext"
              />
              {currentDue > 0 && (
                <button
                  type="button"
                  onClick={() => setAmount(currentDue)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-semibold px-2 py-1 bg-secondary-100 text-secondary-800 rounded-lg hover:bg-secondary-200 transition"
                >
                  Pay Full Due
                </button>
              )}
            </div>
          </div>

          {/* Payment Mode */}
          <div>
            <label className="block text-xs font-semibold text-eggtext-muted mb-1">
              Payment Mode
            </label>
            <div className="grid grid-cols-2 gap-2">
              {PAYMENT_MODES.map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setPaymentMode(mode)}
                  className={`py-2 px-3 rounded-xl text-xs font-medium border text-center transition ${
                    paymentMode === mode
                      ? 'bg-secondary text-white border-secondary shadow-sm font-semibold'
                      : 'bg-background border-border text-eggtext hover:border-secondary'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          {/* Reference & Notes */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-eggtext-muted mb-1">
                Receipt / Ref #
              </label>
              <input
                type="text"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:outline-none focus:border-secondary text-eggtext"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-eggtext-muted mb-1">
                Notes
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Received at Mandi gate"
                className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:outline-none focus:border-secondary text-eggtext"
              />
            </div>
          </div>

          {/* Actions */}
          <div className="pt-4 border-t border-border flex justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-eggtext-muted hover:text-eggtext"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center space-x-2 px-5 py-2.5 bg-secondary text-white rounded-xl text-sm font-semibold hover:bg-secondary-600 transition shadow-sm disabled:opacity-50"
            >
              <Check className="w-4 h-4" />
              <span>Confirm & Update Khata</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
