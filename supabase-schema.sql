create table if not exists public.store_data (
  user_id uuid primary key references auth.users (id) on delete cascade,
  payload jsonb not null default '{"products":[],"customers":[],"employees":[],"invoices":[],"stockLogs":[],"purchases":[],"warehouseSales":[],"warehouseMonths":[],"warehouseSuppliers":[],"warehouseTypes":[]}'::jsonb,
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

create table if not exists public.signup_rate_limits (
  ip_hash text primary key check (length(ip_hash) = 64),
  window_started_at timestamptz not null default now(),
  attempts integer not null default 1 check (attempts > 0)
);

alter table public.signup_rate_limits enable row level security;
revoke all on public.signup_rate_limits from public, anon, authenticated;
grant all on public.signup_rate_limits to service_role;

create or replace function public.consume_signup_rate_limit(p_ip_hash text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  request_count integer;
begin
  if p_ip_hash is null or length(p_ip_hash) <> 64 then
    return false;
  end if;

  insert into public.signup_rate_limits (ip_hash, window_started_at, attempts)
  values (p_ip_hash, now(), 1)
  on conflict (ip_hash) do update
  set attempts = case
        when public.signup_rate_limits.window_started_at <= now() - interval '1 hour' then 1
        else public.signup_rate_limits.attempts + 1
      end,
      window_started_at = case
        when public.signup_rate_limits.window_started_at <= now() - interval '1 hour' then now()
        else public.signup_rate_limits.window_started_at
      end
  returning attempts into request_count;

  return request_count <= 10;
end;
$$;

revoke all on function public.consume_signup_rate_limit(text) from public, anon, authenticated;
grant execute on function public.consume_signup_rate_limit(text) to service_role;
