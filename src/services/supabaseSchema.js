export const SUPABASE_SCHEMA_SQL = `-- EGGLEDGER SUPABASE PRODUCTION SCHEMA + ROLE-BASED RLS
-- Roles: owner | cashier  (public.users.role)
-- Cashiers may SELECT business data and INSERT new rows.
-- Cashiers may UPDATE only rows they created on the current UTC day.
-- DELETE is owner-only. Settings / staff writes are owner-only.

-- 1. Businesses
CREATE TABLE IF NOT EXISTS businesses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  tagline TEXT,
  phone TEXT,
  address TEXT,
  city TEXT,
  gstin TEXT,
  upi_id TEXT,
  bank_details TEXT,
  receipt_footer_note TEXT,
  eggs_per_tray INT DEFAULT 30,
  trays_per_crate INT DEFAULT 7,
  currency_symbol TEXT DEFAULT 'Rs. ',
  currency_code TEXT DEFAULT 'PKR',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Users (tied to Supabase Auth; role is the source of truth)
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  business_id UUID REFERENCES businesses(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT UNIQUE,
  phone TEXT,
  role TEXT CHECK (role IN ('owner', 'cashier')) DEFAULT 'cashier',
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE users ADD COLUMN IF NOT EXISTS role TEXT;
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('owner', 'cashier'));
UPDATE users SET role = 'cashier' WHERE role IS NULL OR role NOT IN ('owner', 'cashier');
ALTER TABLE users ALTER COLUMN role SET DEFAULT 'cashier';

-- 3. Customers
CREATE TABLE IF NOT EXISTS customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID REFERENCES businesses(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  shop_name TEXT,
  phone TEXT,
  address TEXT,
  city TEXT,
  opening_balance NUMERIC DEFAULT 0,
  current_due NUMERIC DEFAULT 0,
  credit_limit NUMERIC DEFAULT 0,
  default_rate_type TEXT DEFAULT 'wholesale',
  egg_type_preference TEXT,
  last_billed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE customers ADD COLUMN IF NOT EXISTS created_by_user_id UUID REFERENCES users(id);

-- 4. Suppliers
CREATE TABLE IF NOT EXISTS suppliers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID REFERENCES businesses(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  contact_person TEXT,
  phone TEXT,
  farm_location TEXT,
  current_payable NUMERIC DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS created_by_user_id UUID REFERENCES users(id);

-- 4b. Supplier Purchases (Consignments / Farm Stock Inward)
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
ALTER TABLE supplier_purchases ADD COLUMN IF NOT EXISTS rate_per_crate NUMERIC DEFAULT 0;

-- 4c. Supplier Payments (Farm settlements)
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

-- 5. Invoices
CREATE TABLE IF NOT EXISTS invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID REFERENCES businesses(id) ON DELETE CASCADE,
  customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
  bill_number TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT,
  subtotal NUMERIC NOT NULL,
  discount NUMERIC DEFAULT 0,
  grand_total NUMERIC NOT NULL,
  paid_amount NUMERIC DEFAULT 0,
  balance_due NUMERIC NOT NULL,
  payment_mode TEXT DEFAULT 'Cash',
  payment_status TEXT CHECK (payment_status IN ('PAID', 'PARTIAL', 'UNPAID')),
  notes TEXT,
  created_by_user_id UUID REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 6. Invoice Items
CREATE TABLE IF NOT EXISTS invoice_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID REFERENCES invoices(id) ON DELETE CASCADE,
  egg_type TEXT NOT NULL,
  unit_type TEXT CHECK (unit_type IN ('piece', 'tray', 'crate')) NOT NULL,
  quantity NUMERIC NOT NULL,
  rate_per_egg NUMERIC NOT NULL,
  rate_per_unit NUMERIC NOT NULL,
  broken_eggs_count INT DEFAULT 0,
  total_price NUMERIC NOT NULL
);

-- 7. Payments
CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID REFERENCES businesses(id) ON DELETE CASCADE,
  customer_id UUID REFERENCES customers(id) ON DELETE CASCADE,
  amount NUMERIC NOT NULL,
  payment_mode TEXT NOT NULL,
  reference TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE payments ADD COLUMN IF NOT EXISTS created_by_user_id UUID REFERENCES users(id);

-- 8. Stock Transactions
CREATE TABLE IF NOT EXISTS stock_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID REFERENCES businesses(id) ON DELETE CASCADE,
  transaction_type TEXT CHECK (transaction_type IN ('inwardPurchase', 'outwardSale', 'breakageWastage')) NOT NULL,
  pieces_changed INT NOT NULL,
  crates_equivalent INT DEFAULT 0,
  trays_equivalent INT DEFAULT 0,
  reference_number TEXT,
  source_or_destination TEXT,
  running_stock_pieces INT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE stock_transactions ADD COLUMN IF NOT EXISTS created_by_user_id UUID REFERENCES users(id);

-- 9. Expenses
CREATE TABLE IF NOT EXISTS expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID REFERENCES businesses(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  amount NUMERIC NOT NULL,
  payment_mode TEXT NOT NULL,
  note TEXT,
  expense_date TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE expenses ADD COLUMN IF NOT EXISTS created_by_user_id UUID REFERENCES users(id);
ALTER TABLE expenses ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT now();

-- 10. Settings (owner-only via RLS)
CREATE TABLE IF NOT EXISTS settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID UNIQUE REFERENCES businesses(id) ON DELETE CASCADE,
  config JSONB NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Helper: current user's profile without tripping RLS recursion
CREATE OR REPLACE FUNCTION public.eggledger_current_profile()
RETURNS TABLE (id uuid, business_id uuid, role text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT u.id, u.business_id, u.role
  FROM public.users u
  WHERE u.id = auth.uid()
$$;

CREATE OR REPLACE FUNCTION public.eggledger_is_owner()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE((SELECT p.role FROM public.eggledger_current_profile() p LIMIT 1), '') = 'owner'
$$;

CREATE OR REPLACE FUNCTION public.eggledger_business_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.business_id FROM public.eggledger_current_profile() p LIMIT 1
$$;

-- Cashier may update a row they created on the current UTC calendar day; owner always.
CREATE OR REPLACE FUNCTION public.eggledger_can_update_row(row_created_by uuid, row_created_at timestamptz)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.eggledger_current_profile() p
    WHERE p.role = 'owner'
       OR (
         p.role = 'cashier'
         AND row_created_by IS NOT NULL
         AND row_created_by = p.id
         AND row_created_at >= date_trunc('day', timezone('utc', now()))
         AND row_created_at <  date_trunc('day', timezone('utc', now())) + interval '1 day'
       )
  )
$$;

GRANT EXECUTE ON FUNCTION public.eggledger_current_profile() TO authenticated;
GRANT EXECUTE ON FUNCTION public.eggledger_is_owner() TO authenticated;
GRANT EXECUTE ON FUNCTION public.eggledger_business_id() TO authenticated;
GRANT EXECUTE ON FUNCTION public.eggledger_can_update_row(uuid, timestamptz) TO authenticated;

ALTER TABLE businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;

-- Drop previous open policies if they exist
DROP POLICY IF EXISTS "Allow access to businesses" ON businesses;
DROP POLICY IF EXISTS "Allow access to users" ON users;
DROP POLICY IF EXISTS "Allow access to customers" ON customers;
DROP POLICY IF EXISTS "Allow access to suppliers" ON suppliers;
DROP POLICY IF EXISTS "Allow access to invoices" ON invoices;
DROP POLICY IF EXISTS "Allow access to invoice_items" ON invoice_items;
DROP POLICY IF EXISTS "Allow access to payments" ON payments;
DROP POLICY IF EXISTS "Allow access to stock_transactions" ON stock_transactions;
DROP POLICY IF EXISTS "Allow access to expenses" ON expenses;
DROP POLICY IF EXISTS "Allow access to settings" ON settings;

-- Businesses
DROP POLICY IF EXISTS businesses_select ON businesses;
DROP POLICY IF EXISTS businesses_update_owner ON businesses;
CREATE POLICY businesses_select ON businesses
  FOR SELECT TO authenticated
  USING (id = public.eggledger_business_id());
CREATE POLICY businesses_update_owner ON businesses
  FOR UPDATE TO authenticated
  USING (id = public.eggledger_business_id() AND public.eggledger_is_owner())
  WITH CHECK (id = public.eggledger_business_id() AND public.eggledger_is_owner());

-- Users / staff (staff management writes are owner-only)
DROP POLICY IF EXISTS users_select_same_business ON users;
DROP POLICY IF EXISTS users_insert_owner ON users;
DROP POLICY IF EXISTS users_update_owner ON users;
DROP POLICY IF EXISTS users_delete_owner ON users;
CREATE POLICY users_select_same_business ON users
  FOR SELECT TO authenticated
  USING (business_id = public.eggledger_business_id());
CREATE POLICY users_insert_owner ON users
  FOR INSERT TO authenticated
  WITH CHECK (business_id = public.eggledger_business_id() AND public.eggledger_is_owner());
CREATE POLICY users_update_owner ON users
  FOR UPDATE TO authenticated
  USING (business_id = public.eggledger_business_id() AND public.eggledger_is_owner())
  WITH CHECK (business_id = public.eggledger_business_id() AND public.eggledger_is_owner());
CREATE POLICY users_delete_owner ON users
  FOR DELETE TO authenticated
  USING (business_id = public.eggledger_business_id() AND public.eggledger_is_owner());

-- Generic tenant policies helper pattern applied per table
DROP POLICY IF EXISTS customers_select ON customers;
DROP POLICY IF EXISTS customers_insert ON customers;
DROP POLICY IF EXISTS customers_update ON customers;
DROP POLICY IF EXISTS customers_delete ON customers;
CREATE POLICY customers_select ON customers
  FOR SELECT TO authenticated
  USING (business_id = public.eggledger_business_id());
CREATE POLICY customers_insert ON customers
  FOR INSERT TO authenticated
  WITH CHECK (
    business_id = public.eggledger_business_id()
    AND (created_by_user_id IS NULL OR created_by_user_id = auth.uid())
  );
CREATE POLICY customers_update ON customers
  FOR UPDATE TO authenticated
  USING (
    business_id = public.eggledger_business_id()
    AND public.eggledger_can_update_row(created_by_user_id, created_at)
  )
  WITH CHECK (business_id = public.eggledger_business_id());
CREATE POLICY customers_delete ON customers
  FOR DELETE TO authenticated
  USING (business_id = public.eggledger_business_id() AND public.eggledger_is_owner());

DROP POLICY IF EXISTS suppliers_select ON suppliers;
DROP POLICY IF EXISTS suppliers_insert ON suppliers;
DROP POLICY IF EXISTS suppliers_update ON suppliers;
DROP POLICY IF EXISTS suppliers_delete ON suppliers;
CREATE POLICY suppliers_select ON suppliers
  FOR SELECT TO authenticated
  USING (business_id = public.eggledger_business_id());
CREATE POLICY suppliers_insert ON suppliers
  FOR INSERT TO authenticated
  WITH CHECK (
    business_id = public.eggledger_business_id()
    AND (created_by_user_id IS NULL OR created_by_user_id = auth.uid())
  );
CREATE POLICY suppliers_update ON suppliers
  FOR UPDATE TO authenticated
  USING (
    business_id = public.eggledger_business_id()
    AND public.eggledger_can_update_row(created_by_user_id, created_at)
  )
  WITH CHECK (business_id = public.eggledger_business_id());
CREATE POLICY suppliers_delete ON suppliers
  FOR DELETE TO authenticated
  USING (business_id = public.eggledger_business_id() AND public.eggledger_is_owner());

DROP POLICY IF EXISTS invoices_select ON invoices;
DROP POLICY IF EXISTS invoices_insert ON invoices;
DROP POLICY IF EXISTS invoices_update ON invoices;
DROP POLICY IF EXISTS invoices_delete ON invoices;
CREATE POLICY invoices_select ON invoices
  FOR SELECT TO authenticated
  USING (business_id = public.eggledger_business_id());
CREATE POLICY invoices_insert ON invoices
  FOR INSERT TO authenticated
  WITH CHECK (
    business_id = public.eggledger_business_id()
    AND (created_by_user_id IS NULL OR created_by_user_id = auth.uid())
  );
CREATE POLICY invoices_update ON invoices
  FOR UPDATE TO authenticated
  USING (
    business_id = public.eggledger_business_id()
    AND public.eggledger_can_update_row(created_by_user_id, created_at)
  )
  WITH CHECK (business_id = public.eggledger_business_id());
CREATE POLICY invoices_delete ON invoices
  FOR DELETE TO authenticated
  USING (business_id = public.eggledger_business_id() AND public.eggledger_is_owner());

DROP POLICY IF EXISTS invoice_items_select ON invoice_items;
DROP POLICY IF EXISTS invoice_items_insert ON invoice_items;
DROP POLICY IF EXISTS invoice_items_update ON invoice_items;
DROP POLICY IF EXISTS invoice_items_delete ON invoice_items;
CREATE POLICY invoice_items_select ON invoice_items
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM invoices i
      WHERE i.id = invoice_items.invoice_id
        AND i.business_id = public.eggledger_business_id()
    )
  );
CREATE POLICY invoice_items_insert ON invoice_items
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM invoices i
      WHERE i.id = invoice_items.invoice_id
        AND i.business_id = public.eggledger_business_id()
    )
  );
CREATE POLICY invoice_items_update ON invoice_items
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM invoices i
      WHERE i.id = invoice_items.invoice_id
        AND i.business_id = public.eggledger_business_id()
        AND public.eggledger_can_update_row(i.created_by_user_id, i.created_at)
    )
  );
CREATE POLICY invoice_items_delete ON invoice_items
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM invoices i
      WHERE i.id = invoice_items.invoice_id
        AND i.business_id = public.eggledger_business_id()
        AND public.eggledger_is_owner()
    )
  );

DROP POLICY IF EXISTS payments_select ON payments;
DROP POLICY IF EXISTS payments_insert ON payments;
DROP POLICY IF EXISTS payments_update ON payments;
DROP POLICY IF EXISTS payments_delete ON payments;
CREATE POLICY payments_select ON payments
  FOR SELECT TO authenticated
  USING (business_id = public.eggledger_business_id());
CREATE POLICY payments_insert ON payments
  FOR INSERT TO authenticated
  WITH CHECK (
    business_id = public.eggledger_business_id()
    AND (created_by_user_id IS NULL OR created_by_user_id = auth.uid())
  );
CREATE POLICY payments_update ON payments
  FOR UPDATE TO authenticated
  USING (
    business_id = public.eggledger_business_id()
    AND public.eggledger_can_update_row(created_by_user_id, created_at)
  )
  WITH CHECK (business_id = public.eggledger_business_id());
CREATE POLICY payments_delete ON payments
  FOR DELETE TO authenticated
  USING (business_id = public.eggledger_business_id() AND public.eggledger_is_owner());

DROP POLICY IF EXISTS stock_transactions_select ON stock_transactions;
DROP POLICY IF EXISTS stock_transactions_insert ON stock_transactions;
DROP POLICY IF EXISTS stock_transactions_update ON stock_transactions;
DROP POLICY IF EXISTS stock_transactions_delete ON stock_transactions;
CREATE POLICY stock_transactions_select ON stock_transactions
  FOR SELECT TO authenticated
  USING (business_id = public.eggledger_business_id());
CREATE POLICY stock_transactions_insert ON stock_transactions
  FOR INSERT TO authenticated
  WITH CHECK (
    business_id = public.eggledger_business_id()
    AND (created_by_user_id IS NULL OR created_by_user_id = auth.uid())
  );
CREATE POLICY stock_transactions_update ON stock_transactions
  FOR UPDATE TO authenticated
  USING (
    business_id = public.eggledger_business_id()
    AND public.eggledger_can_update_row(created_by_user_id, created_at)
  )
  WITH CHECK (business_id = public.eggledger_business_id());
CREATE POLICY stock_transactions_delete ON stock_transactions
  FOR DELETE TO authenticated
  USING (business_id = public.eggledger_business_id() AND public.eggledger_is_owner());

DROP POLICY IF EXISTS expenses_select ON expenses;
DROP POLICY IF EXISTS expenses_insert ON expenses;
DROP POLICY IF EXISTS expenses_update ON expenses;
DROP POLICY IF EXISTS expenses_delete ON expenses;
CREATE POLICY expenses_select ON expenses
  FOR SELECT TO authenticated
  USING (business_id = public.eggledger_business_id());
CREATE POLICY expenses_insert ON expenses
  FOR INSERT TO authenticated
  WITH CHECK (
    business_id = public.eggledger_business_id()
    AND (created_by_user_id IS NULL OR created_by_user_id = auth.uid())
  );
CREATE POLICY expenses_update ON expenses
  FOR UPDATE TO authenticated
  USING (
    business_id = public.eggledger_business_id()
    AND public.eggledger_can_update_row(created_by_user_id, COALESCE(created_at, expense_date))
  )
  WITH CHECK (business_id = public.eggledger_business_id());
CREATE POLICY expenses_delete ON expenses
  FOR DELETE TO authenticated
  USING (business_id = public.eggledger_business_id() AND public.eggledger_is_owner());

-- Settings: owner-only (blocks cashier API reads of config / reports settings)
DROP POLICY IF EXISTS settings_select_owner ON settings;
DROP POLICY IF EXISTS settings_insert_owner ON settings;
DROP POLICY IF EXISTS settings_update_owner ON settings;
DROP POLICY IF EXISTS settings_delete_owner ON settings;
CREATE POLICY settings_select_owner ON settings
  FOR SELECT TO authenticated
  USING (business_id = public.eggledger_business_id() AND public.eggledger_is_owner());
CREATE POLICY settings_insert_owner ON settings
  FOR INSERT TO authenticated
  WITH CHECK (business_id = public.eggledger_business_id() AND public.eggledger_is_owner());
CREATE POLICY settings_update_owner ON settings
  FOR UPDATE TO authenticated
  USING (business_id = public.eggledger_business_id() AND public.eggledger_is_owner())
  WITH CHECK (business_id = public.eggledger_business_id() AND public.eggledger_is_owner());
CREATE POLICY settings_delete_owner ON settings
  FOR DELETE TO authenticated
  USING (business_id = public.eggledger_business_id() AND public.eggledger_is_owner());

-- Realtime (ignore if already published)
DO $$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE invoices; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE payments; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE stock_transactions; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
`;

// Run this in SQL Editor after tables exist. The POS uses the anon key (no Auth login),
// so RLS must allow anon or Table Editor will fill while the app still sees empty rows.
export const SUPABASE_APP_SYNC_SQL = `-- EggLedger: unlock tables so the POS anon key can write
-- Run this in SQL Editor, then click Upload POS data in the app.

GRANT USAGE ON SCHEMA public TO anon, authenticated, public;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO anon, authenticated, public;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, public;

ALTER TABLE IF EXISTS businesses DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS customers DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS suppliers DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS supplier_purchases DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS supplier_payments DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS invoices DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS invoice_items DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS payments DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS stock_transactions DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS expenses DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS settings DISABLE ROW LEVEL SECURITY;
`;


