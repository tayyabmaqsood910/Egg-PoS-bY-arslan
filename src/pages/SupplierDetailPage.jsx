import React, { useState, useMemo } from 'react';
import {
  ArrowLeft,
  Truck,
  Phone,
  MapPin,
  PackagePlus,
  FileDown,
  Calendar,
  History,
  CheckCircle,
  CreditCard,
  Edit2,
  Trash2,
  AlertCircle,
} from 'lucide-react';
import { useApp } from '../hooks/useApp';
import { useAuth } from '../hooks/useAuth';
import { formatCurrency, formatDate, formatDateTime } from '../utils/formatters';
import { PurchaseModal } from '../components/suppliers/PurchaseModal';
import { SupplierPaymentModal } from '../components/suppliers/SupplierPaymentModal';
import { SupplierModal } from '../components/suppliers/SupplierModal';
import { reportService } from '../services/reportService';

export const SupplierDetailPage = ({ supplierId, onBack }) => {
  const {
    suppliers,
    supplierPurchases,
    supplierLedger,
    deleteSupplierLedgerEntry,
    deleteSupplier,
    business,
    currencySymbol,
  } = useApp();

  const { isOwner } = useAuth();

  const [purchaseModalOpen, setPurchaseModalOpen] = useState(false);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);

  const supplier = suppliers.find((s) => s.id === supplierId);

  const purchases = useMemo(() => {
    return supplierPurchases.filter((p) => p.supplierId === supplierId);
  }, [supplierPurchases, supplierId]);

  // Compute chronological, mathematically accurate ledger entries
  const dynamicLedger = useMemo(() => {
    const rawEntries = [...supplierLedger.filter((l) => l.supplierId === supplierId)];
    // Sort ascending by date to compute running balances from start to finish
    rawEntries.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    let balance = 0;
    const computed = rawEntries.map((entry) => {
      const debit = Number(entry.purchaseAmount) || 0;
      const credit = Number(entry.paymentAmount) || 0;
      balance += (debit - credit);
      return {
        ...entry,
        runningBalance: Math.max(0, balance),
      };
    });

    // Return newest first for top-of-table visibility
    return computed.reverse();
  }, [supplierLedger, supplierId]);

  // Total inward purchases & payments to date
  const totalInwardPurchases = useMemo(() => {
    return dynamicLedger.reduce((sum, e) => sum + (Number(e.purchaseAmount) || 0), 0);
  }, [dynamicLedger]);

  const totalPaidToFarm = useMemo(() => {
    return dynamicLedger.reduce((sum, e) => sum + (Number(e.paymentAmount) || 0), 0);
  }, [dynamicLedger]);

  // Accurate true payable calculated directly from ledger transactions
  const accuratePayable = Math.max(0, totalInwardPurchases - totalPaidToFarm);

  if (!supplier) {
    return (
      <div className="p-8 text-center">
        <p className="text-eggtext-muted">Supplier not found.</p>
        <button
          onClick={onBack}
          className="mt-4 px-4 py-2 bg-secondary text-white rounded-xl text-sm"
        >
          Return to Supplier List
        </button>
      </div>
    );
  }

  const handleDeleteFarm = async () => {
    if (!isOwner) {
      alert('Permission denied: Only Owner/Admin can delete farms.');
      return;
    }
    if (!window.confirm(`Delete farm "${supplier.name}"? This removes the supplier record.`)) return;
    try {
      await deleteSupplier(supplier.id);
      onBack();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeleteEntry = async (entryId, reference) => {
    if (!isOwner) {
      alert('Permission denied: Only Owner/Admin can delete supplier ledger transactions.');
      return;
    }
    if (window.confirm(`Are you sure you want to delete entry "${reference || 'Entry'}"? This will reverse inventory and recalculate the running balance.`)) {
      await deleteSupplierLedgerEntry(entryId);
    }
  };

  const handleExportLedger = () => {
    const entries = dynamicLedger.map((l) => ({
      date: l.date,
      reference: l.referenceNumber,
      particulars: l.particulars,
      debit: l.purchaseAmount,
      credit: l.paymentAmount,
      runningBalance: l.runningBalance,
    }));

    reportService.exportLedgerPdf({
      entries,
      customerName: `Supplier - ${supplier.name}`,
      dateRange: 'Full Payables Statement',
      business,
    });
  };

  return (
    <div className="space-y-6">
      {/* Consignment Purchase Modal */}
      {purchaseModalOpen && (
        <PurchaseModal
          supplier={supplier}
          onClose={() => setPurchaseModalOpen(false)}
        />
      )}

      {/* Supplier Payment Modal */}
      {paymentModalOpen && (
        <SupplierPaymentModal
          supplier={{ ...supplier, currentPayable: accuratePayable }}
          onClose={() => setPaymentModalOpen(false)}
        />
      )}

      {editModalOpen && (
        <SupplierModal
          supplier={supplier}
          onClose={() => setEditModalOpen(false)}
        />
      )}

      {/* Header */}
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
                {supplier.name}
              </h2>
              {isOwner && (
                <>
                  <button
                    type="button"
                    onClick={() => setEditModalOpen(true)}
                    className="p-1.5 text-eggtext-muted hover:text-secondary-800 rounded-lg transition"
                    title="Edit farm details"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleDeleteFarm}
                    className="p-1.5 text-eggtext-muted hover:text-danger rounded-lg transition"
                    title="Delete farm"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>
            {supplier.farmLocation && (
              <p className="text-sm text-eggtext-muted flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-secondary-600" />
                <span>{supplier.farmLocation}</span>
              </p>
            )}
          </div>
        </div>

        {/* Action Buttons: Pay Farm + Record Consignment + Export */}
        <div className="flex items-center space-x-2 flex-wrap gap-y-2">
          {/* Pay Farm Button */}
          <button
            onClick={() => setPaymentModalOpen(true)}
            className="flex items-center space-x-1.5 px-4 py-2 bg-success-700 text-white rounded-xl text-xs font-bold hover:bg-success-800 transition shadow-sm cursor-pointer"
          >
            <CreditCard className="w-4 h-4" />
            <span>Pay Farm / Record Payment</span>
          </button>

          {/* Consignment Inward Purchase */}
          <button
            onClick={() => setPurchaseModalOpen(true)}
            className="flex items-center space-x-1.5 px-4 py-2 bg-secondary text-white rounded-xl text-xs font-semibold hover:bg-secondary-600 transition shadow-sm cursor-pointer"
          >
            <PackagePlus className="w-4 h-4" />
            <span>Record Consignment Purchase</span>
          </button>

          {/* Statement PDF Export */}
          <button
            onClick={handleExportLedger}
            className="flex items-center space-x-1.5 px-3 py-2 bg-surface border border-border text-eggtext rounded-xl text-xs font-medium hover:bg-background transition cursor-pointer"
          >
            <FileDown className="w-4 h-4" />
            <span>Export Statement</span>
          </button>
        </div>
      </div>

      {/* Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Outstanding Payable Card */}
        <div className="egg-card p-5 border-l-4 border-l-secondary">
          <span className="text-xs uppercase font-bold tracking-wider text-eggtext-muted">
            Total Outstanding Payable
          </span>
          <div className="mt-2">
            <h3 className={`text-3xl font-black ${accuratePayable > 0 ? 'text-secondary-800' : 'text-success-600'}`}>
              {formatCurrency(accuratePayable, currencySymbol)}
            </h3>
            <p className="text-xs text-eggtext-muted mt-1">
              {accuratePayable > 0 ? 'Net amount currently owed to farm' : 'Account is fully paid & settled'}
            </p>
          </div>
        </div>

        {/* Purchases vs Payments Summary Card */}
        <div className="egg-card p-5 space-y-2">
          <span className="text-xs uppercase font-bold tracking-wider text-eggtext-muted">
            Total Ledger Summary
          </span>
          <div className="text-xs space-y-2 pt-1">
            <div className="flex justify-between items-center">
              <span className="text-eggtext-muted">Total Inward Purchases (+):</span>
              <span className="font-extrabold text-secondary-900">
                {formatCurrency(totalInwardPurchases, currencySymbol)}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-eggtext-muted">Total Paid to Farm (-):</span>
              <span className="font-extrabold text-success-700">
                {formatCurrency(totalPaidToFarm, currencySymbol)}
              </span>
            </div>
            <div className="flex justify-between items-center pt-1.5 border-t border-border font-bold">
              <span className="text-eggtext">Balance Remaining:</span>
              <span className={accuratePayable > 0 ? 'text-danger font-black' : 'text-success-600 font-black'}>
                {formatCurrency(accuratePayable, currencySymbol)}
              </span>
            </div>
          </div>
        </div>

        {/* Supplier Contacts Card */}
        <div className="egg-card p-5 space-y-2">
          <span className="text-xs uppercase font-bold tracking-wider text-eggtext-muted">
            Supplier Contacts
          </span>
          <div className="text-xs space-y-1 text-eggtext">
            <p className="font-semibold">{supplier.contactPerson || 'Direct Farm Desk'}</p>
            <p className="flex items-center gap-1.5 text-eggtext-muted">
              <Phone className="w-3.5 h-3.5 text-secondary-600" />
              <span>{supplier.phone || 'No phone'}</span>
            </p>
            <p className="text-eggtext-muted">{supplier.farmLocation}</p>
          </div>
        </div>
      </div>

      {/* Supplier Payables Ledger Table */}
      <div className="egg-card p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border pb-3">
          <div className="flex items-center space-x-2">
            <History className="w-5 h-5 text-secondary" />
            <div>
              <h3 className="font-bold text-base text-eggtext">
                Supplier Payables Ledger
              </h3>
              <p className="text-xs text-eggtext-muted">
                Every purchase increases payable (+), every payment decreases payable (-)
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-background border border-border text-eggtext-muted">
            {dynamicLedger.length} Transactions
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-background text-[11px] text-eggtext-muted uppercase font-semibold">
                <th className="py-2.5 px-3">Date</th>
                <th className="py-2.5 px-3">Reference / Challan</th>
                <th className="py-2.5 px-3">Particulars</th>
                <th className="py-2.5 px-3 text-right">Inward Purchase (+)</th>
                <th className="py-2.5 px-3 text-right">Paid to Farm (-)</th>
                <th className="py-2.5 px-3 text-right">Running Payable</th>
                <th className="py-2.5 px-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {dynamicLedger.map((l) => (
                <tr key={l.id} className="hover:bg-secondary-50/20 transition">
                  <td className="py-3 px-3 text-eggtext-muted whitespace-nowrap font-medium">
                    {formatDate(l.date)}
                  </td>
                  <td className="py-3 px-3 font-semibold text-eggtext whitespace-nowrap">
                    {l.referenceNumber}
                  </td>
                  <td className="py-3 px-3 text-eggtext font-medium">
                    {l.particulars}
                  </td>
                  <td className="py-3 px-3 text-right font-bold text-secondary-800">
                    {l.purchaseAmount > 0 ? formatCurrency(l.purchaseAmount, currencySymbol) : '-'}
                  </td>
                  <td className="py-3 px-3 text-right font-bold text-success-600">
                    {l.paymentAmount > 0 ? formatCurrency(l.paymentAmount, currencySymbol) : '-'}
                  </td>
                  <td className="py-3 px-3 text-right font-black text-eggtext">
                    {formatCurrency(l.runningBalance, currencySymbol)}
                  </td>
                  <td className="py-3 px-3 text-center">
                    {isOwner ? (
                      <button
                        type="button"
                        onClick={() => handleDeleteEntry(l.id, l.referenceNumber)}
                        title="Delete entry (undoes this record and recalculates ledger)"
                        className="p-1 text-danger-400 hover:text-danger hover:bg-danger-50 rounded-lg transition cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <span className="text-[10px] text-eggtext-muted">-</span>
                    )}
                  </td>
                </tr>
              ))}
              {dynamicLedger.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-eggtext-muted">
                    No ledger entries on record for this supplier.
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
