-- Workflow automations: send a report summary on a schedule, or an alert when a
-- condition is met. A cron job runs due automations; times are in IST.
create table public.automations (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  dataset_id uuid not null references public.datasets (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 100),
  kind text not null check (kind in ('digest', 'alert')),
  -- { frequency: 'daily'|'weekly'|'monthly', hour: 0-23, weekday?: 0-6, day?: 1-28 }
  schedule jsonb not null,
  -- alerts: { measure: {field, agg}, period: 'day'|'week'|'month', op: 'below'|'above'|'drop_pct'|'rise_pct', value: number }
  condition jsonb,
  -- digests: { ai_summary: boolean }
  options jsonb not null default '{}'::jsonb,
  recipients text[] not null check (cardinality(recipients) between 1 and 20),
  enabled boolean not null default true,
  next_run_at timestamptz not null,
  last_run_at timestamptz,
  last_status text check (char_length(last_status) <= 300),
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);

create index automations_due_idx on public.automations (next_run_at) where enabled;
create index automations_org_idx on public.automations (org_id, created_at desc);

create table public.automation_runs (
  id uuid primary key default gen_random_uuid(),
  automation_id uuid not null references public.automations (id) on delete cascade,
  org_id uuid not null references public.organizations (id) on delete cascade,
  ran_at timestamptz not null default now(),
  status text not null check (status in ('sent', 'skipped', 'failed')),
  message text check (char_length(message) <= 500)
);

create index automation_runs_idx on public.automation_runs (automation_id, ran_at desc);

alter table public.automations enable row level security;
alter table public.automation_runs enable row level security;

create policy "automations: members read" on public.automations
  for select to authenticated using (public.is_org_member(org_id));
create policy "automations: editors create" on public.automations
  for insert to authenticated
  with check (public.can_edit_org(org_id) and public.same_org_dataset(dataset_id, org_id) and created_by = (select auth.uid()));
create policy "automations: editors update" on public.automations
  for update to authenticated
  using (public.can_edit_org(org_id))
  with check (public.can_edit_org(org_id) and public.same_org_dataset(dataset_id, org_id));
create policy "automations: creator or owner/admin delete" on public.automations
  for delete to authenticated using (
    (created_by = (select auth.uid()) and public.can_edit_org(org_id))
    or public.has_org_role(org_id, array['owner', 'admin']::public.member_role[])
  );

create policy "automation runs: members read" on public.automation_runs
  for select to authenticated using (public.is_org_member(org_id));
create policy "automation runs: editors log" on public.automation_runs
  for insert to authenticated with check (public.can_edit_org(org_id));

-- Recipients must be people in the workspace, so automations can't be used to email strangers.
create function public.check_automation_recipients()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_bad text;
begin
  select r into v_bad
  from unnest(new.recipients) as r
  where not exists (
    select 1 from public.members m join public.profiles p on p.id = m.user_id
    where m.org_id = new.org_id and lower(p.email) = lower(r)
  )
  limit 1;
  if v_bad is not null then
    raise exception '% is not in this workspace. Invite them first, then add them here.', v_bad using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger automations_recipients
  before insert or update of recipients on public.automations
  for each row execute function public.check_automation_recipients();
