import React, { useState, useMemo } from 'react';
import {
  BookOpen,
  Filter,
  Download,
  Calendar,
  Search,
  ArrowDownLeft,
  ArrowUpRight,
  TrendingDown,
  FileText,
} from 'lucide-react';
import { useApp } from '../hooks/useApp';
import { useLanguage } from '../hooks/useLanguage';
import { formatCurrency, formatDate } from '../utils/formatters';
import { reportService } from '../services/reportService';

export const LedgerPage = () => {
  const { generalLedger, customers, business, currencySymbol } = useApp();
  const { t, isUrdu } = useLanguage();

  const [selectedCategory, setSelectedCategory] = useState('all'); // all, sale, payment, purchase, expense
  const [selectedCustomer, setSelectedCustomer] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Filtered Ledger Entries
  const filteredEntries = useMemo(() => {
    return generalLedger.filter((entry) => {
      // Category filter
      if (selectedCategory !== 'all' && entry.category !== selectedCategory) {
        return false;
      }
      // Customer filter
      if (selectedCustomer !== 'all' && entry.customerId !== selectedCustomer) {
        return false;
      }
      // Date range filter
      if (startDate) {
        const entryDate = entry.date.slice(0, 10);
        if (entryDate < startDate) return false;
      }
      if (endDate) {
        const entryDate = entry.date.slice(0, 10);
        if (entryDate > endDate) return false;
      }
      // Search query
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchesRef = entry.referenceNumber?.toLowerCase().includes(q);
        const matchesParticulars = entry.particulars?.toLowerCase().includes(q);
        const matchesCust = entry.customerName?.toLowerCase().includes(q);
        if (!matchesRef && !matchesParticulars && !matchesCust) return false;
      }
      return true;
    });
  }, [generalLedger, selectedCategory, selectedCustomer, startDate, endDate, searchQuery]);

  // Aggregate Totals
  const totals = useMemo(() => {
    let totalDebit = 0;
    let totalCredit = 0;
    filteredEntries.forEach((entry) => {
      totalDebit += Number(entry.debit) || 0;
      totalCredit += Number(entry.credit) || 0;
    });
    return { totalDebit, totalCredit, netBalance: totalDebit - totalCredit };
  }, [filteredEntries]);

  // PDF Export
  const handleExportPdf = () => {
    const rangeStr = startDate && endDate ? `${startDate} to ${endDate}` : (isUrdu ? 'تمام تاریخیں' : 'All Dates');
    reportService.exportLedgerPdf({
      entries: filteredEntries,
      customerName:
        selectedCustomer !== 'all'
          ? customers.find((c) => c.id === selectedCustomer)?.name || (isUrdu ? 'گاہک' : 'Customer')
          : (isUrdu ? 'روزنامچہ و جنرل لیجر' : 'Consolidated General Ledger'),
      dateRange: rangeStr,
      business,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-eggtext tracking-tight">
            {isUrdu ? 'روزنامچہ و جنرل لیجر (تمام لین دین)' : 'Consolidated General Ledger'}
          </h2>
          <p className="text-sm text-eggtext-muted">
            {isUrdu ? 'تاریخ وار فروخت، وصولی، فارم خریداری اور اخراجات کا مکمل کھاتہ' : 'Date-wise khata record of all wholesale sales, payments, farm purchases & expenses'}
          </p>
        </div>
        <button
          onClick={handleExportPdf}
          className="flex items-center justify-center space-x-2 rtl:space-x-reverse px-4 py-2.5 bg-primary text-white rounded-xl font-medium text-sm hover:bg-primary-600 transition shadow-sm cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>{isUrdu ? 'لیجر پی ڈی ایف ڈاؤن لوڈ' : 'Export Ledger PDF'}</span>
        </button>
      </div>

      {/* Summary Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="egg-card p-5 border-l-4 rtl:border-l-0 rtl:border-r-4 border-l-danger rtl:border-r-danger">
          <span className="text-xs uppercase font-bold tracking-wider text-eggtext-muted">
            {isUrdu ? 'کل نام / ڈیبٹ (فروخت و ادھار)' : 'Total Debit (Dispatches)'}
          </span>
          <div className="mt-2">
            <h3 className="text-2xl font-extrabold text-danger">
              {formatCurrency(totals.totalDebit, currencySymbol)}
            </h3>
            <p className="text-xs text-eggtext-muted mt-0.5">{isUrdu ? 'انوائسز اور ادھار کھاتہ' : 'Invoices & Customer Dues'}</p>
          </div>
        </div>

        <div className="egg-card p-5 border-l-4 rtl:border-l-0 rtl:border-r-4 border-l-success-600 rtl:border-r-success-600">
          <span className="text-xs uppercase font-bold tracking-wider text-eggtext-muted">
            {isUrdu ? 'کل جمع / کریڈٹ (وصول شدہ رقم)' : 'Total Credit (Collections)'}
          </span>
          <div className="mt-2">
            <h3 className="text-2xl font-extrabold text-success-600">
              {formatCurrency(totals.totalCredit, currencySymbol)}
            </h3>
            <p className="text-xs text-eggtext-muted mt-0.5">{isUrdu ? 'نقد وصولی و آن لائن ادائیگیاں' : 'Customer Cash / Bank Collections'}</p>
          </div>
        </div>

        <div className="egg-card p-5 border-l-4 rtl:border-l-0 rtl:border-r-4 border-l-primary rtl:border-r-primary">
          <span className="text-xs uppercase font-bold tracking-wider text-eggtext-muted">
            {isUrdu ? 'صافی میزان (نیٹ بقایا)' : 'Net Balance Receivable'}
          </span>
          <div className="mt-2">
            <h3 className="text-2xl font-extrabold text-eggtext">
              {formatCurrency(totals.netBalance, currencySymbol)}
            </h3>
            <p className="text-xs text-eggtext-muted mt-0.5">{isUrdu ? 'موجودہ خالص پوزیشن' : 'Current Net Trading Position'}</p>
          </div>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="egg-card p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search */}
          <div className="relative">
            <Search className={`w-4 h-4 absolute top-1/2 -translate-y-1/2 text-eggtext-muted ${isUrdu ? 'right-3' : 'left-3'}`} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isUrdu ? 'انوائس نمبر، گاہک، تفصیل...' : 'Search invoice #, customer...'}
              className={`w-full py-2 text-xs bg-background border border-border rounded-xl focus:outline-none focus:border-primary text-eggtext ${isUrdu ? 'pr-9 pl-3' : 'pl-9 pr-3'}`}
            />
          </div>

          {/* Category Filter */}
          <div>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-3 py-2 text-xs font-semibold bg-background border border-border rounded-xl focus:outline-none focus:border-primary text-eggtext"
            >
              <option value="all">{isUrdu ? 'تمام زمرہ جات (All)' : 'All Categories'}</option>
              <option value="sale">{isUrdu ? 'انڈہ فروخت (Sales)' : 'Sales Invoices'}</option>
              <option value="payment">{isUrdu ? 'رقم وصولی (Payments)' : 'Customer Payments'}</option>
              <option value="purchase">{isUrdu ? 'فارم سے مال خریداری (Purchases)' : 'Farm Purchases'}</option>
              <option value="expense">{isUrdu ? 'اخراجات (Expenses)' : 'Operational Expenses'}</option>
            </select>
          </div>

          {/* Start Date */}
          <div>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 text-xs font-medium bg-background border border-border rounded-xl focus:outline-none focus:border-primary text-eggtext"
            />
          </div>

          {/* End Date */}
          <div>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 text-xs font-medium bg-background border border-border rounded-xl focus:outline-none focus:border-primary text-eggtext"
            />
          </div>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="egg-card p-6 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left rtl:text-right text-xs">
            <thead>
              <tr className="border-b border-border bg-background text-[11px] text-eggtext-muted uppercase font-semibold">
                <th className="py-2.5 px-3">{isUrdu ? 'تاریخ' : 'Date'}</th>
                <th className="py-2.5 px-3">{isUrdu ? 'زمرہ' : 'Category'}</th>
                <th className="py-2.5 px-3">{isUrdu ? 'حوالہ / بل #' : 'Ref / Bill #'}</th>
                <th className="py-2.5 px-3">{isUrdu ? 'تفصیل' : 'Particulars'}</th>
                <th className="py-2.5 px-3 text-right rtl:text-left text-danger">{isUrdu ? 'نام (ڈیبٹ)' : 'Debit (+)'}</th>
                <th className="py-2.5 px-3 text-right rtl:text-left text-success-600">{isUrdu ? 'جمع (کریڈٹ)' : 'Credit (-)'}</th>
                <th className="py-2.5 px-3 text-right rtl:text-left">{isUrdu ? 'بقایا میزان' : 'Running Balance'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredEntries.map((row) => (
                <tr key={row.id} className="hover:bg-primary-50/20 transition">
                  <td className="py-3 px-3 text-eggtext-muted whitespace-nowrap font-medium">
                    {formatDate(row.date)}
                  </td>
                  <td className="py-3 px-3">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        row.category === 'sale'
                          ? 'bg-primary-100 text-primary-800'
                          : row.category === 'payment'
                          ? 'bg-success-100 text-success-800'
                          : row.category === 'purchase'
                          ? 'bg-secondary-100 text-secondary-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {row.category === 'sale'
                        ? (isUrdu ? 'فروخت' : 'Sale')
                        : row.category === 'payment'
                        ? (isUrdu ? 'وصولی' : 'Payment')
                        : row.category === 'purchase'
                        ? (isUrdu ? 'خریداری' : 'Purchase')
                        : (isUrdu ? 'خرچہ' : 'Expense')}
                    </span>
                  </td>
                  <td className="py-3 px-3 font-semibold text-eggtext">
                    {row.referenceNumber}
                  </td>
                  <td className="py-3 px-3 text-eggtext font-medium">
                    {row.particulars}
                    {row.customerName && (
                      <span className="text-eggtext-muted text-[11px] block">
                        {row.customerName}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-right rtl:text-left font-bold text-danger">
                    {row.debit > 0 ? formatCurrency(row.debit, currencySymbol) : '-'}
                  </td>
                  <td className="py-3 px-3 text-right rtl:text-left font-bold text-success-600">
                    {row.credit > 0 ? formatCurrency(row.credit, currencySymbol) : '-'}
                  </td>
                  <td className="py-3 px-3 text-right rtl:text-left font-bold text-eggtext">
                    {formatCurrency(row.runningBalance ?? row.balance ?? 0, currencySymbol)}
                  </td>
                </tr>
              ))}
              {filteredEntries.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-eggtext-muted">
                    {isUrdu ? 'اس فلٹر کے مطابق کوئی ریکارڈ نہیں ملا۔' : 'No ledger entries matching criteria.'}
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
