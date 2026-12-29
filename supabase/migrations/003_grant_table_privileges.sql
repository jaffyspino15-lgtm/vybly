-- ============================================================================
-- VYBLY Data API Grants
-- Migration: 003_grant_table_privileges.sql
--
-- Fixes 42501 "permission denied" when Supabase Data API auto-grant is disabled.
-- All public/authenticated access remains strictly governed by RLS policies.
-- ============================================================================

grant usage on schema public to anon, authenticated, service_role;

-- Backend service_role needs full CRUD across public tables (bypasses RLS)
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

-- Public catalog read access (RLS enabled)
grant select on public.categories to anon, authenticated;
grant select on public.aesthetic_tags to anon, authenticated;
grant select on public.products to anon, authenticated;
grant select on public.product_aesthetic_tags to anon, authenticated;
grant select on public.collections to anon, authenticated;
grant select on public.collection_products to anon, authenticated;

-- Authenticated user-owned tables (strictly gated by RLS policies)
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.favorites to authenticated;
grant select, insert, update, delete on public.carts to authenticated;
grant select, insert, update, delete on public.cart_items to authenticated;
grant select, insert, update, delete on public.vibe_blends to authenticated;
grant select, insert, update, delete on public.moodboards to authenticated;
grant insert, update, delete on public.collections to authenticated;
grant insert, update, delete on public.collection_products to authenticated;
grant select, insert, update, delete on public.saved_collections to authenticated;
grant select, insert, update, delete on public.discovery_feedback to authenticated;

-- Ensure future tables created in public grant access to service_role
alter default privileges in schema public grant select, insert, update, delete on tables to service_role;
alter default privileges in schema public grant usage, select on sequences to service_role;
