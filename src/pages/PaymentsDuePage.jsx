import React, { useState, useMemo, useEffect } from 'react';
import {
  CreditCard,
  Send,
  Clock,
  Search,
  Store,
  Megaphone,
  X,
} from 'lucide-react';
import { useApp } from '../hooks/useApp';
import { useLanguage } from '../hooks/useLanguage';
import { formatCurrency, formatDate } from '../utils/formatters';
import { receiptService } from '../services/receiptService';
import { PaymentModal } from '../components/customers/PaymentModal';

export const PaymentsDuePage = () => {
  const { customers, payments, business, currencySymbol } = useApp();
  const { t, isUrdu } = useLanguage();

  const [activeCustomerForPayment, setActiveCustomerForPayment] = useState(null);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('overdue'); // 'overdue' | 'received'
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [bulkQueue, setBulkQueue] = useState([]);
  const [bulkIndex, setBulkIndex] = useState(0);

  // Filter customers with outstanding dues
  const dueCustomers = useMemo(() => {
    let list = customers.filter((c) => (c.currentDue || 0) > 0);

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          (c.shopName && c.shopName.toLowerCase().includes(q)) ||
          (c.phone && c.phone.includes(q))
      );
    }

    return list.sort((a, b) => (b.currentDue || 0) - (a.currentDue || 0));
  }, [customers, searchQuery]);

  // Total Dues
  const totalOutstanding = useMemo(() => {
    return dueCustomers.reduce((sum, c) => sum + (Number(c.currentDue) || 0), 0);
  }, [dueCustomers]);

  useEffect(() => {
    setSelectedIds(new Set(dueCustomers.map((c) => c.id)));
  }, [dueCustomers]);

  const selectedCustomers = useMemo(
    () => dueCustomers.filter((c) => selectedIds.has(c.id)),
    [dueCustomers, selectedIds]
  );

  const allSelected = dueCustomers.length > 0 && selectedIds.size === dueCustomers.length;

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(dueCustomers.map((c) => c.id)));
    }
  };

  const toggleSelect = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleOpenPayment = (customer) => {
    setActiveCustomerForPayment(customer);
    setPaymentModalOpen(true);
  };

  const reminderUrl = (customer) =>
    receiptService.generateWhatsAppReminderUrl({
      customer,
      business,
      daysOverdue: 7,
      lang: 'both',
    });

  const handleWhatsAppReminder = (customer) => {
    window.open(reminderUrl(customer), `wa_${customer.id}`);
  };

  const startBulkReminders = (list) => {
    const withPhone = list.filter((c) => (c.phone || '').replace(/[^0-9]/g, '').length >= 10);
    const skipped = list.length - withPhone.length;
    if (!withPhone.length) {
      alert(isUrdu ? 'منتخب گاہکوں کے پاس واٹس ایپ نمبر نہیں ہے۔' : 'Selected customers have no WhatsApp number.');
      return;
    }
    const extra = skipped
      ? (isUrdu ? `\n${skipped} گاہک نمبر کے بغیر چھوڑ دیے جائیں گے۔` : `\n${skipped} without a phone number will be skipped.`)
      : '';
    if (!window.confirm(
      isUrdu
        ? `${withPhone.length} گاہکوں کے واٹس ایپ چیٹ کھولیں؟ ہر نمبر پر الگ پیغام بھیجیں۔${extra}`
        : `Open WhatsApp for ${withPhone.length} numbers? Send the message in each chat.${extra}`
    )) {
      return;
    }

    const blocked = [];
    withPhone.forEach((customer) => {
      const opened = window.open(reminderUrl(customer), `wa_${customer.id}`);
      if (!opened) blocked.push(customer);
    });

    if (blocked.length) {
      setBulkQueue(blocked);
      setBulkIndex(0);
      alert(
        isUrdu
          ? `براؤزر نے کچھ ونڈوز روک دیں۔ Allow pop-ups دبائیں، پھر Next reminder سے باقی ${blocked.length} نمبر کھولیں۔`
          : `The browser blocked some WhatsApp windows. Allow pop-ups, then use Next reminder for the remaining ${blocked.length} number(s).`
      );
    } else {
      setBulkQueue([]);
      setBulkIndex(0);
    }
  };

  const continueBulkReminder = () => {
    const next = bulkIndex + 1;
    if (next >= bulkQueue.length) {
      setBulkQueue([]);
      setBulkIndex(0);
      return;
    }
    setBulkIndex(next);
    handleWhatsAppReminder(bulkQueue[next]);
  };

  const stopBulkReminder = () => {
    setBulkQueue([]);
    setBulkIndex(0);
  };

  const currentBulk = bulkQueue[bulkIndex];

  return (
    <div className="space-y-6">
      {/* Payment Modal */}
      {paymentModalOpen && (
        <PaymentModal
          customer={activeCustomerForPayment}
          onClose={() => {
            setPaymentModalOpen(false);
            setActiveCustomerForPayment(null);
          }}
        />
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-eggtext tracking-tight">
            {isUrdu ? 'گاہکوں کی وصولیاں اور بقایا ادھار (تقاضا)' : 'Customer Payments & Due Reminders'}
          </h2>
          <p className="text-sm text-eggtext-muted">
            {isUrdu ? 'مارکیٹ کا کل بقایا ادھار دیکھیں اور واٹس ایپ پر ایک کلک سے تقاضا نوٹس بھیجیں' : 'Track unpaid wholesale balances and send 1-tap WhatsApp collection notices'}
          </p>
        </div>
        <div className="flex items-center flex-wrap gap-2">
          <button
            type="button"
            onClick={() => startBulkReminders(dueCustomers)}
            disabled={!dueCustomers.length}
            className="flex items-center space-x-1.5 rtl:space-x-reverse px-4 py-2.5 bg-[#25D366] text-white rounded-xl text-xs font-semibold hover:bg-[#20ba5a] transition shadow-sm cursor-pointer disabled:opacity-50"
          >
            <Megaphone className="w-4 h-4" />
            <span>{isUrdu ? `سب کو تقاضا بھیجیں (${dueCustomers.length})` : `Remind All (${dueCustomers.length})`}</span>
          </button>
          <button
            type="button"
            onClick={() => startBulkReminders(selectedCustomers)}
            disabled={!selectedCustomers.length}
            className="flex items-center space-x-1.5 rtl:space-x-reverse px-4 py-2.5 bg-primary text-white rounded-xl text-xs font-semibold hover:bg-primary-600 transition shadow-sm cursor-pointer disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            <span>{isUrdu ? `منتخب کو بھیجیں (${selectedCustomers.length})` : `Remind Selected (${selectedCustomers.length})`}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveCustomerForPayment(null);
              setPaymentModalOpen(true);
            }}
            className="flex items-center space-x-1.5 rtl:space-x-reverse px-4 py-2.5 bg-secondary text-white rounded-xl text-xs font-semibold hover:bg-secondary-600 transition shadow-sm cursor-pointer"
          >
            <CreditCard className="w-4 h-4" />
            <span>{isUrdu ? '+ رقم کی وصولی درج کریں' : 'Record Customer Payment'}</span>
          </button>
        </div>
      </div>

      {/* Summary KPI & Search */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="md:col-span-2 egg-card p-4 flex items-center">
          <div className="relative w-full">
            <Search className={`w-4 h-4 absolute top-1/2 -translate-y-1/2 text-eggtext-muted ${isUrdu ? 'right-3' : 'left-3'}`} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isUrdu ? 'گاہک، دکان یا فون نمبر تلاش کریں...' : 'Search customer, shop, phone...'}
              className={`w-full py-2 text-sm bg-background border border-border rounded-xl focus:outline-none focus:border-primary text-eggtext ${isUrdu ? 'pr-9 pl-4' : 'pl-9 pr-4'}`}
            />
          </div>
        </div>

        <div className="egg-card p-4 flex items-center justify-between border-l-4 rtl:border-l-0 rtl:border-r-4 border-l-danger rtl:border-r-danger">
          <div>
            <span className="text-[10px] uppercase font-bold tracking-wider text-eggtext-muted">
              {isUrdu ? 'مارکیٹ کا کل بقایا ادھار' : 'Total Overdue Receivables'}
            </span>
            <h3 className="text-xl font-bold text-danger">
              {formatCurrency(totalOutstanding, currencySymbol)}
            </h3>
          </div>
          <div className="w-9 h-9 rounded-xl bg-danger-50 text-danger flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>
      </div>

      {currentBulk && (
        <div className="egg-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-l-4 border-l-[#25D366]">
          <div>
            <p className="text-xs font-bold text-eggtext">
              {isUrdu
                ? `تقاضا ${bulkIndex + 1} از ${bulkQueue.length}: ${currentBulk.name}`
                : `Reminder ${bulkIndex + 1} of ${bulkQueue.length}: ${currentBulk.name}`}
            </p>
            <p className="text-[11px] text-eggtext-muted mt-0.5">
              {isUrdu
                ? 'واٹس ایپ میں پیغام بھیجیں، پھر اگلا گاہک کھولیں۔'
                : 'Send the WhatsApp message, then open the next customer.'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {bulkIndex + 1 < bulkQueue.length ? (
              <button
                type="button"
                onClick={continueBulkReminder}
                className="px-4 py-2 rounded-xl bg-[#25D366] text-white text-xs font-semibold hover:bg-[#20ba5a] cursor-pointer"
              >
                {isUrdu ? 'اگلا تقاضا' : 'Next reminder'}
              </button>
            ) : (
              <button
                type="button"
                onClick={stopBulkReminder}
                className="px-4 py-2 rounded-xl bg-success-600 text-white text-xs font-semibold cursor-pointer"
              >
                {isUrdu ? 'مکمل' : 'Done'}
              </button>
            )}
            <button
              type="button"
              onClick={stopBulkReminder}
              className="p-2 rounded-xl border border-border text-eggtext-muted hover:text-eggtext cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="egg-card p-6">
        <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
          <div className="flex items-center space-x-2 rtl:space-x-reverse">
            <button
              onClick={() => setActiveTab('overdue')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeTab === 'overdue'
                  ? 'bg-danger text-white shadow-sm'
                  : 'text-eggtext-muted hover:text-eggtext'
              }`}
            >
              {isUrdu ? `بقایا ادھار والے گاہک (${dueCustomers.length})` : `Overdue Accounts (${dueCustomers.length})`}
            </button>
            <button
              onClick={() => setActiveTab('received')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeTab === 'received'
                  ? 'bg-secondary text-white shadow-sm'
                  : 'text-eggtext-muted hover:text-eggtext'
              }`}
            >
              {isUrdu ? `حالیہ وصول شدہ رقم (${payments.length})` : `Recent Payments Received (${payments.length})`}
            </button>
          </div>
        </div>

        {activeTab === 'overdue' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left rtl:text-right text-xs">
              <thead>
                <tr className="border-b border-border bg-background text-[11px] text-eggtext-muted uppercase font-semibold">
                  <th className="py-2.5 px-3 w-10">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleSelectAll}
                      className="rounded border-border accent-primary cursor-pointer"
                      title={isUrdu ? 'سب منتخب کریں' : 'Select all'}
                    />
                  </th>
                  <th className="py-2.5 px-3">{isUrdu ? 'گاہک / دکان' : 'Customer / Shop'}</th>
                  <th className="py-2.5 px-3">{isUrdu ? 'موبائل نمبر' : 'Phone'}</th>
                  <th className="py-2.5 px-3">{isUrdu ? 'آخری بل' : 'Last Billed'}</th>
                  <th className="py-2.5 px-3 text-right rtl:text-left">{isUrdu ? 'ادھار کی حد' : 'Credit Limit'}</th>
                  <th className="py-2.5 px-3 text-right rtl:text-left">{isUrdu ? 'واجب الادا رقم' : 'Outstanding Due'}</th>
                  <th className="py-2.5 px-3 text-center">{isUrdu ? 'کارروائی' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {dueCustomers.map((cust) => {
                  const isOverLimit =
                    cust.creditLimit > 0 && cust.currentDue >= cust.creditLimit;
                  return (
                    <tr key={cust.id} className="hover:bg-primary-50/20 transition">
                      <td className="py-3 px-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.has(cust.id)}
                          onChange={() => toggleSelect(cust.id)}
                          className="rounded border-border accent-primary cursor-pointer"
                        />
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-eggtext">{cust.name}</div>
                        {cust.shopName && (
                          <div className="text-[11px] text-eggtext-muted flex items-center gap-1 mt-0.5">
                            <Store className="w-3 h-3 text-primary" />
                            <span>{cust.shopName}</span>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-eggtext-muted font-medium">
                        {cust.phone || '-'}
                      </td>
                      <td className="py-3 px-3 text-eggtext-muted">
                        {cust.lastBilledAt ? formatDate(cust.lastBilledAt) : (isUrdu ? 'حالیہ' : 'Recent')}
                      </td>
                      <td className="py-3 px-3 text-right rtl:text-left text-eggtext-muted font-medium">
                        {cust.creditLimit > 0 ? formatCurrency(cust.creditLimit, currencySymbol) : '-'}
                      </td>
                      <td className="py-3 px-3 text-right rtl:text-left">
                        <div className="font-extrabold text-danger text-sm">
                          {formatCurrency(cust.currentDue, currencySymbol)}
                        </div>
                        {isOverLimit && (
                          <span className="text-[9px] text-danger font-semibold uppercase">
                            {isUrdu ? 'حد سے زیادہ!' : 'Over Limit!'}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <div className="flex items-center justify-center space-x-2 rtl:space-x-reverse">
                          <button
                            onClick={() => handleWhatsAppReminder(cust)}
                            className="flex items-center space-x-1 rtl:space-x-reverse px-2.5 py-1.5 rounded-lg bg-[#25D366] text-white text-[11px] font-semibold hover:bg-[#20ba5a] transition shadow-xs cursor-pointer"
                            title={isUrdu ? 'واٹس ایپ پر تقاضا نوٹس بھیجیں' : 'Send prefilled WhatsApp notice'}
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>{isUrdu ? 'واٹس ایپ' : 'WhatsApp'}</span>
                          </button>
                          <button
                            onClick={() => handleOpenPayment(cust)}
                            className="flex items-center space-x-1 rtl:space-x-reverse px-2.5 py-1.5 rounded-lg bg-secondary text-white text-[11px] font-semibold hover:bg-secondary-600 transition shadow-xs cursor-pointer"
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                            <span>{isUrdu ? 'وصول کریں' : 'Receive'}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {dueCustomers.length === 0 && (
                  <tr>
                    <td colSpan={7} className="text-center py-12 text-eggtext-muted">
                      {isUrdu ? 'تمام گاہکوں کا کھاتہ صاف ہے۔ کوئی ادھار واجب الادا نہیں!' : 'No customer dues pending. All accounts are settled!'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left rtl:text-right text-xs">
              <thead>
                <tr className="border-b border-border bg-background text-[11px] text-eggtext-muted uppercase font-semibold">
                  <th className="py-2.5 px-3">{isUrdu ? 'تاریخ' : 'Date'}</th>
                  <th className="py-2.5 px-3">{isUrdu ? 'گاہک' : 'Customer'}</th>
                  <th className="py-2.5 px-3">{isUrdu ? 'رسید / حوالہ #' : 'Receipt / Ref #'}</th>
                  <th className="py-2.5 px-3">{isUrdu ? 'طریقہ' : 'Payment Mode'}</th>
                  <th className="py-2.5 px-3 text-right rtl:text-left">{isUrdu ? 'وصول شدہ رقم' : 'Amount Received'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-secondary-50/20 transition">
                    <td className="py-3 px-3 text-eggtext-muted whitespace-nowrap font-medium">
                      {formatDate(p.date)}
                    </td>
                    <td className="py-3 px-3 font-semibold text-eggtext">
                      {p.customerName}
                    </td>
                    <td className="py-3 px-3 text-eggtext-muted font-mono">
                      {p.reference}
                    </td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-secondary-100 text-secondary-800">
                        {p.paymentMode}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right rtl:text-left font-bold text-success-600 text-sm">
                      {formatCurrency(p.amount, currencySymbol)}
                    </td>
                  </tr>
                ))}
                {payments.length === 0 && (
                  <tr>
                    <td colSpan={5} className="text-center py-8 text-eggtext-muted">
                      {isUrdu ? 'ابھی تک کوئی ادائیگی ریکارڈ نہیں ہوئی۔' : 'No payments recorded yet.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
