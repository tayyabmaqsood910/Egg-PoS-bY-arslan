import React, { useState, useMemo } from 'react';
import {
  ArrowLeft,
  Phone,
  Store,
  MapPin,
  CreditCard,
  Receipt,
  PlusCircle,
  FileDown,
  Send,
  Edit2,
  Calendar,
  AlertTriangle,
  CheckCircle,
  History,
} from 'lucide-react';
import { useApp } from '../hooks/useApp';
import { useAuth } from '../hooks/useAuth';
import { formatCurrency, formatDate, formatDateTime } from '../utils/formatters';
import { receiptService } from '../services/receiptService';
import { reportService } from '../services/reportService';
import { PaymentModal } from '../components/customers/PaymentModal';
import { CustomerModal } from '../components/customers/CustomerModal';

export const CustomerDetailPage = ({ customerId, onBack, onNewBill }) => {
  const {
    customers,
    bills,
    customerTransactions,
    business,
    currencySymbol,
    setActiveReceiptBill,
  } = useApp();
  const { isOwner } = useAuth();

  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);

  const customer = customers.find((c) => c.id === customerId);

  // Filter transactions for this customer
  const transactions = useMemo(() => {
    return customerTransactions.filter((tx) => tx.customerId === customerId);
  }, [customerTransactions, customerId]);

  // Filter bills for this customer
  const customerBills = useMemo(() => {
    return bills.filter((b) => b.customerId === customerId);
  }, [bills, customerId]);

  if (!customer) {
    return (
      <div className="p-8 text-center">
        <p className="text-eggtext-muted">Customer not found.</p>
        <button
          onClick={onBack}
          className="mt-4 px-4 py-2 bg-primary text-white rounded-xl text-sm"
        >
          Return to Customer List
        </button>
      </div>
    );
  }

  const isDue = (customer.currentDue || 0) > 0;

  const handleSendReminder = () => {
    const url = receiptService.generateWhatsAppReminderUrl({
      customer,
      business,
      daysOverdue: 7,
      lang: 'both',
    });
    window.open(url, '_blank');
  };

  const handleExportStatement = () => {
    const entries = transactions.map((t) => ({
      date: t.date,
      reference: t.reference,
      particulars: t.notes || (t.type === 'bill' ? 'Invoice Bill' : 'Payment Received'),
      debit: t.type === 'bill' ? t.amount : 0,
      credit: t.type === 'payment' ? t.amount : 0,
      runningBalance: t.runningBalance,
    }));

    reportService.exportLedgerPdf({
      entries,
      customerName: customer.name,
      dateRange: 'All Time Account Khata',
      business,
    });
  };

  return (
    <div className="space-y-6">
      {/* Modals */}
      {paymentModalOpen && (
        <PaymentModal
          customer={customer}
          onClose={() => setPaymentModalOpen(false)}
        />
      )}
      {editModalOpen && (
        <CustomerModal
          customer={customer}
          onClose={() => setEditModalOpen(false)}
        />
      )}

      {/* Top Header & Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <button
            onClick={onBack}
            className="p-2 rounded-xl bg-surface border border-border hover:bg-background transition text-eggtext"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-2xl font-bold text-eggtext tracking-tight">
                {customer.name}
              </h2>
              {isOwner && (
              <button
                onClick={() => setEditModalOpen(true)}
                className="p-1.5 text-eggtext-muted hover:text-primary rounded-lg transition"
                title="Edit Customer Details"
              >
                <Edit2 className="w-4 h-4" />
              </button>
              )}
            </div>
            {customer.shopName && (
              <p className="text-sm text-eggtext-muted flex items-center gap-1.5">
                <Store className="w-4 h-4 text-primary" />
                <span>{customer.shopName}</span>
              </p>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center space-x-2.5 flex-wrap">
          <button
            onClick={() => onNewBill(customer.id)}
            className="flex items-center space-x-1.5 px-3.5 py-2 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary-600 transition shadow-sm"
          >
            <Receipt className="w-4 h-4" />
            <span>New Bill</span>
          </button>

          <button
            onClick={() => setPaymentModalOpen(true)}
            className="flex items-center space-x-1.5 px-3.5 py-2 bg-secondary text-white rounded-xl text-sm font-semibold hover:bg-secondary-600 transition shadow-sm"
          >
            <CreditCard className="w-4 h-4" />
            <span>Add Payment</span>
          </button>

          {isDue && (
            <button
              onClick={handleSendReminder}
              className="flex items-center space-x-1.5 px-3.5 py-2 bg-[#25D366] text-white rounded-xl text-sm font-semibold hover:bg-[#20ba5a] transition shadow-sm"
            >
              <Send className="w-4 h-4" />
              <span>WhatsApp Reminder</span>
            </button>
          )}

          <button
            onClick={handleExportStatement}
            className="flex items-center space-x-1.5 px-3 py-2 bg-surface border border-border text-eggtext rounded-xl text-sm font-medium hover:bg-background transition"
          >
            <FileDown className="w-4 h-4" />
            <span>PDF Statement</span>
          </button>
        </div>
      </div>

      {/* Customer Information Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Balance Card */}
        <div className="egg-card p-5 flex flex-col justify-between border-l-4 border-l-primary">
          <div>
            <span className="text-xs uppercase font-bold tracking-wider text-eggtext-muted">
              Current Outstanding Balance
            </span>
            <div className="mt-2">
              <h3
                className={`text-3xl font-extrabold ${
                  isDue ? 'text-danger' : 'text-success-600'
                }`}
              >
                {formatCurrency(customer.currentDue || 0, currencySymbol)}
              </h3>
              <p className="text-xs text-eggtext-muted mt-1">
                {isDue ? 'Amount due from customer' : 'Settled / Zero balance'}
              </p>
            </div>
          </div>
          {customer.creditLimit > 0 && (
            <div className="mt-4 pt-3 border-t border-border flex justify-between text-xs">
              <span className="text-eggtext-muted">Credit Limit:</span>
              <span className="font-semibold text-eggtext">
                {formatCurrency(customer.creditLimit, currencySymbol)}
              </span>
            </div>
          )}
        </div>

        {/* Contact & Address */}
        <div className="egg-card p-5 space-y-3">
          <span className="text-xs uppercase font-bold tracking-wider text-eggtext-muted">
            Contact & Location Details
          </span>
          <div className="space-y-2 text-xs text-eggtext">
            <div className="flex items-center space-x-2">
              <Phone className="w-4 h-4 text-primary" />
              <span className="font-medium">{customer.phone || 'No phone recorded'}</span>
            </div>
            <div className="flex items-start space-x-2">
              <MapPin className="w-4 h-4 text-primary shrink-0 mt-0.5" />
              <span>
                {customer.address ? `${customer.address}, ${customer.city || ''}` : customer.city || 'No address specified'}
              </span>
            </div>
            <div className="pt-2 border-t border-border flex justify-between">
              <span className="text-eggtext-muted">Rate Type:</span>
              <span className="font-semibold capitalize text-secondary-800">
                {customer.defaultRateType || 'Wholesale'}
              </span>
            </div>
          </div>
        </div>

        {/* Trading Statistics */}
        <div className="egg-card p-5 space-y-3">
          <span className="text-xs uppercase font-bold tracking-wider text-eggtext-muted">
            Trading Statistics
          </span>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-eggtext-muted">Total Orders:</span>
              <span className="font-bold text-eggtext">{customer.totalOrders || customerBills.length}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-eggtext-muted">Opening Balance:</span>
              <span className="font-medium text-eggtext">
                {formatCurrency(customer.openingBalance || 0, currencySymbol)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-eggtext-muted">Last Billed:</span>
              <span className="font-medium text-eggtext">
                {customer.lastBilledAt ? formatDate(customer.lastBilledAt) : 'Never'}
              </span>
            </div>
            {customer.eggTypePreference && (
              <div className="pt-2 border-t border-border">
                <span className="text-eggtext-muted text-[11px] block">Egg Preference:</span>
                <span className="font-medium text-primary-800 text-[11px]">
                  {customer.eggTypePreference}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Khata Book / Full Transaction Ledger */}
      <div className="egg-card p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div className="flex items-center space-x-2">
            <History className="w-5 h-5 text-primary" />
            <h3 className="font-bold text-base text-eggtext">
              Khata Ledger (Debits, Credits & Running Balance)
            </h3>
          </div>
          <span className="text-xs text-eggtext-muted">
            {transactions.length} record(s) on file
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-background text-[11px] text-eggtext-muted uppercase font-semibold">
                <th className="py-2.5 px-3">Date</th>
                <th className="py-2.5 px-3">Type</th>
                <th className="py-2.5 px-3">Reference / Bill #</th>
                <th className="py-2.5 px-3 text-right">Debit (Bill)</th>
                <th className="py-2.5 px-3 text-right">Credit (Payment)</th>
                <th className="py-2.5 px-3 text-right">Running Balance</th>
                <th className="py-2.5 px-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {transactions.map((tx) => {
                const isBill = tx.type === 'bill';
                return (
                  <tr key={tx.id} className="hover:bg-primary-50/20 transition">
                    <td className="py-3 px-3 text-eggtext-muted font-medium whitespace-nowrap">
                      {formatDate(tx.date)}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          isBill
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-success-100 text-success-800'
                        }`}
                      >
                        {isBill ? 'Bill / Due' : 'Payment'}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-medium text-eggtext">
                      <div>{tx.reference}</div>
                      {tx.notes && (
                        <div className="text-[10px] text-eggtext-muted">{tx.notes}</div>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right font-bold text-danger">
                      {isBill ? formatCurrency(tx.amount, currencySymbol) : '-'}
                    </td>
                    <td className="py-3 px-3 text-right font-bold text-success-600">
                      {!isBill ? formatCurrency(tx.amount, currencySymbol) : '-'}
                    </td>
                    <td className="py-3 px-3 text-right font-bold text-eggtext">
                      {formatCurrency(tx.runningBalance, currencySymbol)}
                    </td>
                    <td className="py-3 px-3 text-center">
                      {isBill && (
                        <button
                          onClick={() => {
                            const found = bills.find((b) => tx.reference?.includes(b.billNumber));
                            if (found) setActiveReceiptBill(found);
                          }}
                          className="text-[11px] text-primary hover:underline font-semibold"
                        >
                          View Receipt
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}

              {transactions.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-eggtext-muted">
                    No transactions recorded for this customer yet.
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
