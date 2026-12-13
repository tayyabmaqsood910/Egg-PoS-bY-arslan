/** Paisa-safe rupee rounding (2 decimals). */
export const money2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

/**
 * Crate rupees are the source of truth.
 * Egg = crate / 360 (keep precision). Tray/line totals divide crate so 12 trays = 1 crate.
 */
export const crateRateFromStored = (rates = {}, eggsPerCrate = 360, key = 'wholesale') => {
  const storedCrate = rates[`${key}PerCrate`];
  if (storedCrate != null && storedCrate !== '') {
    return money2(storedCrate);
  }
  const egg = Number(rates[`${key}PerEgg`]) || 0;
  return money2(egg * (eggsPerCrate || 360));
};

export const ratesFromCrate = (crate, eggsPerTray = 30, traysPerCrate = 12) => {
  const crateRate = money2(crate);
  const tpc = traysPerCrate || 12;
  const ept = eggsPerTray || 30;
  const epc = ept * tpc;
  return {
    crateRate,
    trayRate: tpc ? crateRate / tpc : 0,
    eggRate: epc ? crateRate / epc : 0,
  };
};

export const unitPrice = (unitType, crateRate, eggsPerTray = 30, traysPerCrate = 12) => {
  const { crateRate: crate, trayRate, eggRate } = ratesFromCrate(crateRate, eggsPerTray, traysPerCrate);
  if (unitType === 'crate') return crate;
  if (unitType === 'tray') return money2(trayRate);
  return money2(eggRate);
};

export const lineTotalFromCrate = (qty, unitType, crateRate, eggsPerTray = 30, traysPerCrate = 12) => {
  const q = Number(qty) || 0;
  const crate = money2(crateRate);
  const tpc = traysPerCrate || 12;
  const ept = eggsPerTray || 30;
  const epc = ept * tpc;
  if (unitType === 'crate') return money2(q * crate);
  if (unitType === 'tray') return money2((q * crate) / tpc);
  return money2((q * crate) / epc);
};

export const crateFromUnitPrice = (unitType, ratePerUnit, eggsPerTray = 30, traysPerCrate = 12) => {
  const rate = Number(ratePerUnit) || 0;
  const tpc = traysPerCrate || 12;
  const ept = eggsPerTray || 30;
  const epc = ept * tpc;
  if (unitType === 'crate') return money2(rate);
  if (unitType === 'tray') return money2(rate * tpc);
  return money2(rate * epc);
};
