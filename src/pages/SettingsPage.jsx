import React, { useState } from 'react';
import {
  Settings,
  Building,
  Scale,
  Printer,
  Shield,
  Smartphone,
  Download,
  Upload,
  Save,
  CheckCircle,
  Tag,
  Languages,
  Plus,
  Pencil,
  RotateCcw,
} from 'lucide-react';
import { useApp } from '../hooks/useApp';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { dbService } from '../services/dbService';

export const SettingsPage = () => {
  const {
    business,
    updateBusinessProfile,
    activeSessions,
    staff,
    showToast,
    saveStaffMember,
    resetOperationalDataKeepCustomers,
  } = useApp();

  const { currentUser, isOwner } = useAuth();
  const { language, setLanguage, isUrdu, t } = useLanguage();

  const [formData, setFormData] = useState({
    name: business?.name || '',
    tagline: business?.tagline || '',
    phone: business?.phone || '',
    address: business?.address || '',
    city: business?.city || '',
    gstin: business?.gstin || '',
    upiId: business?.upiId || '',
    bankDetails: business?.bankDetails || '',
    receiptFooterNote: business?.receiptFooterNote || '',
    eggsPerTray: business?.eggsPerTray || 30,
    traysPerCrate: business?.traysPerCrate || 12,
    currencySymbol: business?.currencySymbol || 'Rs. ',
    currencyCode: business?.currencyCode || 'PKR',
    defaultRateType: business?.defaultRateType || 'wholesale',
    wholesalePerEgg: business?.rates?.wholesalePerEgg !== undefined ? business.rates.wholesalePerEgg : 0,
    retailPerEgg: business?.rates?.retailPerEgg !== undefined ? business.rates.retailPerEgg : 0,
    farmPurchasePerEgg: business?.rates?.farmPurchasePerEgg !== undefined ? business.rates.farmPurchasePerEgg : 0,
  });

  const [saving, setSaving] = useState(false);
  const [editingStaffId, setEditingStaffId] = useState(null);
  const [staffForm, setStaffForm] = useState({
    name: '',
    email: '',
    phone: '',
    pin: '',
    role: 'cashier',
  });
  const [resetting, setResetting] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!isOwner) {
      alert(isUrdu ? 'صرف ایڈمن / مالک کاروباری ترتیبات تبدیل کر سکتے ہیں۔' : 'Permission denied: Only Owner/Admin can modify system configurations and rates.');
      return;
    }
    setSaving(true);
    try {
      const { wholesalePerEgg, retailPerEgg, farmPurchasePerEgg, ...profileData } = formData;
      await updateBusinessProfile({
        ...profileData,
        rates: {
          ...(business?.rates || {}),
          wholesalePerEgg: Math.max(0, parseFloat(wholesalePerEgg) || 0),
          retailPerEgg: Math.max(0, parseFloat(retailPerEgg) || 0),
          farmPurchasePerEgg: Math.max(0, parseFloat(farmPurchasePerEgg) || 0),
          wholesalePerCrate: Math.max(0, (parseFloat(wholesalePerEgg) || 0) * (formData.eggsPerTray || 30) * (formData.traysPerCrate || 12)),
          retailPerCrate: Math.max(0, (parseFloat(retailPerEgg) || 0) * (formData.eggsPerTray || 30) * (formData.traysPerCrate || 12)),
          farmPurchasePerCrate: Math.max(0, (parseFloat(farmPurchasePerEgg) || 0) * (formData.eggsPerTray || 30) * (formData.traysPerCrate || 12)),
          lastUpdated: new Date().toISOString(),
        },
      });
      showToast(isUrdu ? 'ترتیبات کامیابی سے محفوظ ہو گئیں!' : 'Settings updated successfully!', 'success');
    } finally {
      setSaving(false);
    }
  };

  const handleExportBackup = () => {
    const json = dbService.exportBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `EggLedger_Backup_${Date.now()}.json`;
    a.click();
    showToast(isUrdu ? 'بیک اپ فائل ڈاؤن لوڈ ہو گئی' : 'Database backup exported to JSON!', 'success');
  };

  const handleImportBackup = (e) => {
    if (!isOwner) {
      alert(isUrdu ? 'صرف مالک / ایڈمن ڈیٹا بیس بیک اپ بحال کر سکتے ہیں۔' : 'Permission denied: Only Owner/Admin can restore or overwrite database from backup.');
      return;
    }
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result;
      const success = dbService.importBackupJson(content);
      if (success) {
        showToast(isUrdu ? 'بیک اپ کامیابی سے بحال ہو گیا!' : 'Backup restored successfully!', 'success');
        window.location.reload();
      } else {
        alert(isUrdu ? 'فائل درست نہیں ہے' : 'Failed to parse backup JSON file. Ensure it is a valid EggLedger export.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const openStaffEditor = (member = null) => {
    if (!isOwner) return;
    if (member) {
      setEditingStaffId(member.id);
      setStaffForm({
        name: member.name || '',
        email: member.email || '',
        phone: member.phone || '',
        pin: member.pin || '',
        role: member.role || 'cashier',
      });
    } else {
      setEditingStaffId('new');
      setStaffForm({
        name: '',
        email: '',
        phone: '',
        pin: '2222',
        role: 'cashier',
      });
    }
  };

  const handleSaveStaff = async (e) => {
    e.preventDefault();
    if (!isOwner) return;
    if (!staffForm.name.trim()) {
      alert(isUrdu ? 'عملے کا نام درج کریں' : 'Enter a staff name');
      return;
    }
    try {
      await saveStaffMember({
        id: editingStaffId === 'new' ? undefined : editingStaffId,
        name: staffForm.name.trim(),
        email: (staffForm.email || '').trim().toLowerCase(),
        phone: staffForm.phone.trim(),
        pin: String(staffForm.pin || '').trim() || '2222',
        role: staffForm.role === 'owner' ? 'owner' : 'cashier',
        canEditPastBills: staffForm.role === 'owner',
        canDeleteBills: staffForm.role === 'owner',
        isActive: true,
      });
      setEditingStaffId(null);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleResetKeepCustomers = async () => {
    if (!isOwner) return;
    const ok = window.confirm(
      isUrdu
        ? 'تمام بل، ادائیگیاں، اسٹاک، اخراجات اور بقایا جات صفر ہو جائیں گے۔ گاہکوں کی فہرست برقرار رہے گی۔ جاری رکھیں؟'
        : 'This will zero all bills, payments, stock, expenses and balances. Customer names and details will be kept. Continue?'
    );
    if (!ok) return;
    setResetting(true);
    try {
      await resetOperationalDataKeepCustomers();
    } catch (err) {
      alert(err.message);
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-eggtext tracking-tight">
          {isUrdu ? 'سسٹم اور کاروباری ترتیبات (Settings)' : 'System & Business Settings'}
        </h2>
        <p className="text-sm text-eggtext-muted">
          {isUrdu ? 'زبان کا انتخاب، پیٹی اور ٹرے کے پیمانے، کاروباری رسید کی تفصیلات اور ڈیٹا بیک اپ' : 'Configure egg unit conversions, language, receipt header, and backup'}
        </p>
      </div>

      {/* Language Preference Card (Top Priority) */}
      <div className="egg-card p-6 bg-gradient-to-r from-primary-50/40 via-surface to-secondary-50/30 border-primary-300">
        <div className="flex items-center space-x-2.5 rtl:space-x-reverse border-b border-border pb-3 mb-4">
          <Languages className="w-5 h-5 text-primary shrink-0" />
          <div>
            <h3 className="font-bold text-base text-eggtext">
              {isUrdu ? 'سسٹم کی زبان کا انتخاب (Language Selection)' : 'System Language Preference'}
            </h3>
            <p className="text-xs text-eggtext-muted">
              {isUrdu ? 'منڈی کے کاروبار اور منشیوں کی آسانی کے لیے مکمل اردو یا انگریزی میں استعمال کریں' : 'Switch entire POS application to Urdu or English for effortless use'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Urdu Option */}
          <button
            type="button"
            onClick={() => setLanguage('ur')}
            className={`p-4 rounded-xl border-2 text-right rtl:text-right transition flex flex-col justify-between ${isUrdu
                ? 'border-primary bg-primary-50/50 shadow-sm'
                : 'border-border bg-white hover:border-primary-300'
              }`}
          >
            <div className="flex items-center justify-between w-full mb-2">
              <span className="text-2xl">🇵🇰</span>
              <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${isUrdu ? 'bg-primary text-white' : 'bg-background text-eggtext-muted'}`}>
                {isUrdu ? 'فعال (Active)' : 'منتخب کریں'}
              </span>
            </div>
            <div>
              <h4 className="font-bold text-base text-eggtext">اردو (Urdu)</h4>
              <p className="text-xs text-eggtext-muted mt-1 leading-relaxed">
                آسان اور مکمل اردو انٹرفیس۔ پیٹی، ٹرے، دانے، کھاتہ، ادھار اور تھوک ریٹ منڈی کے اصطلاحات کے ساتھ۔
              </p>
            </div>
          </button>

          {/* English Option */}
          <button
            type="button"
            onClick={() => setLanguage('en')}
            className={`p-4 rounded-xl border-2 text-left rtl:text-left transition flex flex-col justify-between ${!isUrdu
                ? 'border-primary bg-primary-50/50 shadow-sm'
                : 'border-border bg-white hover:border-primary-300'
              }`}
          >
            <div className="flex items-center justify-between w-full mb-2">
              <span className="text-2xl">🇬🇧</span>
              <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${!isUrdu ? 'bg-primary text-white' : 'bg-background text-eggtext-muted'}`}>
                {!isUrdu ? 'Active' : 'Select'}
              </span>
            </div>
            <div>
              <h4 className="font-bold text-base text-eggtext">English</h4>
              <p className="text-xs text-eggtext-muted mt-1 leading-relaxed">
                Standard English wholesale billing interface with crates, trays, and customer khata management.
              </p>
            </div>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Business Profile & Unit Configuration Form */}
        <div className="lg:col-span-2 space-y-6">
          {/* Business Profile */}
          <div className="egg-card p-6">
            <div className="flex items-center space-x-2 rtl:space-x-reverse border-b border-border pb-3 mb-4">
              <Building className="w-5 h-5 text-primary" />
              <h3 className="font-bold text-base text-eggtext">
                {isUrdu ? 'کاروباری معلومات اور رسید کا ہیڈر' : 'Business Profile & Receipt Details'}
              </h3>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-eggtext-muted mb-1">
                    {isUrdu ? 'دکان / منڈی فرم کا نام *' : 'Business / Commission Shop Name *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-background border border-border rounded-xl focus:outline-none focus:border-primary text-eggtext font-medium"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-eggtext-muted mb-1">
                    {isUrdu ? 'کاروباری سلوگن / منڈی ٹائٹل' : 'Tagline / Mandi Title'}
                  </label>
                  <input
                    type="text"
                    value={formData.tagline}
                    onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-background border border-border rounded-xl focus:outline-none focus:border-primary text-eggtext"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-eggtext-muted mb-1">
                    {isUrdu ? 'موبائل / واٹس ایپ نمبر' : 'Phone / WhatsApp Number'}
                  </label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-background border border-border rounded-xl focus:outline-none focus:border-primary text-eggtext"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-eggtext-muted mb-1">
                    {isUrdu ? 'منڈی لائسنس / این ٹی این نمبر' : 'GSTIN / Mandi License NTN'}
                  </label>
                  <input
                    type="text"
                    value={formData.gstin}
                    onChange={(e) => setFormData({ ...formData, gstin: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-background border border-border rounded-xl focus:outline-none focus:border-primary text-eggtext"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-eggtext-muted mb-1">
                  {isUrdu ? 'منڈی کا پتہ اور لوکیشن' : 'Mandi Address & Location'}
                </label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-background border border-border rounded-xl focus:outline-none focus:border-primary text-eggtext"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-eggtext-muted mb-1">
                    {isUrdu ? 'بینک اکاؤنٹ کی تفصیل (رسید پر پرنٹ کے لیے)' : 'Bank Account Details (Printed on Due Notices)'}
                  </label>
                  <input
                    type="text"
                    value={formData.bankDetails}
                    onChange={(e) => setFormData({ ...formData, bankDetails: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:outline-none focus:border-primary text-eggtext"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-eggtext-muted mb-1">
                    {isUrdu ? 'ایزی پیسہ / جاز کیش نمبر' : 'EasyPaisa / JazzCash / UPI ID'}
                  </label>
                  <input
                    type="text"
                    value={formData.upiId}
                    onChange={(e) => setFormData({ ...formData, upiId: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:outline-none focus:border-primary text-eggtext"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-eggtext-muted mb-1">
                  {isUrdu ? 'رسید کے نیچے شکریہ کا پیغام' : 'Receipt Footer Note'}
                </label>
                <input
                  type="text"
                  value={formData.receiptFooterNote}
                  onChange={(e) =>
                    setFormData({ ...formData, receiptFooterNote: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs bg-background border border-border rounded-xl focus:outline-none focus:border-primary text-eggtext"
                />
              </div>

              {/* Unit Configuration Subsection */}
              <div className="pt-4 border-t border-border">
                <div className="flex items-center space-x-2 rtl:space-x-reverse mb-3">
                  <Scale className="w-4 h-4 text-primary" />
                  <h4 className="font-bold text-sm text-eggtext">
                    {isUrdu ? 'پیٹی اور ٹرے کی گنتی کے اصول' : 'Wholesale Egg Unit Conversions'}
                  </h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-eggtext-muted mb-1">
                      {isUrdu ? 'انڈے فی ٹرے' : 'Pieces Per Tray (Filler Flat)'}
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={formData.eggsPerTray}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          eggsPerTray: parseInt(e.target.value, 10) || 30,
                        })
                      }
                      className="w-full px-3 py-2 text-sm font-bold bg-background border border-border rounded-xl focus:outline-none focus:border-primary text-eggtext"
                    />
                    <span className="text-[10px] text-eggtext-muted mt-1 block">
                      {isUrdu ? 'اسٹینڈرڈ: 30 دانے' : 'Standard: 30 pieces'}
                    </span>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-eggtext-muted mb-1">
                      {isUrdu ? 'ٹرے فی پیٹی (کریٹ)' : 'Trays Per Crate (Peti / Carton)'}
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={formData.traysPerCrate}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          traysPerCrate: parseInt(e.target.value, 10) || 12,
                        })
                      }
                      className="w-full px-3 py-2 text-sm font-bold bg-background border border-border rounded-xl focus:outline-none focus:border-primary text-eggtext"
                    />
                    <span className="text-[10px] text-eggtext-muted mt-1 block">
                      {isUrdu ? 'اسٹینڈرڈ: 12 ٹرے = 360 انڈے (اور 6 ٹرے = 180 انڈے)' : 'Standard: 12 trays = 360 eggs (6 trays = 180 eggs)'}
                    </span>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-eggtext-muted mb-1">
                      {isUrdu ? 'کرنسی کی علامت' : 'Currency Symbol'}
                    </label>
                    <input
                      type="text"
                      value={formData.currencySymbol}
                      onChange={(e) =>
                        setFormData({ ...formData, currencySymbol: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm font-bold bg-background border border-border rounded-xl focus:outline-none focus:border-primary text-eggtext"
                    />
                    <span className="text-[10px] text-eggtext-muted mt-1 block">
                      {isUrdu ? 'مثلاً .Rs یا PKR' : 'e.g. Rs. or PKR'}
                    </span>
                  </div>
                </div>

                <div className="mt-3 p-3 bg-primary-50/50 rounded-xl border border-primary-200/50 text-xs text-primary-900 font-medium">
                  {isUrdu
                    ? `خلاصہ: 1 پیٹی = ${formData.traysPerCrate} ٹرے = ${formData.eggsPerTray * formData.traysPerCrate} انڈے۔ 1 ٹرے = ${formData.eggsPerTray} انڈے۔ 6 ٹرے = ${formData.eggsPerTray * 6} انڈے۔ اسٹاک اور بلنگ اسی پیمانے پر خودکار حساب لگائے گی۔`
                    : `Summary: 1 Crate = ${formData.traysPerCrate} Trays = ${formData.eggsPerTray * formData.traysPerCrate} Eggs • 1 Tray = ${formData.eggsPerTray} Eggs • 6 Trays = ${formData.eggsPerTray * 6} Eggs. Rates and stock will auto-scale to this conversion.`}
                </div>
              </div>

              {/* Daily Egg Pricing Setup */}
              <div className="pt-4 border-t border-border">
                <div className="flex items-center space-x-2 rtl:space-x-reverse mb-3">
                  <Tag className="w-4 h-4 text-primary" />
                  <h4 className="font-bold text-sm text-eggtext">
                    {isUrdu ? 'روزانہ کے ڈیفالٹ انڈہ ریٹ سیٹ کریں' : 'Daily Egg Rates & Pricing Setup'}
                  </h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* Wholesale */}
                  <div className="p-3.5 rounded-xl bg-primary-50/40 border border-primary-200">
                    <label className="block text-xs font-bold text-primary-900 uppercase mb-1">
                      {isUrdu ? 'تھوک (ہول سیل) ریٹ / پیٹی' : 'Wholesale (Sale) Price / Crate'}
                    </label>
                    <input
                      type="number"
                      step="1"
                      min="0"
                      value={Number(((formData.wholesalePerEgg || 0) * (formData.eggsPerTray || 30) * (formData.traysPerCrate || 12)).toFixed(2))}
                      onChange={(e) => {
                        const crate = parseFloat(e.target.value) || 0;
                        const perCrate = (formData.eggsPerTray || 30) * (formData.traysPerCrate || 12);
                        setFormData({
                          ...formData,
                          wholesalePerEgg: perCrate ? crate / perCrate : 0,
                        });
                      }}
                      className="w-full px-3 py-2 text-base font-bold bg-white border border-primary-300 rounded-lg text-primary-900 focus:outline-none text-left"
                    />
                    <div className="mt-2 text-[10px] text-primary-800 space-y-0.5">
                      <div>{isUrdu ? 'دانہ:' : 'Egg:'} {formData.currencySymbol}{Number(formData.wholesalePerEgg || 0).toFixed(2)}</div>
                      <div>{isUrdu ? 'ٹرے:' : 'Tray:'} {formData.currencySymbol}{(formData.wholesalePerEgg * formData.eggsPerTray).toFixed(2)}</div>
                    </div>
                  </div>

                  {/* Retail */}
                  <div className="p-3.5 rounded-xl bg-secondary-50/40 border border-secondary-200">
                    <label className="block text-xs font-bold text-secondary-900 uppercase mb-1">
                      {isUrdu ? 'پرچون (ریٹیل) ریٹ / پیٹی' : 'Retail Counter Price / Crate'}
                    </label>
                    <input
                      type="number"
                      step="1"
                      min="0"
                      value={Number(((formData.retailPerEgg || 0) * (formData.eggsPerTray || 30) * (formData.traysPerCrate || 12)).toFixed(2))}
                      onChange={(e) => {
                        const crate = parseFloat(e.target.value) || 0;
                        const perCrate = (formData.eggsPerTray || 30) * (formData.traysPerCrate || 12);
                        setFormData({
                          ...formData,
                          retailPerEgg: perCrate ? crate / perCrate : 0,
                        });
                      }}
                      className="w-full px-3 py-2 text-base font-bold bg-white border border-secondary-300 rounded-lg text-secondary-900 focus:outline-none text-left"
                    />
                    <div className="mt-2 text-[10px] text-secondary-800 space-y-0.5">
                      <div>{isUrdu ? 'دانہ:' : 'Egg:'} {formData.currencySymbol}{Number(formData.retailPerEgg || 0).toFixed(2)}</div>
                      <div>{isUrdu ? 'ٹرے:' : 'Tray:'} {formData.currencySymbol}{(formData.retailPerEgg * formData.eggsPerTray).toFixed(2)}</div>
                    </div>
                  </div>

                  {/* Farm Cost */}
                  <div className="p-3.5 rounded-xl bg-background border border-border">
                    <label className="block text-xs font-bold text-eggtext uppercase mb-1">
                      {isUrdu ? 'فارم خریداری ریٹ / پیٹی' : 'Farm Inward Cost / Crate'}
                    </label>
                    <input
                      type="number"
                      step="1"
                      min="0"
                      value={Number(((formData.farmPurchasePerEgg || 0) * (formData.eggsPerTray || 30) * (formData.traysPerCrate || 12)).toFixed(2))}
                      onChange={(e) => {
                        const crate = parseFloat(e.target.value) || 0;
                        const perCrate = (formData.eggsPerTray || 30) * (formData.traysPerCrate || 12);
                        setFormData({
                          ...formData,
                          farmPurchasePerEgg: perCrate ? crate / perCrate : 0,
                        });
                      }}
                      className="w-full px-3 py-2 text-base font-bold bg-white border border-border rounded-lg text-eggtext focus:outline-none text-left"
                    />
                    <div className="mt-2 text-[10px] text-eggtext-muted space-y-0.5">
                      <div>{isUrdu ? 'پولٹری فارم سے مال کی قیمت' : 'Base purchase rate from layer farms'}</div>
                      <div className="text-success-600 font-semibold">
                        {isUrdu ? 'پرچون مارجن:' : 'Retail Spread:'} +{formData.currencySymbol}{(formData.retailPerEgg - formData.wholesalePerEgg).toFixed(2)} / {isUrdu ? 'دانہ' : 'egg'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-3 flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center space-x-2 rtl:space-x-reverse px-6 py-2.5 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary-600 transition shadow-sm disabled:opacity-50 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>{isUrdu ? 'تمام ترتیبات محفوظ کریں' : 'Save All Settings'}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Printer Setup Notes */}
          <div className="egg-card p-6">
            <div className="flex items-center space-x-2 rtl:space-x-reverse border-b border-border pb-3 mb-4">
              <Printer className="w-5 h-5 text-secondary" />
              <h3 className="font-bold text-base text-eggtext">{isUrdu ? 'پرنٹر سیٹ اپ اور پرنٹنگ' : 'Printer Setup & Hardware'}</h3>
            </div>
            <p className="text-xs text-eggtext-muted mb-3">
              {isUrdu ? 'ایگ لیجر تھرمل رسید پرنٹر (80mm) اور عام لیزر پی ڈی ایف پرنٹنگ دونوں کو سپورٹ کرتا ہے۔' : 'EggLedger supports direct thermal bill printing and standard A5 dispatch slips.'}
            </p>
            <div className="space-y-3 text-xs bg-background p-4 rounded-xl border border-border">
              <div className="flex items-start space-x-2 rtl:space-x-reverse">
                <CheckCircle className="w-4 h-4 text-success-600 shrink-0 mt-0.5" />
                <div>
                  <strong>{isUrdu ? 'تھرمل پی او ایس پرنٹر (80mm / 58mm):' : 'Thermal POS (80mm / 58mm):'}</strong> {isUrdu ? 'کسی بھی بل پر "پرنٹ تھرمل (F4)" دبائیں، یہ خودکار طور پر تھرمل سائز پر پرنٹ کرے گا۔' : 'Click "Print Thermal (F4)" on any invoice. The CSS print stylesheet will automatically constrain to thermal roll size without margins.'}
                </div>
              </div>
              <div className="flex items-start space-x-2 rtl:space-x-reverse">
                <CheckCircle className="w-4 h-4 text-success-600 shrink-0 mt-0.5" />
                <div>
                  <strong>{isUrdu ? 'پی ڈی ایف اور واٹس ایپ بل:' : 'A5 Laser / Inkjet Slips:'}</strong> {isUrdu ? 'گاہک کو ایک کلک پر واٹس ایپ یا پی ڈی ایف بل بھیج سکتے ہیں۔' : 'Click "Download PDF" to generate a standardized A5 statement or delivery memo for truck dispatches.'}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right 1 Col: Staff Roles & Multi-Device Active Sessions & Backup */}
        <div className="space-y-6">
          {/* Staff Accounts & Role Permissions */}
          <div className="egg-card p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center space-x-2 rtl:space-x-reverse">
                <Shield className="w-5 h-5 text-primary" />
                <h3 className="font-bold text-sm text-eggtext">
                  {isUrdu ? 'عملہ اور سیکیورٹی رولز' : 'Staff Accounts & Roles'}
                </h3>
              </div>
              {isOwner && (
                <button
                  type="button"
                  onClick={() => openStaffEditor(null)}
                  className="flex items-center space-x-1 rtl:space-x-reverse text-[11px] font-bold px-2 py-1 rounded-lg bg-primary text-white hover:bg-primary-600 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isUrdu ? 'کیشئر شامل کریں' : 'Add Cashier'}</span>
                </button>
              )}
            </div>

            <div className="space-y-3">
              {staff.map((member) => {
                const isOwnerRole = member.role === 'owner';
                const isEditing = editingStaffId === member.id;
                return (
                  <div key={member.id} className="rounded-xl border border-border bg-background overflow-hidden">
                    <button
                      type="button"
                      onClick={() => (isEditing ? setEditingStaffId(null) : openStaffEditor(member))}
                      className="w-full p-3 flex items-center justify-between text-xs text-left rtl:text-right hover:bg-primary-50/40 transition cursor-pointer"
                    >
                      <div>
                        <div className="font-bold text-eggtext">{member.name}</div>
                        <div className="text-[11px] text-eggtext-muted capitalize">
                          {isUrdu ? 'عہدہ:' : 'Role:'} <strong className="text-primary-800">{isOwnerRole ? (isUrdu ? 'مالک / ایڈمن' : 'Owner') : (isUrdu ? 'کیشئر / منشی' : 'Cashier')}</strong>
                        </div>
                        <div className="text-[10px] text-eggtext-muted mt-1">
                          {member.email || member.phone || (isUrdu ? 'کلک کر کے ترمیم کریں' : 'Click to edit login')}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase ${isOwnerRole
                              ? 'bg-primary-100 text-primary-800'
                              : 'bg-secondary-100 text-secondary-800'
                            }`}
                        >
                          {member.role}
                        </span>
                        {isOwner && <Pencil className="w-3.5 h-3.5 text-eggtext-muted" />}
                      </div>
                    </button>
                    {isEditing && isOwner && (
                      <form onSubmit={handleSaveStaff} className="p-3 pt-0 space-y-2 border-t border-border/60">
                        <input
                          type="text"
                          value={staffForm.name}
                          onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })}
                          placeholder={isUrdu ? 'نام' : 'Name'}
                          className="w-full px-2.5 py-1.5 text-xs bg-white border border-border rounded-lg text-eggtext"
                        />
                        <input
                          type="email"
                          value={staffForm.email}
                          onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
                          placeholder={isUrdu ? 'ای میل (لاگ ان)' : 'Login email'}
                          className="w-full px-2.5 py-1.5 text-xs bg-white border border-border rounded-lg text-eggtext"
                        />
                        <input
                          type="text"
                          value={staffForm.phone}
                          onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })}
                          placeholder={isUrdu ? 'موبائل' : 'Phone'}
                          className="w-full px-2.5 py-1.5 text-xs bg-white border border-border rounded-lg text-eggtext"
                        />
                        <input
                          type="text"
                          value={staffForm.pin}
                          onChange={(e) => setStaffForm({ ...staffForm, pin: e.target.value })}
                          placeholder={isUrdu ? 'PIN / پاس ورڈ' : 'PIN / Password'}
                          className="w-full px-2.5 py-1.5 text-xs bg-white border border-border rounded-lg text-eggtext"
                        />
                        <select
                          value={staffForm.role}
                          onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })}
                          className="w-full px-2.5 py-1.5 text-xs bg-white border border-border rounded-lg text-eggtext font-semibold"
                        >
                          <option value="cashier">{isUrdu ? 'کیشئر' : 'Cashier'}</option>
                          <option value="owner">{isUrdu ? 'مالک / ایڈمن' : 'Owner'}</option>
                        </select>
                        <div className="flex gap-2">
                          <button type="submit" className="flex-1 py-1.5 bg-primary text-white rounded-lg text-[11px] font-bold cursor-pointer">
                            {isUrdu ? 'محفوظ کریں' : 'Save'}
                          </button>
                          <button type="button" onClick={() => setEditingStaffId(null)} className="px-3 py-1.5 bg-background border border-border rounded-lg text-[11px] font-semibold cursor-pointer">
                            {isUrdu ? 'بند' : 'Close'}
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                );
              })}
              {editingStaffId === 'new' && isOwner && (
                <form onSubmit={handleSaveStaff} className="p-3 rounded-xl border border-primary-200 bg-primary-50/30 space-y-2">
                  <p className="text-[11px] font-bold text-primary-800">{isUrdu ? 'نیا کیشئر' : 'New cashier'}</p>
                  <input
                    type="text"
                    value={staffForm.name}
                    onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })}
                    placeholder={isUrdu ? 'نام' : 'Name'}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-border rounded-lg text-eggtext"
                  />
                  <input
                    type="email"
                    value={staffForm.email}
                    onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
                    placeholder={isUrdu ? 'ای میل (لاگ ان)' : 'Login email'}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-border rounded-lg text-eggtext"
                  />
                  <input
                    type="text"
                    value={staffForm.phone}
                    onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })}
                    placeholder={isUrdu ? 'موبائل' : 'Phone'}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-border rounded-lg text-eggtext"
                  />
                  <input
                    type="text"
                    value={staffForm.pin}
                    onChange={(e) => setStaffForm({ ...staffForm, pin: e.target.value })}
                    placeholder={isUrdu ? 'PIN / پاس ورڈ' : 'PIN / Password'}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-border rounded-lg text-eggtext"
                  />
                  <div className="flex gap-2">
                    <button type="submit" className="flex-1 py-1.5 bg-primary text-white rounded-lg text-[11px] font-bold cursor-pointer">
                      {isUrdu ? 'شامل کریں' : 'Add'}
                    </button>
                    <button type="button" onClick={() => setEditingStaffId(null)} className="px-3 py-1.5 bg-white border border-border rounded-lg text-[11px] font-semibold cursor-pointer">
                      {isUrdu ? 'منسوخ' : 'Cancel'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>

          {/* Active Sessions */}
          <div className="egg-card p-5 space-y-4">
            <div className="flex items-center space-x-2 rtl:space-x-reverse border-b border-border pb-3">
              <Smartphone className="w-5 h-5 text-secondary" />
              <h3 className="font-bold text-sm text-eggtext">
                {isUrdu ? 'ایکٹو ڈیوائس سیشنز' : 'Active Multi-Device Sessions'}
              </h3>
            </div>
            <p className="text-xs text-eggtext-muted">
              {isUrdu ? 'اس وقت لاگ ان شدہ موبائل و کمپیوٹر سیشنز:' : 'Live sessions logged into this wholesale business account:'}
            </p>
            <div className="space-y-2.5">
              {activeSessions.map((s) => (
                <div
                  key={s.id}
                  className="p-3 rounded-xl border border-border bg-background text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-eggtext">{s.deviceName}</span>
                    {s.isCurrent && (
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-success-100 text-success-800">
                        {isUrdu ? 'موجودہ' : 'Current'}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-eggtext-muted flex justify-between">
                    <span>IP: {s.ip}</span>
                    <span>{isUrdu ? 'سنک فعال' : 'Synced'}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Backup & Database Maintenance */}
          <div className="egg-card p-5 space-y-4 border-amber-200">
            <div className="flex items-center space-x-2 rtl:space-x-reverse border-b border-border pb-3">
              <Download className="w-5 h-5 text-amber-800" />
              <h3 className="font-bold text-sm text-eggtext">{isUrdu ? 'بیک اپ' : 'Backup'}</h3>
            </div>
            <div className="space-y-2">
              <button
                type="button"
                onClick={handleExportBackup}
                className="w-full flex items-center justify-center space-x-2 rtl:space-x-reverse py-2 px-3 bg-surface border border-border text-eggtext rounded-xl text-xs font-semibold hover:bg-background transition"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{isUrdu ? 'بیک اپ فائل ڈاؤن لوڈ کریں (JSON)' : 'Export JSON Backup'}</span>
              </button>

              {isOwner ? (
                <label className="w-full flex items-center justify-center space-x-2 rtl:space-x-reverse py-2 px-3 bg-surface border border-border text-eggtext rounded-xl text-xs font-semibold hover:bg-background transition cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{isUrdu ? 'بیک اپ فائل بحال کریں (JSON)' : 'Import JSON Backup'}</span>
                  <input
                    type="file"
                    accept=".json"
                    onChange={handleImportBackup}
                    className="hidden"
                  />
                </label>
              ) : (
                <div className="w-full text-center py-2 px-3 bg-background border border-border text-eggtext-muted rounded-xl text-xs font-medium">
                  {isUrdu ? 'بیک اپ بحالی: صرف مالک / ایڈمن' : 'Backup Restore: Owner Only'}
                </div>
              )}

              {isOwner && (
                <button
                  type="button"
                  onClick={handleResetKeepCustomers}
                  disabled={resetting}
                  className="w-full flex items-center justify-center space-x-2 rtl:space-x-reverse py-2 px-3 bg-danger-50 text-danger border border-danger-200 rounded-xl text-xs font-semibold hover:bg-danger-100 transition cursor-pointer disabled:opacity-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>
                    {resetting
                      ? (isUrdu ? 'ری سیٹ ہو رہا ہے...' : 'Resetting...')
                      : (isUrdu ? 'تمام ڈیٹا صفر کریں (گاہک رہیں)' : 'Reset all data (keep customers)')}
                  </span>
                </button>
              )}
              <p className="text-[10px] text-eggtext-muted leading-relaxed">
                {isUrdu
                  ? 'ری سیٹ بل، ادائیگی، اسٹاک اور اخراجات کو صفر کرتا ہے۔ گاہکوں کے نام اور تفصیل محفوظ رہتی ہے، بقایا جات صفر ہو جاتے ہیں۔'
                  : 'Zeros bills, payments, stock and expenses. Customer list is kept; outstanding dues are set to zero.'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
