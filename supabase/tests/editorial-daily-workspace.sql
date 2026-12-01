-- Transactional QA in the dedicated database: no real data is changed.
begin;
select set_config('nobredna.test.admin_id',(select user_id::text from public.store_admins limit 1),true);
select set_config('nobredna.test.project_id',gen_random_uuid()::text,true);
do $$ begin
 assert not has_table_privilege('anon','public.editorial_projects','SELECT');
 assert not has_table_privilege('anon','public.editorial_project_events','SELECT');
 assert not has_function_privilege('anon','public.editorial_daily_queue(text,integer)','EXECUTE');
 assert not has_table_privilege('authenticated','public.editorial_project_events','INSERT');
end $$;
select set_config('request.jwt.claim.sub',current_setting('nobredna.test.admin_id'),true);
select set_config('request.jwt.claims',jsonb_build_object('sub',current_setting('nobredna.test.admin_id'),'role','authenticated')::text,true);
set local role authenticated;
do $$ declare pid uuid:=current_setting('nobredna.test.project_id')::uuid; q jsonb; today date:=(now() at time zone 'America/Sao_Paulo')::date; old_version timestamptz; begin
 insert into public.editorial_projects(id,title,author_name,stage,due_on) values(pid,'QA projeto transacional','QA author','revision',today-100);
 select updated_at into old_version from public.editorial_projects where id=pid;
 assert (select count(*) from public.editorial_project_events where project_id=pid)=1;
 q:=public.editorial_daily_queue('today',1);
 assert exists(select 1 from jsonb_array_elements(q->'tasks') t where t->>'id'=pid::text and t->>'priority'='1');
 update public.editorial_projects set stage='design',due_on=today+1 where id=pid;
 assert (select updated_at>old_version from public.editorial_projects where id=pid);
 assert (select count(*) from public.editorial_project_events where project_id=pid)=2;
 assert not exists(select 1 from jsonb_array_elements(public.editorial_daily_queue('today',1)->'tasks') t where t->>'id'=pid::text);
 assert exists(select 1 from jsonb_array_elements(public.editorial_daily_queue('agenda',1)->'tasks') t where t->>'id'=pid::text);
 update public.editorial_projects set stage='published' where id=pid;
 assert not exists(select 1 from jsonb_array_elements(public.editorial_daily_queue('agenda',1)->'tasks') t where t->>'id'=pid::text);
end $$;
reset role;
select set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
select set_config('request.jwt.claims',jsonb_build_object('sub',current_setting('request.jwt.claim.sub'),'role','authenticated')::text,true);
set local role authenticated;
do $$ begin
 assert (select count(*) from public.editorial_projects)=0;
 assert (select count(*) from public.editorial_project_events)=0;
 assert public.editorial_daily_queue('today',1) is null;
 begin
   insert into public.editorial_projects(title,author_name) values('QA negado','QA');
   raise exception 'non-admin write must fail';
 exception when insufficient_privilege then null; end;
end $$;
reset role;
rollback;
select 'PASS: private project creation, timeline, queue priority, agenda, completion and non-admin access' as result;
