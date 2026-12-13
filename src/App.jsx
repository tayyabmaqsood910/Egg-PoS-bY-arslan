import React, { useState, useEffect } from 'react';
import { useAuth } from './hooks/useAuth';
import { Layout } from './components/common/Layout';
import { DashboardPage } from './pages/DashboardPage';
import { BillingPage } from './pages/BillingPage';
import { CustomerListPage } from './pages/CustomerListPage';
import { CustomerDetailPage } from './pages/CustomerDetailPage';
import { LedgerPage } from './pages/LedgerPage';
import { StockPage } from './pages/StockPage';
import { SupplierListPage } from './pages/SupplierListPage';
import { SupplierDetailPage } from './pages/SupplierDetailPage';
import { PaymentsDuePage } from './pages/PaymentsDuePage';
import { ExpensesPage } from './pages/ExpensesPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';
import { SupabaseIntegrationPage } from './pages/SupabaseIntegrationPage';
import { LoginPage } from './pages/LoginPage';
import { SignupPage } from './pages/SignupPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { CustomerModal } from './components/customers/CustomerModal';
import { PurchaseModal } from './components/suppliers/PurchaseModal';
import { RoleGuard, OwnerOnlyNotice } from './components/common/RoleGuard';
import { USER_ROLES } from './constants/roles';

export const App = () => {
  const { currentUser, canAccessPage } = useAuth();

  // Navigation & Page State
  const [activePage, setActivePage] = useState('dashboard');
  const [authView, setAuthView] = useState('login'); // 'login' | 'signup' | 'forgot'

  // Sub-detail states
  const [selectedCustomerId, setSelectedCustomerId] = useState(null);
  const [selectedSupplierId, setSelectedSupplierId] = useState(null);
  const [preselectedBillingCustomerId, setPreselectedBillingCustomerId] = useState(null);

  // Global quick modals
  const [addCustomerModalOpen, setAddCustomerModalOpen] = useState(false);
  const [addPurchaseModalOpen, setAddPurchaseModalOpen] = useState(false);

  // Keyboard shortcut listener for Mandi Counter speed
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'F2') {
        e.preventDefault();
        setActivePage('billing');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (currentUser && !canAccessPage(activePage)) {
      setActivePage('dashboard');
    }
  }, [currentUser, activePage, canAccessPage]);

  // If not logged in, show Auth views
  if (!currentUser) {
    if (authView === 'signup') {
      return (
        <SignupPage
          onNavigateToLogin={() => setAuthView('login')}
          onSignupSuccess={() => setActivePage('dashboard')}
        />
      );
    }
    if (authView === 'forgot') {
      return (
        <ForgotPasswordPage onNavigateToLogin={() => setAuthView('login')} />
      );
    }
    return (
      <LoginPage
        onNavigateToSignup={() => setAuthView('signup')}
        onNavigateToForgot={() => setAuthView('forgot')}
        onLoginSuccess={() => setActivePage('dashboard')}
      />
    );
  }

  // Handle switching pages and resetting detail views
  const handleNavigatePage = (pageId) => {
    setSelectedCustomerId(null);
    setSelectedSupplierId(null);
    setActivePage(canAccessPage(pageId) ? pageId : 'dashboard');
  };

  const handleSelectCustomer = (id) => {
    setSelectedCustomerId(id);
  };

  const handleNewBillForCustomer = (id) => {
    setPreselectedBillingCustomerId(id);
    setSelectedCustomerId(null);
    setActivePage('billing');
  };

  const handleSelectSupplier = (id) => {
    setSelectedSupplierId(id);
  };

  return (
    <>
      {addCustomerModalOpen && (
        <CustomerModal onClose={() => setAddCustomerModalOpen(false)} />
      )}
      {addPurchaseModalOpen && (
        <PurchaseModal onClose={() => setAddPurchaseModalOpen(false)} />
      )}

      <Layout activePage={activePage} setActivePage={handleNavigatePage}>
        {activePage === 'dashboard' && (
          <DashboardPage setActivePage={handleNavigatePage} />
        )}

        {activePage === 'billing' && (
          <BillingPage
            preselectedCustomerId={preselectedBillingCustomerId}
            onInvoiceSaved={() => {
              setPreselectedBillingCustomerId(null);
            }}
          />
        )}

        {activePage === 'customers' && (
          <>
            {selectedCustomerId ? (
              <CustomerDetailPage
                customerId={selectedCustomerId}
                onBack={() => setSelectedCustomerId(null)}
                onNewBill={handleNewBillForCustomer}
              />
            ) : (
              <CustomerListPage
                onSelectCustomer={handleSelectCustomer}
                onNewCustomer={() => setAddCustomerModalOpen(true)}
                onNewBillForCustomer={handleNewBillForCustomer}
              />
            )}
          </>
        )}

        {activePage === 'ledger' && <LedgerPage />}

        {activePage === 'stock' && (
          <StockPage onNewPurchase={() => setAddPurchaseModalOpen(true)} />
        )}

        {activePage === 'suppliers' && (
          <>
            {selectedSupplierId ? (
              <SupplierDetailPage
                supplierId={selectedSupplierId}
                onBack={() => setSelectedSupplierId(null)}
              />
            ) : (
              <SupplierListPage onSelectSupplier={handleSelectSupplier} />
            )}
          </>
        )}

        {activePage === 'payments' && <PaymentsDuePage />}

        {activePage === 'expenses' && (
          <RoleGuard allow={[USER_ROLES.OWNER]} fallback={<OwnerOnlyNotice />}>
            <ExpensesPage />
          </RoleGuard>
        )}

        {activePage === 'reports' && (
          <RoleGuard allow={[USER_ROLES.OWNER]} fallback={<OwnerOnlyNotice />}>
            <ReportsPage
              setActivePage={handleNavigatePage}
              onSelectCustomer={handleSelectCustomer}
              onSelectSupplier={handleSelectSupplier}
            />
          </RoleGuard>
        )}

        {activePage === 'settings' && (
          <RoleGuard allow={[USER_ROLES.OWNER]} fallback={<OwnerOnlyNotice />}>
            <SettingsPage />
          </RoleGuard>
        )}

        {activePage === 'supabase' && <SupabaseIntegrationPage />}
      </Layout>
    </>
  );
};
