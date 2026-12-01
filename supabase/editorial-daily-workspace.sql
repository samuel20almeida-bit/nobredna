-- Additive upgrade for the dedicated NobreDNA database. No payment, capture,
-- stock reservation or public catalogue policy is modified.
begin;

-- The agency support number is editable only inside the private admin area;
-- anonymous callers retain permission to read the editorial number only.
grant update(technical_whatsapp) on public.editorial_support_settings to authenticated;

create table public.editorial_projects (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid unique references public.editorial_leads(id) on delete set null,
  title text not null check(char_length(trim(title)) between 1 and 200),
  author_name text not null check(char_length(trim(author_name)) between 1 and 200),
  author_email text not null default '' check(char_length(author_email)<=160),
  stage text not null default 'contract' check(stage in ('contract','manuscript','revision','design','publication','published','paused')),
  due_on date,
  next_action text not null default '' check(char_length(next_action)<=240),
  notes text not null default '' check(char_length(notes)<=4000),
  documents_url text not null default '' check(char_length(documents_url)<=1500 and (documents_url='' or documents_url ~ '^https://')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.editorial_projects enable row level security;
revoke all on public.editorial_projects from public,anon,authenticated;
grant select,insert on public.editorial_projects to authenticated;
grant update(title,author_name,author_email,stage,due_on,next_action,notes,documents_url) on public.editorial_projects to authenticated;
create policy "Admin reads editorial projects" on public.editorial_projects for select to authenticated
  using (exists(select 1 from public.store_admins where user_id=(select auth.uid())));
create policy "Admin creates editorial projects" on public.editorial_projects for insert to authenticated
  with check (exists(select 1 from public.store_admins where user_id=(select auth.uid())) and
    (lead_id is null or exists(select 1 from public.editorial_leads l where l.id=lead_id and l.source<>'livros' and l.status='closed')));
create policy "Admin updates editorial projects" on public.editorial_projects for update to authenticated
  using (exists(select 1 from public.store_admins where user_id=(select auth.uid())))
  with check (exists(select 1 from public.store_admins where user_id=(select auth.uid())));
create index editorial_projects_due_idx on public.editorial_projects(due_on) where stage not in ('published','paused');

create table public.editorial_project_events (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.editorial_projects(id) on delete cascade,
  from_stage text,
  to_stage text not null,
  due_on date,
  created_at timestamptz not null default now()
);
alter table public.editorial_project_events enable row level security;
revoke all on public.editorial_project_events from public,anon,authenticated;
grant select on public.editorial_project_events to authenticated;
create policy "Admin reads project history" on public.editorial_project_events for select to authenticated
  using (exists(select 1 from public.store_admins where user_id=(select auth.uid())));
create index editorial_project_events_recent_idx on public.editorial_project_events(project_id,created_at desc);

create function nobredna_private.record_project_change() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if not exists(select 1 from public.store_admins where user_id=(select auth.uid())) then
    raise exception 'project_not_authorized' using errcode='42501';
  end if;
  if tg_op='INSERT' then
    insert into public.editorial_project_events(project_id,from_stage,to_stage,due_on)
      values(new.id,null,new.stage,new.due_on);
  elsif old.stage is distinct from new.stage or old.due_on is distinct from new.due_on
       or old.next_action is distinct from new.next_action or old.notes is distinct from new.notes
       or old.documents_url is distinct from new.documents_url or old.title is distinct from new.title
       or old.author_name is distinct from new.author_name or old.author_email is distinct from new.author_email then
    insert into public.editorial_project_events(project_id,from_stage,to_stage,due_on)
      values(new.id,old.stage,new.stage,new.due_on);
  end if;
  return new;
end $$;
revoke all on function nobredna_private.record_project_change() from public,anon,authenticated;
-- History references the project: insert event only after the parent exists.
create function nobredna_private.stamp_project_change() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
  new.updated_at:=clock_timestamp();
  if tg_op='INSERT' then new.created_at:=new.updated_at; end if;
  return new;
end $$;
revoke all on function nobredna_private.stamp_project_change() from public,anon,authenticated;
create trigger editorial_project_stamp before insert or update on public.editorial_projects
  for each row execute function nobredna_private.stamp_project_change();
create trigger editorial_project_history after insert or update on public.editorial_projects
  for each row execute function nobredna_private.record_project_change();

-- Only intentional cover images (not manuscript or client files). Public URL
-- serves the commercial catalogue; writes still require admin membership.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
  values('nobredna-covers','nobredna-covers',true,2097152,array['image/jpeg','image/png','image/webp']);
create policy "NobreDNA admins upload covers" on storage.objects for insert to authenticated
  with check(bucket_id='nobredna-covers' and name ~ '^covers/[a-f0-9-]{36}\.(jpg|png|webp)$'
    and exists(select 1 from public.store_admins where user_id=(select auth.uid())));
create policy "NobreDNA admins read cover metadata" on storage.objects for select to authenticated
  using(bucket_id='nobredna-covers' and exists(select 1 from public.store_admins where user_id=(select auth.uid())));

-- One task per record, not one card per status; all unresolved support is
-- included even after the first response. Future scheduled work has its own tab.
create function public.editorial_daily_queue(p_view text default 'today',p_page integer default 1) returns jsonb
language sql stable security invoker set search_path='' as $$
 with calendar as (select (now() at time zone 'America/Sao_Paulo')::date as today), tasks as (
  select case when l.source='livros' then 'purchase' else 'editorial' end as kind,
    l.id::text as id,l.customer_name as title,
    case when l.status='new' then 'Fazer primeiro contato'
      when l.follow_up_on is not null then 'Dar retorno'
      when l.next_action<>'' then 'Continuar atendimento' else 'Definir próximo passo' end as action,
    case when l.source='coautoria' then 'Coautoria' when l.source='livros' then 'Solicitação de compra' else 'Projeto editorial' end as detail,
    case when l.follow_up_on<calendar.today then 1 when l.follow_up_on=calendar.today then 2 else 3 end as priority,
    l.follow_up_on as due_on,l.created_at
  from public.editorial_leads l cross join calendar where l.status not in ('closed','lost')
  union all
  select 'support',s.id::text,s.customer_name,
    case when s.first_response_at is null then 'Responder ao cliente' when s.status='waiting_customer' then 'Acompanhar retorno do cliente' else 'Concluir atendimento' end,
    'Pós-venda',case when s.first_response_at is null and s.response_due_at<=now() then 1 when s.first_response_at is null then 2 else 3 end,
    case when s.first_response_at is null then (s.response_due_at at time zone 'America/Sao_Paulo')::date end,s.created_at
  from public.store_support_requests s where s.status<>'resolved'
  union all
  select 'order',o.reference,o.customer_name,
    case when o.payment_review or o.fulfillment_status not in ('preparing','shipped','delivered') then 'Conferir pagamento' else 'Preparar e enviar' end,
    'Pedido online',case when o.payment_review or o.fulfillment_status not in ('preparing','shipped','delivered') then 1 else 2 end,null::date,o.created_at
  from public.store_orders o where (o.payment_review and o.payment_status not in ('refunded','failed','cancelled'))
     or (o.payment_status='paid' and o.fulfillment_status not in ('shipped','delivered'))
  union all
  select 'stock',p.id::text,p.title,'Revisar estoque',p.stock::text||' exemplar(es) disponível(is)',3,null::date,p.created_at
  from public.store_products p where p.status='active' and p.published and p.stock<=3
  union all
  select 'project',p.id::text,p.title,case when p.next_action<>'' then p.next_action else 'Organizar próxima etapa' end,p.author_name,
    case when p.due_on<calendar.today then 1 when p.due_on=calendar.today then 2 else 3 end,p.due_on,p.created_at
  from public.editorial_projects p cross join calendar where p.stage not in ('published','paused')
 ), classified as (
  select tasks.*, (kind in ('editorial','purchase','project') and due_on is not null and due_on>calendar.today) as future
  from tasks cross join calendar
 ), selected as (
  select * from classified where case p_view when 'agenda' then future when 'alerts' then not future and priority<=2 else not future end
 ), visible as (
  select * from selected order by priority,due_on nulls last,created_at,id
  limit 20 offset ((least(greatest(coalesce(p_page,1),1),10000)-1)*20)
 )
 select jsonb_build_object(
   'total',(select count(*) from selected),
   'urgent',(select count(*) from classified where not future and priority=1),
   'high',(select count(*) from classified where not future and priority=2),
   'today',(select count(*) from classified where not future),
   'future',(select count(*) from classified where future),
   'tasks',coalesce((select jsonb_agg(to_jsonb(v)-'future' order by v.priority,v.due_on nulls last,v.created_at,v.id) from visible v),'[]'::jsonb)
 ) where exists(select 1 from public.store_admins where user_id=(select auth.uid()));
$$;
revoke all on function public.editorial_daily_queue(text,integer) from public,anon,authenticated;
grant execute on function public.editorial_daily_queue(text,integer) to authenticated;
commit;
