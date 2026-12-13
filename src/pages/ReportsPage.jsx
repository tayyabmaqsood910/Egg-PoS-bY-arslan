import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  Download,
  Calendar,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Users,
  AlertTriangle,
  Award,
  Layers,
  ArrowRight,
  ExternalLink,
  MessageSquare,
  Package,
  Sparkles,
  PieChart,
  FileText,
  X,
  Printer,
  ChevronRight,
  CheckCircle2,
} from 'lucide-react';
import { useApp } from '../hooks/useApp';
import { useLanguage } from '../hooks/useLanguage';
import { useAuth } from '../hooks/useAuth';
import { dbService } from '../services/dbService';
import { formatCurrency, formatDate } from '../utils/formatters';
import { reportService } from '../services/reportService';
import { receiptService } from '../services/receiptService';

export const ReportsPage = ({ setActivePage, onSelectCustomer, onSelectSupplier }) => {
  const { business, currencySymbol, wastageLogs } = useApp();
  const { t, isUrdu } = useLanguage();
  const { isOwner } = useAuth();

  const [period, setPeriod] = useState('Monthly'); // 'Daily' | 'Weekly' | 'Monthly' | 'All'
  const [profitSummary, setProfitSummary] = useState({
    totalSales: 0,
    totalPurchases: 0,
    totalExpenses: 0,
    netProfit: 0,
    marginPercent: 0,
    totalEggsSold: 0,
    varietySales: {},
    totalBrokenEggs: 0,
    estimatedSpoilageLoss: 0,
    billCount: 0,
    purchaseCount: 0,
    expenseCount: 0,
  });
  const [topVolume, setTopVolume] = useState([]);
  const [topDue, setTopDue] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showDetailModal, setShowDetailModal] = useState(false);

  useEffect(() => {
    if (!isOwner) return;
    const loadAnalytics = async () => {
      setIsLoading(true);
      try {
        const summary = await dbService.getProfitSummary(period);
        const volume = await dbService.getTopCustomersByVolume(period);
        const due = await dbService.getTopCustomersByDue();
        setProfitSummary(summary);
        setTopVolume(volume);
        setTopDue(due);
      } catch (err) {
        console.error('Failed to load report analytics:', err);
      } finally {
        setIsLoading(false);
      }
    };
    loadAnalytics();
  }, [period, isOwner]);

  const handleExportPdf = () => {
    reportService.exportProfitReportPdf({
      profit: profitSummary,
      topVolume,
      topDue,
      wastageLogs,
      business,
      period,
    });
  };

  const handleSendWhatsAppReminder = (e, customer) => {
    e.stopPropagation();
    const url = receiptService.generateWhatsAppReminderUrl({
      customer,
      business,
      daysOverdue: 7,
      lang: 'both',
    });
    window.open(url, '_blank');
  };

  const handleNavigateToCustomer = (customerId) => {
    if (onSelectCustomer) {
      onSelectCustomer(customerId);
    }
    if (setActivePage) {
      setActivePage('customers');
    }
  };

  const varietyEntries = Object.entries(profitSummary.varietySales || {});

  return (
    <div className="space-y-6 pb-12">
      {/* Header with quick actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 rtl:space-x-reverse mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-primary-100 text-primary-800 flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              {isUrdu ? 'انٹرایکٹو رپورٹ کنٹرول' : 'Interactive Analytics'}
            </span>
          </div>
          <h2 className="text-2xl font-extrabold text-eggtext tracking-tight">
            {isUrdu ? 'کاروباری رپورٹس اور نفع و نقصان (P&L)' : 'Financial & Volume Reports'}
          </h2>
          <p className="text-sm text-eggtext-muted">
            {isUrdu
              ? 'خالص کاروباری منافع (فروخت − فارم خریداری − اخراجات) اور گاہکوں کی درجہ بندی'
              : 'Net trading profit (Sales − Farm Purchases − Operational Expenses) & top rankings'}
          </p>
        </div>
        
        <div className="flex items-center space-x-2 rtl:space-x-reverse flex-wrap gap-2">
          <div className="relative">
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="px-3.5 py-2 text-xs font-bold bg-surface border-2 border-primary/20 hover:border-primary/40 rounded-xl text-eggtext focus:outline-none focus:border-primary shadow-sm cursor-pointer transition"
            >
              <option value="Daily">{isUrdu ? '📅 روزانہ (Daily)' : '📅 Daily Report'}</option>
              <option value="Weekly">{isUrdu ? '📅 ہفتہ وار (Weekly)' : '📅 Weekly Report'}</option>
              <option value="Monthly">{isUrdu ? '📅 ماہانہ (Monthly Default)' : '📅 Monthly Report (Default)'}</option>
              <option value="All">{isUrdu ? '🌐 تمام کا مکمل (All Time)' : '🌐 All Time Summary'}</option>
            </select>
          </div>

          <button
            onClick={() => setShowDetailModal(true)}
            className="flex items-center space-x-1.5 rtl:space-x-reverse px-3.5 py-2 bg-secondary/10 hover:bg-secondary/20 text-secondary-800 rounded-xl text-xs font-bold transition border border-secondary/20 cursor-pointer"
          >
            <FileText className="w-4 h-4 text-secondary" />
            <span>{isUrdu ? 'P&L تفصیلی آڈٹ' : 'Full P&L Audit'}</span>
          </button>

          <button
            onClick={handleExportPdf}
            className="flex items-center space-x-1.5 rtl:space-x-reverse px-4 py-2 bg-primary text-white rounded-xl text-xs font-bold hover:bg-primary-600 transition shadow-md hover:shadow-lg cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>{isUrdu ? 'رپورٹ پی ڈی ایف' : 'Export PDF Report'}</span>
          </button>
        </div>
      </div>

      {/* Dynamic Period Banner */}
      <div className="bg-primary/5 border border-primary/10 rounded-xl px-4 py-2.5 flex items-center justify-between text-xs text-eggtext font-medium">
        <div className="flex items-center space-x-2 rtl:space-x-reverse">
          <Calendar className="w-4 h-4 text-primary" />
          <span>
            {isUrdu ? 'منتخب کردہ رپورٹ وقفہ:' : 'Currently viewing performance data for:'}{' '}
            <strong className="text-primary font-bold">
              {period === 'Daily'
                ? isUrdu ? 'آج کی مکمل کارکردگی (Daily)' : 'Today\'s Activity'
                : period === 'Weekly'
                ? isUrdu ? 'گزشتہ 7 ایام (Weekly)' : 'Last 7 Days'
                : period === 'Monthly'
                ? isUrdu ? 'موجودہ مہینہ (Monthly)' : 'Current Calendar Month'
                : isUrdu ? 'کل ریکارڈ (All Time)' : 'All Time Registered Records'}
            </strong>
          </span>
        </div>
        <span className="text-[11px] text-eggtext-muted hidden sm:inline">
          {profitSummary.billCount} {isUrdu ? 'بل' : 'bills'} &bull; {profitSummary.purchaseCount} {isUrdu ? 'فارم خریداری' : 'purchases'} &bull; {profitSummary.expenseCount} {isUrdu ? 'اخراجات' : 'expenses'}
        </span>
      </div>

      {/* Net Profit Summary Formula Interactive Card Grid */}
      <div className="egg-card p-6 bg-gradient-to-br from-surface via-background to-surface border-2 border-primary/20 shadow-sm relative overflow-hidden">
        <div className="flex items-center justify-between border-b border-border/80 pb-4 mb-5">
          <div className="flex items-center space-x-2.5 rtl:space-x-reverse">
            <div className="p-2 rounded-xl bg-primary/10 text-primary">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-eggtext">
                {isUrdu
                  ? `خالص کاروباری منافع کا فارمولا (${period === 'Daily' ? 'روزانہ' : period === 'Weekly' ? 'ہفتہ وار' : period === 'Monthly' ? 'ماہانہ' : 'تمام'})`
                  : `Net Profit Equation (${period})`}
              </h3>
              <p className="text-[11px] text-eggtext-muted">
                {isUrdu ? 'کسی بھی باکس پر کلک کرکے متعلقہ ماڈیول میں جائیں' : 'Click any box below to jump to detailed records'}
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2 rtl:space-x-reverse">
            <span
              className={`text-xs font-extrabold px-3 py-1.5 rounded-full ${
                profitSummary.netProfit >= 0
                  ? 'bg-success-100 text-success-800 border border-success-200'
                  : 'bg-danger-100 text-danger border border-danger-200'
              }`}
            >
              {isUrdu ? 'مارجن فیصد:' : 'Margin:'} {profitSummary.marginPercent.toFixed(2)}%
            </span>
          </div>
        </div>

        {/* Clickable Math Breakup Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
          {/* 1. Wholesale Sales (+) */}
          <div
            onClick={() => setActivePage && setActivePage('billing')}
            className="p-4 rounded-2xl bg-surface border border-border/80 hover:border-success-400 hover:shadow-md transition cursor-pointer group relative overflow-hidden flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] uppercase tracking-wider font-extrabold text-success-800 block">
                  {isUrdu ? 'کل انڈہ فروخت (+)' : 'Wholesale Sales (+)'}
                </span>
                <ChevronRight className="w-4 h-4 text-eggtext-muted group-hover:text-success-600 transition group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
              </div>
              <div className="text-2xl font-black text-eggtext tracking-tight">
                {formatCurrency(profitSummary.totalSales, currencySymbol)}
              </div>
            </div>
            <div className="mt-3 pt-2 border-t border-border/40 flex items-center justify-between text-[11px]">
              <span className="text-success-700 font-bold">
                {profitSummary.totalEggsSold.toLocaleString()} {isUrdu ? 'انڈے فروخت' : 'dispatched'}
              </span>
              <span className="text-eggtext-muted group-hover:text-success-700 font-semibold underline">
                {isUrdu ? 'بلنگ میں جائیں' : 'POS Counter'}
              </span>
            </div>
          </div>

          {/* 2. Farm Inward Purchases (-) */}
          <div
            onClick={() => setActivePage && setActivePage('suppliers')}
            className="p-4 rounded-2xl bg-surface border border-border/80 hover:border-secondary hover:shadow-md transition cursor-pointer group relative overflow-hidden flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] uppercase tracking-wider font-extrabold text-secondary-800 block">
                  {isUrdu ? 'فارم سے مال خریداری (−)' : 'Farm Purchases (−)'}
                </span>
                <ChevronRight className="w-4 h-4 text-eggtext-muted group-hover:text-secondary-800 transition group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
              </div>
              <div className="text-2xl font-black text-secondary-900 tracking-tight">
                {formatCurrency(profitSummary.totalPurchases, currencySymbol)}
              </div>
            </div>
            <div className="mt-3 pt-2 border-t border-border/40 flex items-center justify-between text-[11px]">
              <span className="text-secondary-800 font-medium">
                {profitSummary.purchaseCount} {isUrdu ? 'ٹرک لاٹس' : 'farm loads'}
              </span>
              <span className="text-eggtext-muted group-hover:text-secondary-800 font-semibold underline">
                {isUrdu ? 'فارم کھاتہ' : 'Suppliers'}
              </span>
            </div>
          </div>

          {/* 3. Operational Expenses (-) */}
          <div
            onClick={() => setActivePage && setActivePage('expenses')}
            className="p-4 rounded-2xl bg-surface border border-border/80 hover:border-amber-400 hover:shadow-md transition cursor-pointer group relative overflow-hidden flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] uppercase tracking-wider font-extrabold text-amber-800 block">
                  {isUrdu ? 'کاروباری اخراجات (−)' : 'Expenses (−)'}
                </span>
                <ChevronRight className="w-4 h-4 text-eggtext-muted group-hover:text-amber-600 transition group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
              </div>
              <div className="text-2xl font-black text-amber-900 tracking-tight">
                {formatCurrency(profitSummary.totalExpenses, currencySymbol)}
              </div>
            </div>
            <div className="mt-3 pt-2 border-t border-border/40 flex items-center justify-between text-[11px]">
              <span className="text-amber-800 font-medium">
                {isUrdu ? 'ڈیزل، حمالی و ٹرے' : 'Diesel, labor & packaging'}
              </span>
              <span className="text-eggtext-muted group-hover:text-amber-700 font-semibold underline">
                {isUrdu ? 'اخراجات ماڈیول' : 'Expenses'}
              </span>
            </div>
          </div>

          {/* 4. Net Trading Profit (=) */}
          <div
            onClick={() => setShowDetailModal(true)}
            className={`p-4 rounded-2xl border transition cursor-pointer group relative overflow-hidden flex flex-col justify-between shadow-sm hover:shadow-md ${
              profitSummary.netProfit >= 0
                ? 'bg-primary-50/70 border-primary-300 hover:border-primary-500'
                : 'bg-danger-50/70 border-danger-300 hover:border-danger-500'
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] uppercase tracking-wider font-black text-primary-900 block">
                  {isUrdu ? 'خالص کاروباری منافع (=)' : 'Net Trading Profit (=)'}
                </span>
                <FileText className="w-4 h-4 text-primary-700 group-hover:scale-110 transition" />
              </div>
              <div
                className={`text-2xl font-black tracking-tight ${
                  profitSummary.netProfit >= 0 ? 'text-primary-900' : 'text-danger'
                }`}
              >
                {formatCurrency(profitSummary.netProfit, currencySymbol)}
              </div>
            </div>
            <div className="mt-3 pt-2 border-t border-primary-200 flex items-center justify-between text-[11px]">
              <span className="text-primary-800 font-bold">
                {profitSummary.marginPercent.toFixed(1)}% {isUrdu ? 'منافع مارجن' : 'profit margin'}
              </span>
              <span className="text-primary-900 font-bold underline flex items-center gap-0.5">
                {isUrdu ? 'تفصیل دیکھیں' : 'View Audit'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Top 5 Rankings Interactive Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top 5 Customers by Volume */}
        <div className="egg-card p-6">
          <div className="flex items-center justify-between mb-4 border-b border-border/60 pb-3">
            <div className="flex items-center space-x-2 rtl:space-x-reverse">
              <Award className="w-5 h-5 text-secondary" />
              <div>
                <h3 className="font-extrabold text-base text-eggtext">
                  {isUrdu ? 'سب سے زیادہ انڈے خریدنے والے 5 گاہک' : 'Top 5 Customers by Volume'}
                </h3>
                <p className="text-[11px] text-eggtext-muted">
                  {isUrdu ? 'گاہک کے نام پر کلک کرکے ان کا کھاتہ کھولیں' : 'Click any customer to jump to their ledger details'}
                </p>
              </div>
            </div>
            <span className="text-xs font-bold text-secondary bg-secondary-50 px-2.5 py-1 rounded-full border border-secondary-200">
              {period}
            </span>
          </div>

          <div className="space-y-3">
            {topVolume.length === 0 ? (
              <p className="text-xs text-eggtext-muted text-center py-6">
                {isUrdu ? 'کوئی ریکارڈ موجود نہیں' : 'No sales records in this period.'}
              </p>
            ) : (
              topVolume.map((item, idx) => (
                <div
                  key={item.customer.id}
                  onClick={() => handleNavigateToCustomer(item.customer.id)}
                  className="p-3.5 rounded-xl border border-border/80 flex items-center justify-between bg-surface hover:bg-primary-50/40 hover:border-primary/40 transition cursor-pointer group shadow-2xs"
                >
                  <div className="flex items-center space-x-3 rtl:space-x-reverse">
                    <span className="w-7 h-7 rounded-full bg-secondary-100 text-secondary-900 font-extrabold text-xs flex items-center justify-center border border-secondary-200 group-hover:scale-105 transition">
                      #{idx + 1}
                    </span>
                    <div>
                      <h4 className="font-bold text-xs text-eggtext group-hover:text-primary transition flex items-center gap-1.5">
                        <span>{item.customer.name}</span>
                        <ChevronRight className="w-3.5 h-3.5 text-eggtext-muted group-hover:text-primary transition" />
                      </h4>
                      <p className="text-[11px] text-eggtext-muted">
                        {item.customer.shopName} {item.customer.city ? `• ${item.customer.city}` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="text-right rtl:text-left">
                    <span className="text-xs font-extrabold text-secondary-900 block">
                      {item.totalVolumeEggs.toLocaleString()} {isUrdu ? 'دانے' : 'pieces'}
                    </span>
                    <span className="text-[10px] text-eggtext-muted font-medium">
                      {formatCurrency(item.totalAmount, currencySymbol)}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Top 5 Outstanding Receivables + 1-Tap WhatsApp Reminder */}
        <div className="egg-card p-6">
          <div className="flex items-center justify-between mb-4 border-b border-border/60 pb-3">
            <div className="flex items-center space-x-2 rtl:space-x-reverse">
              <AlertTriangle className="w-5 h-5 text-danger" />
              <div>
                <h3 className="font-extrabold text-base text-eggtext">
                  {isUrdu ? 'سب سے زیادہ بقایا ادھار والے 5 گاہک' : 'Top 5 Outstanding Receivables'}
                </h3>
                <p className="text-[11px] text-eggtext-muted">
                  {isUrdu ? 'فوری واٹس ایپ تذکیر یا تفصیل کے لیے کلک کریں' : 'Click row for details or WhatsApp icon for 1-tap reminder'}
                </p>
              </div>
            </div>
            <span className="text-xs font-bold text-danger bg-danger-50 px-2.5 py-1 rounded-full border border-danger-200">
              {isUrdu ? 'وصولی فوکس' : 'Recovery Focus'}
            </span>
          </div>

          <div className="space-y-3">
            {topDue.length === 0 ? (
              <p className="text-xs text-eggtext-muted text-center py-6">
                {isUrdu ? 'تمام بقایا جات ادا شدہ ہیں!' : 'No outstanding customer dues!'}
              </p>
            ) : (
              topDue.map((cust, idx) => (
                <div
                  key={cust.id}
                  onClick={() => handleNavigateToCustomer(cust.id)}
                  className="p-3.5 rounded-xl border border-border/80 flex items-center justify-between bg-surface hover:bg-danger-50/30 hover:border-danger-300 transition cursor-pointer group shadow-2xs"
                >
                  <div className="flex items-center space-x-3 rtl:space-x-reverse">
                    <span className="w-7 h-7 rounded-full bg-danger-100 text-danger font-black text-xs flex items-center justify-center border border-danger-200 group-hover:scale-105 transition">
                      #{idx + 1}
                    </span>
                    <div>
                      <h4 className="font-bold text-xs text-eggtext group-hover:text-danger transition flex items-center gap-1.5">
                        <span>{cust.name}</span>
                        <ChevronRight className="w-3.5 h-3.5 text-eggtext-muted group-hover:text-danger transition" />
                      </h4>
                      <p className="text-[11px] text-eggtext-muted">
                        {cust.shopName} &bull; {cust.phone}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3 rtl:space-x-reverse">
                    <div className="text-right rtl:text-left">
                      <span className="text-sm font-black text-danger block">
                        {formatCurrency(cust.currentDue, currencySymbol)}
                      </span>
                      <span className="text-[10px] text-eggtext-muted font-medium block">
                        {isUrdu ? 'حد:' : 'Limit:'} {formatCurrency(cust.creditLimit, currencySymbol)}
                      </span>
                    </div>

                    {/* WhatsApp Reminder Button */}
                    <button
                      onClick={(e) => handleSendWhatsAppReminder(e, cust)}
                      title={isUrdu ? 'واٹس ایپ پر ادھار کا پیغام بھیجیں' : 'Send WhatsApp Reminder'}
                      className="p-2 rounded-xl bg-success-100 hover:bg-success-600 text-success-800 hover:text-white transition shadow-2xs border border-success-200 cursor-pointer"
                    >
                      <MessageSquare className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Breakdown: Egg Varieties Sales & Profitability Table */}
      <div className="egg-card p-6">
        <div className="flex items-center justify-between mb-4 border-b border-border/60 pb-3">
          <div className="flex items-center space-x-2 rtl:space-x-reverse">
            <PieChart className="w-5 h-5 text-primary" />
            <div>
              <h3 className="font-extrabold text-base text-eggtext">
                {isUrdu ? 'انڈوں کی اقسام کے لحاظ سے فروخت' : 'Egg Variety Sales Breakdown'}
              </h3>
              <p className="text-[11px] text-eggtext-muted">
                {isUrdu
                  ? 'مختلف اقسام (وائٹ، دیسی، براؤن، ڈبل زردی) کی فیصد اور آمدنی'
                  : 'Volume and revenue breakdown across commercial, desi, brown, and premium varieties'}
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold text-eggtext-muted">
            {varietyEntries.length} {isUrdu ? 'اقسام' : 'varieties sold'}
          </span>
        </div>

        {varietyEntries.length === 0 ? (
          <p className="text-xs text-eggtext-muted text-center py-6">
            {isUrdu ? 'منتخب دورانیے میں انڈے فروخت کا کوئی ڈیٹا نہیں' : 'No variety sales data available for this period.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left rtl:text-right text-xs">
              <thead>
                <tr className="border-b border-border bg-background/60 text-eggtext-muted uppercase text-[10px] font-extrabold tracking-wider">
                  <th className="py-2.5 px-3">{isUrdu ? 'انڈے کی قسم' : 'Egg Variety'}</th>
                  <th className="py-2.5 px-3">{isUrdu ? 'کل مقدار (دانے)' : 'Dispatched Pieces'}</th>
                  <th className="py-2.5 px-3">{isUrdu ? 'کریٹ / ٹرے' : 'Crates / Trays'}</th>
                  <th className="py-2.5 px-3">{isUrdu ? 'کل فروخت کی رقم' : 'Revenue'}</th>
                  <th className="py-2.5 px-3 text-right rtl:text-left">{isUrdu ? 'آمدنی کا حصہ' : 'Share %'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60 font-medium">
                {varietyEntries.map(([variety, vData]) => {
                  const percent = profitSummary.totalSales > 0 ? (vData.revenue / profitSummary.totalSales) * 100 : 0;
                  return (
                    <tr key={variety} className="hover:bg-primary-50/30 transition">
                      <td className="py-3 px-3 font-bold text-eggtext flex items-center gap-2">
                        <Package className="w-4 h-4 text-primary" />
                        <span>{variety}</span>
                      </td>
                      <td className="py-3 px-3 font-bold text-eggtext">
                        {vData.pcs.toLocaleString()} {isUrdu ? 'دانے' : 'pieces'}
                      </td>
                      <td className="py-3 px-3 text-eggtext-muted">
                        {vData.crateCount} {isUrdu ? 'کریٹ' : 'crates'} &bull; {vData.trayCount} {isUrdu ? 'ٹرے' : 'trays'}
                      </td>
                      <td className="py-3 px-3 font-extrabold text-success-800">
                        {formatCurrency(vData.revenue, currencySymbol)}
                      </td>
                      <td className="py-3 px-3 text-right rtl:text-left">
                        <div className="flex items-center justify-end space-x-2 rtl:space-x-reverse">
                          <div className="w-16 bg-border/60 rounded-full h-2 overflow-hidden hidden sm:block">
                            <div
                              className="bg-primary h-2 rounded-full"
                              style={{ width: `${Math.min(100, percent)}%` }}
                            ></div>
                          </div>
                          <span className="font-extrabold text-eggtext">{percent.toFixed(1)}%</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Wastage & Spoilage Financial Impact Card */}
      <div className="egg-card p-6 bg-gradient-to-r from-amber-500/10 via-surface to-surface border border-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start space-x-3.5 rtl:space-x-reverse">
          <div className="p-2.5 rounded-2xl bg-amber-100 text-amber-800 border border-amber-200">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <h4 className="font-extrabold text-sm text-eggtext">
              {isUrdu ? 'ٹوٹ پھوٹ اور ضیاع (Egg Spoilage & Breakage Loss)' : 'Egg Spoilage & Breakage Financial Impact'}
            </h4>
            <p className="text-xs text-eggtext-muted mt-0.5">
              {isUrdu
                ? `منتخب وقفے میں کل ${profitSummary.totalBrokenEggs} انڈے ٹوٹے۔ جس کا تخمینہ نقصان تقریبا ${formatCurrency(profitSummary.estimatedSpoilageLoss, currencySymbol)} ہے`
                : `Total ${profitSummary.totalBrokenEggs} broken pieces logged. Estimated financial loss: ${formatCurrency(profitSummary.estimatedSpoilageLoss, currencySymbol)}`}
            </p>
          </div>
        </div>
        <button
          onClick={() => setActivePage && setActivePage('stock')}
          className="flex items-center space-x-1.5 rtl:space-x-reverse px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition shadow-sm self-start sm:self-center cursor-pointer"
        >
          <span>{isUrdu ? 'اسٹاک و ضیاع لاگ دیکھیں' : 'View Wastage Logs'}</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Detailed P&L Audit Statement Modal */}
      {showDetailModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface border border-border rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl p-6 space-y-6 animate-in fade-in zoom-in-95">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div className="flex items-center space-x-3 rtl:space-x-reverse">
                <div className="p-2.5 bg-primary-100 text-primary-800 rounded-xl font-bold">
                  <FileText className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-eggtext">
                    {isUrdu ? 'نفع و نقصان کی تفصیلی آڈٹ سٹیٹمنٹ' : 'Detailed Profit & Loss Statement'}
                  </h3>
                  <p className="text-xs text-eggtext-muted">
                    {business?.name || 'Egg Trading Co.'} &bull; {period} {isUrdu ? 'رپورٹ' : 'Audit'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowDetailModal(false)}
                className="p-2 text-eggtext-muted hover:text-eggtext rounded-xl hover:bg-background transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Financial Line Item Table */}
            <div className="space-y-3">
              <h4 className="text-xs font-black uppercase text-eggtext-muted tracking-wider">
                {isUrdu ? 'مالیاتی خلاصہ (Trading Account Summary)' : 'Trading Account Summary'}
              </h4>

              <div className="bg-background/80 rounded-xl border border-border divide-y divide-border text-xs">
                {/* Sales Row */}
                <div className="p-3.5 flex items-center justify-between font-medium">
                  <div className="flex items-center space-x-2 rtl:space-x-reverse">
                    <CheckCircle2 className="w-4 h-4 text-success-600" />
                    <span className="font-bold text-eggtext">
                      {isUrdu ? '1. کل جملہ انڈہ فروخت (Revenue)' : '1. Total Wholesale Revenue (+)'}
                    </span>
                  </div>
                  <span className="font-black text-success-800 text-sm">
                    {formatCurrency(profitSummary.totalSales, currencySymbol)}
                  </span>
                </div>

                {/* Purchases Row */}
                <div className="p-3.5 flex items-center justify-between font-medium">
                  <div className="flex items-center space-x-2 rtl:space-x-reverse">
                    <CheckCircle2 className="w-4 h-4 text-secondary" />
                    <span className="font-bold text-eggtext">
                      {isUrdu ? '2. فارم مال خریداری لاگت (Cost of Eggs)' : '2. Farm Inward Purchase Cost (−)'}
                    </span>
                  </div>
                  <span className="font-black text-secondary-800 text-sm">
                    {formatCurrency(profitSummary.totalPurchases, currencySymbol)}
                  </span>
                </div>

                {/* Gross Margin Row */}
                <div className="p-3.5 bg-surface/50 flex items-center justify-between font-bold text-eggtext">
                  <span>{isUrdu ? 'خام منافع (Gross Profit = Revenue − Purchases)' : 'Gross Trading Profit (Sales − Purchases)'}</span>
                  <span className="font-black text-sm">
                    {formatCurrency(profitSummary.totalSales - profitSummary.totalPurchases, currencySymbol)}
                  </span>
                </div>

                {/* Expenses Row */}
                <div className="p-3.5 flex items-center justify-between font-medium">
                  <div className="flex items-center space-x-2 rtl:space-x-reverse">
                    <CheckCircle2 className="w-4 h-4 text-amber-600" />
                    <span className="font-bold text-eggtext">
                      {isUrdu ? '3. کاروباری اخراجات (ڈیزل، حمالی، ٹرے)' : '3. Operational Expenses (−)'}
                    </span>
                  </div>
                  <span className="font-black text-amber-800 text-sm">
                    {formatCurrency(profitSummary.totalExpenses, currencySymbol)}
                  </span>
                </div>

                {/* Net Trading Profit Final */}
                <div className="p-4 bg-primary-50/80 flex items-center justify-between font-black text-primary-900 text-base">
                  <span>{isUrdu ? 'خالص کاروباری منافع (Net Profit)' : 'NET TRADING PROFIT (=)'}</span>
                  <span className="text-lg">
                    {formatCurrency(profitSummary.netProfit, currencySymbol)}
                  </span>
                </div>
              </div>
            </div>

            {/* Additional Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-background border border-border">
                <span className="text-eggtext-muted text-[10px] uppercase font-extrabold block">
                  {isUrdu ? 'منافع مارجن' : 'Profit Margin'}
                </span>
                <span className="text-base font-black text-eggtext mt-0.5 block">
                  {profitSummary.marginPercent.toFixed(2)}%
                </span>
              </div>
              <div className="p-3 rounded-xl bg-background border border-border">
                <span className="text-eggtext-muted text-[10px] uppercase font-extrabold block">
                  {isUrdu ? 'فروخت شدہ انڈے' : 'Total Eggs Sold'}
                </span>
                <span className="text-base font-black text-eggtext mt-0.5 block">
                  {profitSummary.totalEggsSold.toLocaleString()}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-background border border-border col-span-2 sm:col-span-1">
                <span className="text-eggtext-muted text-[10px] uppercase font-extrabold block">
                  {isUrdu ? 'ٹوٹ پھوٹ کا نقصان' : 'Spoilage Loss'}
                </span>
                <span className="text-base font-black text-danger mt-0.5 block">
                  {formatCurrency(profitSummary.estimatedSpoilageLoss, currencySymbol)}
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end space-x-2 rtl:space-x-reverse pt-2 border-t border-border">
              <button
                onClick={() => {
                  setShowDetailModal(false);
                  handleExportPdf();
                }}
                className="flex items-center space-x-1.5 rtl:space-x-reverse px-4 py-2 bg-primary text-white rounded-xl text-xs font-bold hover:bg-primary-600 transition cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>{isUrdu ? 'پرنٹ / پی ڈی ایف پرنٹ کریں' : 'Print / Export PDF'}</span>
              </button>
              <button
                onClick={() => setShowDetailModal(false)}
                className="px-4 py-2 bg-background border border-border text-eggtext font-bold rounded-xl text-xs hover:bg-border/40 transition cursor-pointer"
              >
                {isUrdu ? 'بند کریں' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
