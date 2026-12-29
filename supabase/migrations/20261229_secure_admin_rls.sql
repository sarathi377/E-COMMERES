-- VIP Menswear — Secure Admin Auth & Row Level Security (RLS)
-- Run this in Supabase SQL Editor for project: noopuskbdoqhyrjeozyt

-- 1. Grant admin role in server-controlled app_metadata (never user_metadata)
UPDATE auth.users
SET raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb) || '{"role": "admin"}'::jsonb
WHERE email = 'keerthasarathi@gmail.com';

-- 2. Revoke public RPC execution on the event trigger helper function
REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated;

-- 3. public.products: public read, admin-only write
DROP POLICY IF EXISTS products_select_all ON public.products;
DROP POLICY IF EXISTS products_insert_all ON public.products;
DROP POLICY IF EXISTS products_update_all ON public.products;
DROP POLICY IF EXISTS products_delete_all ON public.products;

CREATE POLICY products_public_read ON public.products
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY products_admin_insert ON public.products
  FOR INSERT TO authenticated
  WITH CHECK (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

CREATE POLICY products_admin_update ON public.products
  FOR UPDATE TO authenticated
  USING (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

CREATE POLICY products_admin_delete ON public.products
  FOR DELETE TO authenticated
  USING (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

-- 4. public.offers: public read, admin-only write
DROP POLICY IF EXISTS offers_select_all ON public.offers;
DROP POLICY IF EXISTS offers_insert_all ON public.offers;
DROP POLICY IF EXISTS offers_update_all ON public.offers;
DROP POLICY IF EXISTS offers_delete_all ON public.offers;

CREATE POLICY offers_public_read ON public.offers
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY offers_admin_insert ON public.offers
  FOR INSERT TO authenticated
  WITH CHECK (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

CREATE POLICY offers_admin_update ON public.offers
  FOR UPDATE TO authenticated
  USING (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

CREATE POLICY offers_admin_delete ON public.offers
  FOR DELETE TO authenticated
  USING (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

-- 5. public.orders: public checkout insert, admin-only read/update/delete
DROP POLICY IF EXISTS orders_select_all ON public.orders;
DROP POLICY IF EXISTS orders_insert_all ON public.orders;
DROP POLICY IF EXISTS orders_update_all ON public.orders;
DROP POLICY IF EXISTS orders_delete_all ON public.orders;

CREATE POLICY orders_public_insert ON public.orders
  FOR INSERT TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY orders_admin_select ON public.orders
  FOR SELECT TO authenticated
  USING (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

CREATE POLICY orders_admin_update ON public.orders
  FOR UPDATE TO authenticated
  USING (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

CREATE POLICY orders_admin_delete ON public.orders
  FOR DELETE TO authenticated
  USING (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

-- 6. public.feedback: public read/insert, admin-only update/delete
DROP POLICY IF EXISTS feedback_select_all ON public.feedback;
DROP POLICY IF EXISTS feedback_insert_all ON public.feedback;
DROP POLICY IF EXISTS feedback_update_all ON public.feedback;
DROP POLICY IF EXISTS feedback_delete_all ON public.feedback;

CREATE POLICY feedback_public_read ON public.feedback
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY feedback_public_insert ON public.feedback
  FOR INSERT TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY feedback_admin_update ON public.feedback
  FOR UPDATE TO authenticated
  USING (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

CREATE POLICY feedback_admin_delete ON public.feedback
  FOR DELETE TO authenticated
  USING (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');
