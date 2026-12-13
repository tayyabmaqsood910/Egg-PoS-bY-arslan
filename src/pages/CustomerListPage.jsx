import React, { useState, useMemo } from 'react';
import {
  Users,
  Search,
  ArrowUpDown,
  Plus,
  Phone,
  Store,
  MapPin,
  ChevronRight,
  Send,
  AlertCircle,
  Trash2,
} from 'lucide-react';
import { useApp } from '../hooks/useApp';
import { useLanguage } from '../hooks/useLanguage';
import { useAuth } from '../hooks/useAuth';
import { formatCurrency } from '../utils/formatters';
import { receiptService } from '../services/receiptService';
import { RoleGuard } from '../components/common/RoleGuard';
import { USER_ROLES } from '../constants/roles';

export const CustomerListPage = ({ onSelectCustomer, onNewCustomer, onNewBillForCustomer }) => {
  const { customers, business, currencySymbol, deleteCustomer } = useApp();
  const { t, isUrdu } = useLanguage();
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('due'); // 'due' or 'name'
  const [sortOrder, setSortOrder] = useState('desc'); // 'asc' or 'desc'

  const filteredCustomers = useMemo(() => {
    let list = customers.filter((c) => {
      const q = searchQuery.toLowerCase();
      return (
        c.name.toLowerCase().includes(q) ||
        (c.shopName && c.shopName.toLowerCase().includes(q)) ||
        (c.phone && c.phone.includes(q)) ||
        (c.city && c.city.toLowerCase().includes(q))
      );
    });

    list.sort((a, b) => {
      if (sortBy === 'due') {
        const diff = (a.currentDue || 0) - (b.currentDue || 0);
        return sortOrder === 'desc' ? -diff : diff;
      } else {
        const comp = a.name.localeCompare(b.name);
        return sortOrder === 'desc' ? -comp : comp;
      }
    });

    return list;
  }, [customers, searchQuery, sortBy, sortOrder]);

  const toggleSort = (field) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
  };

  const handleSendReminder = (e, customer) => {
    e.stopPropagation();
    const url = receiptService.generateWhatsAppReminderUrl({
      customer,
      business,
      daysOverdue: 7,
      lang: 'both',
    });
    window.open(url, '_blank');
  };

  const handleDeleteCustomer = async (e, customer) => {
    e.stopPropagation();
    if (!window.confirm(isUrdu ? `${customer.name} حذف کریں؟` : `Delete customer ${customer.name}?`)) return;
    try {
      await deleteCustomer(customer.id);
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-eggtext tracking-tight">
            {isUrdu ? 'گاہک کھاتہ رجسٹر (Khata)' : 'Customer Khata Accounts'}
          </h2>
          <p className="text-sm text-eggtext-muted">
            {isUrdu ? 'ہول سیل دکانوں، بیکریوں اور عام گاہکوں کا مکمل کھاتہ و ادھار ریکارڈ' : 'Manage wholesale bakeries, provision stores, and retail counter accounts'}
          </p>
        </div>
        <button
          onClick={onNewCustomer}
          className="flex items-center justify-center space-x-2 rtl:space-x-reverse px-4 py-2.5 bg-primary text-white rounded-xl font-medium text-sm hover:bg-primary-600 transition shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>{isUrdu ? '+ نیا گاہک درج کریں' : 'Add New Customer'}</span>
        </button>
      </div>

      {/* Search & Sort Controls */}
      <div className="egg-card p-4 flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Search */}
        <div className="relative w-full md:w-96">
          <Search className={`w-4 h-4 absolute top-1/2 -translate-y-1/2 text-eggtext-muted ${isUrdu ? 'right-3' : 'left-3'}`} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={isUrdu ? 'گاہک کا نام، دکان، فون یا شہر تلاش کریں...' : 'Search by customer, shop, phone, city...'}
            className={`w-full py-2 text-sm bg-background border border-border rounded-xl focus:outline-none focus:border-primary text-eggtext ${isUrdu ? 'pr-9 pl-4' : 'pl-9 pr-4'}`}
          />
        </div>

        {/* Sort Buttons */}
        <div className="flex items-center space-x-2 rtl:space-x-reverse w-full md:w-auto justify-end">
          <span className="text-xs text-eggtext-muted font-medium">{isUrdu ? 'ترتیب:' : 'Sort by:'}</span>
          <button
            onClick={() => toggleSort('due')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border flex items-center space-x-1.5 rtl:space-x-reverse transition ${
              sortBy === 'due'
                ? 'bg-primary-50 text-primary-800 border-primary-200 font-semibold'
                : 'bg-surface text-eggtext-muted border-border hover:bg-background'
            }`}
          >
            <span>{isUrdu ? 'بقایا ادھار' : 'Balance Due'}</span>
            <ArrowUpDown className="w-3 h-3" />
          </button>
          <button
            onClick={() => toggleSort('name')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border flex items-center space-x-1.5 rtl:space-x-reverse transition ${
              sortBy === 'name'
                ? 'bg-primary-50 text-primary-800 border-primary-200 font-semibold'
                : 'bg-surface text-eggtext-muted border-border hover:bg-background'
            }`}
          >
            <span>{isUrdu ? 'نام' : 'Name'}</span>
            <ArrowUpDown className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Customer List Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredCustomers.map((customer) => {
          const isDue = (customer.currentDue || 0) > 0;
          const isOverLimit =
            customer.creditLimit > 0 && customer.currentDue >= customer.creditLimit;

          return (
            <div
              key={customer.id}
              onClick={() => onSelectCustomer(customer.id)}
              className="egg-card-interactive p-5 flex flex-col justify-between cursor-pointer"
            >
              <div>
                {/* Header row with status badge */}
                <div className="flex items-start justify-between">
                  <div className="overflow-hidden pr-2 rtl:pr-0 rtl:pl-2">
                    <h3 className="font-bold text-base text-eggtext truncate">
                      {customer.name}
                    </h3>
                    {customer.shopName && (
                      <p className="text-xs text-eggtext-muted flex items-center gap-1.5 mt-0.5 truncate">
                        <Store className="w-3.5 h-3.5 shrink-0 text-primary" />
                        <span className="truncate">{customer.shopName}</span>
                      </p>
                    )}
                  </div>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase shrink-0 ${
                      customer.defaultRateType === 'retail'
                        ? 'bg-secondary-100 text-secondary-800'
                        : 'bg-primary-100 text-primary-800'
                    }`}
                  >
                    {customer.defaultRateType === 'retail' ? (isUrdu ? 'پرچون' : 'Retail') : (isUrdu ? 'تھوک' : 'Wholesale')}
                  </span>
                </div>

                {/* Contact & Location info */}
                <div className="mt-3 space-y-1 text-xs text-eggtext-muted">
                  {customer.phone && (
                    <p className="flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-eggtext-muted shrink-0" />
                      <span>{customer.phone}</span>
                    </p>
                  )}
                  {(customer.city || customer.address) && (
                    <p className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-eggtext-muted shrink-0" />
                      <span>
                        {customer.address && customer.city
                          ? customer.address === customer.city
                            ? customer.address
                            : `${customer.address}, ${customer.city}`
                          : customer.address || customer.city}
                      </span>
                    </p>
                  )}
                </div>
              </div>

              {/* Balance & Action footer */}
              <div className="mt-5 pt-3 border-t border-border flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase font-semibold text-eggtext-muted block">
                    {isUrdu ? 'واجب الادا ادھار' : 'Outstanding Due'}
                  </span>
                  <span
                    className={`text-base font-bold ${
                      isDue ? 'text-danger' : 'text-success-600'
                    }`}
                  >
                    {formatCurrency(customer.currentDue || 0, currencySymbol)}
                  </span>
                  {isOverLimit && (
                    <span className="block text-[10px] text-danger font-medium">
                      {isUrdu ? 'ادھار کی حد سے زیادہ!' : 'Exceeds Credit Limit!'}
                    </span>
                  )}
                </div>

                <div className="flex items-center space-x-2 rtl:space-x-reverse">
                  {isDue && (
                    <button
                      onClick={(e) => handleSendReminder(e, customer)}
                      title={isUrdu ? 'واٹس ایپ پر ادھار کا تقاضا بھیجیں' : 'Send WhatsApp Due Reminder'}
                      className="p-2 rounded-xl bg-[#25D366]/10 text-[#25D366] hover:bg-[#25D366] hover:text-white transition"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <RoleGuard allow={[USER_ROLES.OWNER]}>
                    <button
                      onClick={(e) => handleDeleteCustomer(e, customer)}
                      title={isUrdu ? 'گاہک حذف کریں' : 'Delete customer'}
                      className="p-2 rounded-xl bg-danger-50 text-danger hover:bg-danger-100 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </RoleGuard>
                  <div className="p-1.5 rounded-lg bg-background text-eggtext-muted group-hover:text-primary">
                    <ChevronRight className="w-4 h-4 rtl:rotate-180" />
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {filteredCustomers.length === 0 && (
          <div className="col-span-full egg-card p-12 text-center text-eggtext-muted">
            <Users className="w-12 h-12 mx-auto mb-3 text-eggtext-light" />
            <h4 className="font-semibold text-base text-eggtext">{isUrdu ? 'کوئی گاہک نہیں ملا' : 'No customers found'}</h4>
            <p className="text-xs mt-1">{isUrdu ? 'تلاش کا لفظ تبدیل کریں یا نیا گاہک درج کریں۔' : 'Try adjusting your search criteria or add a new customer.'}</p>
          </div>
        )}
      </div>
    </div>
  );
};
