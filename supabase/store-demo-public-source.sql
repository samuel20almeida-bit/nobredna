-- Distinguish orders generated on the storefront from internal training.
alter table public.store_demo_orders add column source text not null default 'admin' check(source in ('admin','public'));
grant select,insert on public.store_demo_orders to service_role;
