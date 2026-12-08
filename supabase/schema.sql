-- =====================================================================
-- Cuenzi · Esquema de Supabase (PostgreSQL)
-- Ejecutar completo en: Supabase > SQL Editor > New query > Run
-- Crea las tablas accounts y categories con sus políticas RLS.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Tabla: accounts (cuentas del usuario)
-- ---------------------------------------------------------------------
create table if not exists public.accounts (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid()
                  references auth.users (id) on delete cascade,
  name            text not null check (char_length(name) between 1 and 60),
  type            text not null check (type in ('cash', 'debit', 'credit', 'savings')),
  initial_balance numeric(12, 2) not null default 0,
  currency        text not null default 'MXN' check (currency = 'MXN'),
  created_at      timestamptz not null default now()
);

create index if not exists accounts_user_id_idx on public.accounts (user_id);

-- ---------------------------------------------------------------------
-- Tabla: categories (categorías de ingreso o gasto)
-- ---------------------------------------------------------------------
create table if not exists public.categories (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid()
             references auth.users (id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 40),
  type       text not null check (type in ('income', 'expense')),
  color      text not null default '#22c55e' check (color ~ '^#[0-9a-fA-F]{6}$'),
  icon       text not null default 'tag',
  created_at timestamptz not null default now(),
  unique (user_id, name, type)
);

create index if not exists categories_user_id_idx on public.categories (user_id);

-- ---------------------------------------------------------------------
-- Permisos para usuarios autenticados (la seguridad fina la da RLS)
-- ---------------------------------------------------------------------
grant select, insert, update, delete on public.accounts   to authenticated;
grant select, insert, update, delete on public.categories to authenticated;

-- ---------------------------------------------------------------------
-- Row Level Security: cada usuario solo ve y modifica sus propias filas
-- ---------------------------------------------------------------------
alter table public.accounts   enable row level security;
alter table public.categories enable row level security;

-- accounts
drop policy if exists "accounts_select_own" on public.accounts;
create policy "accounts_select_own" on public.accounts
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "accounts_insert_own" on public.accounts;
create policy "accounts_insert_own" on public.accounts
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "accounts_update_own" on public.accounts;
create policy "accounts_update_own" on public.accounts
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "accounts_delete_own" on public.accounts;
create policy "accounts_delete_own" on public.accounts
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- categories
drop policy if exists "categories_select_own" on public.categories;
create policy "categories_select_own" on public.categories
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "categories_insert_own" on public.categories;
create policy "categories_insert_own" on public.categories
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "categories_update_own" on public.categories;
create policy "categories_update_own" on public.categories
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "categories_delete_own" on public.categories;
create policy "categories_delete_own" on public.categories
  for delete to authenticated
  using ((select auth.uid()) = user_id);
