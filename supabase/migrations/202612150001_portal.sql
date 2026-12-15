begin;
-- Every approved use of a description is directional and tied to both profile revisions.
create table app.services (
  id uuid primary key default gen_random_uuid(), workspace_id uuid not null,
  seller uuid not null, buyer uuid not null, seller_version integer not null, buyer_version integer not null,
  title text not null, category text not null, sales text not null, expenses text not null,
  evidence text not null, rationale text not null, state text not null check(state in ('active','blocked','retired')),
  locked boolean not null, version integer not null default 1, updated_at timestamptz not null default now(),
  unique(workspace_id,id), check(seller<>buyer),
  foreign key(workspace_id,seller) references app.companies(workspace_id,id),
  foreign key(workspace_id,buyer) references app.companies(workspace_id,id)
);
create unique index service_identity on app.services(workspace_id,seller,buyer,lower(title)) where state<>'retired';
create index service_buyer on app.services(workspace_id,buyer,state);
create table app.service_revisions (
  workspace_id uuid not null, service_id uuid not null, version integer not null,
  snapshot jsonb not null, actor uuid not null, created_at timestamptz not null default now(),
  primary key(service_id,version),
  foreign key(workspace_id,service_id) references app.services(workspace_id,id),
  foreign key(workspace_id,actor) references app.memberships(workspace_id,id)
);
create table app.checks (
  id uuid primary key default gen_random_uuid(), workspace_id uuid not null,
  actor uuid not null, seller uuid not null, buyer uuid not null, request_id uuid not null,
  input jsonb not null, report jsonb not null, created_at timestamptz not null default now(),
  decision text check(decision in ('reviewed','rejected','needs_info')), reviewer uuid,
  note text, reviewed_at timestamptz, unique(actor,request_id), check(seller<>buyer),
  foreign key(workspace_id,seller) references app.companies(workspace_id,id),
  foreign key(workspace_id,buyer) references app.companies(workspace_id,id),
  foreign key(workspace_id,actor) references app.memberships(workspace_id,id),
  foreign key(workspace_id,reviewer) references app.memberships(workspace_id,id)
);
create index check_list on app.checks(workspace_id,created_at desc);
create table app.imports (
  workspace_id uuid not null, actor uuid not null, request_id uuid not null, profiles jsonb not null,
  created_at timestamptz not null default now(), primary key(actor,request_id),
  foreign key(workspace_id,actor) references app.memberships(workspace_id,id)
);
alter table app.services enable row level security;
alter table app.service_revisions enable row level security;
alter table app.checks enable row level security;
alter table app.imports enable row level security;
revoke all on app.services,app.service_revisions,app.checks,app.imports from public,anon,authenticated;

create function public.portal_import(p_request uuid,p_profiles jsonb) returns integer
language plpgsql security definer set search_path='' as $$
declare m app.memberships; item jsonb; old jsonb;
begin
  m:=app.require_admin();
  if p_request is null or p_profiles is null or jsonb_typeof(p_profiles)<>'array'
     or jsonb_array_length(p_profiles) not between 1 and 200 or octet_length(p_profiles::text)>750000
     then raise exception 'Invalid batch' using errcode='22023'; end if;
  insert into app.imports(workspace_id,actor,request_id,profiles) values(m.workspace_id,m.id,p_request,p_profiles)
    on conflict do nothing;
  if not found then
    select profiles into old from app.imports where actor=m.id and request_id=p_request;
    if old is distinct from p_profiles then raise exception 'Batch changed' using errcode='40001'; end if;
    return jsonb_array_length(old);
  end if;
  for item in select * from jsonb_array_elements(p_profiles) loop
    perform public.portal_save_company(item);
  end loop;
  return jsonb_array_length(p_profiles);
end $$;

create function public.portal_directory() returns jsonb language plpgsql security definer set search_path='' as $$
declare m app.memberships;
begin
  m:=app.current_member();
  if m.id is null then raise exception 'Access denied' using errcode='42501'; end if;
  if m.role<>'admin' and not exists(select 1 from app.company_assignments a join app.companies c on c.id=a.company_id
      where a.membership_id=m.id and c.archived_at is null) then return '[]'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'name',c.legal_name,'country',c.registration_jurisdiction,
    'assigned',app.can_read_company(c.id)) order by c.legal_name,c.id),'[]') from app.companies c
    where c.workspace_id=m.workspace_id and c.archived_at is null);
end $$;

create function public.portal_save_service(p_data jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare m app.memberships; s app.companies; b app.companies; rec app.services; k text;
begin
  m:=app.require_admin();
  foreach k in array array['title','category','sales','expenses','rationale','evidence','state'] loop
    if jsonb_typeof(p_data->k) is distinct from 'string' or length(trim(p_data->>k)) not between 1 and
      (case when k in ('title','category') then 120 else 1600 end)
      then raise exception 'Invalid service' using errcode='22023'; end if;
  end loop;
  if p_data->>'state' not in ('active','blocked','retired') or jsonb_typeof(p_data->'locked') is distinct from 'boolean'
    or array_length(regexp_split_to_array(p_data->>'sales',E'\n[[:space:]]*\n'),1)>2
    or array_length(regexp_split_to_array(p_data->>'expenses',E'\n[[:space:]]*\n'),1)>2
    then raise exception 'Invalid description' using errcode='22023'; end if;
  select * into s from app.companies where id=(p_data->>'seller')::uuid and workspace_id=m.workspace_id and archived_at is null for share;
  select * into b from app.companies where id=(p_data->>'buyer')::uuid and workspace_id=m.workspace_id and archived_at is null for share;
  if s.id is null or b.id is null or s.id=b.id then raise exception 'Invalid pair' using errcode='22023'; end if;
  if p_data->>'id' is not null then
    select * into rec from app.services where id=(p_data->>'id')::uuid and workspace_id=m.workspace_id for update;
    if rec.id is null or rec.version is distinct from (p_data->>'version')::integer or rec.seller<>s.id or rec.buyer<>b.id
      then raise exception 'Service changed' using errcode='40001'; end if;
    if rec.locked then
      if (p_data->>'locked')::boolean then raise exception 'Unlock first' using errcode='22023'; end if;
      update app.services set version=version+1,locked=false,updated_at=now() where id=rec.id returning * into rec;
    else
      update app.services set title=trim(p_data->>'title'),category=trim(p_data->>'category'),sales=p_data->>'sales',
        expenses=p_data->>'expenses',evidence=p_data->>'evidence',rationale=p_data->>'rationale',state=p_data->>'state',
        locked=(p_data->>'locked')::boolean,version=version+1,seller_version=s.row_version,buyer_version=b.row_version,updated_at=now()
        where id=rec.id returning * into rec;
    end if;
  else
    insert into app.services(workspace_id,seller,buyer,seller_version,buyer_version,title,category,sales,expenses,evidence,rationale,state,locked)
    values(m.workspace_id,s.id,b.id,s.row_version,b.row_version,trim(p_data->>'title'),trim(p_data->>'category'),p_data->>'sales',p_data->>'expenses',
      p_data->>'evidence',p_data->>'rationale',p_data->>'state',(p_data->>'locked')::boolean) returning * into rec;
  end if;
  insert into app.service_revisions(workspace_id,service_id,version,snapshot,actor) values(m.workspace_id,rec.id,rec.version,to_jsonb(rec),m.id);
  insert into app.audit_events(workspace_id,actor_id,action,entity_type,entity_id,change)
    values(m.workspace_id,m.id,'service.saved','service',rec.id,jsonb_build_object('version',rec.version,'state',rec.state,'locked',rec.locked));
  return rec.id;
end $$;

create function public.portal_services(p_company uuid,p_buy boolean default false) returns jsonb
language plpgsql security definer set search_path='' as $$
declare m app.memberships;
begin
  m:=app.current_member();
  if m.id is null or not app.can_read_company(p_company) then raise exception 'Access denied' using errcode='42501'; end if;
  return (select coalesce(jsonb_agg(
    (case when m.role='admin' then to_jsonb(v) else to_jsonb(v)-'evidence'-(case when p_buy then 'sales' else 'expenses' end) end)
    ||jsonb_build_object('stale',s.row_version<>v.seller_version or b.row_version<>v.buyer_version)
    order by v.title,v.id),'[]')
    from app.services v join app.companies s on v.seller=s.id join app.companies b on v.buyer=b.id
    where v.workspace_id=m.workspace_id and (case when p_buy then v.buyer else v.seller end)=p_company
    and s.archived_at is null and b.archived_at is null and (m.role='admin' or v.state<>'retired'));
end $$;

-- Issued or paid invoices supplied by the reviewer. Proposed checks never enter this table.
create table app.transactions (
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null,
 reference text not null, seller uuid not null, buyer uuid not null, category text not null,
 billed_on date not null, amount bigint not null check(amount>0), currency text not null,
 actor uuid not null, created_at timestamptz not null default now(), unique(workspace_id,reference),
 check(seller<>buyer), foreign key(workspace_id,seller) references app.companies(workspace_id,id),
 foreign key(workspace_id,buyer) references app.companies(workspace_id,id),
 foreign key(workspace_id,actor) references app.memberships(workspace_id,id)
);
create index billing_paths on app.transactions(workspace_id,seller,lower(category),billed_on,buyer);
alter table app.transactions enable row level security;
revoke all on app.transactions from public,anon,authenticated;
create function public.portal_history(p_rows jsonb default '[]') returns jsonb
language plpgsql security definer set search_path='' as $$
declare m app.memberships; r jsonb; seller_id uuid; buyer_id uuid; batch_id uuid:=gen_random_uuid(); n integer:=0;
begin
 m:=app.require_admin();
 if jsonb_typeof(p_rows) is distinct from 'array' or jsonb_array_length(p_rows)>500 or octet_length(p_rows::text)>700000 then
   raise exception 'Invalid history batch' using errcode='22023'; end if;
 for r in select * from jsonb_array_elements(p_rows) loop
   select c.id into seller_id from app.companies c where c.workspace_id=m.workspace_id and
     c.registration_jurisdiction=upper(trim(r->>'seller_country')) and upper(regexp_replace(c.registration_number,'\s+','','g'))=upper(regexp_replace(r->>'seller_registration','\s+','','g'));
   select c.id into buyer_id from app.companies c where c.workspace_id=m.workspace_id and
     c.registration_jurisdiction=upper(trim(r->>'buyer_country')) and upper(regexp_replace(c.registration_number,'\s+','','g'))=upper(regexp_replace(r->>'buyer_registration','\s+','','g'));
   if seller_id is null or buyer_id is null or seller_id=buyer_id or
      length(trim(coalesce(r->>'reference',''))) not between 1 and 150 or length(trim(coalesce(r->>'category',''))) not between 1 and 120
      or coalesce(r->>'date','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' or (r->>'date')::date>current_date
      or coalesce(r->>'amount','') !~ '^[1-9][0-9]{0,13}$' or coalesce(r->>'currency','') not in ('EUR','USD','GBP','BDT','AED','CHF','CAD','AUD')
      then raise exception 'Invalid transaction' using errcode='22023'; end if;
   insert into app.transactions(workspace_id,actor,reference,seller,buyer,category,billed_on,amount,currency)
     values(m.workspace_id,m.id,trim(r->>'reference'),seller_id,buyer_id,trim(r->>'category'),(r->>'date')::date,(r->>'amount')::bigint,r->>'currency') on conflict do nothing;
   if found then n:=n+1;
   elsif not exists(select 1 from app.transactions t where t.workspace_id=m.workspace_id and t.reference=trim(r->>'reference')
     and t.seller=seller_id and t.buyer=buyer_id and t.category=trim(r->>'category') and t.billed_on=(r->>'date')::date
     and t.amount=(r->>'amount')::bigint and t.currency=r->>'currency') then raise exception 'Conflicting reference' using errcode='23505'; end if;
 end loop;
 if n>0 then insert into app.audit_events(workspace_id,actor_id,action,entity_type,entity_id,change)
   values(m.workspace_id,m.id,'history.imported','batch',batch_id,jsonb_build_object('added',n)); end if;
 return (select jsonb_build_object('added',n,'count',count(*),'first',min(billed_on),'last',max(billed_on)) from app.transactions where workspace_id=m.workspace_id);
end $$;
revoke all on function public.portal_history(jsonb) from public,anon,authenticated;
grant execute on function public.portal_history(jsonb) to authenticated;

-- Amounts are integer minor units. Never trust a client-supplied risk classification or description.
create function public.portal_submit_check(p_request uuid,p_input jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare m app.memberships; s app.companies; b app.companies; line jsonb; item app.services;
  lines jsonb:='[]'; ids uuid[]:='{}'; total bigint:=0; amount bigint; old app.checks; cid uuid;
  flags text[]:='{}'; reason text; blocked boolean:=false; activity text; report jsonb; depth integer; history_count integer;
begin
  m:=app.current_member();
  if m.id is null or not app.can_read_company((p_input->>'seller')::uuid) then raise exception 'Access denied' using errcode='42501'; end if;
  if p_request is null or octet_length(p_input::text)>12000 or jsonb_typeof(p_input->'lines') is distinct from 'array'
    or jsonb_array_length(p_input->'lines') not between 1 and 10
    or coalesce(p_input->>'currency','') not in ('EUR','USD','GBP','BDT','AED','CHF','CAD','AUD')
    or coalesce(p_input->>'total','') !~ '^[1-9][0-9]{0,13}$' then raise exception 'Invalid check' using errcode='22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended(m.id::text||p_request::text,0));
  select * into old from app.checks where actor=m.id and request_id=p_request;
  if found then
    if old.input<>p_input then raise exception 'Request changed' using errcode='40001'; end if;
    return old.id;
  end if;
  select * into s from app.companies where workspace_id=m.workspace_id and id=(p_input->>'seller')::uuid and archived_at is null for share;
  select * into b from app.companies where workspace_id=m.workspace_id and id=(p_input->>'buyer')::uuid and archived_at is null for share;
  if s.id is null or b.id is null or s.id=b.id then raise exception 'Invalid pair' using errcode='22023'; end if;
  for line in select * from jsonb_array_elements(p_input->'lines') loop
    if coalesce(line->>'amount','') !~ '^[1-9][0-9]{0,13}$' then raise exception 'Invalid amount' using errcode='22023'; end if;
    amount:=(line->>'amount')::bigint;
    total:=total+amount;
    select * into item from app.services where id=(line->>'id')::uuid and workspace_id=m.workspace_id
      and seller=s.id and state<>'retired' for share;
    if item.id is null or item.id=any(ids) then raise exception 'Invalid service' using errcode='22023'; end if;
    if item.version is distinct from (line->>'version')::integer then raise exception 'Service changed' using errcode='40001'; end if;
    ids:=array_append(ids,item.id);
    reason:=case when item.state='blocked' then 'Blocked service'
      when item.buyer<>b.id then 'No mapping to this buyer'
      when item.seller_version<>s.row_version or item.buyer_version<>b.row_version then 'Company profile changed'
      else 'Mapped' end;
    if reason<>'Mapped' then flags:=array_append(flags,reason); end if;
    if item.state='blocked' or exists(select 1 from app.services v where v.workspace_id=m.workspace_id and
       v.seller=s.id and v.buyer=b.id and lower(v.category)=lower(item.category) and v.state='blocked')
      then blocked:=true; reason:='Blocked service category'; flags:=array_append(flags,reason); end if;
    if exists(select 1 from app.services v where v.workspace_id=m.workspace_id and v.seller=b.id and v.buyer=s.id
      and lower(v.category)=lower(item.category) and v.state='active') then
      flags:=array_append(flags,'Reverse mapping in the same category. Check transaction history.'); end if;
    -- The proposed edge closes a path of one to three historical edges. Deduplicate at each depth.
    with recursive paths(id,hops) as (
      select b.id,0
      union
      select t.buyer,p.hops+1 from paths p join app.transactions t on t.seller=p.id
       where p.hops<3 and p.id<>s.id and t.workspace_id=m.workspace_id and t.billed_on>=current_date-365
       and lower(t.category)=lower(item.category)
    ) select min(hops) into depth from paths where id=s.id;
    if depth is not null then flags:=array_append(flags,case when depth=1 then 'Reverse billing found in the same category'
       else 'Proposed invoice closes a '||(depth+1)::text||'-company billing cycle' end ||' · '||item.category); end if;
    lines:=lines||jsonb_build_array(jsonb_build_object('id',item.id,'version',item.version,'amount',amount,'title',item.title,
      'category',item.category,'description',item.sales,'finding',reason,'rationale',case when item.buyer=b.id then item.rationale end));
  end loop;
  if total<>(p_input->>'total')::bigint then raise exception 'Amounts must balance' using errcode='22023'; end if;
  activity:=case when blocked then 'blocked' when cardinality(flags)>0 then 'exceptions' else 'mapped' end;
  select count(*) into history_count from app.transactions t where t.workspace_id=m.workspace_id and t.billed_on>=current_date-365
    and (t.seller in (s.id,b.id) or t.buyer in (s.id,b.id));
  report:=jsonb_build_object('history_count',history_count,'seller',s.legal_name,'buyer',b.legal_name,'seller_version',s.row_version,'buyer_version',b.row_version,
    'seller_country',s.registration_jurisdiction,'buyer_country',b.registration_jurisdiction,'currency',p_input->>'currency',
    'total',total,'lines',lines,'status',activity,'flags',to_jsonb(array(select distinct unnest(flags))));
  insert into app.checks(workspace_id,actor,seller,buyer,request_id,input,report)
    values(m.workspace_id,m.id,s.id,b.id,p_request,p_input,report) returning id into cid;
  insert into app.audit_events(workspace_id,actor_id,action,entity_type,entity_id) values(m.workspace_id,m.id,'check.submitted','check',cid);
  return cid;
end $$;

create function public.portal_checks(p_id uuid default null,p_page integer default 1) returns jsonb
language plpgsql security definer set search_path='' as $$
declare m app.memberships;
begin
  m:=app.current_member();
  if m.id is null then raise exception 'Access denied' using errcode='42501'; end if;
  if p_page is null or p_page not between 1 and 100000 then raise exception 'Invalid page' using errcode='22023'; end if;
  return (select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at desc,t.id),'[]') from (
    select c.id,c.created_at,c.seller,c.buyer,c.report,c.decision,c.note,c.reviewed_at,
      (s.row_version<>(c.report->>'seller_version')::integer or b.row_version<>(c.report->>'buyer_version')::integer
      or exists(select 1 from app.transactions t where t.workspace_id=c.workspace_id and t.created_at>c.created_at
         and lower(t.category) in (select lower(l->>'category') from jsonb_array_elements(c.report->'lines') l))
      or exists(select 1 from app.services v where v.workspace_id=c.workspace_id and v.updated_at>c.created_at
         and ((v.seller=c.seller and v.buyer=c.buyer and v.state='blocked') or (v.seller=c.buyer and v.buyer=c.seller and v.state='active'))
         and lower(v.category) in (select lower(l->>'category') from jsonb_array_elements(c.report->'lines') l))
      or exists(select 1 from jsonb_array_elements(c.report->'lines') l join app.services v on v.id=(l->>'id')::uuid
      where v.version<>(l->>'version')::integer)) as stale
    from app.checks c join app.companies s on s.id=c.seller join app.companies b on b.id=c.buyer
    where c.workspace_id=m.workspace_id and (m.role='admin' or (c.actor=m.id and app.can_read_company(c.seller)))
      and (p_id is null or c.id=p_id) order by c.created_at desc,c.id limit 25 offset (p_page-1)*25
  ) t);
end $$;
create function public.portal_review(p_id uuid,p_decision text,p_note text) returns void
language plpgsql security definer set search_path='' as $$
declare m app.memberships; rec app.checks;
begin
  m:=app.require_admin();
  select * into rec from app.checks where workspace_id=m.workspace_id and id=p_id for update;
  if rec.id is null or rec.decision is not null then raise exception 'Review unavailable' using errcode='40001'; end if;
  if coalesce(p_decision,'') not in ('reviewed','rejected','needs_info') or length(trim(coalesce(p_note,''))) not between 5 and 2000
    or (p_decision='reviewed' and (rec.report->>'status'<>'mapped' or (public.portal_checks(p_id)->0->>'stale')::boolean))
    then raise exception 'Review requires current evidence' using errcode='22023'; end if;
  update app.checks set decision=p_decision,reviewer=m.id,note=trim(p_note),reviewed_at=now() where id=p_id;
  insert into app.audit_events(workspace_id,actor_id,action,entity_type,entity_id) values(m.workspace_id,m.id,'check.'||p_decision,'check',p_id);
end $$;
revoke all on function public.portal_import(uuid,jsonb),public.portal_directory(),public.portal_save_service(jsonb),
 public.portal_services(uuid,boolean),public.portal_submit_check(uuid,jsonb),public.portal_checks(uuid,integer),public.portal_review(uuid,text,text) from public,anon,authenticated;
grant execute on function public.portal_import(uuid,jsonb),public.portal_directory(),public.portal_save_service(jsonb),
 public.portal_services(uuid,boolean),public.portal_submit_check(uuid,jsonb),public.portal_checks(uuid,integer),public.portal_review(uuid,text,text) to authenticated;
create function public.portal_registration_keys() returns jsonb language plpgsql security definer set search_path='' as $$
declare m app.memberships;
begin
 m:=app.require_admin();
 return (select coalesce(jsonb_agg(c.registration_jurisdiction||':'||upper(regexp_replace(c.registration_number,'\s+','','g'))),'[]')
   from app.companies c where c.workspace_id=m.workspace_id);
end $$;
revoke all on function public.portal_registration_keys() from public,anon,authenticated;
grant execute on function public.portal_registration_keys() to authenticated;
commit;
