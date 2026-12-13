import React, { useState } from 'react';
import { X, Truck, Save } from 'lucide-react';
import { useApp } from '../../hooks/useApp';

export const SupplierModal = ({ supplier, onClose }) => {
  const { saveSupplier, currencySymbol } = useApp();

  const [formData, setFormData] = useState({
    id: supplier?.id || '',
    name: supplier?.name || '',
    contactPerson: supplier?.contactPerson || '',
    phone: supplier?.phone || '',
    farmLocation: supplier?.farmLocation || '',
    currentPayable: supplier?.currentPayable || 0,
  });

  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      alert('Please enter supplier/farm name');
      return;
    }
    setSubmitting(true);
    try {
      await saveSupplier(formData);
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
          <div className="flex items-center space-x-2">
            <span className="p-1.5 bg-secondary-100 text-secondary-800 rounded-lg">
              <Truck className="w-5 h-5" />
            </span>
            <h3 className="font-semibold text-eggtext text-base">
              {supplier ? 'Edit Layer Farm / Supplier' : 'Add New Egg Supplier'}
            </h3>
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
          <div>
            <label className="block text-xs font-semibold text-eggtext-muted mb-1">
              Farm / Supplier Syndicate Name *
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g. Punjab Layer Farms"
              className="w-full px-3 py-2 text-sm bg-background border border-border rounded-xl focus:outline-none focus:border-secondary text-eggtext"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-eggtext-muted mb-1">
                Contact Person
              </label>
              <input
                type="text"
                value={formData.contactPerson}
                onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                placeholder="e.g. Tariq Mehmood"
                className="w-full px-3 py-2 text-sm bg-background border border-border rounded-xl focus:outline-none focus:border-secondary text-eggtext"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-eggtext-muted mb-1">
                Phone Number
              </label>
              <input
                type="text"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="+92 300 0000000"
                className="w-full px-3 py-2 text-sm bg-background border border-border rounded-xl focus:outline-none focus:border-secondary text-eggtext"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-eggtext-muted mb-1">
              Farm Location / Agro Zone
            </label>
            <input
              type="text"
              value={formData.farmLocation}
              onChange={(e) => setFormData({ ...formData, farmLocation: e.target.value })}
              placeholder="e.g. Mandi Agro Zone"
              className="w-full px-3 py-2 text-sm bg-background border border-border rounded-xl focus:outline-none focus:border-secondary text-eggtext"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-eggtext-muted mb-1">
              Opening Payable Balance ({currencySymbol})
            </label>
            <input
              type="number"
              disabled={Boolean(supplier)}
              value={formData.currentPayable}
              onChange={(e) =>
                setFormData({ ...formData, currentPayable: Number(e.target.value) || 0 })
              }
              className="w-full px-3 py-2 text-sm bg-background border border-border rounded-xl focus:outline-none focus:border-secondary text-eggtext disabled:opacity-50"
            />
          </div>

          {/* Form Actions */}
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
              className="flex items-center space-x-2 px-5 py-2 bg-secondary text-white rounded-xl text-sm font-semibold hover:bg-secondary-600 transition shadow-sm disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{supplier ? 'Update Supplier' : 'Save Supplier'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
