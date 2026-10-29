-- Workspace admin: plans + limits, team invites, the workspace's own AI key, and
-- one stats call for the overview dashboard.

-- Plans. Changed only by billing (server side), never by members directly.
alter table public.organizations
  add column plan text not null default 'free' check (plan in ('free', 'pro', 'business'));

revoke update on public.organizations from authenticated;
grant update (name, ai_context) on public.organizations to authenticated;

-- Keep in sync with src/lib/plans.ts.
create function public.plan_limit(p_plan text, p_what text)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case p_what
    when 'reports' then case p_plan when 'business' then 500 when 'pro' then 50 else 5 end
    when 'members' then case p_plan when 'business' then 50 when 'pro' then 10 else 2 end
    when 'ai_daily' then case p_plan when 'business' then 2000 when 'pro' then 300 else 30 end
  end;
$$;

-- Report limit: uploads insert from the browser, so the database enforces it.
create function public.enforce_report_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_plan text;
  v_limit integer;
begin
  select plan into v_plan from public.organizations where id = new.org_id;
  v_limit := public.plan_limit(v_plan, 'reports');
  if (select count(*) from public.datasets where org_id = new.org_id) >= v_limit then
    raise exception 'Your % plan allows % reports. Delete one or upgrade to add more.', initcap(v_plan), v_limit
      using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger datasets_plan_limit
  before insert on public.datasets
  for each row execute function public.enforce_report_limit();

-- Team invites. The link carries a random token; only the invited email can accept it.
create table public.invites (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  email text not null check (email = lower(email) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 254),
  role public.member_role not null default 'member' check (role <> 'owner'),
  token text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  invited_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days',
  unique (org_id, email)
);

alter table public.invites enable row level security;

create policy "invites: owner/admin read" on public.invites
  for select to authenticated
  using (public.has_org_role(org_id, array['owner', 'admin']::public.member_role[]));
create policy "invites: owner/admin create" on public.invites
  for insert to authenticated
  with check (public.has_org_role(org_id, array['owner', 'admin']::public.member_role[]) and invited_by = (select auth.uid()));
create policy "invites: owner/admin revoke" on public.invites
  for delete to authenticated
  using (public.has_org_role(org_id, array['owner', 'admin']::public.member_role[]));

create function public.enforce_member_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_plan text;
  v_limit integer;
begin
  if exists (
    select 1 from public.members m join public.profiles p on p.id = m.user_id
    where m.org_id = new.org_id and lower(p.email) = new.email
  ) then
    raise exception '% is already in this workspace.', new.email using errcode = 'P0001';
  end if;
  select plan into v_plan from public.organizations where id = new.org_id;
  v_limit := public.plan_limit(v_plan, 'members');
  if (select count(*) from public.members where org_id = new.org_id)
     + (select count(*) from public.invites where org_id = new.org_id and expires_at > now()) >= v_limit then
    raise exception 'Your % plan allows % people. Upgrade to invite more.', initcap(v_plan), v_limit
      using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger invites_member_limit
  before insert on public.invites
  for each row execute function public.enforce_member_limit();

-- What the invite page shows before accepting (by exact token only).
create function public.get_invite(p_token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'org_name', o.name,
    'email', i.email,
    'role', i.role,
    'invited_by', coalesce(p.full_name, p.email),
    'expired', i.expires_at <= now()
  )
  from public.invites i
  join public.organizations o on o.id = i.org_id
  left join public.profiles p on p.id = i.invited_by
  where i.token = p_token and length(p_token) = 64;
$$;

create function public.accept_invite(p_token text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_invite public.invites;
  v_email text;
begin
  if (select auth.uid()) is null then
    raise exception 'Please log in first.';
  end if;
  select * into v_invite from public.invites where token = p_token and length(p_token) = 64;
  if not found or v_invite.expires_at <= now() then
    raise exception 'This invite link is invalid or has expired. Ask for a new one.';
  end if;
  select lower(email) into v_email from auth.users where id = (select auth.uid());
  if v_email is distinct from v_invite.email then
    raise exception 'This invite was sent to %. Log in with that email to accept it.', v_invite.email;
  end if;

  insert into public.members (org_id, user_id, role)
  values (v_invite.org_id, (select auth.uid()), v_invite.role)
  on conflict (org_id, user_id) do nothing;
  delete from public.invites where id = v_invite.id;
  return v_invite.org_id;
end;
$$;

revoke execute on function public.get_invite(text) from public, anon;
revoke execute on function public.accept_invite(text) from public, anon;
grant execute on function public.get_invite(text) to authenticated;
grant execute on function public.accept_invite(text) to authenticated;

-- The workspace's own AI key (Groq). Stored encrypted with the server's
-- DATA_ENCRYPTION_KEY; the browser only ever sees the last 4 characters.
create table public.org_ai_settings (
  org_id uuid primary key references public.organizations (id) on delete cascade,
  groq_key_encrypted text,
  key_hint text check (char_length(key_hint) <= 12),
  model text check (char_length(model) <= 100),
  updated_by uuid references auth.users (id) on delete set null default auth.uid(),
  updated_at timestamptz not null default now()
);

alter table public.org_ai_settings enable row level security;

create policy "ai settings: members read" on public.org_ai_settings
  for select to authenticated using (public.is_org_member(org_id));
create policy "ai settings: owner/admin write" on public.org_ai_settings
  for insert to authenticated
  with check (public.has_org_role(org_id, array['owner', 'admin']::public.member_role[]));
create policy "ai settings: owner/admin update" on public.org_ai_settings
  for update to authenticated
  using (public.has_org_role(org_id, array['owner', 'admin']::public.member_role[]))
  with check (public.has_org_role(org_id, array['owner', 'admin']::public.member_role[]));
create policy "ai settings: owner/admin delete" on public.org_ai_settings
  for delete to authenticated
  using (public.has_org_role(org_id, array['owner', 'admin']::public.member_role[]));

-- AI usage is counted per workspace (chat messages are private per user, so this
-- goes through a definer function that returns only counts).
create index chat_messages_org_usage_idx on public.chat_messages (org_id, created_at) where role = 'assistant';

create function public.ai_answers_today(p_org_id uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select case when public.is_org_member(p_org_id) then (
    select count(*)::integer from public.chat_messages
    where org_id = p_org_id and role = 'assistant' and created_at > now() - interval '24 hours'
  ) end;
$$;

-- Everything the overview dashboard counts, in one call.
create function public.workspace_stats(p_org_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when public.is_org_member(p_org_id) then jsonb_build_object(
    'reports', (select count(*) from public.datasets where org_id = p_org_id),
    'rows', (select coalesce(sum(row_count), 0) from public.datasets where org_id = p_org_id),
    'live', (select count(*) from public.datasets where org_id = p_org_id and source ->> 'kind' <> 'upload'),
    'connections', (select count(*) from public.connections where org_id = p_org_id),
    'members', (select count(*) from public.members where org_id = p_org_id),
    'invites', (select count(*) from public.invites where org_id = p_org_id and expires_at > now()),
    'shares', (select count(*) from public.report_shares where org_id = p_org_id and (expires_at is null or expires_at > now())),
    'charts', (select count(*) from public.widgets where org_id = p_org_id),
    'chats', (select count(*) from public.chats where org_id = p_org_id),
    'ai_today', (select count(*) from public.chat_messages
                 where org_id = p_org_id and role = 'assistant' and created_at > now() - interval '24 hours'),
    'ai_month', (select count(*) from public.chat_messages
                 where org_id = p_org_id and role = 'assistant' and created_at >= date_trunc('month', now())),
    'ai_by_day', (
      select jsonb_agg(jsonb_build_object('day', d.day::date, 'count', coalesce(c.n, 0)) order by d.day)
      from generate_series(current_date - 13, current_date, interval '1 day') as d(day)
      left join (
        select created_at::date as day, count(*) as n from public.chat_messages
        where org_id = p_org_id and role = 'assistant' and created_at >= current_date - 13
        group by 1
      ) c on c.day = d.day::date
    ),
    'reports_by_day', (
      select jsonb_agg(jsonb_build_object('day', d.day::date, 'count', coalesce(c.n, 0)) order by d.day)
      from generate_series(current_date - 13, current_date, interval '1 day') as d(day)
      left join (
        select created_at::date as day, count(*) as n from public.datasets
        where org_id = p_org_id and created_at >= current_date - 13
        group by 1
      ) c on c.day = d.day::date
    )
  ) end;
$$;

revoke execute on function public.ai_answers_today(uuid) from public, anon;
revoke execute on function public.workspace_stats(uuid) from public, anon;
grant execute on function public.ai_answers_today(uuid) to authenticated;
grant execute on function public.workspace_stats(uuid) to authenticated;
