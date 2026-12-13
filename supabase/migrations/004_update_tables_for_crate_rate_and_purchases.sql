-- Migration 004: Add Rate Per Crate & Supplier Purchases Tables
-- Paste this script into Supabase SQL Editor and click "Run":
-- https://supabase.com/dashboard/project/_/sql

-- 1. Add rate_per_crate to invoice_items
ALTER TABLE IF EXISTS invoice_items ADD COLUMN IF NOT EXISTS rate_per_crate NUMERIC DEFAULT 0;

-- 2. Create supplier_purchases table (Farm purchases / Inward consignments)
CREATE TABLE IF NOT EXISTS supplier_purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID REFERENCES businesses(id) ON DELETE CASCADE,
  supplier_id UUID REFERENCES suppliers(id) ON DELETE CASCADE,
  supplier_name TEXT NOT NULL,
  crates_count NUMERIC NOT NULL DEFAULT 0,
  total_eggs INT NOT NULL DEFAULT 0,
  rate_per_crate NUMERIC NOT NULL DEFAULT 0,
  rate_per_egg NUMERIC NOT NULL DEFAULT 0,
  total_amount NUMERIC NOT NULL DEFAULT 0,
  paid_amount NUMERIC NOT NULL DEFAULT 0,
  due_amount NUMERIC NOT NULL DEFAULT 0,
  payment_status TEXT DEFAULT 'UNPAID',
  reference_number TEXT,
  vehicle_number TEXT,
  batch_lot TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Ensure columns exist if table was already created previously
ALTER TABLE IF EXISTS supplier_purchases ADD COLUMN IF NOT EXISTS rate_per_crate NUMERIC DEFAULT 0;
ALTER TABLE IF EXISTS supplier_purchases ADD COLUMN IF NOT EXISTS rate_per_egg NUMERIC DEFAULT 0;
ALTER TABLE IF EXISTS supplier_purchases ADD COLUMN IF NOT EXISTS crates_count NUMERIC DEFAULT 0;
ALTER TABLE IF EXISTS supplier_purchases ADD COLUMN IF NOT EXISTS total_eggs INT DEFAULT 0;
ALTER TABLE IF EXISTS supplier_purchases ADD COLUMN IF NOT EXISTS due_amount NUMERIC DEFAULT 0;
ALTER TABLE IF EXISTS supplier_purchases ADD COLUMN IF NOT EXISTS vehicle_number TEXT;
ALTER TABLE IF EXISTS supplier_purchases ADD COLUMN IF NOT EXISTS batch_lot TEXT;

-- 3. Create supplier_payments table (Payments made to poultry farms)
CREATE TABLE IF NOT EXISTS supplier_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID REFERENCES businesses(id) ON DELETE CASCADE,
  supplier_id UUID REFERENCES suppliers(id) ON DELETE CASCADE,
  amount NUMERIC NOT NULL DEFAULT 0,
  payment_mode TEXT NOT NULL DEFAULT 'Cash',
  reference TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 4. Grant access to anon & authenticated roles for sync
GRANT USAGE ON SCHEMA public TO anon, authenticated, public;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO anon, authenticated, public;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, public;

-- 5. Disable Row Level Security for anon POS sync
ALTER TABLE IF EXISTS supplier_purchases DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS supplier_payments DISABLE ROW LEVEL SECURITY;
