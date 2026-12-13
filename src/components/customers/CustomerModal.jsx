import React, { useState } from 'react';
import { X, UserPlus, Save } from 'lucide-react';
import { useApp } from '../../hooks/useApp';
import { useLanguage } from '../../hooks/useLanguage';

export const CustomerModal = ({ customer, onClose }) => {
  const { saveCustomer, currencySymbol } = useApp();
  const { t, isUrdu } = useLanguage();

  const [formData, setFormData] = useState({
    id: customer?.id || '',
    name: customer?.name || '',
    shopName: customer?.shopName || '',
    phone: customer?.phone || '',
    address: customer?.address || '',
    city: customer?.city || '',
    openingBalance: customer?.openingBalance || 0,
    creditLimit: customer?.creditLimit || 0,
    defaultRateType: customer?.defaultRateType || 'wholesale',
    eggTypePreference: customer?.eggTypePreference || 'White Commercial',
  });

  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      alert(isUrdu ? 'براہ کرم گاہک کا نام درج کریں' : 'Please enter customer name');
      return;
    }
    setSubmitting(true);
    try {
      await saveCustomer(formData);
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
            <span className="p-1.5 bg-primary-100 text-primary-700 rounded-lg">
              <UserPlus className="w-5 h-5" />
            </span>
            <h3 className="font-semibold text-eggtext text-base">
              {customer ? (isUrdu ? 'گاہک کھاتہ تبدیل کریں' : 'Edit Customer') : (isUrdu ? 'نیا گاہک درج کریں' : 'Add New Customer')}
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
          <div>
            <label className="block text-xs font-semibold text-eggtext-muted mb-1">
              {isUrdu ? 'گاہک کا نام *' : 'Customer Contact Name *'}
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder={isUrdu ? 'مثلاً طارق محمود' : 'e.g. Tariq Mehmood'}
              className="w-full px-3 py-2 text-sm bg-background border border-border rounded-xl focus:outline-none focus:border-primary text-eggtext"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-eggtext-muted mb-1">
              {isUrdu ? 'دکان یا بیکری کا نام' : 'Shop / Business Name'}
            </label>
            <input
              type="text"
              value={formData.shopName}
              onChange={(e) => setFormData({ ...formData, shopName: e.target.value })}
              placeholder={isUrdu ? 'مثلاً مدینہ بیکرز' : 'e.g. Madina Bakers'}
              className="w-full px-3 py-2 text-sm bg-background border border-border rounded-xl focus:outline-none focus:border-primary text-eggtext"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-eggtext-muted mb-1">
                {isUrdu ? 'موبائل نمبر' : 'Phone Number'}
              </label>
              <input
                type="text"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="0300 0000000"
                className="w-full px-3 py-2 text-sm bg-background border border-border rounded-xl focus:outline-none focus:border-primary text-eggtext"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-eggtext-muted mb-1">
                {isUrdu ? 'شہر / علاقہ' : 'City / Mandi Area'}
              </label>
              <input
                type="text"
                value={formData.city}
                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                placeholder={isUrdu ? 'مثلاً مین منڈی' : 'e.g. Central Mandi'}
                className="w-full px-3 py-2 text-sm bg-background border border-border rounded-xl focus:outline-none focus:border-primary text-eggtext"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-eggtext-muted mb-1">
              {isUrdu ? 'پتہ / دکان کا پتہ' : 'Address / Shop Location'}
            </label>
            <input
              type="text"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              placeholder={isUrdu ? 'دکان نمبر، گلی، مارکیٹ' : 'Shop #, Street / Market'}
              className="w-full px-3 py-2 text-sm bg-background border border-border rounded-xl focus:outline-none focus:border-primary text-eggtext"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-eggtext-muted mb-1">
                {isUrdu ? `سابقہ ادھار (${currencySymbol})` : `Opening Balance (${currencySymbol})`}
              </label>
              <input
                type="number"
                disabled={Boolean(customer)}
                value={formData.openingBalance}
                onChange={(e) =>
                  setFormData({ ...formData, openingBalance: Number(e.target.value) || 0 })
                }
                className="w-full px-3 py-2 text-sm bg-background border border-border rounded-xl focus:outline-none focus:border-primary text-eggtext disabled:opacity-50"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-eggtext-muted mb-1">
                {isUrdu ? `ادھار کی حد (${currencySymbol})` : `Credit Limit (${currencySymbol})`}
              </label>
              <input
                type="number"
                value={formData.creditLimit}
                onChange={(e) =>
                  setFormData({ ...formData, creditLimit: Number(e.target.value) || 0 })
                }
                placeholder={isUrdu ? 'اختیاری' : 'Optional'}
                className="w-full px-3 py-2 text-sm bg-background border border-border rounded-xl focus:outline-none focus:border-primary text-eggtext"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-eggtext-muted mb-1">
                {isUrdu ? 'ریٹ کی قسم' : 'Default Rate Type'}
              </label>
              <select
                value={formData.defaultRateType}
                onChange={(e) => setFormData({ ...formData, defaultRateType: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-background border border-border rounded-xl focus:outline-none focus:border-primary text-eggtext"
              >
                <option value="wholesale">{isUrdu ? 'تھوک (Wholesale)' : 'Wholesale'}</option>
                <option value="retail">{isUrdu ? 'پرچون (Retail)' : 'Retail Counter'}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-eggtext-muted mb-1">
                {isUrdu ? 'پسندیدہ انڈے کی قسم' : 'Egg Type Preference'}
              </label>
              <input
                type="text"
                value={formData.eggTypePreference}
                onChange={(e) => setFormData({ ...formData, eggTypePreference: e.target.value })}
                placeholder={isUrdu ? 'مثلاً سفید کمرشل' : 'e.g. White Commercial'}
                className="w-full px-3 py-2 text-sm bg-background border border-border rounded-xl focus:outline-none focus:border-primary text-eggtext"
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
              className="flex items-center space-x-2 rtl:space-x-reverse px-5 py-2 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary-600 transition shadow-sm disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{customer ? (isUrdu ? 'تبدیلی محفوظ کریں' : 'Update Customer') : (isUrdu ? 'گاہک محفوظ کریں' : 'Create Customer')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
