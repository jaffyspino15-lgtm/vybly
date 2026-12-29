-- ============================================================================
-- VYBLY Database Schema — Supabase PostgreSQL
-- Migration: 001_initial_schema.sql
--
-- Features:
--  - Complete relational model for VYBLY mood-based shopping platform
--  - Primary keys, foreign keys, check constraints, and indexes
--  - Updated-at trigger helper
--  - Row Level Security (RLS) policies:
--      * Public read access for catalog & curated collections
--      * Strict owner-only access for private user records
--  - Supabase Storage bucket & policies for moodboard uploads
-- ============================================================================

create extension if not exists "pgcrypto";

-- ---------- Helper trigger for updated_at ----------
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------- 1. Profiles ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  display_name text not null default '',
  avatar_url text,
  bio text default '',
  preferred_budget numeric(10, 2) default 100.00 check (preferred_budget >= 0),
  preferred_categories text[] default '{}',
  active_blend jsonb default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

-- Auto-create profile row on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, display_name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'display_name', split_part(coalesce(new.email, 'viber'), '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- 2. Categories ----------
create table if not exists public.categories (
  id text primary key,
  slug text not null unique,
  name text not null,
  description text default '',
  icon text default 'sparkles',
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- ---------- 3. Aesthetic Tags ----------
create table if not exists public.aesthetic_tags (
  id text primary key,
  slug text not null unique,
  name text not null,
  tagline text default '',
  description text default '',
  accent_hex text not null,
  secondary_hex text not null,
  gradient_css text not null,
  preview_emoji text default '✦',
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- ---------- 4. Products ----------
create table if not exists public.products (
  id text primary key,
  slug text not null unique,
  name text not null,
  brand text not null default 'VYBLY Studio',
  category_id text not null references public.categories (id) on delete restrict,
  slot_type text, -- lamp | mat | organizer | accessory | audio | decor | fashion
  price numeric(10, 2) not null check (price >= 0),
  description text not null default '',
  image_url text not null,
  palette text[] not null default '{}',
  primary_color text not null default '#C4B5FD',
  icon_key text not null default 'sparkles',
  materials text[] default '{}',
  rating numeric(3, 2) not null default 4.8 check (rating >= 0 and rating <= 5),
  reviews_count int not null default 0,
  in_stock boolean not null default true,
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_products_category on public.products (category_id);
create index if not exists idx_products_price on public.products (price);
create index if not exists idx_products_slot on public.products (slot_type);
create index if not exists idx_products_featured on public.products (is_featured) where is_featured = true;

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at
  before update on public.products
  for each row execute function public.handle_updated_at();

-- ---------- 5. Product <-> Aesthetic Tags (weighted) ----------
create table if not exists public.product_aesthetic_tags (
  product_id text not null references public.products (id) on delete cascade,
  aesthetic_tag_id text not null references public.aesthetic_tags (id) on delete cascade,
  weight numeric(4, 3) not null default 0.500 check (weight >= 0 and weight <= 1),
  primary key (product_id, aesthetic_tag_id)
);

create index if not exists idx_pat_aesthetic on public.product_aesthetic_tags (aesthetic_tag_id, weight desc);

-- ---------- 6. Favorites ----------
create table if not exists public.favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  product_id text not null references public.products (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);

create index if not exists idx_favorites_user on public.favorites (user_id);

-- ---------- 7. Carts ----------
create table if not exists public.carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  budget numeric(10, 2) default 100.00 check (budget >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_carts_updated_at on public.carts;
create trigger trg_carts_updated_at
  before update on public.carts
  for each row execute function public.handle_updated_at();

-- ---------- 8. Cart Items ----------
create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts (id) on delete cascade,
  product_id text not null references public.products (id) on delete cascade,
  quantity int not null default 1 check (quantity > 0),
  is_locked boolean not null default false,
  slot_type text,
  added_at timestamptz not null default now(),
  unique (cart_id, product_id)
);

create index if not exists idx_cart_items_cart on public.cart_items (cart_id);

-- ---------- 9. Vibe Blends ----------
create table if not exists public.vibe_blends (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  blend jsonb not null, -- e.g. [{"slug":"cozy","percentage":50}, ...]
  accent_gradient text,
  created_at timestamptz not null default now()
);

create index if not exists idx_vibe_blends_user on public.vibe_blends (user_id, created_at desc);

-- ---------- 10. Moodboards ----------
create table if not exists public.moodboards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  description text default '',
  cards jsonb not null default '[]'::jsonb, -- ordered array of inspiration image cards
  palette text[] not null default '{}',
  storage_paths text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_moodboards_user on public.moodboards (user_id, updated_at desc);

drop trigger if exists trg_moodboards_updated_at on public.moodboards;
create trigger trg_moodboards_updated_at
  before update on public.moodboards
  for each row execute function public.handle_updated_at();

-- ---------- 11. Collections ----------
create table if not exists public.collections (
  id text primary key,
  slug text not null unique,
  owner_id uuid references auth.users (id) on delete cascade, -- NULL = curated public VYBLY collection
  is_curated boolean not null default true,
  title text not null,
  subtitle text default '',
  description text not null default '',
  cover_image text not null,
  aesthetic_slugs text[] not null default '{}',
  accent_gradient text not null default 'linear-gradient(135deg, #E9D5FF, #FBCFE8)',
  created_at timestamptz not null default now()
);

create index if not exists idx_collections_curated on public.collections (is_curated);
create index if not exists idx_collections_owner on public.collections (owner_id) where owner_id is not null;

-- ---------- 12. Collection Products ----------
create table if not exists public.collection_products (
  collection_id text not null references public.collections (id) on delete cascade,
  product_id text not null references public.products (id) on delete cascade,
  position int not null default 0,
  primary key (collection_id, product_id)
);

-- Saved collections (user bookmarks curated collections)
create table if not exists public.saved_collections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  collection_id text not null references public.collections (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, collection_id)
);

create index if not exists idx_saved_collections_user on public.saved_collections (user_id);

-- ---------- 13. Discovery Feedback (Swipe mode) ----------
create table if not exists public.discovery_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  product_id text not null references public.products (id) on delete cascade,
  action text not null check (action in ('love', 'skip', 'more_like_this')),
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);

create index if not exists idx_feedback_user on public.discovery_feedback (user_id, created_at desc);

-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.aesthetic_tags enable row level security;
alter table public.products enable row level security;
alter table public.product_aesthetic_tags enable row level security;
alter table public.favorites enable row level security;
alter table public.carts enable row level security;
alter table public.cart_items enable row level security;
alter table public.vibe_blends enable row level security;
alter table public.moodboards enable row level security;
alter table public.collections enable row level security;
alter table public.collection_products enable row level security;
alter table public.saved_collections enable row level security;
alter table public.discovery_feedback enable row level security;

-- Public catalog read policies
create policy "Public read categories" on public.categories
  for select using (true);

create policy "Public read aesthetic_tags" on public.aesthetic_tags
  for select using (true);

create policy "Public read products" on public.products
  for select using (true);

create policy "Public read product_aesthetic_tags" on public.product_aesthetic_tags
  for select using (true);

-- Collections: public read for curated, owner full access for personal collections
create policy "Read curated or own collections" on public.collections
  for select using (is_curated = true or (select auth.uid()) = owner_id);

create policy "Insert own collections" on public.collections
  for insert to authenticated
  with check ((select auth.uid()) = owner_id and is_curated = false);

create policy "Update own collections" on public.collections
  for update to authenticated
  using ((select auth.uid()) = owner_id and is_curated = false)
  with check ((select auth.uid()) = owner_id and is_curated = false);

create policy "Delete own collections" on public.collections
  for delete to authenticated
  using ((select auth.uid()) = owner_id and is_curated = false);

create policy "Read collection_products for visible collections" on public.collection_products
  for select using (
    exists (
      select 1 from public.collections c
      where c.id = collection_id and (c.is_curated = true or c.owner_id = (select auth.uid()))
    )
  );

create policy "Manage own collection_products" on public.collection_products
  for all to authenticated using (
    exists (
      select 1 from public.collections c
      where c.id = collection_id and c.owner_id = (select auth.uid()) and c.is_curated = false
    )
  ) with check (
    exists (
      select 1 from public.collections c
      where c.id = collection_id and c.owner_id = (select auth.uid()) and c.is_curated = false
    )
  );

-- Profiles: own row only
create policy "Read own profile" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);
create policy "Update own profile" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);
create policy "Insert own profile" on public.profiles
  for insert to authenticated
  with check ((select auth.uid()) = id);

-- Favorites: own rows only
create policy "Manage own favorites" on public.favorites
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Carts: own row only
create policy "Manage own cart" on public.carts
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Cart items: own cart only
create policy "Manage own cart items" on public.cart_items
  for all to authenticated using (
    exists (select 1 from public.carts c where c.id = cart_id and c.user_id = (select auth.uid()))
  ) with check (
    exists (select 1 from public.carts c where c.id = cart_id and c.user_id = (select auth.uid()))
  );

-- Vibe blends: own rows only
create policy "Manage own vibe blends" on public.vibe_blends
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Moodboards: own rows only
create policy "Manage own moodboards" on public.moodboards
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Saved collections: own rows only
create policy "Manage own saved collections" on public.saved_collections
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Discovery feedback: own rows only
create policy "Manage own discovery feedback" on public.discovery_feedback
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- ============================================================================
-- Supabase Storage Bucket for Moodboard Uploads
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'moodboards',
  'moodboards',
  true,
  5242880, -- 5 MB
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do nothing;

create policy "Public view moodboard images" on storage.objects
  for select using (bucket_id = 'moodboards');

create policy "Authenticated users upload own moodboard images" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'moodboards' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Authenticated users delete own moodboard images" on storage.objects
  for delete to authenticated
  using (bucket_id = 'moodboards' and (storage.foldername(name))[1] = (select auth.uid())::text);
