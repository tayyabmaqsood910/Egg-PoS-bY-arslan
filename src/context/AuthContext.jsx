import React, { createContext, useContext, useState } from 'react';
import { authService } from '../services/authService';
import { OWNER_ONLY_PAGES } from '../constants/roles';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(() => authService.getCurrentUser());
  const [loading, setLoading] = useState(false);

  const login = async (credentials) => {
    setLoading(true);
    try {
      const user = await authService.login(credentials);
      setCurrentUser(user);
      return user;
    } finally {
      setLoading(false);
    }
  };

  const signup = async (data) => {
    setLoading(true);
    try {
      const user = await authService.signup(data);
      setCurrentUser(user);
      return user;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    authService.logout();
    setCurrentUser(null);
  };

  const switchRole = async (newRole) => {
    const user = await authService.switchRole(newRole);
    setCurrentUser(user);
    return user;
  };

  const role = currentUser?.role || null;
  const isOwner = role === 'owner';
  const isCashier = role === 'cashier';
  const canEditPastBills = isOwner;
  const canDeleteBills = isOwner;
  const canEditSavedInvoices = isOwner;
  const canAccessPage = (pageId) => (isOwner ? true : !OWNER_ONLY_PAGES.includes(pageId));

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        role,
        isOwner,
        isCashier,
        canEditPastBills,
        canDeleteBills,
        canEditSavedInvoices,
        canAccessPage,
        login,
        signup,
        logout,
        switchRole,
        loading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
