export const USER_ROLES = {
  OWNER: 'owner',
  CASHIER: 'cashier',
};

/** Pages cashiers must not open even if they type the page id. */
export const OWNER_ONLY_PAGES = ['settings', 'reports', 'expenses'];

export const isOwnerRole = (role) => role === USER_ROLES.OWNER;
export const isCashierRole = (role) => role === USER_ROLES.CASHIER;
