import React, { useState, useMemo } from 'react';
import {
  Truck,
  Plus,
  Phone,
  MapPin,
  PackagePlus,
  ChevronRight,
  Search,
  Pencil,
  Trash2,
} from 'lucide-react';
import { useApp } from '../hooks/useApp';
import { useLanguage } from '../hooks/useLanguage';
import { useAuth } from '../hooks/useAuth';
import { formatCurrency } from '../utils/formatters';
import { SupplierModal } from '../components/suppliers/SupplierModal';
import { PurchaseModal } from '../components/suppliers/PurchaseModal';
import { SupplierPaymentModal } from '../components/suppliers/SupplierPaymentModal';

export const SupplierListPage = ({ onSelectSupplier }) => {
  const { suppliers, currencySymbol, totalPayables, deleteSupplier } = useApp();
  const { isUrdu } = useLanguage();
  const { isOwner } = useAuth();

  const [supplierModalOpen, setSupplierModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);
  const [purchaseModalOpen, setPurchaseModalOpen] = useState(false);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [activeSupplierForPurchase, setActiveSupplierForPurchase] = useState(null);
  const [activeSupplierForPayment, setActiveSupplierForPayment] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredSuppliers = useMemo(() => {
    return suppliers.filter((s) => {
      const q = searchQuery.toLowerCase();
      return (
        s.name.toLowerCase().includes(q) ||
        (s.contactPerson && s.contactPerson.toLowerCase().includes(q)) ||
        (s.phone && s.phone.includes(q)) ||
        (s.farmLocation && s.farmLocation.toLowerCase().includes(q))
      );
    });
  }, [suppliers, searchQuery]);

  const handleOpenPurchase = (e, supplier) => {
    e.stopPropagation();
    setActiveSupplierForPurchase(supplier);
    setPurchaseModalOpen(true);
  };

  const handleOpenPayment = (e, supplier) => {
    e.stopPropagation();
    setActiveSupplierForPayment(supplier);
    setPaymentModalOpen(true);
  };

  const handleOpenAdd = () => {
    setEditingSupplier(null);
    setSupplierModalOpen(true);
  };

  const handleOpenEdit = (e, supplier) => {
    e.stopPropagation();
    setEditingSupplier(supplier);
    setSupplierModalOpen(true);
  };

  const handleDeleteSupplier = async (e, supplier) => {
    e.stopPropagation();
    if (
      !window.confirm(
        isUrdu
          ? `${supplier.name} حذف کریں؟ فارم کی تفصیل ہٹ جائے گی۔`
          : `Delete farm "${supplier.name}"? This removes the supplier record.`
      )
    ) {
      return;
    }
    try {
      await deleteSupplier(supplier.id);
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Modals */}
      {supplierModalOpen && (
        <SupplierModal
          supplier={editingSupplier}
          onClose={() => {
            setSupplierModalOpen(false);
            setEditingSupplier(null);
          }}
        />
      )}
      {purchaseModalOpen && (
        <PurchaseModal
          supplier={activeSupplierForPurchase}
          onClose={() => {
            setPurchaseModalOpen(false);
            setActiveSupplierForPurchase(null);
          }}
        />
      )}
      {paymentModalOpen && (
        <SupplierPaymentModal
          supplier={activeSupplierForPayment}
          onClose={() => {
            setPaymentModalOpen(false);
            setActiveSupplierForPayment(null);
          }}
        />
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-eggtext tracking-tight">
            {isUrdu ? 'پولٹری فارمز اور سپلائرز کھاتہ' : 'Layer Poultry Farms & Suppliers'}
          </h2>
          <p className="text-sm text-eggtext-muted">
            {isUrdu ? 'انڈہ پروڈیوسرز، فارم سے مال کی آمد اور ادائیگیوں کا رجسٹر' : 'Manage wholesale egg producers, inward consignments, and payables ledger'}
          </p>
        </div>
        <div className="flex items-center space-x-2 rtl:space-x-reverse">
          <button
            onClick={() => {
              setActiveSupplierForPayment(null);
              setPaymentModalOpen(true);
            }}
            className="flex items-center space-x-1.5 rtl:space-x-reverse px-3.5 py-2 bg-success-700 text-white rounded-xl text-xs font-bold hover:bg-success-800 transition shadow-sm cursor-pointer"
          >
            <span>{isUrdu ? 'فارم کو ادائیگی' : 'Pay Farm'}</span>
          </button>
          <button
            onClick={() => {
              setActiveSupplierForPurchase(null);
              setPurchaseModalOpen(true);
            }}
            className="flex items-center space-x-1.5 rtl:space-x-reverse px-3.5 py-2 bg-secondary text-white rounded-xl text-xs font-semibold hover:bg-secondary-600 transition shadow-sm cursor-pointer"
          >
            <PackagePlus className="w-4 h-4" />
            <span>{isUrdu ? '+ مال آمد درج کریں' : 'New Purchase Entry'}</span>
          </button>
          <button
            onClick={handleOpenAdd}
            className="flex items-center space-x-1.5 rtl:space-x-reverse px-3.5 py-2 bg-primary text-white rounded-xl text-xs font-semibold hover:bg-primary-600 transition shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{isUrdu ? '+ نیا فارم / سپلائر' : 'Add Supplier'}</span>
          </button>
        </div>
      </div>

      {/* KPI & Search Bar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="md:col-span-2 egg-card p-4 flex items-center">
          <div className="relative w-full">
            <Search className={`w-4 h-4 absolute top-1/2 -translate-y-1/2 text-eggtext-muted ${isUrdu ? 'right-3' : 'left-3'}`} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isUrdu ? 'فارم کا نام، رابطہ کار، لوکیشن تلاش کریں...' : 'Search farm name, contact person, location...'}
              className={`w-full py-2 text-sm bg-background border border-border rounded-xl focus:outline-none focus:border-secondary text-eggtext ${isUrdu ? 'pr-9 pl-4' : 'pl-9 pr-4'}`}
            />
          </div>
        </div>

        <div className="egg-card p-4 flex items-center justify-between border-l-4 rtl:border-l-0 rtl:border-r-4 border-l-secondary rtl:border-r-secondary">
          <div>
            <span className="text-[10px] uppercase font-bold tracking-wider text-eggtext-muted">
              {isUrdu ? 'فارمز کو کل واجب الادا رقم' : 'Total Farm Payables'}
            </span>
            <h3 className="text-xl font-bold text-secondary-800">
              {formatCurrency(totalPayables, currencySymbol)}
            </h3>
          </div>
          <div className="w-9 h-9 rounded-xl bg-secondary-100 text-secondary-800 flex items-center justify-center">
            <Truck className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Supplier Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredSuppliers.map((supplier) => {
          const isPayable = (supplier.currentPayable || 0) > 0;
          return (
            <div
              key={supplier.id}
              onClick={() => onSelectSupplier(supplier.id)}
              className="egg-card-interactive p-5 flex flex-col justify-between cursor-pointer"
            >
              <div>
                <div className="flex items-start justify-between">
                  <div className="pr-2 rtl:pr-0 rtl:pl-2">
                    <h3 className="font-bold text-base text-eggtext">
                      {supplier.name}
                    </h3>
                    {supplier.contactPerson && (
                      <p className="text-xs text-eggtext-muted mt-0.5">
                        {isUrdu ? 'رابطہ کار:' : 'Contact:'} {supplier.contactPerson}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {isOwner && (
                      <>
                        <button
                          type="button"
                          onClick={(e) => handleOpenEdit(e, supplier)}
                          title={isUrdu ? 'فارم کی تفصیل تبدیل کریں' : 'Edit farm'}
                          className="p-1.5 rounded-lg bg-background text-eggtext-muted hover:text-secondary-800 hover:bg-secondary-50 transition cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleDeleteSupplier(e, supplier)}
                          title={isUrdu ? 'فارم حذف کریں' : 'Delete farm'}
                          className="p-1.5 rounded-lg bg-danger-50 text-danger hover:bg-danger-100 transition cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                    <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-secondary-100 text-secondary-800 uppercase">
                      {isUrdu ? 'پولٹری فارم' : 'Producer'}
                    </span>
                  </div>
                </div>

                <div className="mt-3 space-y-1 text-xs text-eggtext-muted">
                  {supplier.phone && (
                    <p className="flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-secondary-600 shrink-0" />
                      <span>{supplier.phone}</span>
                    </p>
                  )}
                  {supplier.farmLocation && (
                    <p className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-secondary-600 shrink-0" />
                      <span>{supplier.farmLocation}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-border flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase font-semibold text-eggtext-muted block">
                    {isUrdu ? 'واجب الادا بقایا' : 'Outstanding Payable'}
                  </span>
                  <span
                    className={`text-base font-bold ${
                      isPayable ? 'text-secondary-800' : 'text-success-600'
                    }`}
                  >
                    {formatCurrency(supplier.currentPayable || 0, currencySymbol)}
                  </span>
                </div>

                <div className="flex items-center space-x-1.5 rtl:space-x-reverse">
                  {isPayable && (
                    <button
                      onClick={(e) => handleOpenPayment(e, supplier)}
                      className="px-2.5 py-1 text-xs font-bold rounded-lg bg-success-50 text-success-700 border border-success-200 hover:bg-success-100 transition cursor-pointer"
                    >
                      {isUrdu ? 'ادائیگی' : 'Pay'}
                    </button>
                  )}
                  <button
                    onClick={(e) => handleOpenPurchase(e, supplier)}
                    className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-secondary-50 text-secondary-800 border border-secondary-200 hover:bg-secondary-100 transition cursor-pointer"
                  >
                    {isUrdu ? '+ مال آمد' : '+ Purchase'}
                  </button>
                  <div className="p-1.5 rounded-lg bg-background text-eggtext-muted">
                    <ChevronRight className="w-4 h-4 rtl:rotate-180" />
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
