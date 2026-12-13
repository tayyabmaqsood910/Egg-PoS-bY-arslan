import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { USER_ROLES } from '../../constants/roles';

/**
 * Renders children only when the logged-in user's role is in `allow`.
 * Role is read from AuthContext (users.role), never from a local override.
 */
export const RoleGuard = ({
  allow = [USER_ROLES.OWNER, USER_ROLES.CASHIER],
  fallback = null,
  children,
}) => {
  const { currentUser } = useAuth();
  const role = currentUser?.role;

  if (!role || !allow.includes(role)) {
    return fallback;
  }

  return children;
};

export const OwnerOnlyNotice = ({ message }) => (
  <div className="egg-card p-8 max-w-lg mx-auto text-center space-y-3">
    <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center">
      <ShieldAlert className="w-6 h-6" />
    </div>
    <h3 className="font-bold text-eggtext">Owner access required</h3>
    <p className="text-sm text-eggtext-muted">
      {message || 'This section is restricted to the business owner. Cashiers cannot view settings, staff, expenses, or P&L reports.'}
    </p>
  </div>
);
