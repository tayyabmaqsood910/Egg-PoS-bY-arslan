import React, { useState, useMemo } from 'react';
import {
  TrendingDown,
  Plus,
  Search,
  Filter,
  Truck,
  Package,
  Users,
  Coins,
  FileText,
  Wallet,
  ArrowDownRight,
  ArrowUpRight,
  PlusCircle,
  Download,
  Trash2,
  Calendar,
  Layers,
  CheckCircle2,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import { useApp } from '../hooks/useApp';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { formatCurrency, formatDate } from '../utils/formatters';
import { ExpenseModal } from '../components/expenses/ExpenseModal';
import { AddCashModal } from '../components/expenses/AddCashModal';
import { EXPENSE_CATEGORIES } from '../constants/appConstants';
import { reportService } from '../services/reportService';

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

export const ExpensesPage = () => {
  const {
    expenses,
    cashSummary,
    remainingCashBalance,
    cashbookLedger,
    currencySymbol,
    business,
    deleteExpense,
  } = useApp();

  const { isOwner } = useAuth();
  const { t, isUrdu } = useLanguage();

  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [addCashModalOpen, setAddCashModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('expenses'); // 'expenses' | 'cashbook'
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('all'); // 'all', 'today', 'week', 'month'
  const [itemToDelete, setItemToDelete] = useState(null);

  // Helper date filter
  const filterByDate = (dateStr) => {
    if (!dateStr || dateFilter === 'all') return true;
    const now = new Date();
    const target = new Date(dateStr);
    if (isNaN(target)) return true;

    if (dateFilter === 'today') {
      return (
        target.getDate() === now.getDate() &&
        target.getMonth() === now.getMonth() &&
        target.getFullYear() === now.getFullYear()
      );
    }
    if (dateFilter === 'week') {
      const weekAgo = new Date(now.getTime() - 7 * 24 * 3600 * 1000);
      return target >= weekAgo;
    }
    if (dateFilter === 'month') {
      return (
        target.getMonth() === now.getMonth() &&
        target.getFullYear() === now.getFullYear()
      );
    }
    return true;
  };

  // Filtered Expenses
  const filteredExpenses = useMemo(() => {
    return (expenses || []).filter((e) => {
      if (selectedCategory !== 'all' && e.category !== selectedCategory) return false;
      if (!filterByDate(e.date)) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchesCategory = e.category?.toLowerCase().includes(q);
        const matchesNote = e.note?.toLowerCase().includes(q);
        const matchesMode = e.paymentMode?.toLowerCase().includes(q);
        if (!matchesCategory && !matchesNote && !matchesMode) return false;
      }
      return true;
    });
  }, [expenses, selectedCategory, searchQuery, dateFilter]);

  // Filtered Cashbook Entries
  const filteredCashbook = useMemo(() => {
    return (cashbookLedger || []).filter((entry) => {
      if (!filterByDate(entry.date)) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchesPart = entry.particulars?.toLowerCase().includes(q);
        const matchesCat = entry.category?.toLowerCase().includes(q);
        const matchesMode = entry.paymentMode?.toLowerCase().includes(q);
        if (!matchesPart && !matchesCat && !matchesMode) return false;
      }
      return true;
    });
  }, [cashbookLedger, searchQuery, dateFilter]);

  const totalFilteredExpenseAmount = useMemo(() => {
    return filteredExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  }, [filteredExpenses]);

  // Export PDF
  const handleExportPdf = () => {
    const periodLabel =
      dateFilter === 'today'
        ? (isUrdu ? 'آج' : 'Today')
        : dateFilter === 'week'
        ? (isUrdu ? 'پچھلے 7 دن' : 'Last 7 Days')
        : dateFilter === 'month'
        ? (isUrdu ? 'اس مہینے' : 'This Month')
        : (isUrdu ? 'تمام ریکارڈز' : 'All Records');

    reportService.exportExpenseReportPdf({
      expenses: filteredExpenses,
      cashSummary,
      business,
      dateRange: periodLabel,
    });
  };

  const handleConfirmDelete = async () => {
    if (!itemToDelete) return;
    if (!isOwner) {
      alert(isUrdu ? 'صرف مالک / ایڈمن اخراجات کو حذف کر سکتے ہیں۔' : 'Permission denied: Only Owner/Admin can delete operational expenses.');
      setItemToDelete(null);
      return;
    }
    try {
      await deleteExpense(itemToDelete.id);
    } finally {
      setItemToDelete(null);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Modals */}
      {expenseModalOpen && <ExpenseModal onClose={() => setExpenseModalOpen(false)} />}
      {addCashModalOpen && <AddCashModal onClose={() => setAddCashModalOpen(false)} />}

      {/* Delete Confirmation Modal */}
      {itemToDelete && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-2xl border border-border animate-scaleIn">
            <div className="flex items-center space-x-3 rtl:space-x-reverse text-danger">
              <span className="p-2.5 bg-danger-50 rounded-xl">
                <AlertTriangle className="w-6 h-6" />
              </span>
              <h3 className="font-bold text-base text-eggtext">
                {isUrdu ? 'خرچہ خارج کریں؟' : 'Delete Expense?'}
              </h3>
            </div>
            <p className="text-xs text-eggtext-muted leading-relaxed">
              {isUrdu
                ? `کیا آپ واقعی مبلغ ${formatCurrency(itemToDelete.amount, currencySymbol)} کا خرچہ حذف کرنا چاہتے ہیں؟ منہا شدہ رقم فوری طور پر آپ کے بقایا بیلنس میں واپس شامل کر دی جائے گی۔`
                : `Are you sure you want to delete this expense of ${formatCurrency(itemToDelete.amount, currencySymbol)}? The deducted amount will be restored to your remaining balance.`}
            </p>
            <div className="flex items-center justify-end space-x-2.5 rtl:space-x-reverse pt-2">
              <button
                onClick={() => setItemToDelete(null)}
                className="px-4 py-2 text-xs font-semibold text-eggtext-muted hover:text-eggtext rounded-xl"
              >
                {isUrdu ? 'منسوخ' : 'Cancel'}
              </button>
              <button
                onClick={handleConfirmDelete}
                className="px-4 py-2 text-xs font-bold bg-danger text-white hover:bg-danger-600 rounded-xl transition shadow-xs cursor-pointer"
              >
                {isUrdu ? 'ہاں، حذف اور بیلنس بحال کریں' : 'Yes, Delete & Restore'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2.5 rtl:space-x-reverse">
            <h2 className="text-2xl font-bold text-eggtext tracking-tight">
              {isUrdu ? 'کاروباری اخراجات و نقد بیلنس (Expenses & Remaining Balance)' : 'Operational Expenses & Remaining Balance'}
            </h2>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary-100 text-primary-800 uppercase">
              {isUrdu ? 'خودکار کٹوتی' : 'Auto Deduct'}
            </span>
          </div>
          <p className="text-sm text-eggtext-muted mt-0.5">
            {isUrdu
              ? 'خرچہ شامل کرنے پر نقد بیلنس خود بخود منہا ہوگا اور بقایا بیلنس کی مکمل ہسٹری محفوظ رہے گی'
              : 'Add expenses to automatically deduct from cash balance and track complete running balance history'}
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Add Cash / Top-up */}
          <button
            onClick={() => setAddCashModalOpen(true)}
            className="flex items-center space-x-1.5 rtl:space-x-reverse px-3.5 py-2.5 bg-success-700 text-white rounded-xl text-xs font-semibold hover:bg-success-800 transition shadow-sm cursor-pointer"
            title={isUrdu ? 'کاؤنٹر نقد بیلنس میں اضافہ کریں' : 'Add Cash Float / Set Starting Balance'}
          >
            <PlusCircle className="w-4 h-4" />
            <span>{isUrdu ? '+ رقم شامل کریں (Add Cash)' : '+ Add Cash Float'}</span>
          </button>

          {/* Record Expense */}
          <button
            onClick={() => setExpenseModalOpen(true)}
            className="flex items-center space-x-1.5 rtl:space-x-reverse px-4 py-2.5 bg-danger text-white rounded-xl text-xs font-bold hover:bg-danger-600 transition shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{isUrdu ? '+ خرچہ درج و منہا کریں' : 'Record New Expense (-)'}</span>
          </button>

          {/* PDF Export */}
          <button
            onClick={handleExportPdf}
            className="flex items-center space-x-1.5 rtl:space-x-reverse px-3 py-2.5 bg-surface border border-border text-eggtext rounded-xl text-xs font-semibold hover:bg-primary-50/40 transition shadow-xs cursor-pointer"
            title={isUrdu ? 'پی ڈی ایف ڈاؤن لوڈ کریں' : 'Export Statement PDF'}
          >
            <Download className="w-4 h-4 text-primary" />
            <span className="hidden md:inline">{isUrdu ? 'پی ڈی ایف' : 'Export PDF'}</span>
          </button>
        </div>
      </div>

      {/* KPI Ribbon (Remaining Balance, Cash In, Total Deductions, Today's Spend) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. Remaining Balance Hero Card */}
        <div className="egg-card p-5 border-l-4 rtl:border-l-0 rtl:border-r-4 border-l-emerald-600 rtl:border-r-emerald-600 bg-gradient-to-br from-white via-surface to-emerald-50/30 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase font-bold tracking-wider text-emerald-800 flex items-center gap-1.5">
              <Wallet className="w-4 h-4 text-emerald-600" />
              {isUrdu ? 'موجودہ بقایا بیلنس' : 'Remaining Balance'}
            </span>
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                (remainingCashBalance ?? 0) >= 0
                  ? 'bg-emerald-100 text-emerald-900'
                  : 'bg-danger-100 text-danger-900'
              }`}
            >
              {(remainingCashBalance ?? 0) >= 0 ? (isUrdu ? 'محفوظ بیلنس' : 'Healthy') : (isUrdu ? 'منفی بیلنس' : 'Negative')}
            </span>
          </div>
          <div className="mt-2.5">
            <h3
              className={`text-3xl font-extrabold tracking-tight ${
                (remainingCashBalance ?? 0) >= 0 ? 'text-emerald-700' : 'text-danger'
              }`}
            >
              {formatCurrency(remainingCashBalance ?? 0, currencySymbol)}
            </h3>
            <p className="text-xs text-eggtext-muted mt-1 truncate">
              {isUrdu
                ? 'تمام اخراجات منہا کرنے کے بعد نقد رقم'
                : 'Available cash in hand after all deductions'}
            </p>
          </div>
        </div>

        {/* 2. Total Cash Inflow */}
        <div className="egg-card p-5 border-l-4 rtl:border-l-0 rtl:border-r-4 border-l-primary rtl:border-r-primary">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase font-bold tracking-wider text-eggtext-muted flex items-center gap-1">
              <ArrowUpRight className="w-4 h-4 text-primary" />
              {isUrdu ? 'کل جمع شدہ رقم (آمد)' : 'Total Inflow / Cash In'}
            </span>
            <button
              onClick={() => setAddCashModalOpen(true)}
              className="text-[10px] text-primary hover:underline font-bold"
            >
              {isUrdu ? '+ شامل کریں' : '+ Add'}
            </button>
          </div>
          <div className="mt-2.5">
            <h3 className="text-2xl font-bold text-eggtext">
              {formatCurrency(cashSummary?.totalInflow ?? 0, currencySymbol)}
            </h3>
            <p className="text-xs text-eggtext-muted mt-1 truncate">
              {isUrdu
                ? 'ابتدائی بیلنس + کاؤنٹر کیش + وصولیاں'
                : 'Opening till + float + cash collections'}
            </p>
          </div>
        </div>

        {/* 3. Total Expenses Deducted */}
        <div className="egg-card p-5 border-l-4 rtl:border-l-0 rtl:border-r-4 border-l-danger rtl:border-r-danger">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase font-bold tracking-wider text-eggtext-muted flex items-center gap-1">
              <ArrowDownRight className="w-4 h-4 text-danger" />
              {isUrdu ? 'کل منہا شدہ اخراجات' : 'Total Expenses Deducted'}
            </span>
            <span className="text-[10px] font-bold text-danger bg-danger-50 px-2 py-0.5 rounded-full">
              {expenses.length} {isUrdu ? 'اندراج' : 'records'}
            </span>
          </div>
          <div className="mt-2.5">
            <h3 className="text-2xl font-bold text-danger">
              - {formatCurrency(cashSummary?.totalExpenses ?? totalFilteredExpenseAmount, currencySymbol)}
            </h3>
            <p className="text-xs text-eggtext-muted mt-1 truncate">
              {isUrdu ? 'بیلنس اور خالص منافع سے منہا' : 'Deducted from balance & net P&L'}
            </p>
          </div>
        </div>

        {/* 4. Today's Expenses */}
        <div className="egg-card p-5 border-l-4 rtl:border-l-0 rtl:border-r-4 border-l-amber-500 rtl:border-r-amber-500">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase font-bold tracking-wider text-eggtext-muted flex items-center gap-1">
              <Clock className="w-4 h-4 text-amber-600" />
              {isUrdu ? 'آج کا خرچہ (Today)' : "Today's Expense"}
            </span>
            <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
              {isUrdu ? 'آج' : 'Today'}
            </span>
          </div>
          <div className="mt-2.5">
            <h3 className="text-2xl font-bold text-amber-800">
              {formatCurrency(cashSummary?.todayExpenses ?? 0, currencySymbol)}
            </h3>
            <p className="text-xs text-eggtext-muted mt-1 truncate">
              {isUrdu
                ? `آج کی نقد آمد: ${formatCurrency(cashSummary?.todayCashIn ?? 0, currencySymbol)}`
                : `Today Cash In: ${formatCurrency(cashSummary?.todayCashIn ?? 0, currencySymbol)}`}
            </p>
          </div>
        </div>
      </div>

      {/* View Switcher Tabs & Filters */}
      <div className="egg-card p-5 space-y-4">
        {/* Tabs Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-3">
          <div className="flex items-center space-x-2 rtl:space-x-reverse">
            <button
              onClick={() => setActiveTab('expenses')}
              className={`px-4 py-2 text-xs font-bold rounded-xl transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'expenses'
                  ? 'bg-primary text-white shadow-xs'
                  : 'bg-background hover:bg-surface text-eggtext border border-border'
              }`}
            >
              <TrendingDown className="w-3.5 h-3.5" />
              <span>{isUrdu ? 'اخراجات کی تفصیل اور بقایا (Expenses & Balance)' : 'Expenses Deductions History'}</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${activeTab === 'expenses' ? 'bg-white/20' : 'bg-primary-100 text-primary-800'}`}>
                {filteredExpenses.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('cashbook')}
              className={`px-4 py-2 text-xs font-bold rounded-xl transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'cashbook'
                  ? 'bg-primary text-white shadow-xs'
                  : 'bg-background hover:bg-surface text-eggtext border border-border'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{isUrdu ? 'مکمل کیش بک روزنامچہ (Full Cash Ledger)' : 'Full Cashbook & Balance Ledger'}</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${activeTab === 'cashbook' ? 'bg-white/20' : 'bg-primary-100 text-primary-800'}`}>
                {filteredCashbook.length}
              </span>
            </button>
          </div>

          {/* Quick Date Presets */}
          <div className="flex items-center space-x-1 rtl:space-x-reverse self-start sm:self-auto">
            {[
              { id: 'all', labelEn: 'All', labelUr: 'سب' },
              { id: 'today', labelEn: 'Today', labelUr: 'آج' },
              { id: 'week', labelEn: 'Last 7 Days', labelUr: '7 دن' },
              { id: 'month', labelEn: 'This Month', labelUr: 'یہ مہینہ' },
            ].map((preset) => (
              <button
                key={preset.id}
                onClick={() => setDateFilter(preset.id)}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg transition ${
                  dateFilter === preset.id
                    ? 'bg-primary-100 text-primary-900 border border-primary-300'
                    : 'text-eggtext-muted hover:text-eggtext hover:bg-surface'
                }`}
              >
                {isUrdu ? preset.labelUr : preset.labelEn}
              </button>
            ))}
          </div>
        </div>

        {/* Filter Controls Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          {/* Search */}
          <div className="relative w-full sm:w-80">
            <Search className={`w-4 h-4 absolute top-1/2 -translate-y-1/2 text-eggtext-muted ${isUrdu ? 'right-3' : 'left-3'}`} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isUrdu ? 'خرچہ، تفصیل، یا ادائیگی کا ذریعہ تلاش کریں...' : 'Search expense note, mode, category...'}
              className={`w-full py-2 text-xs bg-background border border-border rounded-xl focus:outline-none focus:border-primary text-eggtext ${isUrdu ? 'pr-9 pl-4' : 'pl-9 pr-4'}`}
            />
          </div>

          {/* Category Dropdown (if on expenses tab) */}
          {activeTab === 'expenses' && (
            <div className="w-full sm:w-auto">
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full sm:w-auto px-3 py-2 text-xs font-semibold bg-background border border-border rounded-xl text-eggtext focus:outline-none focus:border-primary"
              >
                <option value="all">{isUrdu ? 'تمام زمرہ جات (All Categories)' : 'All Categories'}</option>
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {isUrdu ? EXPENSE_CATEGORIES_UR[c] || c : c}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* TAB 1: Expenses Deductions History with Remaining Balance Column */}
        {activeTab === 'expenses' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left rtl:text-right text-xs">
              <thead>
                <tr className="border-b border-border bg-background text-[11px] text-eggtext-muted uppercase font-semibold">
                  <th className="py-2.5 px-3">{isUrdu ? 'تاریخ و وقت' : 'Date'}</th>
                  <th className="py-2.5 px-3">{isUrdu ? 'نوعیت / زمرہ' : 'Category'}</th>
                  <th className="py-2.5 px-3">{isUrdu ? 'تفصیل و نوٹ' : 'Particulars / Note'}</th>
                  <th className="py-2.5 px-3">{isUrdu ? 'ادائیگی ذریعہ' : 'Payment Mode'}</th>
                  <th className="py-2.5 px-3 text-right rtl:text-left text-danger font-bold">
                    {isUrdu ? 'منہا شدہ رقم (-)' : 'Expense Deducted (-)'}
                  </th>
                  <th className="py-2.5 px-3 text-right rtl:text-left text-emerald-800 font-extrabold bg-emerald-50/40">
                    {isUrdu ? 'بقایا بیلنس (Remaining)' : 'Remaining Balance'}
                  </th>
                  <th className="py-2.5 px-3 text-center">{isUrdu ? 'عمل' : 'Action'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredExpenses.map((exp) => (
                  <tr key={exp.id} className="hover:bg-primary-50/20 transition group">
                    <td className="py-3 px-3 text-eggtext-muted whitespace-nowrap font-medium">
                      {formatDate(exp.date)}
                    </td>
                    <td className="py-3 px-3">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 whitespace-nowrap">
                        {isUrdu ? EXPENSE_CATEGORIES_UR[exp.category] || exp.category : exp.category}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-semibold text-eggtext max-w-xs">
                      {exp.note || '-'}
                    </td>
                    <td className="py-3 px-3 text-eggtext-muted whitespace-nowrap">
                      {exp.paymentMode || (isUrdu ? 'نقد' : 'Cash')}
                    </td>
                    <td className="py-3 px-3 text-right rtl:text-left font-bold text-danger text-sm whitespace-nowrap">
                      - {formatCurrency(exp.amount, currencySymbol)}
                    </td>
                    <td className="py-3 px-3 text-right rtl:text-left font-extrabold text-emerald-700 text-sm bg-emerald-50/30 whitespace-nowrap">
                      {formatCurrency(exp.remainingBalance ?? 0, currencySymbol)}
                    </td>
                    <td className="py-3 px-3 text-center">
                      {isOwner ? (
                        <button
                          onClick={() => setItemToDelete(exp)}
                          className="p-1 text-eggtext-muted hover:text-danger rounded-lg transition opacity-60 group-hover:opacity-100 cursor-pointer"
                          title={isUrdu ? 'خرچہ حذف کریں اور بیلنس بحال کریں' : 'Delete expense & restore balance'}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      ) : (
                        <span className="text-[10px] text-eggtext-muted">-</span>
                      )}
                    </td>
                  </tr>
                ))}
                {filteredExpenses.length === 0 && (
                  <tr>
                    <td colSpan={7} className="text-center py-12 text-eggtext-muted">
                      {isUrdu ? 'کوئی خرچہ درج نہیں ہے۔' : 'No expenses recorded matching criteria.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 2: Full Cashbook & Balance History (Money In vs Money Out) */}
        {activeTab === 'cashbook' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left rtl:text-right text-xs">
              <thead>
                <tr className="border-b border-border bg-background text-[11px] text-eggtext-muted uppercase font-semibold">
                  <th className="py-2.5 px-3">{isUrdu ? 'تاریخ' : 'Date'}</th>
                  <th className="py-2.5 px-3">{isUrdu ? 'نوعیت' : 'Type'}</th>
                  <th className="py-2.5 px-3">{isUrdu ? 'تفصیل لین دین' : 'Particulars'}</th>
                  <th className="py-2.5 px-3">{isUrdu ? 'ذریعہ' : 'Mode'}</th>
                  <th className="py-2.5 px-3 text-right rtl:text-left text-success-700 font-bold">
                    {isUrdu ? 'جمع رقم (+)' : 'Cash In (+)'}
                  </th>
                  <th className="py-2.5 px-3 text-right rtl:text-left text-danger font-bold">
                    {isUrdu ? 'منہا رقم (-)' : 'Expense Out (-)'}
                  </th>
                  <th className="py-2.5 px-3 text-right rtl:text-left text-eggtext font-extrabold bg-slate-100/60">
                    {isUrdu ? 'بقایا بیلنس' : 'Running Balance'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredCashbook.map((row) => (
                  <tr key={row.id} className="hover:bg-primary-50/20 transition">
                    <td className="py-3 px-3 text-eggtext-muted whitespace-nowrap font-medium">
                      {formatDate(row.date)}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase whitespace-nowrap ${
                          row.type === 'in'
                            ? 'bg-success-100 text-success-800'
                            : 'bg-danger-100 text-danger-800'
                        }`}
                      >
                        {row.type === 'in'
                          ? (isUrdu ? 'آمد / جمع' : 'Cash In')
                          : (isUrdu ? 'خرچہ منہا' : 'Expense')}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-semibold text-eggtext max-w-sm">
                      {row.particulars}
                    </td>
                    <td className="py-3 px-3 text-eggtext-muted whitespace-nowrap">
                      {row.paymentMode || 'Cash'}
                    </td>
                    <td className="py-3 px-3 text-right rtl:text-left font-bold text-success-700 text-sm whitespace-nowrap">
                      {row.inAmount > 0 ? `+ ${formatCurrency(row.inAmount, currencySymbol)}` : '-'}
                    </td>
                    <td className="py-3 px-3 text-right rtl:text-left font-bold text-danger text-sm whitespace-nowrap">
                      {row.outAmount > 0 ? `- ${formatCurrency(row.outAmount, currencySymbol)}` : '-'}
                    </td>
                    <td className="py-3 px-3 text-right rtl:text-left font-extrabold text-eggtext text-sm bg-slate-100/40 whitespace-nowrap">
                      {formatCurrency(row.runningBalance ?? 0, currencySymbol)}
                    </td>
                  </tr>
                ))}
                {filteredCashbook.length === 0 && (
                  <tr>
                    <td colSpan={7} className="text-center py-12 text-eggtext-muted">
                      {isUrdu ? 'کیش بک میں کوئی ریکارڈ موجود نہیں ہے۔' : 'No cash transactions found.'}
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
