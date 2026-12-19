-- Server-only cooldown and retry budget. No email address, OTP or session is stored.
create table public.admin_code_limits (
  account_key text primary key check (account_key ~ '^[a-f0-9]{64}$'),
  window_started timestamptz not null,
  last_requested timestamptz not null,
  requests int not null,
  attempts int not null
);
alter table public.admin_code_limits enable row level security;
revoke all on public.admin_code_limits from public, anon, authenticated;
grant select,insert,update on public.admin_code_limits to service_role;

create function public.admin_code_gate(p_key text,p_action text) returns text
language plpgsql security invoker set search_path='' as $gate$
declare 
  t timestamptz:=clock_timestamp();
  row_data public.admin_code_limits%rowtype;
begin
  if p_key is null or p_key !~ '^[a-f0-9]{64}$' or p_action is null or p_action not in ('send','verify') then
    return 'invalid';
  end if;
  if p_action='send' then
    insert into public.admin_code_limits values (p_key,t,t,1,0)
      on conflict(account_key) do nothing;
    if found then return 'ok'; end if;
  end if;
  select * into row_data from public.admin_code_limits where account_key=p_key for update;
  if not found then return 'expired'; end if;
  if p_action='send' then
    if row_data.last_requested > t-interval '60 seconds' then return 'cooldown'; end if;
    if row_data.window_started <= t-interval '15 minutes' then
      row_data.requests:=0;
      row_data.window_started:=t;
    end if;
    if row_data.requests >= 4 then return 'limited'; end if;
    update public.admin_code_limits set last_requested=t,window_started=row_data.window_started,
      attempts=0,requests=row_data.requests+1 where account_key=p_key;
  else
    if row_data.last_requested <= t-interval '10 minutes' then return 'expired'; end if;
    if row_data.attempts >= 5 then return 'locked'; end if;
    update public.admin_code_limits set attempts=attempts+1 where account_key=p_key;
  end if;
  return 'ok';
end $gate$;
revoke all on function public.admin_code_gate(text,text) from public,anon,authenticated;
grant execute on function public.admin_code_gate(text,text) to service_role;
