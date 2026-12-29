-- ============================================================================
-- VYBLY Orders Schema & INR Defaults
-- Migration: 004_orders_and_inr.sql
-- ============================================================================

-- 1. Orders table
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'confirmed' check (status in ('confirmed', 'packed', 'shipped', 'delivered', 'cancelled')),
  payment_method text not null check (payment_method in ('upi', 'card', 'cod')),
  payment_status text not null default 'paid' check (payment_status in ('paid', 'pending')),
  payment_reference text default '',
  subtotal numeric(12, 2) not null check (subtotal >= 0),
  shipping_fee numeric(12, 2) not null default 0 check (shipping_fee >= 0),
  tax_amount numeric(12, 2) not null default 0 check (tax_amount >= 0),
  total numeric(12, 2) not null check (total >= 0),
  currency text not null default 'INR',
  shipping_name text not null,
  shipping_email text not null,
  shipping_phone text not null,
  shipping_address text not null,
  shipping_city text not null,
  shipping_state text not null,
  shipping_pincode text not null,
  notes text default '',
  estimated_delivery date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_orders_user on public.orders (user_id, created_at desc);

drop trigger if exists trg_orders_updated_at on public.orders;
create trigger trg_orders_updated_at
  before update on public.orders
  for each row execute function public.handle_updated_at();

-- 2. Order items table (snapshot of product at checkout time)
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id text references public.products (id) on delete set null,
  product_name text not null,
  product_slug text not null,
  product_image text not null,
  brand text default '',
  slot_type text default '',
  unit_price numeric(12, 2) not null check (unit_price >= 0),
  quantity int not null default 1 check (quantity > 0),
  line_total numeric(12, 2) not null check (line_total >= 0)
);

create index if not exists idx_order_items_order on public.order_items (order_id);
create index if not exists idx_order_items_product on public.order_items (product_id);

-- 3. RLS Policies
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

create policy "Read own orders" on public.orders
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Insert own orders" on public.orders
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Update own orders" on public.orders
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Read own order_items" on public.order_items
  for select to authenticated
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_id and o.user_id = (select auth.uid())
    )
  );

create policy "Insert own order_items" on public.order_items
  for insert to authenticated
  with check (
    exists (
      select 1 from public.orders o
      where o.id = order_id and o.user_id = (select auth.uid())
    )
  );

-- 4. Explicit Data API grants
grant select, insert, update, delete on public.orders to service_role;
grant select, insert, update, delete on public.order_items to service_role;
grant select, insert, update on public.orders to authenticated;
grant select, insert on public.order_items to authenticated;

-- 5. Update default budget columns to INR-friendly defaults
alter table public.profiles alter column preferred_budget set default 12000.00;
alter table public.carts alter column budget set default 12000.00;
