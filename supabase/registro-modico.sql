-- Additive migration: blank rates intentionally prevent a quote until confirmed.
create table public.store_modico_rates (
 singleton boolean primary key default true check(singleton),
 bands jsonb not null default '[]'::jsonb check(jsonb_typeof(bands) = 'array' and jsonb_array_length(bands) <= 50),
 registration_cents integer not null default 405 check(registration_cents between 1 and 10000),
 delivery_days integer check(delivery_days between 1 and 120),
 updated_at timestamptz not null default now()
);
alter table public.store_modico_rates enable row level security;
revoke all on public.store_modico_rates from public, anon, authenticated;
grant select on public.store_modico_rates to authenticated, service_role;
grant update(bands, registration_cents, delivery_days, updated_at) on public.store_modico_rates to authenticated;
create policy "Admins read postal rates" on public.store_modico_rates for select to authenticated
 using(exists(select 1 from public.store_admins where user_id=(select auth.uid())));
create policy "Admins update postal rates" on public.store_modico_rates for update to authenticated
 using(exists(select 1 from public.store_admins where user_id=(select auth.uid())))
 with check(singleton and exists(select 1 from public.store_admins where user_id=(select auth.uid())));
insert into public.store_modico_rates(singleton) values(true);
