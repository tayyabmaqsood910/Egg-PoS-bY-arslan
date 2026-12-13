import React, { useState } from 'react';
import {
  LayoutDashboard,
  Receipt,
  BookOpen,
  Users,
  Package,
  Truck,
  CreditCard,
  TrendingDown,
  BarChart3,
  Settings,
  Database,
  PlusCircle,
  Smartphone,
  ChevronRight,
  Menu,
  X,
  Bell,
  Languages,
  LogOut,
} from 'lucide-react';
import { useApp } from '../../hooks/useApp';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../hooks/useLanguage';
import { ReceiptModal } from './ReceiptModal';

export const Layout = ({ activePage, setActivePage, children }) => {
  const { business, activeSessions, notification, activeReceiptBill, setActiveReceiptBill } = useApp();
  const { currentUser, switchRole, isOwner, canAccessPage, logout } = useAuth();
  const { language, setLanguage, isUrdu, t } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { id: 'dashboard', labelKey: 'navDashboard', fallback: 'Dashboard', icon: LayoutDashboard },
    { id: 'billing', labelKey: 'navBilling', fallback: 'Billing / POS', icon: Receipt, highlight: true },
    { id: 'customers', labelKey: 'navCustomers', fallback: 'Customers (Khata)', icon: Users },
    { id: 'ledger', labelKey: 'navLedger', fallback: 'Overall Ledger', icon: BookOpen },
    { id: 'stock', labelKey: 'navStock', fallback: 'Stock & Wastage', icon: Package },
    { id: 'suppliers', labelKey: 'navSuppliers', fallback: 'Suppliers & Farms', icon: Truck },
    { id: 'payments', labelKey: 'navPayments', fallback: 'Payments & Reminders', icon: CreditCard },
    { id: 'expenses', labelKey: 'navExpenses', fallback: 'Expenses', icon: TrendingDown, ownerOnly: true },
    { id: 'reports', labelKey: 'navReports', fallback: 'Reports & P&L', icon: BarChart3, ownerOnly: true },
    { id: 'settings', labelKey: 'navSettings', fallback: 'Settings', icon: Settings, ownerOnly: true },
    { id: 'supabase', labelKey: 'navSupabase', fallback: 'Cloud Sync', icon: Database, badge: 'Cloud' },
  ].filter((item) => canAccessPage(item.id));

  const handleNavClick = (pageId) => {
    setActivePage(pageId);
    setMobileMenuOpen(false);
  };

  const toggleRole = () => {
    if (currentUser?.role === 'cashier') {
      const pin = prompt(
        isUrdu
          ? 'مالک / ایڈمن بننے کے لیے 4 ہندسوں کا پن (PIN) درج کریں:'
          : 'Enter Owner PIN to switch to Admin role (default: 1111):'
      );
      if (!pin) return;
      if (pin.trim() !== '1111') {
        alert(isUrdu ? 'غلط پن درج کیا گیا ہے۔ رسائی مسترد۔' : 'Incorrect Owner PIN. Access denied.');
        return;
      }
    }
    const nextRole = currentUser?.role === 'owner' ? 'cashier' : 'owner';
    switchRole(nextRole);
  };

  const handleLogout = () => {
    if (window.confirm(isUrdu ? 'کیا آپ واقعی لاگ آؤٹ کرنا چاہتے ہیں؟' : 'Are you sure you want to log out of POS session?')) {
      logout();
    }
  };

  return (
    <div className={`min-h-screen bg-background text-eggtext flex flex-col md:flex-row antialiased ${isUrdu ? 'lang-urdu' : 'lang-en'}`}>
      {/* Toast Notification Banner */}
      {notification && (
        <div className={`fixed top-4 z-50 animate-bounce max-w-sm ${isUrdu ? 'left-4' : 'right-4'}`}>
          <div
            className={`px-4 py-3 rounded-xl shadow-soft-lg flex items-center space-x-3 text-sm font-medium border ${notification.type === 'warning'
              ? 'bg-amber-50 text-amber-900 border-amber-300'
              : notification.type === 'error'
                ? 'bg-danger-50 text-danger border-danger-100'
                : 'bg-secondary-50 text-secondary-800 border-secondary-200'
              }`}
          >
            <Bell className="w-4 h-4 shrink-0 mx-1" />
            <span>{notification.message}</span>
          </div>
        </div>
      )}

      {/* Global Receipt Modal */}
      {activeReceiptBill && (
        <ReceiptModal
          bill={activeReceiptBill}
          onClose={() => setActiveReceiptBill(null)}
        />
      )}

      {/* Desktop / Tablet Sidebar */}
      <aside className={`hidden md:flex flex-col w-64 lg:w-72 bg-surface shrink-0 select-none ${isUrdu ? 'border-l border-border' : 'border-r border-border'}`}>
        {/* Brand Header */}
        <div className="p-4 border-b border-border bg-gradient-to-b from-primary-50/40 to-surface">
          <div className="flex items-center space-x-3 rtl:space-x-reverse">
            <div className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center shadow-md font-bold text-lg shrink-0">
              🥚
            </div>
            <div className="overflow-hidden flex-1">
              <h1 className="font-bold text-base text-eggtext tracking-tight truncate">
                {isUrdu ? (business?.name || 'ایگ لیجر منڈی') : (business?.name || 'EggLedger')}
              </h1>
              <p className="text-xs text-eggtext-muted truncate">
                {isUrdu ? 'ہول سیل انڈہ منڈی و کھاتہ' : (business?.tagline || 'Wholesale Mandi POS')}
              </p>
            </div>
          </div>

          {/* Language Switcher Pill in Sidebar */}
          <div className="mt-3 p-1 bg-background/80 rounded-xl border border-border flex items-center">
            <button
              onClick={() => setLanguage('ur')}
              className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-bold transition flex items-center justify-center space-x-1 ${isUrdu
                ? 'bg-primary text-white shadow-sm'
                : 'text-eggtext-muted hover:text-eggtext'
                }`}
            >
              <span>🇵🇰 اردو</span>
            </button>
            <button
              onClick={() => setLanguage('en')}
              className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-bold transition flex items-center justify-center space-x-1 ${!isUrdu
                ? 'bg-primary text-white shadow-sm'
                : 'text-eggtext-muted hover:text-eggtext'
                }`}
            >
              <span>🇬🇧 English</span>
            </button>
          </div>

          {/* Quick New Bill CTA */}
          <button
            onClick={() => setActivePage('billing')}
            className="w-full mt-3 flex items-center justify-center space-x-2 rtl:space-x-reverse py-2.5 px-3 bg-primary text-white rounded-xl font-medium text-sm hover:bg-primary-600 transition shadow-sm active:scale-95"
          >
            <PlusCircle className="w-4 h-4 shrink-0" />
            <span className="font-semibold">{t('newInvoiceBtn', 'New Egg Invoice')}</span>
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${isActive
                  ? 'bg-primary-50 text-primary-700 font-bold shadow-sm'
                  : 'text-eggtext-muted hover:text-eggtext hover:bg-background'
                  }`}
              >
                <div className="flex items-center space-x-3 rtl:space-x-reverse">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${isActive ? 'text-primary' : 'text-eggtext-muted'
                      }`}
                  />
                  <span>{t(item.labelKey, item.fallback)}</span>
                </div>
                {item.badge && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-secondary-100 text-secondary-800">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* User & Multi-Device Sync Footer */}
        <div className="p-3 border-t border-border bg-background/50 space-y-2">
          {/* Active Role Switcher */}
          <div className="flex items-center justify-between p-2 rounded-xl bg-surface border border-border">
            <div className="flex items-center space-x-2 rtl:space-x-reverse min-w-0">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0 ${
                  isOwner ? 'bg-primary' : 'bg-secondary'
                }`}
                title={currentUser?.name || 'Staff'}
              >
                {(currentUser?.name || 'S').charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-eggtext capitalize truncate max-w-[90px]">
                  {currentUser?.name || 'Staff User'}
                </p>
                <span
                  className={`inline-flex items-center mt-0.5 text-[10px] px-1.5 py-0.5 rounded-full font-bold uppercase ${
                    isOwner ? 'bg-primary-100 text-primary-800' : 'bg-secondary-100 text-secondary-800'
                  }`}
                >
                  {isOwner ? t('owner') : t('cashier')}
                </span>
              </div>
            </div>
            <button
              onClick={toggleRole}
              title="Click to toggle Owner/Cashier to test permission gates"
              className="text-[10px] px-2 py-1 bg-primary-100 text-primary-800 rounded-lg font-bold hover:bg-primary-200 transition"
            >
              {t('switchRole')}
            </button>
          </div>

          {/* Device & Sync Indicator */}
          <div className="flex items-center justify-between text-[11px] text-eggtext-muted px-1">
            <div className="flex items-center space-x-1.5 rtl:space-x-reverse">
              <span className="w-2 h-2 rounded-full bg-success animate-pulse"></span>
              <span>{t('syncActive')}</span>
            </div>
            <div className="flex items-center space-x-1 rtl:space-x-reverse">
              <Smartphone className="w-3 h-3" />
              <span>{activeSessions.length} {t('activeSessions')}</span>
            </div>
          </div>

          {/* Logout Button */}
          <button
            onClick={handleLogout}
            title={isUrdu ? 'سیشن سے لاگ آؤٹ کریں' : 'Sign out from current session'}
            className="w-full flex items-center justify-center space-x-2 rtl:space-x-reverse py-2 px-3 bg-danger-50 hover:bg-danger-100 text-danger border border-danger-200 rounded-xl text-xs font-semibold transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{isUrdu ? 'لاگ آؤٹ' : 'Sign Out'}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 pb-16 md:pb-0">
        {/* Mobile Top Header */}
        <header className="md:hidden flex items-center justify-between px-3 py-2.5 bg-surface border-b border-border sticky top-0 z-40">
          <div className="flex items-center space-x-2 rtl:space-x-reverse">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-1.5 rounded-lg text-eggtext hover:bg-background"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <div className="flex items-center space-x-1.5 rtl:space-x-reverse">
              <span className="text-xl">🥚</span>
              <span className="font-bold text-sm tracking-tight text-eggtext">
                {isUrdu ? 'ایگ لیجر' : (business?.name || 'EggLedger')}
              </span>
            </div>
          </div>

            <div className="flex items-center space-x-1.5 rtl:space-x-reverse">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold text-white ${
                  isOwner ? 'bg-primary' : 'bg-secondary'
                }`}
              >
                {(currentUser?.name || 'S').charAt(0).toUpperCase()}
              </div>
              <span
                className={`text-[10px] px-2 py-1 rounded-md font-bold uppercase ${
                  isOwner ? 'bg-primary-100 text-primary-800' : 'bg-secondary-100 text-secondary-800'
                }`}
              >
                {isOwner ? t('owner') : t('cashier')}
              </span>
              <button
                onClick={() => setLanguage(isUrdu ? 'en' : 'ur')}
                className="px-2 py-1 bg-background border border-border text-eggtext text-xs font-bold rounded-lg flex items-center space-x-1 rtl:space-x-reverse"
                title="زبان تبدیل کریں / Switch Language"
              >
                <Languages className="w-3.5 h-3.5 text-primary" />
                <span>{isUrdu ? 'EN' : 'اردو'}</span>
              </button>
            <button
              onClick={() => setActivePage('billing')}
              className="px-2.5 py-1.5 bg-primary text-white text-xs font-semibold rounded-lg flex items-center space-x-1 rtl:space-x-reverse shadow-sm"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>{isUrdu ? 'بل' : 'Bill'}</span>
            </button>
          </div>
        </header>

        {/* Mobile Slide-down Menu Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-surface border-b border-border p-4 shadow-lg space-y-1">
            <div className="pb-3 mb-2 border-b border-border flex items-center justify-between">
              <span className="text-xs text-eggtext-muted font-medium">{t('language')}:</span>
              <div className="flex space-x-1 rtl:space-x-reverse">
                <button
                  onClick={() => setLanguage('ur')}
                  className={`px-3 py-1 rounded-md text-xs font-bold ${isUrdu ? 'bg-primary text-white' : 'bg-background text-eggtext'}`}
                >
                  اردو
                </button>
                <button
                  onClick={() => setLanguage('en')}
                  className={`px-3 py-1 rounded-md text-xs font-bold ${!isUrdu ? 'bg-primary text-white' : 'bg-background text-eggtext'}`}
                >
                  English
                </button>
              </div>
            </div>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium ${isActive ? 'bg-primary-50 text-primary font-bold' : 'text-eggtext'
                    }`}
                >
                  <div className="flex items-center space-x-3 rtl:space-x-reverse">
                    <Icon className="w-4 h-4" />
                    <span>{t(item.labelKey, item.fallback)}</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-eggtext-muted rtl:rotate-180" />
                </button>
              );
            })}

            <div className="pt-2 border-t border-border mt-2">
              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-center space-x-2 rtl:space-x-reverse py-2 px-3 bg-danger-50 text-danger border border-danger-200 rounded-xl text-xs font-bold"
              >
                <LogOut className="w-4 h-4" />
                <span>{isUrdu ? 'لاگ آؤٹ' : 'Sign Out'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Page Content Container */}
        <main className="flex-1 p-3 md:p-6 lg:p-8 max-w-7xl mx-auto w-full">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation (Sticky on mobile) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-surface border-t border-border flex items-center justify-around py-2 px-1">
        <button
          onClick={() => setActivePage('dashboard')}
          className={`flex flex-col items-center p-1 text-[10px] font-medium ${activePage === 'dashboard' ? 'text-primary font-bold' : 'text-eggtext-muted'
            }`}
        >
          <LayoutDashboard className="w-5 h-5 mb-0.5" />
          <span>{isUrdu ? 'ڈیش بورڈ' : 'Dashboard'}</span>
        </button>
        <button
          onClick={() => setActivePage('billing')}
          className={`flex flex-col items-center p-1 text-[10px] font-medium ${activePage === 'billing' ? 'text-primary font-bold' : 'text-eggtext-muted'
            }`}
        >
          <Receipt className="w-5 h-5 mb-0.5" />
          <span>{isUrdu ? 'بلنگ' : 'Billing'}</span>
        </button>
        <button
          onClick={() => setActivePage('customers')}
          className={`flex flex-col items-center p-1 text-[10px] font-medium ${activePage === 'customers' ? 'text-primary font-bold' : 'text-eggtext-muted'
            }`}
        >
          <Users className="w-5 h-5 mb-0.5" />
          <span>{isUrdu ? 'کھاتہ' : 'Customers'}</span>
        </button>
        <button
          onClick={() => setActivePage('ledger')}
          className={`flex flex-col items-center p-1 text-[10px] font-medium ${activePage === 'ledger' ? 'text-primary font-bold' : 'text-eggtext-muted'
            }`}
        >
          <BookOpen className="w-5 h-5 mb-0.5" />
          <span>{isUrdu ? 'روزنامچہ' : 'Ledger'}</span>
        </button>
        <button
          onClick={() => setActivePage('stock')}
          className={`flex flex-col items-center p-1 text-[10px] font-medium ${activePage === 'stock' ? 'text-primary font-bold' : 'text-eggtext-muted'
            }`}
        >
          <Package className="w-5 h-5 mb-0.5" />
          <span>{isUrdu ? 'اسٹاک' : 'Stock'}</span>
        </button>
        {isOwner && (
          <button
            onClick={() => setActivePage('settings')}
            className={`flex flex-col items-center p-1 text-[10px] font-medium ${activePage === 'settings' ? 'text-primary font-bold' : 'text-eggtext-muted'
              }`}
          >
            <Settings className="w-5 h-5 mb-0.5" />
            <span>{isUrdu ? 'سیٹنگز' : 'Settings'}</span>
          </button>
        )}
      </nav>
    </div>
  );
};
