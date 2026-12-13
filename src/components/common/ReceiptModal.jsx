import React, { useState } from 'react';
import { X, Printer, Share2, Download, CheckCircle, Clock, Languages } from 'lucide-react';
import { useApp } from '../../hooks/useApp';
import { useLanguage } from '../../hooks/useLanguage';
import { formatCurrency, formatDateTime } from '../../utils/formatters';
import { receiptService } from '../../services/receiptService';

export const ReceiptModal = ({ bill, onClose }) => {
  const { business, currencySymbol } = useApp();
  const { isUrdu, language } = useLanguage();
  const [receiptLang, setReceiptLang] = useState(isUrdu ? 'ur' : 'en');

  if (!bill) return null;

  const isReceiptUrdu = receiptLang === 'ur';

  const handlePrint = () => {
    receiptService.printCurrentReceipt();
  };

  const handleWhatsApp = () => {
    const url = receiptService.generateWhatsAppInvoiceUrl({ bill, business, lang: receiptLang });
    window.open(url, '_blank');
  };

  const handlePdfDownload = () => {
    receiptService.downloadInvoicePdf({ bill, business });
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-border overflow-hidden flex flex-col max-h-[92vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-background">
          <div className="flex items-center space-x-2 rtl:space-x-reverse">
            <span className="p-1.5 bg-primary-100 text-primary-700 rounded-lg">
              <Printer className="w-5 h-5" />
            </span>
            <div>
              <h3 className="font-semibold text-eggtext text-base">
                {isReceiptUrdu ? 'رسید کا پیش منظر (بل پرنٹ)' : 'Invoice Receipt Preview'}
              </h3>
              <p className="text-xs text-eggtext-muted">{isReceiptUrdu ? 'بل نمبر:' : 'Bill #'} {bill.billNumber}</p>
            </div>
          </div>

          <div className="flex items-center space-x-2 rtl:space-x-reverse">
            {/* Quick Toggle for Receipt Language */}
            <button
              onClick={() => setReceiptLang(isReceiptUrdu ? 'en' : 'ur')}
              className="text-xs font-bold px-2.5 py-1 bg-surface border border-border rounded-lg text-eggtext hover:border-primary transition"
              title="رسید کی زبان تبدیل کریں"
            >
              {isReceiptUrdu ? '🇬🇧 English' : '🇵🇰 اردو'}
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-eggtext-muted hover:text-eggtext hover:bg-black/5 rounded-lg transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Action Bar */}
        <div className="px-6 py-3 bg-primary-50/50 border-b border-border flex items-center justify-between gap-2 flex-wrap">
          <button
            onClick={handlePrint}
            className="flex-1 min-w-[100px] flex items-center justify-center gap-2 px-3 py-2 bg-secondary text-white rounded-xl text-sm font-medium hover:bg-secondary-600 transition shadow-sm cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>{isReceiptUrdu ? 'تھرمل پرنٹ' : 'Print'}</span>
          </button>
          <button
            onClick={handleWhatsApp}
            className="flex-1 min-w-[110px] flex items-center justify-center gap-2 px-3 py-2 bg-[#25D366] text-white rounded-xl text-sm font-medium hover:bg-[#20ba5a] transition shadow-sm cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
            <span>{isReceiptUrdu ? 'واٹس ایپ' : 'WhatsApp'}</span>
          </button>
          <button
            onClick={handlePdfDownload}
            className="flex-1 min-w-[110px] flex items-center justify-center gap-2 px-3 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary-600 transition shadow-sm cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>PDF</span>
          </button>
        </div>

        {/* Printable Receipt Paper */}
        <div className="p-6 overflow-y-auto bg-gray-50 flex justify-center">
          <div
            id="printable-receipt"
            className="print-only-container bg-white border border-dashed border-gray-300 p-6 rounded-xl shadow-sm w-full max-w-[380px] font-sans text-xs text-eggtext"
          >
            {/* Business Header */}
            <div className="text-center pb-3 border-b border-gray-200">
              <h2 className="text-base font-bold text-primary-700 tracking-wide uppercase">
                {business?.name || (isReceiptUrdu ? 'ایگ ٹریڈنگ کمپنی' : 'Egg Trading Co.')}
              </h2>
              <p className="text-[11px] text-gray-500 font-medium">
                {business?.tagline || (isReceiptUrdu ? 'ہول سیل انڈہ کمیشن ایجنٹ و سپلائر' : 'Wholesale Mandi Commission Agent')}
              </p>
              <p className="text-[10px] text-gray-500 mt-1">{business?.address}</p>
              <p className="text-[10px] text-gray-500">{isReceiptUrdu ? 'فون:' : 'Phone:'} {business?.phone}</p>
              {business?.gstin && (
                <p className="text-[10px] text-gray-400">NTN/GSTIN: {business.gstin}</p>
              )}
            </div>

            {/* Invoice Meta */}
            <div className="py-2.5 border-b border-gray-200 flex justify-between items-center text-[11px]">
              <div>
                <span className="font-semibold text-gray-700">{isReceiptUrdu ? 'بل نمبر:' : 'Bill No:'}</span> {bill.billNumber}
              </div>
              <div className="text-gray-500">{formatDateTime(bill.createdAt)}</div>
            </div>

            {/* Customer Details */}
            <div className="py-2 border-b border-gray-200 text-[11px]">
              <div className="font-semibold text-gray-800">
                <span className="text-gray-500 text-[10px]">{isReceiptUrdu ? 'گاہک:' : 'Customer:'} </span>
                {bill.customerName}
              </div>
              {bill.customerPhone && (
                <div className="text-gray-500 text-[10px]">{bill.customerPhone}</div>
              )}
            </div>

            {/* Itemized Table */}
            <div className="py-3 border-b border-gray-200">
              <table className="w-full text-left rtl:text-right">
                <thead>
                  <tr className="border-b border-gray-200 text-[10px] text-gray-500 uppercase tracking-wider">
                    <th className="pb-1">{isReceiptUrdu ? 'آئٹم / یونٹ' : 'Item / Unit'}</th>
                    <th className="pb-1 text-center">{isReceiptUrdu ? 'تعداد' : 'Qty'}</th>
                    <th className="pb-1 text-right rtl:text-left">{isReceiptUrdu ? 'ریٹ' : 'Rate'}</th>
                    <th className="pb-1 text-right rtl:text-left">{isReceiptUrdu ? 'رقم' : 'Amount'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-[11px]">
                  {(bill.items || []).map((item, idx) => (
                    <tr key={idx}>
                      <td className="py-1.5 pr-1">
                        <div className="font-medium text-gray-800">{item.eggType}</div>
                        <div className="text-[10px] text-gray-400 uppercase">
                          {isReceiptUrdu ? (item.unitType === 'crate' ? 'پیٹی' : item.unitType === 'tray' ? 'ٹرے' : 'دانہ') : item.unitType}
                        </div>
                      </td>
                      <td className="py-1.5 text-center font-medium">{item.quantity}</td>
                      <td className="py-1.5 text-right rtl:text-left text-gray-600">
                        {formatCurrency(item.ratePerUnit || item.ratePerEgg, currencySymbol)}
                      </td>
                      <td className="py-1.5 text-right rtl:text-left font-semibold text-gray-900">
                        {formatCurrency(item.totalPrice, currencySymbol)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Calculation Totals */}
            <div className="py-3 space-y-1.5 text-[11px] border-b border-gray-200">
              <div className="flex justify-between text-gray-600">
                <span>{isReceiptUrdu ? 'کل رقم:' : 'Subtotal:'}</span>
                <span>{formatCurrency(bill.subtotal || bill.grandTotal, currencySymbol)}</span>
              </div>
              {bill.discount > 0 && (
                <div className="flex justify-between text-danger">
                  <span>{isReceiptUrdu ? 'رعایت / ڈسکاؤنٹ:' : 'Discount:'}</span>
                  <span>-{formatCurrency(bill.discount, currencySymbol)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-bold text-gray-900 pt-1 border-t border-gray-200">
                <span>{isReceiptUrdu ? 'صافی کل بل:' : 'Grand Total:'}</span>
                <span className="text-primary-700">{formatCurrency(bill.grandTotal, currencySymbol)}</span>
              </div>
              <div className="flex justify-between text-success-600 font-medium">
                <span>{isReceiptUrdu ? 'موصول شدہ نقد:' : 'Paid Now:'}</span>
                <span>{formatCurrency(bill.paidAmount, currencySymbol)}</span>
              </div>
              <div className="flex justify-between text-sm font-bold text-danger pt-1 border-t border-dashed border-gray-300">
                <span>{isReceiptUrdu ? 'باقی ادھار:' : 'Balance Due:'}</span>
                <span>{formatCurrency(bill.balanceDue, currencySymbol)}</span>
              </div>
            </div>

            {/* Payment Status & Footer */}
            <div className="pt-3 text-center space-y-1">
              <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase bg-gray-100 text-gray-700">
                {bill.paymentStatus === 'PAID' ? (
                  <CheckCircle className="w-3 h-3 text-success-500" />
                ) : (
                  <Clock className="w-3 h-3 text-primary-500" />
                )}
                <span>
                  {isReceiptUrdu
                    ? `حالت: ${bill.paymentStatus === 'PAID' ? 'ادا شدہ' : 'بقایا ادھار'} (${bill.paymentMode || 'نقد'})`
                    : `Status: ${bill.paymentStatus} (${bill.paymentMode})`}
                </span>
              </div>
              <p className="text-[10px] text-gray-400 italic pt-2">
                {business?.receiptFooterNote || (isReceiptUrdu ? 'آپ کے تعاون کا شکریہ! بکا ہوا مال واپس نہیں ہو گا۔' : 'Thank you for your business!')}
              </p>
              <p className="text-[9px] text-gray-300">Printed via EggLedger Mandi POS</p>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 border-t border-border bg-white flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 text-sm font-medium text-eggtext bg-background hover:bg-primary-100 rounded-xl transition border border-border cursor-pointer"
          >
            {isReceiptUrdu ? 'بند کریں' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
};
