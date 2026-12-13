# EggLedger — Wholesale Egg Billing & Management System

EggLedger is a modern, high-performance web POS and inventory management system designed for wholesale egg sellers, Mandi commission agents, and poultry distributors. Built with **React 18**, **Tailwind CSS**, and **Vite**, with direct multi-device synchronization and **Supabase** cloud readiness.

---

## 🚀 Key Modules & Features

- **Module 0 — Architecture & Design System**: Custom Mandi color palette (Amber `#D9822B`, Forest Green `#3E5C50`, Warm Eggshell `#FAF6F0`, Charcoal `#2B2420`), Poppins/Inter typography, soft shadows, responsive sidebar on desktop and bottom navigation on mobile.
- **Module 1 — Auth & Multi-Device Sync**: Multi-role authentication (Owner / Cashier), session persistence across device reloads, real-time cross-tab and cross-device sync via `BroadcastChannel` and Supabase Realtime.
- **Module 2 — Wholesale Dashboard**: Live counter cards for Today's Sales, Cash Collection, Dues Added, Receivables, Stock In Hand, 7-day sales trend chart (Recharts), low-stock and overdue credit limit banners.
- **Module 3 — Customer Khata Management**: Searchable and sortable customer directory, running balance tracking (green if clear, red if due), customer profile with credit limits, full Khata history, and PDF statement generation.
- **Module 4 — Billing / Invoice POS**: Auto-converts wholesale egg units: **Crates** (configurable, default 12 trays = 360 pcs; 6 trays = 180 pcs), **Trays** (30 pcs), and **Pieces**. Rate auto-sync (per-egg ↔ per-unit), running balance preview, settlement options (Paid Full, Partial, Full Credit), Save & Print (F4), and Save & Share via WhatsApp.
- **Module 5 — Consolidated Ledger**: Date-wise Khata entries for all sales, customer payments, farm purchases, and operational expenses with running balance. Full filter toolbar and PDF export (`jsPDF`).
- **Module 6 — Thermal Receipt & Print**: Direct CSS `@media print` optimized for 80mm/58mm thermal POS roll printers and A5 dispatch slips, 1-tap WhatsApp sharing link with preformatted bill details, and PDF download.
- **Module 7 — Stock & Inventory**: Real-time godown inventory in crates, trays, and pieces. Auto-deducted on sales, auto-inwarded on farm purchases, separate breakage/wastage log with damage causes (transit vibration, unloading cracks).
- **Module 8 — Poultry Farm Suppliers**: Supplier directory, consignment inward recording, truck vehicle number & batch lot tracking, and farm payables ledger.
- **Module 9 — Payments & Overdue Reminders**: Record payments (Cash, Online UPI, Bank Transfer, Cheque) with auto-updating balances. Overdue tracking table and 1-tap WhatsApp collection notice generator with prefilled balances and bank/UPI details.
- **Module 10 — Operational Expenses**: Track diesel, loading labor, paper filler trays, and mandi toll fees. Directly integrated into profit calculations.
- **Module 11 — Reports & P&L**: Net trading profit summary equation (`Sales − Purchases − Expenses`), gross margin %, Top 5 customers by volume, Top 5 customers by outstanding due, breakage log, and PDF report downloads.
- **Module 12 — Settings & Staff Roles**: Configurable egg unit conversion ratios (pieces per tray, trays per crate), business receipt profile, printer setup guides, staff role permissions (Owner admin vs Cashier restricted), and full JSON backup/restore.
- **Module 13 — Supabase Cloud Sync**: Pre-configured service layer with complete PostgreSQL DDL schema (10 tables with Row-Level Security and Realtime publications).

---

## 🛠️ Getting Started

### Prerequisites
- Node.js (v18+) & npm

### Development
```bash
# Install dependencies
npm install

# Start Vite dev server
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) in your browser.

### Production Build
```bash
# Build production bundle into /dist
npm run build

# Preview production build locally
npm run preview
```

### Keyboard Shortcuts
- **F2**: Jump directly to New Bill creation
- **F4**: Save and open Thermal Print preview
# Egg-PoS-bY-arslan
