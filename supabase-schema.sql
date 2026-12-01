create table if not exists public.store_data (
  user_id uuid primary key references auth.users (id) on delete cascade,
  payload jsonb not null default '{"products":[],"customers":[],"employees":[],"invoices":[],"stockLogs":[],"purchases":[]}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.store_data enable row level security;

drop policy if exists "Users manage their own store data" on public.store_data;
create policy "Users manage their own store data"
  on public.store_data
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on public.store_data from anon;
grant select, insert, update, delete on public.store_data to authenticated;
