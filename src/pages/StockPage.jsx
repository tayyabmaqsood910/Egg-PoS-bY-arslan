import React, { useState, useMemo } from 'react';
import {
  Package,
  Layers,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  PlusCircle,
  Truck,
  History,
  RotateCcw,
  CheckCircle,
  Trash2,
} from 'lucide-react';
import { useApp } from '../hooks/useApp';
import { useLanguage } from '../hooks/useLanguage';
import { formatCurrency, formatDate, formatDateTime, eggBreakdown } from '../utils/formatters';
import { WastageModal } from '../components/stock/WastageModal';
import { RoleGuard } from '../components/common/RoleGuard';
import { USER_ROLES } from '../constants/roles';

export const StockPage = ({ onNewPurchase }) => {
  const {
    stock,
    stockHistory,
    wastageLogs,
    eggsPerTray,
    traysPerCrate,
    eggsPerCrate,
    deleteStockHistoryEntry,
  } = useApp();

  const { t, isUrdu } = useLanguage();

  const [wastageModalOpen, setWastageModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('history'); // 'history' | 'wastage'

  // Conversion metrics
  const totalPieces = stock?.totalEggs || 0;
  const crates = Math.floor(totalPieces / eggsPerCrate);
  const remPieces = totalPieces % eggsPerCrate;
  const trays = Math.floor(remPieces / eggsPerTray);
  const loosePcs = remPieces % eggsPerTray;

  return (
    <div className="space-y-6">
      {/* Modal */}
      {wastageModalOpen && (
        <WastageModal onClose={() => setWastageModalOpen(false)} />
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-eggtext tracking-tight">
            {isUrdu ? 'گودام اسٹاک اور انوینٹری رجسٹر' : 'Godown Egg Stock & Inventory'}
          </h2>
          <p className="text-sm text-eggtext-muted">
            {isUrdu ? 'پیٹی، ٹرے اور انڈوں کا خودکار حساب کتاب اور ٹوٹ پھوٹ' : 'Auto-converted wholesale crates, trays & pieces inventory'}
          </p>
        </div>
        <div className="flex items-center space-x-2 rtl:space-x-reverse">
          <button
            onClick={() => setWastageModalOpen(true)}
            className="flex items-center space-x-1.5 rtl:space-x-reverse px-3.5 py-2 bg-danger-50 text-danger border border-danger-200 rounded-xl text-xs font-semibold hover:bg-danger-100 transition"
          >
            <AlertTriangle className="w-4 h-4" />
            <span>{isUrdu ? 'ٹوٹے انڈے درج کریں' : 'Log Breakage / Wastage'}</span>
          </button>
          <button
            onClick={onNewPurchase}
            className="flex items-center space-x-1.5 rtl:space-x-reverse px-4 py-2 bg-primary text-white rounded-xl text-xs font-semibold hover:bg-primary-600 transition shadow-sm"
          >
            <Truck className="w-4 h-4" />
            <span>{isUrdu ? '+ فارم سے مال کی آمد' : 'Stock Inward (Purchase)'}</span>
          </button>
        </div>
      </div>

      {/* Stock Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Crates */}
        <div className="egg-card p-5 border-l-4 rtl:border-l-0 rtl:border-r-4 border-l-primary rtl:border-r-primary">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-bold tracking-wider text-eggtext-muted">
              {isUrdu ? 'گودام میں موجود پیٹیاں' : 'Crates in Godown'}
            </span>
            <div className="w-8 h-8 rounded-lg bg-primary-100 text-primary-700 flex items-center justify-center">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <h3 className="text-3xl font-extrabold text-eggtext">{crates}</h3>
            <p className="text-xs text-eggtext-muted mt-1">
              @ {traysPerCrate} {isUrdu ? 'ٹرے' : 'trays'} ({eggsPerCrate} {isUrdu ? 'دانے' : 'pcs'}) {isUrdu ? 'فی پیٹی' : 'per crate'}
            </p>
          </div>
        </div>

        {/* Loose Trays */}
        <div className="egg-card p-5 border-l-4 rtl:border-l-0 rtl:border-r-4 border-l-secondary rtl:border-r-secondary">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-bold tracking-wider text-eggtext-muted">
              {isUrdu ? 'کھلی ٹرے' : 'Trays (Loose / Partial)'}
            </span>
            <div className="w-8 h-8 rounded-lg bg-secondary-100 text-secondary-800 flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <h3 className="text-3xl font-extrabold text-secondary-800">{trays}</h3>
            <p className="text-xs text-eggtext-muted mt-1">
              + {loosePcs} {isUrdu ? 'کھلے دانے کاؤنٹر پر' : 'loose pieces on counter'}
            </p>
          </div>
        </div>

        {/* Total Pieces */}
        <div className="egg-card p-5 border-l-4 rtl:border-l-0 rtl:border-r-4 border-l-primary-700 rtl:border-r-primary-700">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-bold tracking-wider text-eggtext-muted">
              {isUrdu ? 'کل موجودہ انڈے' : 'Total Egg Count'}
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-900 flex items-center justify-center">
              <CheckCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <h3 className="text-3xl font-extrabold text-primary-700">
              {totalPieces.toLocaleString()}
            </h3>
            <p className="text-xs text-eggtext-muted mt-1">
              {isUrdu ? 'انڈے گودام میں موجود' : 'Individual eggs in warehouse'}
            </p>
          </div>
        </div>

        {/* Broken Eggs Today */}
        <div className="egg-card p-5 border-l-4 rtl:border-l-0 rtl:border-r-4 border-l-danger rtl:border-r-danger">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-bold tracking-wider text-eggtext-muted">
              {isUrdu ? 'آج کے ٹوٹے انڈے (نقصان)' : 'Broken / Spoilage Today'}
            </span>
            <div className="w-8 h-8 rounded-lg bg-danger-100 text-danger flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <h3 className="text-3xl font-extrabold text-danger">
              {stock?.brokenEggsToday || 0}
            </h3>
            <p className="text-xs text-eggtext-muted mt-1">
              {isUrdu ? 'ٹوٹ پھوٹ کھاتہ میں درج' : 'Logged to damage ledger'}
            </p>
          </div>
        </div>
      </div>

      {/* Tabs: Stock History vs Wastage Logs */}
      <div className="egg-card p-6">
        <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
          <div className="flex items-center space-x-2 rtl:space-x-reverse">
            <button
              onClick={() => setActiveTab('history')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeTab === 'history'
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-eggtext-muted hover:text-eggtext'
              }`}
            >
              {isUrdu ? 'اسٹاک آمد و رفت ہسٹری' : 'Stock Movement History'}
            </button>
            <button
              onClick={() => setActiveTab('wastage')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeTab === 'wastage'
                  ? 'bg-danger text-white shadow-sm'
                  : 'text-eggtext-muted hover:text-eggtext'
              }`}
            >
              {isUrdu ? `ٹوٹ پھوٹ ریکارڈ (${wastageLogs.length})` : `Damage & Breakage Logs (${wastageLogs.length})`}
            </button>
          </div>
          <span className="text-xs text-eggtext-muted">
            {isUrdu ? 'بلوں اور خریداری کے ساتھ خودکار ہم آہنگ' : 'Auto-synchronized with bills & purchases'}
          </span>
        </div>

        {activeTab === 'history' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left rtl:text-right text-xs">
              <thead>
                <tr className="border-b border-border bg-background text-[11px] text-eggtext-muted uppercase font-semibold">
                  <th className="py-2.5 px-3">{isUrdu ? 'تاریخ و وقت' : 'Timestamp'}</th>
                  <th className="py-2.5 px-3">{isUrdu ? 'قسم' : 'Type'}</th>
                  <th className="py-2.5 px-3">{isUrdu ? 'حوالہ / انوائس #' : 'Ref / Invoice #'}</th>
                  <th className="py-2.5 px-3">{isUrdu ? 'فارم / گاہک' : 'Source / Destination'}</th>
                  <th className="py-2.5 px-3 text-right rtl:text-left">{isUrdu ? 'پیٹی' : 'Crates'}</th>
                  <th className="py-2.5 px-3 text-right rtl:text-left">{isUrdu ? 'ٹرے' : 'Trays'}</th>
                  <th className="py-2.5 px-3 text-right rtl:text-left">{isUrdu ? 'تعداد میں تبدیلی' : 'Pieces Delta'}</th>
                  <th className="py-2.5 px-3 text-right rtl:text-left">{isUrdu ? 'باقی اسٹاک' : 'Running Stock'}</th>
                  <th className="py-2.5 px-3 text-right rtl:text-left">{isUrdu ? 'عمل' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {stockHistory.map((log) => {
                  const isInward = log.piecesChanged > 0;
                  const isWastage = log.type === 'breakageWastage';
                  return (
                    <tr key={log.id} className="hover:bg-primary-50/20 transition">
                      <td className="py-3 px-3 text-eggtext-muted whitespace-nowrap font-medium">
                        {formatDateTime(log.timestamp)}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            isInward
                              ? 'bg-secondary-100 text-secondary-800'
                              : isWastage
                              ? 'bg-danger-100 text-danger'
                              : 'bg-primary-100 text-primary-800'
                          }`}
                        >
                          {isInward
                            ? (isUrdu ? 'آمد خریداری' : 'Inward Purchase')
                            : isWastage
                            ? (isUrdu ? 'ٹوٹ پھوٹ' : 'Breakage')
                            : (isUrdu ? 'فروخت سیل' : 'Outward Sale')}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-semibold text-eggtext">
                        {log.referenceNumber}
                      </td>
                      <td className="py-3 px-3 text-eggtext font-medium">
                        {log.sourceOrDestination}
                      </td>
                      <td className="py-3 px-3 text-right rtl:text-left text-eggtext-muted">
                        {log.cratesEquivalent > 0 ? log.cratesEquivalent : '-'}
                      </td>
                      <td className="py-3 px-3 text-right rtl:text-left text-eggtext-muted">
                        {log.traysEquivalent > 0 ? log.traysEquivalent : '-'}
                      </td>
                      <td
                        className={`py-3 px-3 text-right rtl:text-left font-bold ${
                          isInward ? 'text-secondary-800' : 'text-danger'
                        }`}
                      >
                        {isInward ? `+${log.piecesChanged.toLocaleString()}` : log.piecesChanged.toLocaleString()}
                      </td>
                      <td className="py-3 px-3 text-right rtl:text-left font-bold text-eggtext">
                        {log.runningStockPieces?.toLocaleString() || '-'}
                      </td>
                      <td className="py-3 px-3 text-right rtl:text-left">
                        <RoleGuard allow={[USER_ROLES.OWNER]}>
                          <button
                            type="button"
                            onClick={async () => {
                              if (!window.confirm(isUrdu ? 'اسٹاک اندراج حذف کریں؟' : 'Delete this stock transaction?')) return;
                              try {
                                await deleteStockHistoryEntry(log.id);
                              } catch (err) {
                                alert(err.message);
                              }
                            }}
                            className="p-1.5 text-danger-400 hover:text-danger rounded-lg"
                            title={isUrdu ? 'حذف' : 'Delete'}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </RoleGuard>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left rtl:text-right text-xs">
              <thead>
                <tr className="border-b border-border bg-background text-[11px] text-eggtext-muted uppercase font-semibold">
                  <th className="py-2.5 px-3">{isUrdu ? 'تاریخ و وقت' : 'Timestamp'}</th>
                  <th className="py-2.5 px-3">{isUrdu ? 'وجہ / تفصیل' : 'Cause / Category'}</th>
                  <th className="py-2.5 px-3">{isUrdu ? 'لاٹ / بیج #' : 'Batch / Lot #'}</th>
                  <th className="py-2.5 px-3">{isUrdu ? 'درج کنندہ' : 'Reported By'}</th>
                  <th className="py-2.5 px-3 text-right rtl:text-left">{isUrdu ? 'ٹوٹے انڈے' : 'Broken Pieces'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {wastageLogs.map((w) => (
                  <tr key={w.id} className="hover:bg-danger-50/20 transition">
                    <td className="py-3 px-3 text-eggtext-muted font-medium whitespace-nowrap">
                      {formatDateTime(w.timestamp)}
                    </td>
                    <td className="py-3 px-3 font-medium text-eggtext">{w.cause}</td>
                    <td className="py-3 px-3 text-eggtext-muted">{w.batchLotNumber || '-'}</td>
                    <td className="py-3 px-3 text-eggtext-muted">{w.reportedBy || (isUrdu ? 'عملہ' : 'Staff')}</td>
                    <td className="py-3 px-3 text-right rtl:text-left font-bold text-danger">
                      {w.brokenPieces} {isUrdu ? 'دانے' : 'pcs'}
                    </td>
                  </tr>
                ))}
                {wastageLogs.length === 0 && (
                  <tr>
                    <td colSpan={5} className="text-center py-8 text-eggtext-muted">
                      {isUrdu ? 'آج کوئی ٹوٹے انڈے رپورٹ نہیں ہوئے۔' : 'No breakage logs reported today.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
