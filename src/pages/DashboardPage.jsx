import React, { useState, useMemo } from 'react';
import {
  TrendingUp,
  CreditCard,
  AlertTriangle,
  Receipt,
  UserPlus,
  PackagePlus,
  Printer,
  Package,
  Layers,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  AlertCircle,
  ExternalLink,
  Tag,
  Edit3,
  Wallet,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useApp } from '../hooks/useApp';
import { useLanguage } from '../hooks/useLanguage';
import { useAuth } from '../hooks/useAuth';
import { formatCurrency, eggBreakdown } from '../utils/formatters';
import { RateBoardModal } from '../components/rates/RateBoardModal';
import { RoleGuard } from '../components/common/RoleGuard';
import { USER_ROLES } from '../constants/roles';

export const DashboardPage = ({ setActivePage }) => {
  const {
    business,
    customers,
    bills,
    payments,
    stock,
    eggsPerTray,
    traysPerCrate,
    eggsPerCrate,
    currencySymbol,
    totalReceivables,
    setActiveReceiptBill,
    wholesalePerEgg,
    wholesalePerTray,
    wholesalePerCrate,
    retailPerEgg,
    retailPerTray,
    retailPerCrate,
    farmPurchasePerEgg,
    retailMarkup,
    retailMarkupPercent,
    remainingCashBalance,
  } = useApp();

  const { t, isUrdu, formatBreakdown } = useLanguage();
  const { isOwner } = useAuth();

  const [rateModalOpen, setRateModalOpen] = useState(false);

  // Compute Today's metrics
  const todayMetrics = useMemo(() => {
    const todayStr = new Date().toISOString().slice(0, 10);

    const todayBills = bills.filter((b) => b.createdAt?.startsWith(todayStr));
    const todaySales = todayBills.reduce((sum, b) => sum + (Number(b.grandTotal) || 0), 0);
    const todayDuesAdded = todayBills.reduce((sum, b) => sum + (Number(b.balanceDue) || 0), 0);

    const todayPayments = payments.filter((p) => p.date?.startsWith(todayStr));
    const todayCollection =
      todayPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0) +
      todayBills.reduce((sum, b) => sum + (Number(b.paidAmount) || 0), 0);

    return { todaySales, todayCollection, todayDuesAdded };
  }, [bills, payments]);

  // Compute Last 7 Days Sales Data for Recharts
  const chartData = useMemo(() => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateKey = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString(isUrdu ? 'ur-PK' : 'en-GB', { weekday: 'short', day: 'numeric' });

      const dayBills = bills.filter((b) => b.createdAt?.startsWith(dateKey));
      const sales = dayBills.reduce((sum, b) => sum + (Number(b.grandTotal) || 0), 0);
      days.push({ day: label, sales });
    }
    return days;
  }, [bills, isUrdu]);

  // Stock counts in crates and trays
  const stockSummary = useMemo(() => {
    const epc = eggsPerTray * traysPerCrate;
    const total = stock?.totalEggs || 0;
    const crates = Math.floor(total / epc);
    const rem = total % epc;
    const trays = Math.floor(rem / eggsPerTray);
    const loosePcs = rem % eggsPerTray;
    const isLowStock = crates < 25; // Wholesale alert threshold

    return { crates, trays, loosePcs, total, isLowStock };
  }, [stock, eggsPerTray, traysPerCrate]);

  // Overdue customers
  const overdueCustomers = useMemo(() => {
    return customers.filter(
      (c) =>
        c.currentDue > 0 &&
        (c.creditLimit ? c.currentDue >= c.creditLimit * 0.8 : c.currentDue > 20000)
    );
  }, [customers]);

  const handlePrintLastReceipt = () => {
    if (bills.length > 0) {
      setActiveReceiptBill(bills[0]);
    } else {
      alert(isUrdu ? 'ابھی تک کوئی بل نہیں بنا۔' : 'No bills created yet.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-eggtext tracking-tight">
            {isUrdu ? 'ہول سیل انڈہ منڈی ڈیش بورڈ' : 'Wholesale Mandi Dashboard'}
          </h2>
          <p className="text-sm text-eggtext-muted">
            {business?.name} &bull; {isUrdu ? 'آج کی خرید و فروخت، نقد وصولی اور گودام اسٹاک' : "Today's trading, cash flows & warehouse stock"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* Quick Rate Pill: Wholesale Sale Price */}
          <button
            onClick={() => setRateModalOpen(true)}
            title={isUrdu ? 'ریٹ تبدیل کرنے کے لیے کلک کریں' : 'Click to update Wholesale & Retail Egg Rates'}
            className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-semibold bg-primary-50 text-primary-900 border border-primary-200 hover:bg-primary-100 transition shadow-xs group cursor-pointer"
          >
            <span className="w-2 h-2 mr-1.5 ml-1.5 rounded-full bg-primary-500"></span>
            <span>
              {isUrdu ? 'تھوک ریٹ:' : 'Sale Rate:'}{' '}
              <strong className="text-primary-800">{formatCurrency(wholesalePerEgg, currencySymbol)}</strong>
              /{isUrdu ? 'دانہ' : 'egg'} ({formatCurrency(wholesalePerCrate, currencySymbol)}/{isUrdu ? 'پیٹی' : 'crate'})
            </span>
          </button>

          {/* Quick Rate Pill: Retail Price */}
          <button
            onClick={() => setRateModalOpen(true)}
            title={isUrdu ? 'ریٹ تبدیل کرنے کے لیے کلک کریں' : 'Click to update Wholesale & Retail Egg Rates'}
            className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-semibold bg-secondary-50 text-secondary-900 border border-secondary-200 hover:bg-secondary-100 transition shadow-xs group cursor-pointer"
          >
            <span className="w-2 h-2 mr-1.5 ml-1.5 rounded-full bg-secondary-500"></span>
            <span>
              {isUrdu ? 'پرچون ریٹ:' : 'Retail Rate:'}{' '}
              <strong className="text-secondary-800">{formatCurrency(retailPerEgg, currencySymbol)}</strong>
              /{isUrdu ? 'دانہ' : 'egg'} ({formatCurrency(retailPerCrate, currencySymbol)}/{isUrdu ? 'پیٹی' : 'crate'})
            </span>
          </button>

          <RoleGuard allow={[USER_ROLES.OWNER]}>
            <button
              onClick={() => setActivePage('expenses')}
              title={isUrdu ? 'کاروباری اخراجات اور بقایا نقد' : 'View Expenses & Remaining Cash Balance'}
              className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-900 border border-emerald-300 hover:bg-emerald-100 transition shadow-xs cursor-pointer group"
            >
              <Wallet className="w-3.5 h-3.5 text-emerald-600 mr-1.5 ml-1.5" />
              <span>
                {isUrdu ? 'بقایا بیلنس:' : 'Remaining:'}{' '}
                <strong className="text-emerald-700 font-extrabold">{formatCurrency(remainingCashBalance ?? 0, currencySymbol)}</strong>
              </span>
            </button>
          </RoleGuard>

          <span className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-medium bg-secondary-100 text-secondary-800">
            <span className="w-2 h-2 mr-1.5 ml-1.5 rounded-full bg-secondary-500 animate-pulse"></span>
            {isUrdu ? 'لائیو کاؤنٹر' : 'Live Counter'}
          </span>
        </div>
      </div>

      {/* Alert Banners: Low-Stock & Overdue Dues */}
      <div className="space-y-3">
        {stockSummary.isLowStock && (
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-start justify-between shadow-soft">
            <div className="flex items-center space-x-3 rtl:space-x-reverse">
              <div className="p-2 bg-amber-100 text-amber-800 rounded-xl shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-semibold text-amber-900 text-sm">
                  {isUrdu ? `کم اسٹاک انتباہ: صرف ${stockSummary.crates} پیٹیاں باقی ہیں` : `Low Stock Warning: ${stockSummary.crates} Crates Remaining`}
                </h4>
                <p className="text-xs text-amber-700 mt-0.5">
                  {isUrdu
                    ? 'گودام میں اسٹاک کم از کم حد (25 پیٹی) سے کم ہو چکا ہے۔ فارم سے مال کی فوری آمد درج کریں۔'
                    : 'Current stock has dipped below minimum Mandi buffer (25 crates). Re-order from farms.'}
                </p>
              </div>
            </div>
            <button
              onClick={() => setActivePage('suppliers')}
              className="text-xs font-semibold px-3 py-1.5 bg-amber-700 text-white rounded-xl hover:bg-amber-800 transition shrink-0"
            >
              {isUrdu ? 'مال آرڈر کریں' : 'Order Stock'}
            </button>
          </div>
        )}

        {overdueCustomers.length > 0 && (
          <div className="p-4 bg-danger-50 border border-danger-100 rounded-2xl flex items-start justify-between shadow-soft">
            <div className="flex items-center space-x-3 rtl:space-x-reverse">
              <div className="p-2 bg-danger-100 text-danger-700 rounded-xl shrink-0">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-semibold text-danger-700 text-sm">
                  {isUrdu
                    ? `${overdueCustomers.length} گاہکوں کے بقایا جات ادھار کی حد سے بڑھ چکے ہیں`
                    : `${overdueCustomers.length} Customer(s) Exceeding Credit Limits`}
                </h4>
                <p className="text-xs text-danger-600 mt-0.5">
                  {overdueCustomers.map((c) => c.name).slice(0, 3).join(', ')}
                  {overdueCustomers.length > 3
                    ? (isUrdu ? ` اور ${overdueCustomers.length - 3} دیگر` : ` and ${overdueCustomers.length - 3} others`)
                    : ''} {isUrdu ? 'سے رقم وصول طلب ہے۔' : 'have payments due.'}
                </p>
              </div>
            </div>
            <button
              onClick={() => setActivePage('payments')}
              className="text-xs font-semibold px-3 py-1.5 bg-danger text-white rounded-xl hover:bg-danger-600 transition shrink-0"
            >
              {isUrdu ? 'تقاضا بھیجیں' : 'Send Reminders'}
            </button>
          </div>
        )}
      </div>

      {/* Rate Board Modal */}
      {rateModalOpen && (
        <RateBoardModal onClose={() => setRateModalOpen(false)} />
      )}

      {/* Daily Mandi Egg Rate Board (Sale vs Retail Price) */}
      <div className="egg-card p-5 bg-gradient-to-r from-surface via-primary-50/20 to-secondary-50/20 border-primary-200">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-3 mb-4">
          <div className="flex items-center space-x-2.5 rtl:space-x-reverse">
            <span className="p-1.5 bg-primary text-white rounded-xl shadow-xs">
              <Tag className="w-5 h-5" />
            </span>
            <div>
              <div className="flex items-center space-x-2 rtl:space-x-reverse">
                <h3 className="font-bold text-base text-eggtext tracking-tight">
                  {t('rateBoardTitle', 'Daily Mandi Egg Rate Board')}
                </h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full uppercase bg-primary-100 text-primary-800">
                  {isUrdu ? 'آج کے ریٹ' : 'Market Rates'}
                </span>
              </div>
              <p className="text-xs text-eggtext-muted">
                {isUrdu ? 'ہول سیل (تھوک) و پرچون (ریٹیل) ریٹ فی دانہ، ٹرے اور پیٹی' : 'Official Wholesale (Sale) vs Retail price benchmark across units'}
              </p>
            </div>
          </div>

          <RoleGuard allow={[USER_ROLES.OWNER]}>
            <button
              onClick={() => setRateModalOpen(true)}
              className="flex items-center space-x-1.5 rtl:space-x-reverse px-3.5 py-1.5 bg-primary text-white rounded-xl text-xs font-semibold hover:bg-primary-600 transition shadow-xs self-start sm:self-auto"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>{t('updateRates', "Update Today's Rates")}</span>
            </button>
          </RoleGuard>
        </div>

        {/* Rate Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* 1. Wholesale (Sale) Price Card */}
          <div className="p-4 rounded-xl bg-white border border-primary-200 shadow-xs relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-primary-900">
                {isUrdu ? 'تھوک (ہول سیل) ریٹ' : 'Wholesale (Sale) Price'}
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-primary-100 text-primary-800 uppercase">
                {isUrdu ? 'بڑی خریداری' : 'B2B Bulk'}
              </span>
            </div>
            <div className="mt-2 flex items-baseline space-x-1 rtl:space-x-reverse">
              <span className="text-3xl font-extrabold text-primary-800">
                {formatCurrency(wholesalePerCrate, currencySymbol)}
              </span>
              <span className="text-xs font-semibold text-eggtext-muted">/ {isUrdu ? 'پیٹی' : 'crate'}</span>
            </div>
            <div className="mt-3 pt-2.5 border-t border-border flex items-center justify-between text-xs text-eggtext">
              <div>
                <span className="text-eggtext-muted block text-[10px]">{isUrdu ? 'فی دانہ:' : 'Per egg:'}</span>
                <span className="font-bold text-eggtext">{formatCurrency(wholesalePerEgg, currencySymbol)}</span>
              </div>
              <div className="text-right rtl:text-left">
                <span className="text-eggtext-muted block text-[10px]">{isUrdu ? `فی ٹرے (${eggsPerTray} انڈے):` : `Tray (${eggsPerTray} pcs):`}</span>
                <span className="font-bold text-eggtext">{formatCurrency(wholesalePerTray, currencySymbol)}</span>
              </div>
            </div>
          </div>

          {/* 2. Retail Price Card */}
          <div className="p-4 rounded-xl bg-white border border-secondary-200 shadow-xs relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-secondary-900">
                {isUrdu ? 'پرچون (ریٹیل) ریٹ' : 'Retail Counter Price'}
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-secondary-100 text-secondary-800 uppercase">
                {isUrdu ? 'دکان و بیکری' : 'Shop / Consumer'}
              </span>
            </div>
            <div className="mt-2 flex items-baseline space-x-1 rtl:space-x-reverse">
              <span className="text-3xl font-extrabold text-secondary-800">
                {formatCurrency(retailPerCrate, currencySymbol)}
              </span>
              <span className="text-xs font-semibold text-eggtext-muted">/ {isUrdu ? 'پیٹی' : 'crate'}</span>
            </div>
            <div className="mt-3 pt-2.5 border-t border-border flex items-center justify-between text-xs text-eggtext">
              <div>
                <span className="text-eggtext-muted block text-[10px]">{isUrdu ? 'فی دانہ:' : 'Per egg:'}</span>
                <span className="font-bold text-eggtext">{formatCurrency(retailPerEgg, currencySymbol)}</span>
              </div>
              <div className="text-right rtl:text-left">
                <span className="text-eggtext-muted block text-[10px]">{isUrdu ? `فی ٹرے (${eggsPerTray} انڈے):` : `Tray (${eggsPerTray} pcs):`}</span>
                <span className="font-bold text-eggtext">{formatCurrency(retailPerTray, currencySymbol)}</span>
              </div>
            </div>
          </div>

          {/* 3. Margins & Purchase Cost */}
          {isOwner && (
          <div className="p-4 rounded-xl bg-white border border-border shadow-xs flex flex-col justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-eggtext-muted">
                {isUrdu ? 'منافع اور لاگت کا موازنہ' : 'Margins & Producer Cost'}
              </span>
              <div className="mt-2 space-y-1.5 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-eggtext-muted">{isUrdu ? 'پرچون منافع مارجن:' : 'Retail Markup Spread:'}</span>
                  <span className="font-extrabold text-success-600">
                    +{formatCurrency(retailMarkup, currencySymbol)} ({retailMarkupPercent}%)
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-eggtext-muted">{isUrdu ? 'فارم سے خریداری لاگت:' : 'Farm Purchase Cost:'}</span>
                  <span className="font-bold text-secondary-800">
                    {formatCurrency(farmPurchasePerEgg, currencySymbol)} / {isUrdu ? 'دانہ' : 'egg'}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-eggtext-muted">{isUrdu ? 'تھوک کمیشن / منافع:' : 'Wholesale Spread:'}</span>
                  <span className="font-bold text-primary-700">
                    +{formatCurrency(wholesalePerEgg - farmPurchasePerEgg, currencySymbol)} / {isUrdu ? 'دانہ' : 'egg'}
                  </span>
                </div>
              </div>
            </div>
            <div className="mt-2 pt-2 border-t border-dashed border-border text-[10px] text-eggtext-muted flex items-center justify-between">
              <span>{isUrdu ? `${eggsPerTray} دانہ ٹرے، ${traysPerCrate} ٹرے پیٹی` : `Standard ${eggsPerTray}/tray, ${traysPerCrate}/crate`}</span>
              <span className="text-primary font-semibold">{isUrdu ? 'پی او ایس میں لاگو' : 'Active in POS'}</span>
            </div>
          </div>
          )}
        </div>
      </div>

      {/* Main KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {/* Today's Sales */}
        <div className="egg-card p-5 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-eggtext-muted">
              {t('todaySales', "Today's Sales")}
            </span>
            <div className="w-9 h-9 rounded-xl bg-primary-100 text-primary-700 flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-bold text-eggtext">
              {formatCurrency(todayMetrics.todaySales, currencySymbol)}
            </h3>
            <p className="text-xs text-eggtext-muted mt-1 flex items-center gap-1">
              <span className="text-success-600 font-medium inline-flex items-center">
                <ArrowUpRight className="w-3.5 h-3.5 mx-0.5" /> {isUrdu ? 'منڈی ریٹ' : 'Mandi Rate'}
              </span>
              <span>{isUrdu ? 'آج کل فروخت' : 'dispatched today'}</span>
            </p>
          </div>
        </div>

        {/* Today's Cash Collection */}
        <div className="egg-card p-5 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-eggtext-muted">
              {t('todayCollection', "Today's Collection")}
            </span>
            <div className="w-9 h-9 rounded-xl bg-secondary-100 text-secondary-800 flex items-center justify-center">
              <CreditCard className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-bold text-secondary-700">
              {formatCurrency(todayMetrics.todayCollection, currencySymbol)}
            </h3>
            <p className="text-xs text-eggtext-muted mt-1">
              {isUrdu ? 'نقد وصولی + آن لائن رقم' : 'Cash received + online UPI'}
            </p>
          </div>
        </div>

        {/* Remaining Cash Balance */}
        {isOwner && (
        <div
          onClick={() => setActivePage('expenses')}
          className="egg-card p-5 relative overflow-hidden border-emerald-200/80 bg-gradient-to-br from-white via-surface to-emerald-50/20 cursor-pointer hover:shadow-md transition"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
              {isUrdu ? 'موجودہ بقایا نقد' : 'Remaining Balance'}
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
              <Wallet className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3
              className={`text-2xl font-extrabold ${(remainingCashBalance ?? 0) >= 0 ? 'text-emerald-700' : 'text-danger'
                }`}
            >
              {formatCurrency(remainingCashBalance ?? 0, currencySymbol)}
            </h3>
            <p className="text-xs text-eggtext-muted mt-1 truncate">
              {isUrdu ? 'اخراجات منہا کے بعد دستیاب' : 'Net till float after expenses'}
            </p>
          </div>
        </div>
        )}

        {/* Total Outstanding Receivables */}
        <div className="egg-card p-5 relative overflow-hidden border-danger-100">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-eggtext-muted">
              {t('marketReceivables', 'Total Outstanding Due')}
            </span>
            <div className="w-9 h-9 rounded-xl bg-danger-50 text-danger flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-bold text-danger">
              {formatCurrency(totalReceivables, currencySymbol)}
            </h3>
            <p className="text-xs text-eggtext-muted mt-1">
              {isUrdu ? 'مارکیٹ کا کل واجب الادا ادھار' : 'Combined customer khata dues'}
            </p>
          </div>
        </div>

        {/* Stock Summary */}
        <div className="egg-card p-5 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-eggtext-muted">
              {t('inStockEggs', 'Stock In Hand')}
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
              <Package className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline space-x-2 rtl:space-x-reverse">
              <h3 className="text-2xl font-bold text-eggtext">{stockSummary.crates}</h3>
              <span className="text-sm font-semibold text-eggtext-muted">{isUrdu ? 'پیٹی' : 'Crates'}</span>
              <span className="text-xs text-primary font-medium">
                ({stockSummary.trays} {isUrdu ? 'ٹرے' : 'Trays'})
              </span>
            </div>
            <p className="text-xs text-eggtext-muted mt-1 truncate">
              {stockSummary.total.toLocaleString()} {isUrdu ? 'کل انڈے گودام میں دستیاب' : 'total pieces in godown'}
            </p>
          </div>
        </div>
      </div>

      {/* Quick Action Buttons */}
      <div className="egg-card p-5">
        <h3 className="text-sm font-bold uppercase tracking-wider text-eggtext-muted mb-4">
          {t('quickActions', 'Quick Actions')}
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <button
            onClick={() => setActivePage('billing')}
            className="flex flex-col items-center justify-center p-4 rounded-xl bg-primary text-white hover:bg-primary-600 transition shadow-sm font-medium text-sm group"
          >
            <Receipt className="w-6 h-6 mb-2 group-hover:scale-110 transition-transform" />
            <span>{isUrdu ? 'نیا بل (F2)' : 'New Bill (F2)'}</span>
          </button>

          <button
            onClick={() => setRateModalOpen(true)}
            className="flex flex-col items-center justify-center p-4 rounded-xl bg-surface border border-primary-300 text-eggtext hover:border-primary hover:bg-primary-50/40 transition shadow-sm font-medium text-sm group"
          >
            <Tag className="w-6 h-6 mb-2 text-primary group-hover:scale-110 transition-transform" />
            <span>{isUrdu ? 'آج کے ریٹ' : "Today's Rates"}</span>
            <span className="text-[10px] text-primary-800 font-bold mt-0.5">
              {formatCurrency(wholesalePerEgg, currencySymbol)} / {formatCurrency(retailPerEgg, currencySymbol)}
            </span>
          </button>

          <button
            onClick={() => setActivePage('customers')}
            className="flex flex-col items-center justify-center p-4 rounded-xl bg-surface border border-border text-eggtext hover:border-primary hover:text-primary transition shadow-sm font-medium text-sm group"
          >
            <UserPlus className="w-6 h-6 mb-2 text-primary group-hover:scale-110 transition-transform" />
            <span>{isUrdu ? 'نیا گاہک درج کریں' : 'Add Customer'}</span>
          </button>

          <button
            onClick={() => setActivePage('suppliers')}
            className="flex flex-col items-center justify-center p-4 rounded-xl bg-surface border border-border text-eggtext hover:border-secondary hover:text-secondary transition shadow-sm font-medium text-sm group"
          >
            <PackagePlus className="w-6 h-6 mb-2 text-secondary group-hover:scale-110 transition-transform" />
            <span>{isUrdu ? 'فارم سے مال کی آمد' : 'Stock Purchase'}</span>
          </button>

          <button
            onClick={handlePrintLastReceipt}
            className="flex flex-col items-center justify-center p-4 rounded-xl bg-surface border border-border text-eggtext hover:border-eggtext-muted transition shadow-sm font-medium text-sm group"
          >
            <Printer className="w-6 h-6 mb-2 text-eggtext group-hover:scale-110 transition-transform" />
            <span>{isUrdu ? 'آخری رسید پرنٹ' : 'Print Last Receipt'}</span>
          </button>
        </div>
      </div>

      {/* 7-Day Sales Trend Chart & Recent Invoices */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sales Chart */}
        <div className="lg:col-span-2 egg-card p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-base text-eggtext">{t('last7DaysSales', '7-Day Sales Trend')}</h3>
              <p className="text-xs text-eggtext-muted">{isUrdu ? `فروخت کی رقم (${currencySymbol})` : `Wholesale revenue in ${currencySymbol}`}</p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-primary-100 text-primary-800">
              {isUrdu ? 'سیلز چارٹ' : 'Recharts Analytics'}
            </span>
          </div>
          <div className="h-64 w-full mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E8DFD3" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#6E645D' }} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#6E645D' }}
                  tickFormatter={(val) => `${val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}`}
                />
                <Tooltip
                  formatter={(value) => [formatCurrency(value, currencySymbol), isUrdu ? 'کل فروخت' : 'Wholesale Sales']}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E8DFD3',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey="sales"
                  fill="#D9822B"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={48}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Bills Stream */}
        <div className="egg-card p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-base text-eggtext">{t('recentTransactions', 'Recent Invoices')}</h3>
            <button
              onClick={() => setActivePage('billing')}
              className="text-xs font-semibold text-primary hover:underline"
            >
              {t('viewAll', 'View All')}
            </button>
          </div>

          <div className="space-y-3 flex-1 overflow-y-auto max-h-72 pr-1">
            {bills.slice(0, 5).map((b) => (
              <div
                key={b.id}
                onClick={() => setActiveReceiptBill(b)}
                className="p-3 rounded-xl border border-border hover:border-primary bg-background/50 hover:bg-white cursor-pointer transition flex items-center justify-between"
              >
                <div>
                  <div className="flex items-center space-x-2 rtl:space-x-reverse">
                    <span className="font-semibold text-xs text-eggtext">
                      {b.billNumber}
                    </span>
                    <span
                      className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold uppercase ${b.paymentStatus === 'PAID'
                          ? 'bg-success-100 text-success-700'
                          : 'bg-danger-100 text-danger'
                        }`}
                    >
                      {b.paymentStatus === 'PAID' ? (isUrdu ? 'ادا شدہ' : 'PAID') : (isUrdu ? 'ادھار / باقی' : b.paymentStatus)}
                    </span>
                  </div>
                  <p className="text-xs text-eggtext-muted mt-0.5 truncate max-w-[140px]">
                    {b.customerName}
                  </p>
                </div>
                <div className="text-right rtl:text-left">
                  <p className="text-xs font-bold text-eggtext">
                    {formatCurrency(b.grandTotal, currencySymbol)}
                  </p>
                  <p className="text-[10px] text-eggtext-muted">
                    {b.createdAt ? new Date(b.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                  </p>
                </div>
              </div>
            ))}
            {bills.length === 0 && (
              <div className="text-center py-8 text-xs text-eggtext-muted">
                {t('noRecentTransactions', 'No bills created yet today.')}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
