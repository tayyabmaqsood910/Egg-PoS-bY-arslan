import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatCurrency, formatDate } from '../utils/formatters';

export const reportService = {
  // Export Ledger as PDF (Module 5)
  exportLedgerPdf: ({ entries, customerName = 'General Ledger', dateRange = '', business }) => {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const currency = business?.currencySymbol || 'Rs. ';

    // Header
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(217, 130, 43);
    doc.text(business?.name || 'EggLedger Wholesale Mandi', 14, 18);

    doc.setFontSize(10);
    doc.setTextColor(43, 36, 32);
    doc.text(`ACCOUNT STATEMENT / KHATA: ${customerName.toUpperCase()}`, 14, 25);

    doc.setFontSize(8);
    doc.setTextColor(110, 100, 93);
    doc.setFont('helvetica', 'normal');
    doc.text(`Generated: ${new Date().toLocaleString()} ${dateRange ? `| Period: ${dateRange}` : ''}`, 14, 30);

    const rows = entries.map((entry, idx) => [
      idx + 1,
      formatDate(entry.date),
      entry.referenceNumber || entry.reference || '-',
      entry.particulars || entry.notes || entry.type || '',
      entry.debit > 0 ? formatCurrency(entry.debit, currency) : '-',
      entry.credit > 0 ? formatCurrency(entry.credit, currency) : '-',
      formatCurrency(entry.runningBalance, currency),
    ]);

    autoTable(doc, {
      startY: 35,
      head: [['#', 'Date', 'Ref / Bill #', 'Particulars', 'Debit (+)', 'Credit (-)', 'Balance']],
      body: rows,
      theme: 'striped',
      headStyles: {
        fillColor: [62, 92, 80],
        textColor: 255,
        fontSize: 8,
      },
      styles: {
        fontSize: 8,
        cellPadding: 2.5,
        textColor: [43, 36, 32],
      },
      columnStyles: {
        0: { cellWidth: 10 },
        1: { cellWidth: 22 },
        2: { cellWidth: 26 },
        3: { cellWidth: 60 },
        4: { cellWidth: 24, halign: 'right' },
        5: { cellWidth: 24, halign: 'right' },
        6: { cellWidth: 26, halign: 'right' },
      },
    });

    doc.save(`Ledger_${customerName.replace(/\s+/g, '_')}_${Date.now()}.pdf`);
  },

  // Export Business Profit & Sales Report as PDF (Module 11)
  exportProfitReportPdf: ({ profit, topVolume, topDue, wastageLogs, business, period = 'Monthly' }) => {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const currency = business?.currencySymbol || 'Rs. ';

    // Title
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(217, 130, 43);
    doc.text(business?.name || 'EggLedger Wholesale Mandi', 14, 18);

    doc.setFontSize(11);
    doc.setTextColor(43, 36, 32);
    doc.text(`FINANCIAL PROFITABILITY & PERFORMANCE REPORT (${period.toUpperCase()})`, 14, 25);

    doc.setFontSize(8);
    doc.setTextColor(110, 100, 93);
    doc.setFont('helvetica', 'normal');
    doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 30);

    // Summary KPI Box
    autoTable(doc, {
      startY: 35,
      head: [['Metric', 'Amount / Value']],
      body: [
        ['Total Wholesale Sales', formatCurrency(profit.totalSales, currency)],
        ['Total Farm Purchases', formatCurrency(profit.totalPurchases, currency)],
        ['Operational Expenses (Transport, Labor, Packaging)', formatCurrency(profit.totalExpenses, currency)],
        ['Net Trading Profit (Sales - Purchases - Expenses)', formatCurrency(profit.netProfit, currency)],
        ['Gross Margin', `${profit.marginPercent.toFixed(2)}%`],
        ['Total Egg Pieces Dispatched', `${profit.totalEggsSold.toLocaleString()} pieces`],
      ],
      headStyles: { fillColor: [217, 130, 43], textColor: 255 },
      styles: { fontSize: 8 },
    });

    let currentY = (doc).lastAutoTable.finalY + 8;

    // Top Customers by Volume
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(62, 92, 80);
    doc.text('Top 5 Customers by Volume', 14, currentY);

    autoTable(doc, {
      startY: currentY + 3,
      head: [['Customer', 'Shop / Counter', 'Total Eggs Bought', 'Total Billed']],
      body: topVolume.map((item) => [
        item.customer.name,
        item.customer.shopName || '-',
        `${item.totalVolumeEggs.toLocaleString()} eggs`,
        formatCurrency(item.totalAmount, currency),
      ]),
      headStyles: { fillColor: [62, 92, 80] },
      styles: { fontSize: 8 },
    });

    currentY = (doc).lastAutoTable.finalY + 8;

    // Top Outstanding Receivables
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(179, 70, 44);
    doc.text('Top 5 Outstanding Receivables (Dues)', 14, currentY);

    autoTable(doc, {
      startY: currentY + 3,
      head: [['Customer', 'Phone', 'Credit Limit', 'Current Outstanding Due']],
      body: topDue.map((cust) => [
        cust.name,
        cust.phone || '-',
        formatCurrency(cust.creditLimit, currency),
        formatCurrency(cust.currentDue, currency),
      ]),
      headStyles: { fillColor: [179, 70, 44] },
      styles: { fontSize: 8 },
    });

    currentY = (doc).lastAutoTable.finalY + 8;

    // Wastage Logs
    if (wastageLogs && wastageLogs.length > 0) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(43, 36, 32);
      doc.text('Breakage & Wastage Log', 14, currentY);

      autoTable(doc, {
        startY: currentY + 3,
        head: [['Date', 'Broken Eggs (Pcs)', 'Cause / Stage', 'Batch / Lot', 'Reported By']],
        body: wastageLogs.slice(0, 5).map((w) => [
          formatDate(w.timestamp),
          w.brokenPieces,
          w.cause,
          w.batchLotNumber || '-',
          w.reportedBy || 'Staff',
        ]),
        headStyles: { fillColor: [110, 100, 93] },
        styles: { fontSize: 8 },
      });
    }

      doc.save(`EggLedger_Report_${period}_${Date.now()}.pdf`);
  },

  // Export Operational Expenses & Cash Remaining Balance Statement as PDF
  exportExpenseReportPdf: ({ expenses, cashSummary, business, dateRange = 'All Records' }) => {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const currency = business?.currencySymbol || 'Rs. ';

    // Header
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(217, 130, 43);
    doc.text(business?.name || 'EggLedger Wholesale Mandi', 14, 18);

    doc.setFontSize(10);
    doc.setTextColor(43, 36, 32);
    doc.text('OPERATIONAL EXPENSES & REMAINING BALANCE STATEMENT', 14, 25);

    doc.setFontSize(8);
    doc.setTextColor(110, 100, 93);
    doc.setFont('helvetica', 'normal');
    doc.text(`Generated: ${new Date().toLocaleString()} | Filter Period: ${dateRange}`, 14, 30);

    // Summary Table
    autoTable(doc, {
      startY: 34,
      head: [['Cash & Till Metric', 'Amount']],
      body: [
        ['Total Cash Inflow (Opening Balance + Top-ups + Collections)', formatCurrency(cashSummary?.totalInflow || 0, currency)],
        ['Total Operational Expenses Deducted', formatCurrency(cashSummary?.totalExpenses || 0, currency)],
        ['Current Net Remaining Cash Balance', formatCurrency(cashSummary?.remainingBalance || 0, currency)],
      ],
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
    });

    let currentY = doc.lastAutoTable.finalY + 8;

    // Expenses History Table with Remaining Balance
    const rows = expenses.map((e, idx) => [
      idx + 1,
      formatDate(e.date),
      e.category || 'Expense',
      e.note || '-',
      e.paymentMode || 'Cash',
      formatCurrency(e.amount, currency),
      formatCurrency(e.remainingBalance ?? 0, currency),
    ]);

    autoTable(doc, {
      startY: currentY,
      head: [['#', 'Date', 'Expense Category', 'Note / Particulars', 'Mode', 'Deducted (-)', 'Remaining Balance']],
      body: rows,
      theme: 'striped',
      headStyles: {
        fillColor: [179, 70, 44],
        textColor: 255,
        fontSize: 8,
      },
      styles: {
        fontSize: 8,
        cellPadding: 2.2,
        textColor: [43, 36, 32],
      },
      columnStyles: {
        0: { cellWidth: 8 },
        1: { cellWidth: 20 },
        2: { cellWidth: 32 },
        3: { cellWidth: 50 },
        4: { cellWidth: 20 },
        5: { cellWidth: 25, halign: 'right' },
        6: { cellWidth: 27, halign: 'right' },
      },
    });

    doc.save(`Expense_Balance_Statement_${Date.now()}.pdf`);
  },
};
