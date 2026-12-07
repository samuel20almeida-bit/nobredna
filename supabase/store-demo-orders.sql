-- Isolated internal training data. No triggers, stock, real orders or notification queues.
create table public.store_demo_orders (
 id uuid primary key default gen_random_uuid(),
 request_key uuid not null unique,
 items jsonb not null check(jsonb_typeof(items)='array' and jsonb_array_length(items) between 1 and 30),
 weight_g integer not null check(weight_g between 1 and 2000),
 subtotal_cents integer not null check(subtotal_cents > 0),
 freight_cents integer not null check(freight_cents > 0),
 total_cents integer generated always as (subtotal_cents+freight_cents) stored,
 delivery_days integer not null check(delivery_days between 1 and 122),
 illustrative boolean not null default true,
 destination text not null check(destination in ('curitiba','saopaulo')),
 method text not null check(method in ('pix','card')),
 payment_status text not null check(payment_status in ('paid','pending','failed')),
 fulfillment_status text not null default 'awaiting' check(fulfillment_status in ('awaiting','preparing','shipped','delivered')),
 support_status text not null default 'none' check(support_status in ('none','open','review','resolved')),
 support_reason text check(support_reason in ('avaria','atraso','cancelamento','duvida')),
 tracking_code text check(tracking_code ~ '^SIM-[0-9A-F]{8}$'),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 paid_at timestamptz,
 shipped_at timestamptz,
 delivered_at timestamptz,
 support_created_at timestamptz,
 support_resolved_at timestamptz,
 archived_at timestamptz,
 check ((payment_status='paid' and paid_at is not null and fulfillment_status<>'awaiting') or (payment_status<>'paid' and paid_at is null and fulfillment_status='awaiting')),
 check (fulfillment_status not in ('shipped','delivered') or (tracking_code is not null and shipped_at is not null)),
 check (fulfillment_status<>'delivered' or delivered_at is not null),
 check (support_status='none' or (payment_status='paid' and support_reason is not null and support_created_at is not null)),
 check (support_status<>'resolved' or support_resolved_at is not null)
);
alter table public.store_demo_orders enable row level security;
revoke all on public.store_demo_orders from public,anon,authenticated;
grant select,insert on public.store_demo_orders to authenticated;
grant update(payment_status,fulfillment_status,support_status,support_reason,tracking_code,updated_at,paid_at,shipped_at,delivered_at,support_created_at,support_resolved_at,archived_at) on public.store_demo_orders to authenticated;
create policy "Admins read training orders" on public.store_demo_orders for select to authenticated using(exists(select 1 from public.store_admins where user_id=(select auth.uid())));
create policy "Admins create training orders" on public.store_demo_orders for insert to authenticated with check(exists(select 1 from public.store_admins where user_id=(select auth.uid())));
create policy "Admins update training orders" on public.store_demo_orders for update to authenticated using(exists(select 1 from public.store_admins where user_id=(select auth.uid()))) with check(exists(select 1 from public.store_admins where user_id=(select auth.uid())));
create index store_demo_orders_recent_idx on public.store_demo_orders (created_at desc) where archived_at is null;
