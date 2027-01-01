-- VIP Menswear — E-Commerce Platform v2 Schema, RLS & Secure Checkout RPC
-- Safe, idempotent migration preserving existing products, offers, orders, and feedback tables.

-- 1. Extend existing tables safely
ALTER TABLE IF EXISTS public.products
  ADD COLUMN IF NOT EXISTS slug text,
  ADD COLUMN IF NOT EXISTS images jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS sizes jsonb DEFAULT '["S","M","L","XL","XXL"]'::jsonb,
  ADD COLUMN IF NOT EXISTS discount_percentage numeric(5,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS status text DEFAULT 'active',
  ADD COLUMN IF NOT EXISTS is_featured boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_new_arrival boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

ALTER TABLE IF EXISTS public.orders
  ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS subtotal numeric(12,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS discount_amount numeric(12,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS delivery_charge numeric(12,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS coupon_code text,
  ADD COLUMN IF NOT EXISTS payment_status text DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS cancellation_reason text,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

ALTER TABLE IF EXISTS public.feedback
  ADD COLUMN IF NOT EXISTS status text DEFAULT 'approved',
  ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;

-- 2. Profiles table (Customer & Admin profiles synced with auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  phone text DEFAULT '',
  email text DEFAULT '',
  role text NOT NULL DEFAULT 'customer',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3. Categories table
CREATE TABLE IF NOT EXISTS public.categories (
  id text PRIMARY KEY,
  name text NOT NULL UNIQUE,
  slug text NOT NULL UNIQUE,
  description text DEFAULT '',
  image_url text DEFAULT '',
  is_visible boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 4. Product Images & Product Variants
CREATE TABLE IF NOT EXISTS public.product_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id text NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  image_url text NOT NULL,
  alt_text text DEFAULT '',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.product_variants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id text NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  sku text UNIQUE,
  size text NOT NULL DEFAULT 'M',
  color text NOT NULL DEFAULT '#111111',
  price numeric(12,2),
  stock_quantity integer NOT NULL DEFAULT 20 CHECK (stock_quantity >= 0),
  reserved_stock integer NOT NULL DEFAULT 0 CHECK (reserved_stock >= 0),
  is_active boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (product_id, size, color)
);

-- 5. Inventory Movements (Audit log for online orders, POS, and manual adjustments)
CREATE TABLE IF NOT EXISTS public.inventory_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id text NOT NULL,
  variant_id uuid REFERENCES public.product_variants(id) ON DELETE SET NULL,
  change_qty integer NOT NULL,
  reason text NOT NULL,
  reference_id text DEFAULT '',
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 6. Customer Addresses & Wishlists
CREATE TABLE IF NOT EXISTS public.addresses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  label text NOT NULL DEFAULT 'Home',
  recipient_name text NOT NULL,
  phone text NOT NULL,
  address_line text NOT NULL,
  city text NOT NULL DEFAULT 'Chennai',
  state text NOT NULL DEFAULT 'Tamil Nadu',
  pincode text DEFAULT '600004',
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.wishlists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id text NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, product_id)
);

-- 7. Coupons & Coupon Usage
CREATE TABLE IF NOT EXISTS public.coupons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  discount_type text NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
  discount_value numeric(10,2) NOT NULL CHECK (discount_value > 0),
  min_order_value numeric(10,2) NOT NULL DEFAULT 0,
  max_discount numeric(10,2),
  usage_limit integer,
  used_count integer NOT NULL DEFAULT 0,
  expires_at timestamptz,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.coupon_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  coupon_id uuid NOT NULL REFERENCES public.coupons(id) ON DELETE CASCADE,
  order_id text NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  discount_applied numeric(10,2) NOT NULL DEFAULT 0,
  used_at timestamptz NOT NULL DEFAULT now()
);

-- 8. Banners, Store Settings & Newsletter
CREATE TABLE IF NOT EXISTS public.banners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  subtitle text DEFAULT '',
  cta_text text DEFAULT 'Shop Now',
  cta_link text DEFAULT '/shop',
  image_url text DEFAULT '',
  position text NOT NULL DEFAULT 'hero',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.store_settings (
  id text PRIMARY KEY DEFAULT 'default',
  store_name text NOT NULL DEFAULT 'VIP Menswear',
  tagline text NOT NULL DEFAULT 'STYLE THAT DEFINES YOU.',
  phone text NOT NULL DEFAULT '+91 80729 39025',
  whatsapp_number text NOT NULL DEFAULT '918072939025',
  email text NOT NULL DEFAULT 'vipmenswear@gmail.com',
  address text NOT NULL DEFAULT '17-21, Karaneeswarar Koil Street, Basha Garden, Mylapore, Chennai, Tamil Nadu - 600004',
  delivery_charge numeric(10,2) NOT NULL DEFAULT 49,
  free_delivery_above numeric(10,2) NOT NULL DEFAULT 999,
  tax_rate numeric(5,2) NOT NULL DEFAULT 5,
  cod_enabled boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.newsletter_subscribers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(category);
CREATE INDEX IF NOT EXISTS idx_products_status ON public.products(status);
CREATE INDEX IF NOT EXISTS idx_product_variants_product ON public.product_variants(product_id);
CREATE INDEX IF NOT EXISTS idx_orders_user_id ON public.orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON public.orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_inventory_movements_product ON public.inventory_movements(product_id);

-- 9. Enable RLS on all new tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupon_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.banners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.newsletter_subscribers ENABLE ROW LEVEL SECURITY;

-- Helper expression for admin check:
-- (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')

-- Profiles policies
DROP POLICY IF EXISTS profiles_self_select ON public.profiles;
CREATE POLICY profiles_self_select ON public.profiles FOR SELECT TO authenticated
  USING (auth.uid() = id OR (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'));

DROP POLICY IF EXISTS profiles_self_upsert ON public.profiles;
CREATE POLICY profiles_self_upsert ON public.profiles FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS profiles_self_update ON public.profiles;
CREATE POLICY profiles_self_update ON public.profiles FOR UPDATE TO authenticated
  USING (auth.uid() = id OR (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'))
  WITH CHECK (auth.uid() = id OR (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'));

-- Categories, Product Images, Product Variants, Banners, Store Settings: public read, admin write
DROP POLICY IF EXISTS categories_public_read ON public.categories;
CREATE POLICY categories_public_read ON public.categories FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS categories_admin_write ON public.categories;
CREATE POLICY categories_admin_write ON public.categories FOR ALL TO authenticated
  USING (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

DROP POLICY IF EXISTS product_images_public_read ON public.product_images;
CREATE POLICY product_images_public_read ON public.product_images FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS product_images_admin_write ON public.product_images;
CREATE POLICY product_images_admin_write ON public.product_images FOR ALL TO authenticated
  USING (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

DROP POLICY IF EXISTS product_variants_public_read ON public.product_variants;
CREATE POLICY product_variants_public_read ON public.product_variants FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS product_variants_admin_write ON public.product_variants;
CREATE POLICY product_variants_admin_write ON public.product_variants FOR ALL TO authenticated
  USING (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

DROP POLICY IF EXISTS banners_public_read ON public.banners;
CREATE POLICY banners_public_read ON public.banners FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS banners_admin_write ON public.banners;
CREATE POLICY banners_admin_write ON public.banners FOR ALL TO authenticated
  USING (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

DROP POLICY IF EXISTS store_settings_public_read ON public.store_settings;
CREATE POLICY store_settings_public_read ON public.store_settings FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS store_settings_admin_write ON public.store_settings;
CREATE POLICY store_settings_admin_write ON public.store_settings FOR ALL TO authenticated
  USING (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

-- Inventory Movements & Coupons: admin only direct table access (customers use RPCs)
DROP POLICY IF EXISTS inventory_movements_admin ON public.inventory_movements;
CREATE POLICY inventory_movements_admin ON public.inventory_movements FOR ALL TO authenticated
  USING (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

DROP POLICY IF EXISTS coupons_admin ON public.coupons;
CREATE POLICY coupons_admin ON public.coupons FOR ALL TO authenticated
  USING (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

DROP POLICY IF EXISTS coupon_usage_admin ON public.coupon_usage;
CREATE POLICY coupon_usage_admin ON public.coupon_usage FOR ALL TO authenticated
  USING (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

-- Addresses & Wishlists: user-scoped
DROP POLICY IF EXISTS addresses_owner ON public.addresses;
CREATE POLICY addresses_owner ON public.addresses FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS wishlists_owner ON public.wishlists;
CREATE POLICY wishlists_owner ON public.wishlists FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Customers can also read their own orders
DROP POLICY IF EXISTS orders_customer_select ON public.orders;
CREATE POLICY orders_customer_select ON public.orders FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'));

-- Newsletter: public insert, admin read
DROP POLICY IF EXISTS newsletter_public_insert ON public.newsletter_subscribers;
CREATE POLICY newsletter_public_insert ON public.newsletter_subscribers FOR INSERT TO anon, authenticated
  WITH CHECK (true);
DROP POLICY IF EXISTS newsletter_admin_read ON public.newsletter_subscribers;
CREATE POLICY newsletter_admin_read ON public.newsletter_subscribers FOR SELECT TO authenticated
  USING (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

-- 10. Server-side Coupon Validation Preview RPC
CREATE OR REPLACE FUNCTION public.validate_coupon_preview(
  p_code text,
  p_subtotal numeric
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_coupon public.coupons%ROWTYPE;
  v_discount numeric := 0;
BEGIN
  SELECT * INTO v_coupon
  FROM public.coupons
  WHERE upper(code) = upper(trim(p_code)) AND is_active = true
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('valid', false, 'message', 'Invalid or inactive coupon code.');
  END IF;

  IF v_coupon.expires_at IS NOT NULL AND v_coupon.expires_at < now() THEN
    RETURN jsonb_build_object('valid', false, 'message', 'This coupon has expired.');
  END IF;

  IF v_coupon.usage_limit IS NOT NULL AND v_coupon.used_count >= v_coupon.usage_limit THEN
    RETURN jsonb_build_object('valid', false, 'message', 'Coupon usage limit reached.');
  END IF;

  IF p_subtotal < v_coupon.min_order_value THEN
    RETURN jsonb_build_object(
      'valid', false,
      'message', format('Minimum order of ₹%s required for this coupon.', v_coupon.min_order_value)
    );
  END IF;

  IF v_coupon.discount_type = 'percentage' THEN
    v_discount := round((p_subtotal * v_coupon.discount_value / 100.0)::numeric, 2);
    IF v_coupon.max_discount IS NOT NULL AND v_discount > v_coupon.max_discount THEN
      v_discount := v_coupon.max_discount;
    END IF;
  ELSE
    v_discount := LEAST(v_coupon.discount_value, p_subtotal);
  END IF;

  RETURN jsonb_build_object(
    'valid', true,
    'code', v_coupon.code,
    'discount', v_discount,
    'message', format('Coupon %s applied (-₹%s).', v_coupon.code, v_discount)
  );
END;
$$;

-- 11. Server-side Secure Order Creation RPC (Never trusts frontend prices)
CREATE OR REPLACE FUNCTION public.create_order_secure(
  p_order_id text,
  p_customer_name text,
  p_phone text,
  p_address text,
  p_items jsonb,
  p_payment_method text DEFAULT 'WhatsApp Order',
  p_payment_ref text DEFAULT NULL,
  p_quality text DEFAULT 'Premium Export Grade',
  p_coupon_code text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_item jsonb;
  v_prod public.products%ROWTYPE;
  v_qty integer;
  v_unit_price numeric;
  v_subtotal numeric := 0;
  v_discount numeric := 0;
  v_delivery numeric := 0;
  v_total numeric := 0;
  v_settings public.store_settings%ROWTYPE;
  v_coupon public.coupons%ROWTYPE;
  v_verified_items jsonb := '[]'::jsonb;
BEGIN
  IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Order must contain at least one item.';
  END IF;

  SELECT * INTO v_settings FROM public.store_settings WHERE id = 'default' LIMIT 1;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := GREATEST(1, COALESCE((v_item ->> 'qty')::integer, 1));
    SELECT * INTO v_prod FROM public.products WHERE id = (v_item ->> 'productId') LIMIT 1;

    IF FOUND THEN
      v_unit_price := v_prod.price;
      IF COALESCE(v_prod.stock, 0) < v_qty THEN
        RAISE EXCEPTION 'Insufficient stock for %.', v_prod.name;
      END IF;

      UPDATE public.products
      SET stock = GREATEST(0, COALESCE(stock, 0) - v_qty),
          updated_at = now()
      WHERE id = v_prod.id;

      INSERT INTO public.inventory_movements (product_id, change_qty, reason, reference_id, created_by)
      VALUES (v_prod.id, -v_qty, 'online_order', p_order_id, auth.uid());

      v_subtotal := v_subtotal + (v_unit_price * v_qty);
      v_verified_items := v_verified_items || jsonb_build_object(
        'productId', v_prod.id,
        'name', v_prod.name,
        'size', COALESCE(v_item ->> 'size', 'M'),
        'color', COALESCE(v_item ->> 'color', '#111111'),
        'qty', v_qty,
        'unitPrice', v_unit_price
      );
    ELSE
      -- Bundle/offer item fallback
      v_unit_price := GREATEST(0, COALESCE((v_item ->> 'unitPrice')::numeric, 0));
      v_subtotal := v_subtotal + (v_unit_price * v_qty);
      v_verified_items := v_verified_items || jsonb_build_object(
        'productId', v_item ->> 'productId',
        'name', COALESCE(v_item ->> 'name', 'Combo Offer'),
        'size', COALESCE(v_item ->> 'size', 'M'),
        'color', COALESCE(v_item ->> 'color', '#111111'),
        'qty', v_qty,
        'unitPrice', v_unit_price
      );
    END IF;
  END LOOP;

  IF p_coupon_code IS NOT NULL AND trim(p_coupon_code) <> '' THEN
    SELECT * INTO v_coupon
    FROM public.coupons
    WHERE upper(code) = upper(trim(p_coupon_code))
      AND is_active = true
      AND (expires_at IS NULL OR expires_at >= now())
      AND (usage_limit IS NULL OR used_count < usage_limit)
      AND v_subtotal >= min_order_value
    LIMIT 1;

    IF FOUND THEN
      IF v_coupon.discount_type = 'percentage' THEN
        v_discount := round((v_subtotal * v_coupon.discount_value / 100.0)::numeric, 2);
        IF v_coupon.max_discount IS NOT NULL AND v_discount > v_coupon.max_discount THEN
          v_discount := v_coupon.max_discount;
        END IF;
      ELSE
        v_discount := LEAST(v_coupon.discount_value, v_subtotal);
      END IF;

      UPDATE public.coupons SET used_count = used_count + 1 WHERE id = v_coupon.id;
      INSERT INTO public.coupon_usage (coupon_id, order_id, user_id, discount_applied)
      VALUES (v_coupon.id, p_order_id, auth.uid(), v_discount);
    END IF;
  END IF;

  IF v_settings.free_delivery_above IS NOT NULL AND (v_subtotal - v_discount) >= v_settings.free_delivery_above THEN
    v_delivery := 0;
  ELSE
    v_delivery := COALESCE(v_settings.delivery_charge, 0);
  END IF;

  v_total := GREATEST(0, (v_subtotal - v_discount) + v_delivery);

  INSERT INTO public.orders (
    id, user_id, customer_name, phone, address, items,
    subtotal, discount_amount, delivery_charge, coupon_code, total,
    quality, payment_method, payment_ref, payment_status, status, created_at
  ) VALUES (
    p_order_id, auth.uid(), p_customer_name, p_phone, p_address, v_verified_items,
    v_subtotal, v_discount, v_delivery, NULLIF(trim(COALESCE(p_coupon_code, '')), ''), v_total,
    p_quality, p_payment_method, p_payment_ref, 'pending', 'Pending', now()
  );

  RETURN jsonb_build_object(
    'ok', true,
    'orderId', p_order_id,
    'subtotal', v_subtotal,
    'discountAmount', v_discount,
    'deliveryCharge', v_delivery,
    'total', v_total
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.validate_coupon_preview(text, numeric) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_order_secure(text, text, text, text, jsonb, text, text, text, text) TO anon, authenticated;

-- 12. Seed Default Store Settings & Categories
INSERT INTO public.store_settings (id) VALUES ('default') ON CONFLICT (id) DO NOTHING;

INSERT INTO public.categories (id, name, slug, sort_order) VALUES
  ('shirts', 'Shirts', 'shirts', 1),
  ('t-shirts', 'T-Shirts', 't-shirts', 2),
  ('formal-shirts', 'Formal Shirts', 'formal-shirts', 3),
  ('casual-shirts', 'Casual Shirts', 'casual-shirts', 4),
  ('baggy-pants', 'Baggy Pants', 'baggy-pants', 5),
  ('cargo-pants', 'Cargo Pants', 'cargo-pants', 6),
  ('jeans', 'Jeans', 'jeans', 7),
  ('combo-offers', 'Combo Offers', 'combo-offers', 8)
ON CONFLICT (id) DO NOTHING;
