import React, { useState } from 'react';
import { X, AlertTriangle, Save } from 'lucide-react';
import { useApp } from '../../hooks/useApp';
import { useLanguage } from '../../hooks/useLanguage';

export const WastageModal = ({ onClose }) => {
  const { logWastage, eggsPerTray, traysPerCrate, stock } = useApp();
  const { t, isUrdu } = useLanguage();

  const [unitType, setUnitType] = useState('piece'); // 'piece' | 'tray'
  const [unitCount, setUnitCount] = useState('');
  const [cause, setCause] = useState(isUrdu ? 'ٹرانسپورٹ کے دوران ٹوٹ پھوٹ' : 'Transit vibration crack');
  const [batchLotNumber, setBatchLotNumber] = useState('');
  const [reportedBy, setReportedBy] = useState(isUrdu ? 'کاؤنٹر کلرک' : 'Counter Clerk');
  const [submitting, setSubmitting] = useState(false);

  // Compute pieces
  const pieces =
    unitType === 'tray'
      ? (parseFloat(unitCount) || 0) * eggsPerTray
      : parseInt(unitCount, 10) || 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!pieces || pieces <= 0) {
      alert(isUrdu ? 'براہ کرم ٹوٹے انڈوں کی درست تعداد درج کریں' : 'Please enter a valid number of broken egg pieces');
      return;
    }
    if (pieces > (stock?.totalEggs || 0)) {
      alert(isUrdu ? 'ٹوٹے انڈوں کی تعداد گودام کے کل اسٹاک سے زیادہ نہیں ہو سکتی' : 'Broken egg count cannot exceed total stock in hand');
      return;
    }

    setSubmitting(true);
    try {
      await logWastage({
        brokenPieces: pieces,
        cause,
        batchLotNumber,
        reportedBy,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-border overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-background">
          <div className="flex items-center space-x-2 rtl:space-x-reverse">
            <span className="p-1.5 bg-danger-100 text-danger rounded-lg">
              <AlertTriangle className="w-5 h-5" />
            </span>
            <h3 className="font-semibold text-eggtext text-base">
              {isUrdu ? 'ٹوٹے انڈے (نقصان) درج کریں' : 'Log Breakage / Wastage'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-eggtext-muted hover:text-eggtext rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="flex items-center p-1 bg-background rounded-xl border border-border">
            <button
              type="button"
              onClick={() => setUnitType('piece')}
              className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition ${
                unitType === 'piece'
                  ? 'bg-primary text-white shadow-xs'
                  : 'text-eggtext-muted hover:text-eggtext'
              }`}
            >
              {isUrdu ? 'دانے (انڈے)' : 'Individual Pieces'}
            </button>
            <button
              type="button"
              onClick={() => setUnitType('tray')}
              className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition ${
                unitType === 'tray'
                  ? 'bg-primary text-white shadow-xs'
                  : 'text-eggtext-muted hover:text-eggtext'
              }`}
            >
              {isUrdu ? `مکمل ٹرے (${eggsPerTray} انڈے)` : `Whole Trays (${eggsPerTray} eggs)`}
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-eggtext-muted mb-1">
              {isUrdu ? (unitType === 'tray' ? 'ٹوٹے انڈوں کی ٹرے کی تعداد *' : 'ٹوٹے انڈوں کی تعداد (دانے) *') : (unitType === 'tray' ? 'Number of Trays Broken *' : 'Number of Egg Pieces Broken *')}
            </label>
            <input
              type="number"
              min="1"
              required
              value={unitCount}
              onChange={(e) => setUnitCount(e.target.value)}
              placeholder="e.g. 15"
              className="w-full px-3 py-2 text-base font-bold bg-background border border-border rounded-xl focus:outline-none focus:border-danger text-eggtext"
            />
            {unitType === 'tray' && pieces > 0 && (
              <span className="text-xs text-danger font-semibold mt-1 block">
                = {pieces.toLocaleString()} {isUrdu ? 'دانے اسٹاک سے منہا ہوں گے' : 'pieces deducted from inventory'}
              </span>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-eggtext-muted mb-1">
              {isUrdu ? 'نقصان کی وجہ' : 'Damage Cause'}
            </label>
            <input
              type="text"
              value={cause}
              onChange={(e) => setCause(e.target.value)}
              placeholder={isUrdu ? 'مثلاً لوڈنگ کے دوران گرا' : 'e.g. Broken in transit / handling'}
              className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:outline-none focus:border-primary text-eggtext"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-eggtext-muted mb-1">
                {isUrdu ? 'لاٹ / چالان نمبر' : 'Lot / Consignment #'}
              </label>
              <input
                type="text"
                value={batchLotNumber}
                onChange={(e) => setBatchLotNumber(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:outline-none focus:border-primary text-eggtext"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-eggtext-muted mb-1">
                {isUrdu ? 'درج کنندہ (عملہ)' : 'Reported By'}
              </label>
              <input
                type="text"
                value={reportedBy}
                onChange={(e) => setReportedBy(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:outline-none focus:border-primary text-eggtext"
              />
            </div>
          </div>

          {/* Form Actions */}
          <div className="pt-4 border-t border-border flex justify-end space-x-3 rtl:space-x-reverse">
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
              className="flex items-center space-x-2 rtl:space-x-reverse px-5 py-2 bg-danger text-white rounded-xl text-sm font-semibold hover:bg-danger-600 transition shadow-sm disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{isUrdu ? 'ٹوٹ پھوٹ درج کریں' : 'Log Breakage'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
