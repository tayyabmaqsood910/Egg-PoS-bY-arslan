import { APP_CONSTANTS } from '../constants/appConstants';

export const formatCurrency = (amount, symbol = APP_CONSTANTS.currencySymbol) => {
  const num = Number(amount) || 0;
  return `${symbol}${num.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

export const formatDate = (dateStr) => {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const formatDateTime = (dateStr) => {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return dateStr;
  return date.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

/**
 * Converts total egg count into: X Crates + Y Trays + Z Pcs
 */
export const eggBreakdown = (
  totalEggs,
  eggsPerTray = APP_CONSTANTS.defaultEggsPerTray,
  traysPerCrate = APP_CONSTANTS.defaultTraysPerCrate
) => {
  const pieces = Math.max(0, parseInt(totalEggs, 10) || 0);
  const eggsPerCrate = eggsPerTray * traysPerCrate;

  const crates = Math.floor(pieces / eggsPerCrate);
  const remAfterCrates = pieces % eggsPerCrate;
  const trays = Math.floor(remAfterCrates / eggsPerTray);
  const loosePcs = remAfterCrates % eggsPerTray;

  const parts = [];
  if (crates > 0) parts.push(`${crates} Crates`);
  if (trays > 0) parts.push(`${trays} Trays`);
  if (loosePcs > 0 || parts.length === 0) parts.push(`${loosePcs} Pcs`);

  return parts.join(' + ');
};

/**
 * Converts loose trays into Crates + Trays
 */
export const trayBreakdown = (
  looseTrays,
  traysPerCrate = APP_CONSTANTS.defaultTraysPerCrate
) => {
  const trays = Math.max(0, parseInt(looseTrays, 10) || 0);
  const crates = Math.floor(trays / traysPerCrate);
  const remTrays = trays % traysPerCrate;

  if (crates > 0 && remTrays > 0) {
    return `${crates} Crates + ${remTrays} Trays`;
  } else if (crates > 0) {
    return `${crates} Crates`;
  }
  return `${remTrays} Trays`;
};

/**
 * Returns how many individual egg pieces a unit quantity represents
 */
export const unitToPieces = (
  unitType,
  quantity,
  eggsPerTray = APP_CONSTANTS.defaultEggsPerTray,
  traysPerCrate = APP_CONSTANTS.defaultTraysPerCrate
) => {
  const qty = parseFloat(quantity) || 0;
  const eggsPerCrate = eggsPerTray * traysPerCrate;

  switch (unitType?.toLowerCase()) {
    case 'crate':
      return Math.round(qty * eggsPerCrate);
    case 'tray':
      return Math.round(qty * eggsPerTray);
    case 'piece':
    default:
      return Math.round(qty);
  }
};

/**
 * Converts an egg piece count into given unit type quantity
 */
export const piecesToUnit = (
  unitType,
  pieces,
  eggsPerTray = APP_CONSTANTS.defaultEggsPerTray,
  traysPerCrate = APP_CONSTANTS.defaultTraysPerCrate
) => {
  const total = parseFloat(pieces) || 0;
  const eggsPerCrate = eggsPerTray * traysPerCrate;

  switch (unitType?.toLowerCase()) {
    case 'crate':
      return total / eggsPerCrate;
    case 'tray':
      return total / eggsPerTray;
    case 'piece':
    default:
      return total;
  }
};
