import React, { useState } from 'react';
import { X, PackagePlus, ArrowRight, Save, Truck } from 'lucide-react';
import { useApp } from '../../hooks/useApp';
import { formatCurrency } from '../../utils/formatters';

export const PurchaseModal = ({ supplier, onClose }) => {
  const {
    suppliers,
    recordSupplierPurchase,
    eggsPerTray,
    traysPerCrate,
    eggsPerCrate,
    currencySymbol,
    farmPurchasePerCrate,
    farmPurchasePerEgg,
  } = useApp();

  const [selectedSupplierId, setSelectedSupplierId] = useState(
    supplier?.id || (suppliers[0]?.id || '')
  );
  const [cratesCount, setCratesCount] = useState('');
  
  // Initialize rates with daily mandi rate if configured
  const defaultCrateRate = farmPurchasePerCrate ? Number(farmPurchasePerCrate) : '';
  const defaultEggRate = farmPurchasePerEgg 
    ? Number(farmPurchasePerEgg.toFixed(2)) 
    : (defaultCrateRate && eggsPerCrate ? parseFloat((defaultCrateRate / eggsPerCrate).toFixed(2)) : '');

  const [ratePerCrate, setRatePerCrate] = useState(defaultCrateRate);
  const [ratePerEgg, setRatePerEgg] = useState(defaultEggRate);
  const [lastEdited, setLastEdited] = useState('crate');

  const [paidAmount, setPaidAmount] = useState(0);
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [batchLot, setBatchLot] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const selectedSupplier = suppliers.find((s) => s.id === selectedSupplierId);

  // Bi-directional rate handlers
  const handleRatePerCrateChange = (e) => {
    const val = e.target.value;
    setRatePerCrate(val);
    setLastEdited('crate');
    if (val === '' || isNaN(val)) {
      setRatePerEgg('');
    } else {
      const numVal = parseFloat(val);
      if (numVal < 0) {
        setRatePerEgg('');
      } else {
        const computedEgg = eggsPerCrate ? parseFloat((numVal / eggsPerCrate).toFixed(2)) : 0;
        setRatePerEgg(computedEgg);
      }
    }
  };

  const handleRatePerEggChange = (e) => {
    const val = e.target.value;
    setRatePerEgg(val);
    setLastEdited('egg');
    if (val === '' || isNaN(val)) {
      setRatePerCrate('');
    } else {
      const numVal = parseFloat(val);
      if (numVal < 0) {
        setRatePerCrate('');
      } else {
        const computedCrate = parseFloat((numVal * eggsPerCrate).toFixed(2));
        setRatePerCrate(computedCrate);
      }
    }
  };

  const applyMandiRate = (crateRate) => {
    setRatePerCrate(crateRate);
    setLastEdited('crate');
    if (eggsPerCrate) {
      setRatePerEgg(parseFloat((crateRate / eggsPerCrate).toFixed(2)));
    }
  };

  // Calculations
  const numCrates = Number(cratesCount) || 0;
  const numCrateRate = Number(ratePerCrate) || 0;
  const numEggRate = Number(ratePerEgg) || 0;
  const totalEggs = numCrates * eggsPerCrate;

  const totalAmount = lastEdited === 'crate' && numCrateRate > 0
    ? Math.round(numCrates * numCrateRate)
    : Math.round(totalEggs * numEggRate);

  const dueAmount = Math.max(0, totalAmount - (Number(paidAmount) || 0));
  const paymentStatus =
    dueAmount <= 0 ? 'PAID' : paidAmount > 0 ? 'PARTIAL' : 'UNPAID';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!cratesCount || numCrates <= 0) {
      alert('Please enter a valid number of crates');
      return;
    }
    if (numCrateRate <= 0 && numEggRate <= 0) {
      alert('Please enter a valid rate (per crate or per egg)');
      return;
    }
    if (!selectedSupplier) {
      alert('Please select a supplier');
      return;
    }

    setSubmitting(true);
    try {
      await recordSupplierPurchase({
        supplierId: selectedSupplier.id,
        supplierName: selectedSupplier.name,
        cratesCount: numCrates,
        totalEggs,
        ratePerCrate: numCrateRate || (numEggRate * eggsPerCrate),
        ratePerEgg: numEggRate || (numCrateRate / eggsPerCrate),
        totalAmount,
        paidAmount: Number(paidAmount) || 0,
        dueAmount,
        paymentStatus,
        vehicleNumber,
        batchLot,
        notes,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-border overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-background">
          <div className="flex items-center space-x-2">
            <span className="p-1.5 bg-secondary-100 text-secondary-800 rounded-lg">
              <PackagePlus className="w-5 h-5" />
            </span>
            <div>
              <h3 className="font-semibold text-eggtext text-base">
                Record Farm Purchase (Stock Inward)
              </h3>
              <p className="text-xs text-eggtext-muted">
                Logs purchase, updates payable ledger & adds crates to godown stock
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-eggtext-muted hover:text-eggtext rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Supplier */}
          <div>
            <label className="block text-xs font-semibold text-eggtext-muted mb-1">
              Supplier / Poultry Farm *
            </label>
            <select
              value={selectedSupplierId}
              onChange={(e) => setSelectedSupplierId(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-background border border-border rounded-xl focus:outline-none focus:border-secondary text-eggtext font-medium"
            >
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.farmLocation || 'Farm'}) — Payable: {formatCurrency(s.currentPayable, currencySymbol)}
                </option>
              ))}
            </select>
          </div>

          {/* Daily Mandi Rate Quick-Apply Hint */}
          {farmPurchasePerCrate > 0 && (
            <div className="flex items-center justify-between px-3 py-1.5 bg-secondary-50/60 border border-secondary-200/50 rounded-xl text-xs">
              <span className="text-eggtext-muted font-medium">
                Today's Mandi Farm Rate:
              </span>
              <button
                type="button"
                onClick={() => applyMandiRate(farmPurchasePerCrate)}
                className="text-secondary font-bold hover:underline cursor-pointer"
              >
                Use {formatCurrency(farmPurchasePerCrate, currencySymbol)} / crate
              </button>
            </div>
          )}

          {/* Crates & Rate Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-start">
            <div className="flex flex-col">
              <label className="text-xs font-semibold text-eggtext-muted mb-1.5 h-5 flex items-center whitespace-nowrap overflow-hidden text-ellipsis">
                Quantity (Crates) *
              </label>
              <input
                type="number"
                min="1"
                required
                value={cratesCount}
                onChange={(e) => setCratesCount(e.target.value === '' ? '' : Math.max(0, parseInt(e.target.value, 10) || 0))}
                placeholder="1"
                className="w-full h-11 px-3 py-2 text-base font-bold bg-background border border-border rounded-xl focus:outline-none focus:border-secondary text-eggtext text-right"
              />
              <span className="text-[11px] text-eggtext-muted mt-1.5 block whitespace-nowrap overflow-hidden text-ellipsis">
                = {totalEggs.toLocaleString()} egg pieces
              </span>
            </div>

            <div className="flex flex-col">
              <label className="text-xs font-semibold text-eggtext-muted mb-1.5 h-5 flex items-center whitespace-nowrap overflow-hidden text-ellipsis">
                Rate / Crate ({currencySymbol}) *
              </label>
              <input
                type="number"
                step="any"
                min="0.01"
                required
                value={ratePerCrate}
                onChange={handleRatePerCrateChange}
                placeholder="0.00"
                className="w-full h-11 px-3 py-2 text-base font-bold bg-background border border-border rounded-xl focus:outline-none focus:border-secondary text-eggtext text-right"
              />
              <span className="text-[11px] text-eggtext-muted mt-1.5 block whitespace-nowrap overflow-hidden text-ellipsis">
                1 Crate = {eggsPerCrate} eggs
              </span>
            </div>

            <div className="flex flex-col">
              <label className="text-xs font-semibold text-eggtext-muted mb-1.5 h-5 flex items-center whitespace-nowrap overflow-hidden text-ellipsis">
                Farm Rate / Egg ({currencySymbol}) *
              </label>
              <input
                type="number"
                step="any"
                min="0.01"
                required
                value={ratePerEgg}
                onChange={handleRatePerEggChange}
                placeholder="0.00"
                className="w-full h-11 px-3 py-2 text-base font-bold bg-background border border-border rounded-xl focus:outline-none focus:border-secondary text-eggtext text-right"
              />
              <span className="text-[11px] text-eggtext-muted mt-1.5 block whitespace-nowrap overflow-hidden text-ellipsis">
                Per piece rate
              </span>
            </div>
          </div>

          {/* Amount Calculation Banner */}
          <div className="p-3.5 rounded-xl bg-background border border-border space-y-1.5 text-xs">
            <div className="flex justify-between items-center text-sm font-bold text-eggtext">
              <span>Total Purchase Value:</span>
              <span className="text-secondary-800 text-base font-black">
                {formatCurrency(totalAmount, currencySymbol)}
              </span>
            </div>
            {totalAmount > 0 && (
              <div className="flex justify-between items-center text-[11px] text-eggtext-muted border-t border-border/50 pt-1">
                <span>Effective Rate:</span>
                <span className="font-semibold text-eggtext">
                  {numCrates} Crates × {formatCurrency(numCrateRate, currencySymbol)} ({totalEggs.toLocaleString()} eggs @ {formatCurrency(numEggRate, currencySymbol)}/egg)
                </span>
              </div>
            )}
            <div className="flex justify-between items-center text-eggtext-muted">
              <span>Current Supplier Payable:</span>
              <span>{formatCurrency(selectedSupplier?.currentPayable || 0, currencySymbol)}</span>
            </div>
          </div>

          {/* Paid Now & Due */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-eggtext-muted mb-1">
                Paid Amount Now ({currencySymbol})
              </label>
              <input
                type="number"
                step="any"
                min="0"
                max={totalAmount}
                value={paidAmount}
                onChange={(e) => setPaidAmount(e.target.value)}
                className="w-full px-3 py-2 text-sm font-bold bg-background border border-border rounded-xl focus:outline-none focus:border-secondary text-eggtext"
              />
              <div className="flex gap-1 mt-1">
                <button
                  type="button"
                  onClick={() => setPaidAmount(totalAmount)}
                  className="text-[10px] text-secondary font-medium hover:underline"
                >
                  Pay Full
                </button>
                <span className="text-eggtext-muted text-[10px]">&bull;</span>
                <button
                  type="button"
                  onClick={() => setPaidAmount(0)}
                  className="text-[10px] text-danger font-medium hover:underline"
                >
                  Full Credit
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-eggtext-muted mb-1">
                Remaining Due on Purchase
              </label>
              <div className="px-3 py-2 bg-background border border-border rounded-xl text-sm font-bold text-danger">
                {formatCurrency(dueAmount, currencySymbol)}
              </div>
              <span className="text-[10px] text-eggtext-muted mt-1 block">
                Status: <strong className="uppercase">{paymentStatus}</strong>
              </span>
            </div>
          </div>

          {/* Logistics Details */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-eggtext-muted mb-1">
                Truck / Vehicle #
              </label>
              <input
                type="text"
                value={vehicleNumber}
                onChange={(e) => setVehicleNumber(e.target.value)}
                placeholder="e.g. TN-28-AH-9912"
                className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:outline-none focus:border-secondary text-eggtext"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-eggtext-muted mb-1">
                Batch Lot #
              </label>
              <input
                type="text"
                value={batchLot}
                onChange={(e) => setBatchLot(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:outline-none focus:border-secondary text-eggtext"
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold text-eggtext-muted mb-1">
              Notes / Delivery Memo
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Morning layer harvest, clean white eggs"
              className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:outline-none focus:border-secondary text-eggtext"
            />
          </div>

          {/* Actions */}
          <div className="pt-4 border-t border-border flex justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-eggtext-muted hover:text-eggtext"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center space-x-2 px-5 py-2.5 bg-secondary text-white rounded-xl text-sm font-semibold hover:bg-secondary-600 transition shadow-sm disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>Record Purchase & Inward Stock</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
