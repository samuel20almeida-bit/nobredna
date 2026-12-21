-- The public site receives only published reviews. All DB access is server-side.
create table public.casa_vitrine (
 singleton boolean primary key default true check(singleton),
 version integer not null default 0,
 settings jsonb not null default '{}' check(jsonb_typeof(settings)='object')
);
insert into public.casa_vitrine(singleton) values(true);
create table public.casa_feedback (
 id uuid primary key default gen_random_uuid(),
 created_at timestamptz not null default now(),
 kind text not null check(kind in ('review','wait')),
 subject text not null check(length(subject) between 1 and 140),
 product_id uuid references public.store_products(id) on delete cascade,
 stars int, reader text, body text, email text,
 status text not null default 'pending',
 rate_key text not null check(rate_key ~ '^[0-9a-f]{64}$'),
 check(case when kind='review' then
    product_id is not null and email is null and stars is not null and stars between 1 and 5
    and reader is not null and length(reader) between 2 and 50 and body is not null and length(body) between 5 and 900
    and status in ('pending','published','hidden')
  else product_id is null and stars is null and reader is null and body is null and email is not null
    and length(email) between 5 and 254 and status in ('pending','contacted') end)
);
create unique index casa_wait_unique on public.casa_feedback(subject,lower(email)) where kind='wait';
create index casa_activity on public.casa_feedback(rate_key,created_at);
create index casa_queue on public.casa_feedback(status,created_at desc);
alter table public.casa_vitrine enable row level security;
alter table public.casa_feedback enable row level security;
revoke all on public.casa_vitrine,public.casa_feedback from public,anon,authenticated;
grant select,update on public.casa_vitrine to service_role;
grant select,insert,update,delete on public.casa_feedback to service_role;
create function public.casa_guard() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 perform pg_advisory_xact_lock(hashtextextended(new.rate_key,34));
 if (select count(*) from public.casa_feedback where rate_key=new.rate_key and created_at>now()-interval '15 minutes')>=6 then
   raise exception 'casa_limited';
 end if;
 if new.kind='review' then
   if not exists(select 1 from public.store_products where id=new.product_id and slug=new.subject and published and status='active') then raise exception 'casa_unavailable'; end if;
   if exists(select 1 from public.casa_feedback where rate_key=new.rate_key and product_id=new.product_id and created_at>now()-interval '15 minutes') then raise exception 'casa_limited'; end if;
 elsif not exists(select 1 from public.casa_vitrine where settings->'launch'->>'title'=new.subject) then
    raise exception 'casa_unavailable';
 end if;
 return new;
end $$;
revoke all on function public.casa_guard() from public,anon,authenticated;
create trigger guard_casa_feedback before insert on public.casa_feedback for each row execute function public.casa_guard();
