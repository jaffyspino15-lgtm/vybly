-- ============================================================================
-- VYBLY Hardening & Indexes
-- Migration: 002_harden_security_and_indexes.sql
-- ============================================================================

-- 1. Restrict SECURITY DEFINER trigger function from public API execution
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- 2. Split collection_products write policy so SELECT has a single permissive policy
drop policy if exists "Manage own collection_products" on public.collection_products;

create policy "Insert own collection_products" on public.collection_products
  for insert to authenticated
  with check (
    exists (
      select 1 from public.collections c
      where c.id = collection_id and c.owner_id = (select auth.uid()) and c.is_curated = false
    )
  );

create policy "Update own collection_products" on public.collection_products
  for update to authenticated
  using (
    exists (
      select 1 from public.collections c
      where c.id = collection_id and c.owner_id = (select auth.uid()) and c.is_curated = false
    )
  )
  with check (
    exists (
      select 1 from public.collections c
      where c.id = collection_id and c.owner_id = (select auth.uid()) and c.is_curated = false
    )
  );

create policy "Delete own collection_products" on public.collection_products
  for delete to authenticated
  using (
    exists (
      select 1 from public.collections c
      where c.id = collection_id and c.owner_id = (select auth.uid()) and c.is_curated = false
    )
  );

-- 3. Add covering indexes for foreign keys
create index if not exists idx_cart_items_product on public.cart_items (product_id);
create index if not exists idx_collection_products_product on public.collection_products (product_id);
create index if not exists idx_discovery_feedback_product on public.discovery_feedback (product_id);
create index if not exists idx_favorites_product on public.favorites (product_id);
create index if not exists idx_saved_collections_collection on public.saved_collections (collection_id);
