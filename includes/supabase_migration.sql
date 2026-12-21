-- Run in Supabase SQL Editor. Existing app_state table is preserved.
create table if not exists public.app_state (
  id integer primary key,
  owner_id uuid not null references auth.users(id),
  data jsonb not null,
  revision bigint not null default 1,
  updated_at timestamptz not null default now()
);
alter table public.app_state add column if not exists revision bigint not null default 1;
alter table public.app_state enable row level security;
revoke all on public.app_state from anon, authenticated;
grant select, insert, update on public.app_state to authenticated;

drop policy if exists "Owner can read data" on public.app_state;
drop policy if exists "Owner can insert data" on public.app_state;
drop policy if exists "Owner can update data" on public.app_state;
create policy "Owner can read data" on public.app_state
for select to authenticated using (owner_id = (select auth.uid()));
create policy "Owner can insert data" on public.app_state
for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "Owner can update data" on public.app_state
for update to authenticated using (owner_id = (select auth.uid()))
with check (owner_id = (select auth.uid()));
