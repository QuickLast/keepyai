begin;
create schema if not exists keepyai_private;
revoke all on schema keepyai_private from public, anon, authenticated;

create table keepyai_private.push_device(
 endpoint text primary key, uid uuid not null references auth.users(id) on delete cascade,
 keys jsonb not null, created_at timestamptz not null default now(), test_at timestamptz
);
create index push_devices_uid on keepyai_private.push_device(uid);
create table keepyai_private.push_job(
 endpoint text references keepyai_private.push_device(endpoint) on delete cascade,
 id text, at timestamptz not null, body text not null, queued_for timestamptz not null,
 attempt smallint not null default 0, lease uuid, lease_until timestamptz,
 primary key(endpoint,id)
);
create index push_jobs_when on keepyai_private.push_job(queued_for);
-- Receipt prevents replay of identical deliveries after full sync or response loss.
create table keepyai_private.push_receipt(
 endpoint text references keepyai_private.push_device(endpoint) on delete cascade,
 id text, at timestamptz, primary key(endpoint,id,at)
);
create table keepyai_private.push_rate(
 uid uuid references auth.users(id) on delete cascade, kind text,
 started_at timestamptz not null, n integer not null, primary key(uid,kind)
);
alter table keepyai_private.push_device enable row level security;
alter table keepyai_private.push_job enable row level security;
alter table keepyai_private.push_receipt enable row level security;
alter table keepyai_private.push_rate enable row level security;

create function public.keepyai_push_client(u uuid,a text,e text,data jsonb default '{}'::jsonb)
 returns jsonb language plpgsql security definer set search_path = '' as $$
declare lim int; hits int; k jsonb; e_owner uuid;
begin
 if u is null or a not in('subscribe','unsubscribe','test','sync') then raise exception 'invalid'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(u::text,0));
 lim := case a when 'test' then 4 when 'sync' then 15 when 'subscribe' then 6 else 12 end;
 insert into keepyai_private.push_rate as r values(u,a,clock_timestamp(),1)
 on conflict (uid,kind) do update set
 n=case when r.started_at<clock_timestamp()-interval '1 minute' then 1 else least(r.n+1,1000) end,
 started_at=case when r.started_at<clock_timestamp()-interval '1 minute' then clock_timestamp() else r.started_at end
 returning n into hits;
 if hits>lim then return '{"code":"rate"}';end if;
 if a='subscribe' then
  if (select count(*) from keepyai_private.push_device d where d.uid=u)>=4 and not exists(select 1 from keepyai_private.push_device d where d.uid=u and d.endpoint=e) then return '{"code":"cap"}';end if;
  insert into keepyai_private.push_device(endpoint,uid,keys) values(e,u,data)
  on conflict(endpoint) do update set keys=excluded.keys where push_device.uid=u
  returning uid into e_owner;
  if e_owner is null then return '{"code":"missing"}';end if;
  return '{"ok":true}';
 end if;
 select d.keys into k from keepyai_private.push_device d where d.endpoint=e and d.uid=u for update;
 if k is null then
  if a='unsubscribe' then return '{"ok":true}';end if;
  return '{"code":"missing"}';
 end if;
 if a='unsubscribe' then delete from keepyai_private.push_device d where d.endpoint=e and d.uid=u;
 elsif a='test' then
  update keepyai_private.push_device d set test_at=clock_timestamp()
  where d.endpoint=e and d.uid=u and (d.test_at is null or d.test_at<clock_timestamp()-interval '15 seconds');
  if not found then return '{"code":"rate"}';end if;
  return pg_catalog.jsonb_build_object('ok',true,'keys',k);
 else
  if jsonb_array_length(data)>24 then raise exception 'invalid';end if;
  -- Remove only rows not in replacement. Preserve leases and attempts for equivalent rows.
  delete from keepyai_private.push_job j where j.endpoint=e and not exists (
    select 1 from jsonb_to_recordset(data) as t(id text, at timestamptz, body text)
    where t.id=j.id and t.at=j.at and t.body=j.body);
  insert into keepyai_private.push_job(endpoint,id,at,body,queued_for)
   select e,t.id,t.at,t.body,t.at from jsonb_to_recordset(data) as t(id text,at timestamptz,body text)
   where not exists(select 1 from keepyai_private.push_receipt r where r.endpoint=e and r.id=t.id and r.at=t.at)
   on conflict(endpoint,id) do nothing;
 end if;
 return '{"ok":true}';
end;
$$;

create function public.keepyai_push_claim()
 returns table(endpoint text,id text,body text,lease uuid,keys jsonb,attempt smallint)
 language plpgsql security definer set search_path = '' as $$
begin
 delete from keepyai_private.push_job j where j.at<now()-interval '10 minutes' or j.attempt>=3 and (j.lease_until is null or j.lease_until<now());
 delete from keepyai_private.push_receipt r where r.at<now()-interval '1 day';
 return query
 with due as (
  select j.endpoint,j.id from keepyai_private.push_job j where j.queued_for<=now()
  and j.attempt<3 and (j.lease_until is null or j.lease_until<now())
  order by j.queued_for limit 18 for update of j skip locked
 ), claimed as (
  update keepyai_private.push_job j set lease=pg_catalog.gen_random_uuid(),lease_until=now()+interval '90 seconds',attempt=j.attempt+1
  from due where j.endpoint=due.endpoint and j.id=due.id
  returning j.endpoint,j.id,j.body,j.lease,j.attempt
 ) select c.endpoint,c.id,c.body,c.lease,d.keys,c.attempt from claimed c join keepyai_private.push_device d on d.endpoint=c.endpoint;
end;
$$;

create function public.keepyai_push_finish(e text,i text,l uuid,result text,k jsonb)
 returns void language plpgsql security definer set search_path = '' as $$
declare j keepyai_private.push_job%rowtype;
begin
 -- Keep device before job lock ordering consistent with sync / unsubscribe.
 perform 1 from keepyai_private.push_device d where d.endpoint=e for update;
 select q.* into j from keepyai_private.push_job q where q.endpoint=e and q.id=i and q.lease=l for update;
 if not found then return;end if;
 if result='gone' then
  delete from keepyai_private.push_device d where d.endpoint=e and d.keys=k;
 elsif result='retry' and j.attempt<3 then
  update keepyai_private.push_job q set lease=null,lease_until=null,queued_for=now()+interval '1 minute'*j.attempt where q.endpoint=e and q.id=i;
 else
  if result='accepted' then insert into keepyai_private.push_receipt values(e,i,j.at) on conflict do nothing;end if;
  delete from keepyai_private.push_job q where q.endpoint=e and q.id=i;
 end if;
end;
$$;

create function public.keepyai_push_prune(u uuid,e text,k jsonb)
 returns void language sql security definer set search_path = '' as $$
 delete from keepyai_private.push_device d where d.uid=u and d.endpoint=e and d.keys=k;
$$;

revoke all on function public.keepyai_push_client(uuid,text,text,jsonb), public.keepyai_push_claim(), public.keepyai_push_finish(text,text,uuid,text,jsonb), public.keepyai_push_prune(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.keepyai_push_client(uuid,text,text,jsonb), public.keepyai_push_claim(), public.keepyai_push_finish(text,text,uuid,text,jsonb), public.keepyai_push_prune(uuid,text,jsonb) to service_role;
commit;
