import React, { useState } from 'react';
import { X, Save, Tag } from 'lucide-react';
import { useApp } from '../../hooks/useApp';
import { useLanguage } from '../../hooks/useLanguage';
import { useAuth } from '../../hooks/useAuth';
import { formatCurrency } from '../../utils/formatters';

export const RateBoardModal = ({ onClose }) => {
  const {
    rates,
    updateEggRates,
    eggsPerTray,
    eggsPerCrate,
    currencySymbol,
  } = useApp();

  const { isUrdu } = useLanguage();
  const { isOwner } = useAuth();

  const epc = eggsPerCrate || 360;
  const ept = eggsPerTray || 30;

  const toCrate = (perEgg) => Number(((Number(perEgg) || 0) * epc).toFixed(2));
  const toEgg = (perCrate) => Number(((Number(perCrate) || 0) / epc).toFixed(6));

  const [wholesaleCrate, setWholesaleCrate] = useState(() =>
    rates?.wholesalePerCrate != null ? Number(rates.wholesalePerCrate) : toCrate(rates?.wholesalePerEgg)
  );
  const [retailCrate, setRetailCrate] = useState(() =>
    rates?.retailPerCrate != null ? Number(rates.retailPerCrate) : toCrate(rates?.retailPerEgg)
  );
  const [farmPurchaseCrate, setFarmPurchaseCrate] = useState(() =>
    rates?.farmPurchasePerCrate != null ? Number(rates.farmPurchasePerCrate) : toCrate(rates?.farmPurchasePerEgg)
  );
  const [submitting, setSubmitting] = useState(false);

  const wholesalePerEgg = toEgg(wholesaleCrate);
  const retailPerEgg = toEgg(retailCrate);
  const farmPurchasePerEgg = toEgg(farmPurchaseCrate);
  const wholesaleTray = Number((wholesalePerEgg * ept).toFixed(2));
  const retailTray = Number((retailPerEgg * ept).toFixed(2));

  const spread = Number((retailPerEgg - wholesalePerEgg).toFixed(2));
  const spreadPercent =
    wholesalePerEgg > 0 ? ((spread / wholesalePerEgg) * 100).toFixed(1) : 0;
  const farmMargin = Number((wholesalePerEgg - farmPurchasePerEgg).toFixed(2));
  const crateSpread = Number((Number(retailCrate) - Number(wholesaleCrate)).toFixed(2));
  const farmCrateMargin = Number((Number(wholesaleCrate) - Number(farmPurchaseCrate)).toFixed(2));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isOwner) {
      alert(isUrdu ? 'صرف مالک ریٹ تبدیل کر سکتا ہے' : 'Only the owner can update rates.');
      return;
    }
    setSubmitting(true);
    try {
      await updateEggRates({
        wholesalePerEgg: Math.max(0, wholesalePerEgg),
        retailPerEgg: Math.max(0, retailPerEgg),
        farmPurchasePerEgg: Math.max(0, farmPurchasePerEgg),
        wholesalePerCrate: Math.max(0, Number(wholesaleCrate) || 0),
        retailPerCrate: Math.max(0, Number(retailCrate) || 0),
        farmPurchasePerCrate: Math.max(0, Number(farmPurchaseCrate) || 0),
      });
      onClose();
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-border overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-background">
          <div className="flex items-center space-x-2 rtl:space-x-reverse">
            <span className="p-1.5 bg-primary-100 text-primary-700 rounded-lg">
              <Tag className="w-5 h-5" />
            </span>
            <div>
              <h3 className="font-semibold text-eggtext text-base">
                {isUrdu ? 'آج کے منڈی انڈہ ریٹ بورڈ' : 'Daily Mandi Egg Rate Board'}
              </h3>
              <p className="text-xs text-eggtext-muted">
                {isUrdu
                  ? `آج کے لیے تھوک اور پرچون ریٹ فی پیٹی (${epc} انڈے) درج کریں`
                  : `Set Wholesale (Sale) & Retail crate rates (${epc} eggs per crate)`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-eggtext-muted hover:text-eggtext rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-primary-50/50 border border-primary-200">
              <label className="block text-xs font-bold text-primary-900 uppercase tracking-wider mb-1">
                {isUrdu ? `تھوک ریٹ / پیٹی *` : `Wholesale (Sale) Price / Crate *`}
              </label>
              <input
                type="number"
                step="1"
                min="0"
                required
                value={wholesaleCrate}
                onChange={(e) => setWholesaleCrate(e.target.value === '' ? '' : parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 text-xl font-extrabold bg-white border border-primary-300 rounded-lg text-primary-900 focus:outline-none focus:border-primary text-left"
              />
              <div className="mt-2 text-[11px] text-primary-800 space-y-0.5">
                <div className="flex justify-between">
                  <span>{isUrdu ? 'فی دانہ:' : 'Per egg:'}</span>
                  <strong>{formatCurrency(wholesalePerEgg, currencySymbol)}</strong>
                </div>
                <div className="flex justify-between">
                  <span>{isUrdu ? `فی ٹرے (${ept} انڈے):` : `Per tray (${ept} pcs):`}</span>
                  <strong>{formatCurrency(wholesaleTray, currencySymbol)}</strong>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-secondary-50/50 border border-secondary-200">
              <label className="block text-xs font-bold text-secondary-900 uppercase tracking-wider mb-1">
                {isUrdu ? 'پرچون ریٹ / پیٹی *' : 'Retail Price / Crate *'}
              </label>
              <input
                type="number"
                step="1"
                min="0"
                required
                value={retailCrate}
                onChange={(e) => setRetailCrate(e.target.value === '' ? '' : parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 text-xl font-extrabold bg-white border border-secondary-300 rounded-lg text-secondary-900 focus:outline-none focus:border-secondary text-left"
              />
              <div className="mt-2 text-[11px] text-secondary-800 space-y-0.5">
                <div className="flex justify-between">
                  <span>{isUrdu ? 'فی دانہ:' : 'Per egg:'}</span>
                  <strong>{formatCurrency(retailPerEgg, currencySymbol)}</strong>
                </div>
                <div className="flex justify-between">
                  <span>{isUrdu ? `فی ٹرے (${ept} انڈے):` : `Per tray (${ept} pcs):`}</span>
                  <strong>{formatCurrency(retailTray, currencySymbol)}</strong>
                </div>
              </div>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-background border border-border flex items-center justify-between gap-3">
            <div>
              <label className="block text-xs font-semibold text-eggtext">
                {isUrdu ? 'فارم سے مال خریداری ریٹ / پیٹی' : 'Farm Inward Purchase Cost / Crate'}
              </label>
              <span className="text-[11px] text-eggtext-muted">
                {isUrdu
                  ? `لیئر فارم سے فی پیٹی لاگت (${epc} انڈے)`
                  : `Base farm cost per crate (${epc} eggs)`}
              </span>
              <span className="block text-[11px] text-eggtext-muted mt-0.5">
                {isUrdu ? 'فی دانہ:' : 'Per egg:'} {formatCurrency(farmPurchasePerEgg, currencySymbol)}
              </span>
            </div>
            <div className="w-32 shrink-0">
              <input
                type="number"
                step="1"
                min="0"
                value={farmPurchaseCrate}
                onChange={(e) => setFarmPurchaseCrate(e.target.value === '' ? '' : parseFloat(e.target.value) || 0)}
                className="w-full px-2.5 py-1.5 text-sm font-bold bg-white border border-border rounded-lg text-left focus:outline-none focus:border-primary text-eggtext"
              />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-gradient-to-r from-surface to-background border border-border space-y-2 text-xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-eggtext-muted block">
              {isUrdu ? 'منافع اور مارجن کا تجزیہ' : 'Daily Pricing Spread & Margins'}
            </span>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <span className="text-eggtext-muted block text-[11px]">{isUrdu ? 'پرچون مارجن:' : 'Retail Markup Spread:'}</span>
                <span className="text-sm font-bold text-success-600">
                  +{formatCurrency(crateSpread, currencySymbol)} / {isUrdu ? 'پیٹی' : 'crate'} ({spreadPercent}%)
                </span>
              </div>
              <div>
                <span className="text-eggtext-muted block text-[11px]">{isUrdu ? 'تھوک کمیشن:' : 'Wholesale Trading Margin:'}</span>
                <span className="text-sm font-bold text-primary-700">
                  +{formatCurrency(farmCrateMargin, currencySymbol)} / {isUrdu ? 'پیٹی' : 'crate'}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-border flex justify-end space-x-3 rtl:space-x-reverse">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-eggtext-muted hover:text-eggtext cursor-pointer"
            >
              {isUrdu ? 'منسوخ' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center space-x-2 rtl:space-x-reverse px-5 py-2.5 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary-600 transition shadow-sm disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{isUrdu ? 'آج کے ریٹ لاگو کریں' : "Apply Today's Rates"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
