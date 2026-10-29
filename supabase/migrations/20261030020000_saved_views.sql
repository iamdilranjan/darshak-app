-- Saved views: a named set of report filters (date range, categories, comparison),
-- shared with everyone in the workspace. Anyone, viewers included, can save one.
create table public.saved_views (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  dataset_id uuid not null references public.datasets (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  filters jsonb not null check (pg_column_size(filters) < 20000),
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);

create index saved_views_dataset_idx on public.saved_views (dataset_id, created_at);

alter table public.saved_views enable row level security;

create policy "views: members read" on public.saved_views
  for select to authenticated using (public.is_org_member(org_id));
create policy "views: members create" on public.saved_views
  for insert to authenticated
  with check (public.is_org_member(org_id) and public.same_org_dataset(dataset_id, org_id) and created_by = (select auth.uid()));
create policy "views: creator or owner/admin delete" on public.saved_views
  for delete to authenticated using (
    (created_by = (select auth.uid()) and public.is_org_member(org_id))
    or public.has_org_role(org_id, array['owner', 'admin']::public.member_role[])
  );
