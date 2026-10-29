-- Phase 4: dashboards, widgets and custom metrics (calculated columns)

create table public.dashboards (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  -- [{ i: widget id, x, y, w, h }]
  layout jsonb not null default '[]'::jsonb,
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index dashboards_org_id_idx on public.dashboards (org_id, created_at desc);

create table public.widgets (
  id uuid primary key default gen_random_uuid(),
  dashboard_id uuid not null references public.dashboards (id) on delete cascade,
  org_id uuid not null references public.organizations (id) on delete cascade,
  dataset_id uuid references public.datasets (id) on delete cascade,
  -- chart type, fields, aggregation, filters, sort, color, title
  config jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index widgets_dashboard_id_idx on public.widgets (dashboard_id);

create table public.dataset_metrics (
  id uuid primary key default gen_random_uuid(),
  dataset_id uuid not null references public.datasets (id) on delete cascade,
  org_id uuid not null references public.organizations (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  formula text not null check (char_length(formula) between 1 and 500),
  format text not null default 'number' check (format in ('number', 'currency', 'percent')),
  created_at timestamptz not null default now(),
  unique (dataset_id, name)
);

-- Every widget and metric must belong to the same workspace as its parent rows.
create function public.same_org_dashboard(p_dashboard_id uuid, p_org_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.dashboards where id = p_dashboard_id and org_id = p_org_id);
$$;

create function public.same_org_dataset(p_dataset_id uuid, p_org_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select p_dataset_id is null
      or exists (select 1 from public.datasets where id = p_dataset_id and org_id = p_org_id);
$$;

alter table public.dashboards enable row level security;
alter table public.widgets enable row level security;
alter table public.dataset_metrics enable row level security;

create policy "dashboards: members read" on public.dashboards
  for select to authenticated using (public.is_org_member(org_id));
create policy "dashboards: members create" on public.dashboards
  for insert to authenticated with check (public.is_org_member(org_id) and created_by = (select auth.uid()));
create policy "dashboards: members edit" on public.dashboards
  for update to authenticated using (public.is_org_member(org_id)) with check (public.is_org_member(org_id));
create policy "dashboards: owner/admin or creator delete" on public.dashboards
  for delete to authenticated using (
    public.has_org_role(org_id, array['owner', 'admin']::public.member_role[])
    or (created_by = (select auth.uid()) and public.is_org_member(org_id))
  );

create policy "widgets: members read" on public.widgets
  for select to authenticated using (public.is_org_member(org_id));
create policy "widgets: members create" on public.widgets
  for insert to authenticated with check (
    public.is_org_member(org_id)
    and public.same_org_dashboard(dashboard_id, org_id)
    and public.same_org_dataset(dataset_id, org_id)
  );
create policy "widgets: members edit" on public.widgets
  for update to authenticated using (public.is_org_member(org_id)) with check (
    public.is_org_member(org_id)
    and public.same_org_dashboard(dashboard_id, org_id)
    and public.same_org_dataset(dataset_id, org_id)
  );
create policy "widgets: members delete" on public.widgets
  for delete to authenticated using (public.is_org_member(org_id));

create policy "metrics: members read" on public.dataset_metrics
  for select to authenticated using (public.is_org_member(org_id));
create policy "metrics: members create" on public.dataset_metrics
  for insert to authenticated with check (public.is_org_member(org_id) and public.same_org_dataset(dataset_id, org_id));
create policy "metrics: members edit" on public.dataset_metrics
  for update to authenticated using (public.is_org_member(org_id))
  with check (public.is_org_member(org_id) and public.same_org_dataset(dataset_id, org_id));
create policy "metrics: members delete" on public.dataset_metrics
  for delete to authenticated using (public.is_org_member(org_id));

-- Keep dashboards.updated_at fresh
create function public.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger dashboards_touch before update on public.dashboards
  for each row execute function public.touch_updated_at();
