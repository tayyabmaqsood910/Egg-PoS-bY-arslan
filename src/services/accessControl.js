import { APP_CONSTANTS } from '../constants/appConstants.js';
import { USER_ROLES, isOwnerRole } from '../constants/roles.js';

export const getSessionUser = () => {
  try {
    const stored = localStorage.getItem(APP_CONSTANTS.keyUser);
    if (!stored) return null;
    const user = JSON.parse(stored);
    if (user && user.id && user.role) return user;
  } catch (e) {
    console.error('Session user parse error', e);
  }
  return null;
};

export const getSessionRole = () => getSessionUser()?.role || null;

export const assertOwner = (action = 'perform this action') => {
  const user = getSessionUser();
  if (!isOwnerRole(user?.role)) {
    throw new Error(`Permission denied: only the business owner can ${action}.`);
  }
  return user;
};

const isSameUtcDay = (isoDate) => {
  if (!isoDate) return false;
  return String(isoDate).slice(0, 10) === new Date().toISOString().slice(0, 10);
};

/**
 * Mirrors RLS: owner may update any row; cashier may update only rows they created today.
 * Deletes are always owner-only.
 */
export const assertCanUpdateRow = (row, action = 'update this record') => {
  const user = getSessionUser();
  if (!user) throw new Error('Not authenticated.');
  if (isOwnerRole(user.role)) return user;

  if (user.role !== USER_ROLES.CASHIER) {
    throw new Error(`Permission denied: cannot ${action}.`);
  }

  const createdBy = row?.createdByUserId || row?.created_by_user_id;
  const createdAt = row?.createdAt || row?.created_at || row?.date || row?.timestamp;
  if (createdBy !== user.id || !isSameUtcDay(createdAt)) {
    throw new Error(
      `Permission denied: cashiers can only change records they created today. Cannot ${action}.`
    );
  }
  return user;
};

export const assertCanDelete = (action = 'delete this record') => assertOwner(action);

export const stampCreatedBy = (record) => {
  const user = getSessionUser();
  return {
    ...record,
    createdByUserId: user?.id || record.createdByUserId || null,
  };
};
