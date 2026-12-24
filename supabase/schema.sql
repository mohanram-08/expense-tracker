-- =============================================================================
-- Ledgr — Personal Expense Tracker
-- Supabase PostgreSQL Schema, RLS Policies, Triggers & Realtime Setup
-- =============================================================================
-- Run this entire script in the Supabase SQL Editor (Dashboard -> SQL Editor).
-- It is idempotent where practical and follows Supabase security best practices:
--   • Strict Row Level Security on every exposed table
--   • (select auth.uid()) caching inside policies for optimal query plans
--   • Explicit TO authenticated targeting with USING + WITH CHECK on UPDATE
--   • Trigger helper isolated in the non-exposed `private` schema
--   • Exact numeric(14,2) monetary types & timestamptz timestamps
--   • Realtime publication enabled for live multi-device sync
-- =============================================================================

create extension if not exists pgcrypto;

-- Non-exposed schema for privileged trigger helpers
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- 1. Tables
-- -----------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  email text,
  phone text,
  currency text not null default 'INR'
    check (currency in ('INR', 'USD', 'EUR', 'GBP', 'AED', 'SGD')),
  monthly_budget numeric(14, 2) not null default 50000.00
    check (monthly_budget >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 48),
  type text not null check (type in ('expense', 'income')),
  icon text not null default 'tag',
  color text not null default '#71717A',
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  constraint categories_user_name_type_unique unique (user_id, name, type)
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  category_id uuid references public.categories (id) on delete set null,
  type text not null check (type in ('expense', 'income')),
  amount numeric(14, 2) not null check (amount > 0),
  transaction_date date not null default current_date,
  payment_method text not null default 'UPI'
    check (payment_method in ('UPI', 'Cash', 'Card', 'Bank Transfer')),
  merchant text,
  note text,
  is_recurring boolean not null default false,
  recurring_interval text
    check (recurring_interval is null or recurring_interval in ('monthly')),
  -- Optional deterministic key for idempotent Guest -> Cloud migration
  client_ref text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint transactions_user_client_ref_unique unique (user_id, client_ref)
);

create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  -- NULL category_id represents the user's global monthly spending limit
  category_id uuid references public.categories (id) on delete cascade,
  -- 'default' for standing monthly budget, or 'YYYY-MM' for month-specific override
  month text not null default 'default'
    check (month = 'default' or month ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  amount numeric(14, 2) not null check (amount >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint budgets_user_category_month_unique unique nulls not distinct (user_id, category_id, month)
);

-- -----------------------------------------------------------------------------
-- 2. Indexes (RLS ownership columns, joins & ledger sorting/filtering)
-- -----------------------------------------------------------------------------

create index if not exists categories_user_id_idx
  on public.categories (user_id);

create index if not exists transactions_user_date_idx
  on public.transactions (user_id, transaction_date desc, created_at desc);

create index if not exists transactions_user_category_idx
  on public.transactions (user_id, category_id);

create index if not exists transactions_user_type_idx
  on public.transactions (user_id, type);

create index if not exists budgets_user_id_idx
  on public.budgets (user_id);

create index if not exists budgets_category_id_idx
  on public.budgets (category_id);

-- -----------------------------------------------------------------------------
-- 3. Explicit Data API Privileges (Least Privilege)
-- -----------------------------------------------------------------------------

grant usage on schema public to authenticated;

revoke all on public.profiles from anon, public;
revoke all on public.categories from anon, public;
revoke all on public.transactions from anon, public;
revoke all on public.budgets from anon, public;

grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.categories to authenticated;
grant select, insert, update, delete on public.transactions to authenticated;
grant select, insert, update, delete on public.budgets to authenticated;

-- -----------------------------------------------------------------------------
-- 4. Row Level Security (RLS)
-- -----------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.transactions enable row level security;
alter table public.budgets enable row level security;

-- Profiles
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Categories
drop policy if exists "categories_select_own" on public.categories;
create policy "categories_select_own"
  on public.categories for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "categories_insert_own" on public.categories;
create policy "categories_insert_own"
  on public.categories for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "categories_update_own" on public.categories;
create policy "categories_update_own"
  on public.categories for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "categories_delete_own" on public.categories;
create policy "categories_delete_own"
  on public.categories for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- Transactions
drop policy if exists "transactions_select_own" on public.transactions;
create policy "transactions_select_own"
  on public.transactions for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "transactions_insert_own" on public.transactions;
create policy "transactions_insert_own"
  on public.transactions for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "transactions_update_own" on public.transactions;
create policy "transactions_update_own"
  on public.transactions for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "transactions_delete_own" on public.transactions;
create policy "transactions_delete_own"
  on public.transactions for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- Budgets
drop policy if exists "budgets_select_own" on public.budgets;
create policy "budgets_select_own"
  on public.budgets for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "budgets_insert_own" on public.budgets;
create policy "budgets_insert_own"
  on public.budgets for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "budgets_update_own" on public.budgets;
create policy "budgets_update_own"
  on public.budgets for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "budgets_delete_own" on public.budgets;
create policy "budgets_delete_own"
  on public.budgets for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- -----------------------------------------------------------------------------
-- 5. Triggers: updated_at & automatic onboarding on signup
-- -----------------------------------------------------------------------------

create or replace function private.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();

drop trigger if exists transactions_set_updated_at on public.transactions;
create trigger transactions_set_updated_at
  before update on public.transactions
  for each row execute function private.set_updated_at();

drop trigger if exists budgets_set_updated_at on public.budgets;
create trigger budgets_set_updated_at
  before update on public.budgets
  for each row execute function private.set_updated_at();

-- Auto-create profile, default categories, and default global budget on signup
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  default_name text;
begin
  default_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    nullif(new.phone, ''),
    'Account Holder'
  );

  insert into public.profiles (id, display_name, email, phone, currency, monthly_budget)
  values (new.id, default_name, new.email, new.phone, 'INR', 50000.00)
  on conflict (id) do nothing;

  insert into public.categories (user_id, name, type, icon, color, is_default)
  values
    -- Expense categories
    (new.id, 'Food & Dining',   'expense', 'utensils',       '#B45309', true),
    (new.id, 'Groceries',       'expense', 'shopping-basket','#047857', true),
    (new.id, 'Transport',       'expense', 'car',            '#0369A1', true),
    (new.id, 'Rent & Housing',  'expense', 'home',           '#3F3F46', true),
    (new.id, 'Utilities',       'expense', 'zap',            '#A16207', true),
    (new.id, 'Shopping',        'expense', 'shopping-bag',   '#9F1239', true),
    (new.id, 'Subscriptions',   'expense', 'repeat',         '#52525B', true),
    (new.id, 'Health',          'expense', 'heart-pulse',    '#0F766E', true),
    (new.id, 'Travel',          'expense', 'plane',          '#1D4ED8', true),
    (new.id, 'Entertainment',   'expense', 'film',           '#6D28D9', true),
    (new.id, 'Education',       'expense', 'graduation-cap', '#475569', true),
    (new.id, 'Other',           'expense', 'tag',            '#71717A', true),
    -- Income categories
    (new.id, 'Salary',          'income',  'briefcase',      '#059669', true),
    (new.id, 'Freelance',       'income',  'laptop',         '#0D9488', true),
    (new.id, 'Investments',     'income',  'trending-up',    '#15803D', true),
    (new.id, 'Refunds',         'income',  'rotate-ccw',     '#52525B', true),
    (new.id, 'Other Income',    'income',  'plus-circle',    '#71717A', true)
  on conflict (user_id, name, type) do nothing;

  insert into public.budgets (user_id, category_id, month, amount)
  values (new.id, null, 'default', 50000.00)
  on conflict (user_id, category_id, month) do nothing;

  return new;
end;
$$;

revoke execute on function private.handle_new_user() from public, anon, authenticated, service_role;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- -----------------------------------------------------------------------------
-- 6. Realtime Publication (live cross-device updates)
-- -----------------------------------------------------------------------------

alter table public.transactions replica identity full;

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'transactions'
  ) then
    alter publication supabase_realtime add table public.transactions;
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'categories'
  ) then
    alter publication supabase_realtime add table public.categories;
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'budgets'
  ) then
    alter publication supabase_realtime add table public.budgets;
  end if;
end $$;
