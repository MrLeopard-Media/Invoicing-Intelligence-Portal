-- Foundation only. The 28-table design remains the roadmap for later migrations.
begin;
create schema app;
revoke all on schema app from public, anon;
grant usage on schema app to authenticated;

create table app.workspaces (
 id uuid primary key default gen_random_uuid(), name text not null,
 created_at timestamptz not null default now()
);
create table app.memberships (
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references app.workspaces,
 user_id uuid not null unique references auth.users on delete restrict,
 email text not null, display_name text not null default '',
 role text not null check(role in ('admin','user')), active boolean not null default true,
 row_version integer not null default 1, created_at timestamptz not null default now(),
 unique(workspace_id,id)
);
create table app.companies (
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references app.workspaces,
 legal_name text not null check(length(trim(legal_name)) between 1 and 200),
 registration_number text not null check(length(trim(registration_number)) between 1 and 100),
 registration_jurisdiction text not null check(registration_jurisdiction ~ '^[A-Z]{2}$'),
 profile jsonb not null, row_version integer not null default 1,
 created_by uuid not null, archived_at timestamptz,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(workspace_id,id),
 foreign key(workspace_id,created_by) references app.memberships(workspace_id,id)
);
create unique index company_registration on app.companies(workspace_id,registration_jurisdiction,upper(regexp_replace(registration_number,'\s+','','g')));
create index company_list on app.companies(workspace_id,created_at desc,id);
create table app.company_versions (
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null,
 company_id uuid not null, version integer not null,
 profile jsonb not null, created_by uuid not null, created_at timestamptz not null default now(),
 unique(workspace_id,company_id,version),
 foreign key(workspace_id,company_id) references app.companies(workspace_id,id),
 foreign key(workspace_id,created_by) references app.memberships(workspace_id,id)
);
create table app.company_assignments (
 workspace_id uuid not null, membership_id uuid not null, company_id uuid not null,
 assigned_by uuid not null, created_at timestamptz not null default now(),
 primary key(workspace_id,membership_id,company_id),
 foreign key(workspace_id,membership_id) references app.memberships(workspace_id,id),
 foreign key(workspace_id,company_id) references app.companies(workspace_id,id),
 foreign key(workspace_id,assigned_by) references app.memberships(workspace_id,id)
);
create table app.invitations (
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references app.workspaces,
 email text not null, role text not null check(role in ('admin','user')),
 invited_by uuid not null, accepted_at timestamptz, expires_at timestamptz not null default now()+interval '7 days',
 created_at timestamptz not null default now(), unique(workspace_id,email),
 foreign key(workspace_id,invited_by) references app.memberships(workspace_id,id)
);
create table app.audit_events (
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references app.workspaces,
 actor_id uuid, action text not null, entity_type text not null, entity_id uuid,
 change jsonb not null default '{}', created_at timestamptz not null default now(),
 foreign key(workspace_id,actor_id) references app.memberships(workspace_id,id)
);
create index audit_time on app.audit_events(workspace_id,created_at desc);

-- SECURITY DEFINER helpers use a fixed search_path and no caller-provided identity.
create function app.current_member() returns app.memberships language sql stable security definer set search_path='' as $$
 select m from app.memberships m where m.user_id=auth.uid() and m.active;
$$;
create function app.is_admin(w uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from app.memberships m where m.user_id=auth.uid() and m.active and m.role='admin' and m.workspace_id=w);
$$;
create function app.can_read_company(c uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from app.companies c1 join app.memberships m on m.workspace_id=c1.workspace_id
 where c1.id=c and m.user_id=auth.uid() and m.active and
 (m.role='admin' or (c1.archived_at is null and exists(select 1 from app.company_assignments a where a.company_id=c1.id and a.membership_id=m.id))));
$$;
create function app.require_admin() returns app.memberships language plpgsql security definer set search_path='' as $$
 declare m app.memberships;
 begin
 select * into m from app.current_member();
 if m.id is null or m.role <> 'admin' then raise exception 'Administrator access required' using errcode='42501'; end if;
 return m;
 end;
$$;

alter table app.workspaces enable row level security;
alter table app.memberships enable row level security;
alter table app.companies enable row level security;
alter table app.company_versions enable row level security;
alter table app.company_assignments enable row level security;
alter table app.invitations enable row level security;
alter table app.audit_events enable row level security;
create policy workspace_read on app.workspaces for select to authenticated using(id=(select (app.current_member()).workspace_id));
create policy member_read on app.memberships for select to authenticated using((user_id=auth.uid() and active) or app.is_admin(workspace_id));
create policy company_read on app.companies for select to authenticated using(app.can_read_company(id));
create policy version_read on app.company_versions for select to authenticated using(app.can_read_company(company_id));
create policy assignment_read on app.company_assignments for select to authenticated using(app.is_admin(workspace_id) or membership_id=(select (app.current_member()).id));
create policy invitation_read on app.invitations for select to authenticated using(app.is_admin(workspace_id));
create policy audit_read on app.audit_events for select to authenticated using(app.is_admin(workspace_id));
grant select on all tables in schema app to authenticated;
-- No direct writes, even for administrators: commands atomically write audit/revisions.
revoke insert,update,delete,truncate on all tables in schema app from authenticated,anon;

create function public.portal_context() returns jsonb language plpgsql security definer set search_path='' as $$
 declare m app.memberships; e text; inv app.invitations;
 begin
 if auth.uid() is null then raise exception 'Sign in required' using errcode='42501'; end if;
 -- Claim an invitation only using the verified auth.users email, never user metadata.
 if not exists(select 1 from app.memberships where user_id=auth.uid()) then
 select lower(email) into e from auth.users where id=auth.uid() and email_confirmed_at is not null;
 select * into inv from app.invitations where email=e and accepted_at is null and expires_at>now() order by created_at limit 1 for update;
 if inv.id is not null then
 insert into app.memberships(workspace_id,user_id,email,role) values(inv.workspace_id,auth.uid(),e,inv.role) on conflict(user_id) do nothing;
 update app.invitations set accepted_at=now() where id=inv.id;
 end if;
 end if;
 select * into m from app.current_member();
 if m.id is null then return null; end if;
 return jsonb_build_object('member',to_jsonb(m),'workspace',(select to_jsonb(w) from app.workspaces w where w.id=m.workspace_id));
 end;
$$;
create function public.portal_list_companies(p_search text default '',p_status text default 'active',p_page integer default 1) returns jsonb language plpgsql security definer set search_path='' as $$
 declare m app.memberships; result jsonb; total bigint;
 begin
 select * into m from app.current_member();
 if m.id is null then raise exception 'Access denied' using errcode='42501'; end if;
 if p_page<1 or p_page>10000 or p_status not in ('active','archived','all') or length(p_search)>200 then raise exception 'Invalid filter' using errcode='22023'; end if;
 select count(*) into total from app.companies c where c.workspace_id=m.workspace_id and app.can_read_company(c.id)
 and (p_status='all' or (p_status='active' and c.archived_at is null) or (p_status='archived' and c.archived_at is not null))
 and (p_search='' or c.legal_name ilike '%'||p_search||'%' or c.registration_number ilike '%'||p_search||'%');
 select coalesce(jsonb_agg(to_jsonb(t)),'[]') into result from (
 select c.* from app.companies c where c.workspace_id=m.workspace_id and app.can_read_company(c.id)
 and (p_status='all' or (p_status='active' and c.archived_at is null) or (p_status='archived' and c.archived_at is not null))
 and (p_search='' or c.legal_name ilike '%'||p_search||'%' or c.registration_number ilike '%'||p_search||'%')
 order by c.created_at desc,c.id limit 25 offset (p_page-1)*25) t;
 return jsonb_build_object('data',result,'total',total,'page',p_page,'page_size',25);
 end;
$$;
create function public.portal_company(p_id uuid) returns jsonb language plpgsql security definer set search_path='' as $$
 begin
 if not app.can_read_company(p_id) then return null; end if;
 return (select to_jsonb(c)||jsonb_build_object('versions',(select coalesce(jsonb_agg(to_jsonb(v) order by v.version desc),'[]') from app.company_versions v where v.company_id=c.id)) from app.companies c where c.id=p_id);
 end;
$$;
create function public.portal_save_company(p_profile jsonb,p_id uuid default null,p_expected_version integer default null) returns uuid language plpgsql security definer set search_path='' as $$
 declare m app.memberships; c app.companies; cid uuid; ver integer; k text;
 begin
 m:=app.require_admin();
 if jsonb_typeof(p_profile)<>'object' or pg_column_size(p_profile)>40000 then raise exception 'Invalid company profile' using errcode='22023'; end if;
 foreach k in array array['legal_name','registration_number','registration_jurisdiction','registered_address','registered_activities'] loop
 if coalesce(length(trim(p_profile->>k)),0)=0 then raise exception 'Required company field missing' using errcode='22023'; end if;
 end loop;
 if length(p_profile->>'registered_address')>2000 or length(p_profile->>'registered_activities')>10000 then raise exception 'Profile field too long' using errcode='22023'; end if;
 foreach k in array array['website_url','shop_url'] loop
 if coalesce(p_profile->>k,'')<>'' and (length(p_profile->>k)>2048 or p_profile->>k !~ '^https://[^[:space:]]+$') then raise exception 'Website URLs must use HTTPS' using errcode='22023'; end if;
 end loop;
 if coalesce(p_profile->>'contact_email','')<>'' and (length(p_profile->>'contact_email')>254 or p_profile->>'contact_email' !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$') then raise exception 'Invalid contact email' using errcode='22023'; end if;
 if p_id is null then
 insert into app.companies(workspace_id,legal_name,registration_number,registration_jurisdiction,profile,created_by)
 values(m.workspace_id,trim(p_profile->>'legal_name'),trim(p_profile->>'registration_number'),upper(trim(p_profile->>'registration_jurisdiction')),p_profile,m.id) returning id,row_version into cid,ver;
 else
 select * into c from app.companies where id=p_id and workspace_id=m.workspace_id for update;
 if c.id is null then raise exception 'Company unavailable' using errcode='P0002'; end if;
 if p_expected_version is null or c.row_version<>p_expected_version then raise exception 'Company changed; reload before saving' using errcode='40001'; end if;
 if c.archived_at is not null then raise exception 'Restore company before editing' using errcode='22023'; end if;
 update app.companies set legal_name=trim(p_profile->>'legal_name'), registration_number=trim(p_profile->>'registration_number'),registration_jurisdiction=upper(trim(p_profile->>'registration_jurisdiction')),profile=p_profile,row_version=row_version+1,updated_at=now() where id=p_id returning id,row_version into cid,ver;
 end if;
 insert into app.company_versions(workspace_id,company_id,version,profile,created_by) values(m.workspace_id,cid,ver,p_profile,m.id);
 insert into app.audit_events(workspace_id,actor_id,action,entity_type,entity_id,change) values(m.workspace_id,m.id,case when p_id is null then 'company.created' else 'company.updated' end,'company',cid,jsonb_build_object('version',ver));
 return cid;
 end;
$$;
create function public.portal_archive_company(p_id uuid,p_expected_version integer,p_archive boolean) returns void language plpgsql security definer set search_path='' as $$
 declare m app.memberships; c app.companies;
 begin
 m:=app.require_admin();
 select * into c from app.companies where id=p_id and workspace_id=m.workspace_id for update;
 if c.id is null then raise exception 'Company unavailable' using errcode='P0002'; end if;
 if p_expected_version is null or c.row_version<>p_expected_version then raise exception 'Company changed; reload' using errcode='40001'; end if;
 update app.companies set archived_at=case when p_archive then now() else null end,row_version=row_version+1,updated_at=now() where id=p_id;
 insert into app.company_versions(workspace_id,company_id,version,profile,created_by) values(m.workspace_id,p_id,c.row_version+1,c.profile,m.id);
 insert into app.audit_events(workspace_id,actor_id,action,entity_type,entity_id) values(m.workspace_id,m.id,case when p_archive then 'company.archived' else 'company.restored' end,'company',p_id);
 end;
$$;
create function public.portal_admin_data() returns jsonb language plpgsql security definer set search_path='' as $$
 declare m app.memberships;
 begin
 m:=app.require_admin();
 return jsonb_build_object(
 'members',(select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at),'[]') from app.memberships x where x.workspace_id=m.workspace_id),
 'invitations',(select coalesce(jsonb_agg(to_jsonb(i) order by i.created_at desc),'[]') from app.invitations i where i.workspace_id=m.workspace_id and i.accepted_at is null),
 'assignments',(select coalesce(jsonb_agg(to_jsonb(a)),'[]') from app.company_assignments a where a.workspace_id=m.workspace_id),
 'companies',(select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'legal_name',c.legal_name) order by c.legal_name),'[]') from app.companies c where c.workspace_id=m.workspace_id and c.archived_at is null),
 'audit',(select coalesce(jsonb_agg(to_jsonb(t)),'[]') from (select * from app.audit_events where workspace_id=m.workspace_id order by created_at desc limit 50)t));
 end;
$$;
create function public.portal_update_member(p_id uuid,p_role text,p_active boolean,p_companies uuid[],p_expected_version integer) returns void language plpgsql security definer set search_path='' as $$
 declare m app.memberships; target app.memberships;
 begin
 m:=app.require_admin();
 -- Serialize all role/assignment changes per workspace, including concurrent last-admin changes.
 perform 1 from app.workspaces where id=m.workspace_id for update;
 -- A different administrator may have revoked this caller while the lock was pending.
 m:=app.require_admin();
 select * into target from app.memberships where id=p_id and workspace_id=m.workspace_id for update;
 if target.id is null then raise exception 'Member unavailable' using errcode='P0002'; end if;
 if p_role is null or p_role not in ('admin','user') or p_active is null or p_companies is null then raise exception 'Invalid membership' using errcode='22023'; end if;
 if p_expected_version is null or target.row_version<>p_expected_version then raise exception 'Member changed; reload' using errcode='40001'; end if;
 if target.role='admin' and target.active and (p_role<>'admin' or not p_active) and not exists(select 1 from app.memberships where workspace_id=m.workspace_id and role='admin' and active and id<>p_id) then raise exception 'Keep at least one active administrator' using errcode='22023'; end if;
 if exists(select 1 from unnest(p_companies) u(id) where not exists(select 1 from app.companies c where c.id=u.id and c.workspace_id=m.workspace_id and c.archived_at is null)) then raise exception 'Invalid company assignment' using errcode='22023'; end if;
 update app.memberships set role=p_role,active=p_active,row_version=row_version+1 where id=p_id;
 delete from app.company_assignments where workspace_id=m.workspace_id and membership_id=p_id;
 insert into app.company_assignments(workspace_id,membership_id,company_id,assigned_by) select m.workspace_id,p_id,u.id,m.id from (select distinct unnest(p_companies) id)u;
 insert into app.audit_events(workspace_id,actor_id,action,entity_type,entity_id,change) values(m.workspace_id,m.id,'member.updated','membership',p_id,jsonb_build_object('role',p_role,'active',p_active,'companies',p_companies));
 end;
$$;
create function public.portal_create_invitation(p_email text,p_role text) returns uuid language plpgsql security definer set search_path='' as $$
 declare m app.memberships; iid uuid;
 begin
 m:=app.require_admin();
 if p_role is null or p_role not in ('admin','user') or p_email is null or length(p_email)>254 or p_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then raise exception 'Invalid invitation' using errcode='22023'; end if;
 if exists(select 1 from app.memberships where email=lower(trim(p_email))) then raise exception 'User already has a membership' using errcode='22023'; end if;
 insert into app.invitations(workspace_id,email,role,invited_by) values(m.workspace_id,lower(trim(p_email)),p_role,m.id)
 on conflict(workspace_id,email) do update set role=excluded.role,invited_by=excluded.invited_by,expires_at=now()+interval '7 days' returning id into iid;
 insert into app.audit_events(workspace_id,actor_id,action,entity_type,entity_id) values(m.workspace_id,m.id,'member.invited','invitation',iid);
 return iid;
 end;
$$;
-- Bootstrap can only be called with server-side service credentials, never an ordinary user JWT.
create function public.portal_bootstrap_admin(p_user_id uuid,p_workspace_name text) returns uuid language plpgsql security definer set search_path='' as $$
 declare w uuid; mid uuid; e text;
 begin
 perform pg_advisory_xact_lock(18276101);
 if exists(select 1 from app.workspaces) then raise exception 'Workspace already initialized' using errcode='22023'; end if;
 select email into e from auth.users where id=p_user_id;
 if e is null then raise exception 'Auth user required' using errcode='22023'; end if;
 insert into app.workspaces(name) values(p_workspace_name) returning id into w;
 insert into app.memberships(workspace_id,user_id,email,role) values(w,p_user_id,lower(e),'admin') returning id into mid;
 insert into app.audit_events(workspace_id,actor_id,action,entity_type,entity_id) values(w,mid,'workspace.created','workspace',w);
 return w;
 end;
$$;

revoke all on all functions in schema app from public,anon;
grant execute on function app.current_member(),app.is_admin(uuid),app.can_read_company(uuid) to authenticated;
revoke all on function public.portal_context(),public.portal_list_companies(text,text,integer),public.portal_company(uuid),public.portal_save_company(jsonb,uuid,integer),public.portal_archive_company(uuid,integer,boolean),public.portal_admin_data(),public.portal_update_member(uuid,text,boolean,uuid[],integer),public.portal_create_invitation(text,text),public.portal_bootstrap_admin(uuid,text) from public,anon,authenticated;
grant execute on function public.portal_context(),public.portal_list_companies(text,text,integer),public.portal_company(uuid),public.portal_save_company(jsonb,uuid,integer),public.portal_archive_company(uuid,integer,boolean),public.portal_admin_data(),public.portal_update_member(uuid,text,boolean,uuid[],integer),public.portal_create_invitation(text,text) to authenticated;
grant execute on function public.portal_bootstrap_admin(uuid,text) to service_role;
alter default privileges in schema app revoke all on tables from public;
alter default privileges in schema app revoke execute on functions from public;
commit;
