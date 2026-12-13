import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatCurrency, formatDateTime } from '../utils/formatters';

export const receiptService = {
  // WhatsApp Share Link for Invoices (Bilingual Urdu & English)
  generateWhatsAppInvoiceUrl: ({ bill, business, lang = 'ur' }) => {
    const phone = (bill.customerPhone || '').replace(/[^0-9]/g, '');
    const currency = business?.currencySymbol || 'Rs. ';

    let itemsText = (bill.items || [])
      .map(
        (item, idx) =>
          `${idx + 1}. ${item.eggType} - ${item.quantity} ${item.unitType.toUpperCase()} @ ${currency}${item.ratePerUnit || item.ratePerEgg} = ${currency}${item.totalPrice}`
      )
      .join('\n');

    let message;
    if (lang === 'ur') {
      message = `*انڈہ بل انوائس: ${bill.billNumber}*
*${business?.name || 'ایگ لیجر منڈی'}*
--------------------------------
*تاریخ:* ${formatDateTime(bill.createdAt)}
*گاہک کا نام:* ${bill.customerName}
${bill.customerPhone ? `*فون:* ${bill.customerPhone}` : ''}
--------------------------------
*آئٹمز و انڈے:*
${itemsText}
--------------------------------
*صافی کل بل:* ${currency}${bill.grandTotal}
*موصول رقم:* ${currency}${bill.paidAmount}
*باقی ادھار:* ${currency}${bill.balanceDue}
*ادائیگی کا طریقہ:* ${bill.paymentMode || 'نقد'}
--------------------------------
_${business?.receiptFooterNote || 'آپ کے تعاون کا شکریہ! بکا ہوا مال واپس نہیں ہو گا۔'}_`;
    } else {
      message = `*INVOICE: ${bill.billNumber}*
*${business?.name || 'EggLedger Wholesale Mandi'}*
--------------------------------
*Date:* ${formatDateTime(bill.createdAt)}
*Customer:* ${bill.customerName}
${bill.customerPhone ? `*Phone:* ${bill.customerPhone}` : ''}
--------------------------------
*Items:*
${itemsText}
--------------------------------
*Subtotal:* ${currency}${bill.subtotal || bill.grandTotal}
${bill.discount > 0 ? `*Discount:* ${currency}${bill.discount}\n` : ''}*Grand Total:* ${currency}${bill.grandTotal}
*Amount Paid:* ${currency}${bill.paidAmount}
*Balance Due:* ${currency}${bill.balanceDue}
*Payment Status:* ${bill.paymentStatus}
--------------------------------
_${business?.receiptFooterNote || 'Thank you for your business!'}_`;
    }

    return `https://wa.me/${phone ? (phone.startsWith('0') ? '92' + phone.slice(1) : phone) : ''}?text=${encodeURIComponent(message)}`;
  },

  generateWhatsAppReminderUrl: ({ customer, business, daysOverdue = 7, lang = 'both' }) => {
    const rawPhone = (customer.phone || '').replace(/[^0-9]/g, '');
    const phone = rawPhone.startsWith('0') ? `92${rawPhone.slice(1)}` : rawPhone;
    const currency = business?.currencySymbol || 'Rs. ';
    const amount = formatCurrency(customer.currentDue, currency);
    const shop = business?.name || 'Egg POS Trading Co';
    const customerName = customer.shopName && customer.shopName !== customer.name
      ? `${customer.name} (${customer.shopName})`
      : (customer.name || 'Valued Customer');
    const LTR = '\u200E';
    const name = `${LTR}${customerName}`;
    const firm = `${LTR}${shop}`;
    const due = `${LTR}${amount}`;
    const payLines = [
      business?.bankDetails ? `${LTR}Bank: ${business.bankDetails}` : '',
      business?.upiId ? `${LTR}EasyPaisa / JazzCash: ${business.upiId}` : '',
      business?.phone ? `${LTR}Phone: ${business.phone}` : '',
    ].filter(Boolean).join('\n');

    const english = `${LTR}*PAYMENT REMINDER*
${LTR}${firm}

${LTR}Dear ${name}
${LTR}Your egg khata balance is ${due}

${LTR}Please pay soon so supply can continue.
${LTR}Thank you`;

    const urdu = `*ادھار کی یاد دہانی*

گاہک: ${name}
کاروبار: ${firm}

واجب الادا رقم: ${due}

براہ کرم جلد ادائیگی فرمائیں تاکہ مال کی ترسیل جاری رہے۔
شکریہ`;

    let message;
    if (lang === 'en') {
      message = `${english}${payLines ? `\n\n${payLines}` : ''}`;
    } else if (lang === 'ur') {
      message = `${urdu}${payLines ? `\n\n${payLines}` : ''}`;
    } else {
      message = `${english}

--------------------

${urdu}${payLines ? `\n\n${payLines}` : ''}`;
    }

    return `https://wa.me/${phone}?text=${encodeURIComponent(message.trim())}`;
  },

  // Generate and Download PDF Invoice
  downloadInvoicePdf: ({ bill, business }) => {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a5',
    });

    const currency = business?.currencySymbol || 'Rs. ';

    // Header
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(217, 130, 43); // #D9822B
    doc.text(business?.name || 'EggLedger Wholesale Mandi', 14, 15);

    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(110, 100, 93);
    doc.text(business?.tagline || 'Wholesale Mandi Commission Agent & Egg Supplier', 14, 20);
    doc.text(`${business?.address || ''} | Phone: ${business?.phone || ''}`, 14, 24);
    if (business?.gstin) doc.text(`GSTIN/NTN: ${business.gstin}`, 14, 28);

    doc.setDrawColor(232, 223, 211);
    doc.line(14, 31, 134, 31);

    // Bill Meta
    doc.setFontSize(9);
    doc.setTextColor(43, 36, 32);
    doc.setFont('helvetica', 'bold');
    doc.text(`INVOICE: ${bill.billNumber}`, 14, 37);
    doc.setFont('helvetica', 'normal');
    doc.text(`Date: ${formatDateTime(bill.createdAt)}`, 85, 37);

    doc.text(`Customer: ${bill.customerName}`, 14, 43);
    if (bill.customerPhone) doc.text(`Phone: ${bill.customerPhone}`, 85, 43);

    // Items Table
    const tableData = (bill.items || []).map((item, index) => [
      index + 1,
      item.eggType,
      item.unitType.toUpperCase(),
      item.quantity,
      formatCurrency(item.ratePerUnit || item.ratePerEgg, currency),
      formatCurrency(item.totalPrice, currency),
    ]);

    autoTable(doc, {
      startY: 48,
      head: [['#', 'Item / Egg Type', 'Unit', 'Qty', 'Rate', 'Total']],
      body: tableData,
      theme: 'grid',
      headStyles: {
        fillColor: [62, 92, 80],
        textColor: 255,
        fontSize: 8,
      },
      styles: {
        fontSize: 8,
        cellPadding: 2,
        textColor: [43, 36, 32],
      },
      columnStyles: {
        0: { cellWidth: 8 },
        1: { cellWidth: 45 },
        2: { cellWidth: 16 },
        3: { cellWidth: 14, halign: 'right' },
        4: { cellWidth: 20, halign: 'right' },
        5: { cellWidth: 22, halign: 'right' },
      },
    });

    const finalY = (doc).lastAutoTable.finalY + 6;

    // Totals Box
    doc.setFontSize(8);
    doc.text(`Subtotal:`, 85, finalY);
    doc.text(formatCurrency(bill.subtotal || bill.grandTotal, currency), 130, finalY, { align: 'right' });

    if (bill.discount > 0) {
      doc.text(`Discount:`, 85, finalY + 4);
      doc.text(`-${formatCurrency(bill.discount, currency)}`, 130, finalY + 4, { align: 'right' });
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(217, 130, 43);
    doc.text(`Grand Total:`, 85, finalY + 9);
    doc.text(formatCurrency(bill.grandTotal, currency), 130, finalY + 9, { align: 'right' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(43, 36, 32);
    doc.text(`Paid Amount:`, 85, finalY + 14);
    doc.text(formatCurrency(bill.paidAmount, currency), 130, finalY + 14, { align: 'right' });

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(bill.balanceDue > 0 ? 179 : 92, bill.balanceDue > 0 ? 70 : 138, bill.balanceDue > 0 ? 44 : 92);
    doc.text(`Balance Due:`, 85, finalY + 19);
    doc.text(formatCurrency(bill.balanceDue, currency), 130, finalY + 19, { align: 'right' });

    // Payment Mode & Notes
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(110, 100, 93);
    doc.setFontSize(8);
    doc.text(`Payment Mode: ${bill.paymentMode || 'Credit'}`, 14, finalY);
    doc.text(`Status: ${bill.paymentStatus || 'UNPAID'}`, 14, finalY + 4);
    if (bill.notes) doc.text(`Notes: ${bill.notes}`, 14, finalY + 8);

    // Footer note
    doc.setFontSize(7);
    doc.setTextColor(158, 148, 140);
    doc.text(business?.receiptFooterNote || 'Thank you for your business!', 74, 200, { align: 'center' });

    doc.save(`${bill.billNumber}_${bill.customerName.replace(/\s+/g, '_')}.pdf`);
  },

  // Print via browser
  printCurrentReceipt: () => {
    window.print();
  },
};
