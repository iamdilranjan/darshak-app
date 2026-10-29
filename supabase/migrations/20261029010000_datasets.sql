-- Phase 2: datasets + private file storage

create type public.dataset_status as enum ('ready', 'error');

create table public.datasets (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 200),
  file_name text not null,
  file_path text not null unique,
  file_type text not null check (file_type in ('csv', 'xlsx', 'xls', 'json')),
  file_size bigint not null check (file_size > 0),
  row_count integer not null default 0,
  column_count integer not null default 0,
  -- [{ name, type, nullCount, uniqueCount, sample }]
  columns jsonb not null default '[]'::jsonb,
  -- first rows for quick preview, array of arrays in column order
  preview jsonb not null default '[]'::jsonb,
  status public.dataset_status not null default 'ready',
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  -- files live under <org_id>/... so storage RLS can check membership
  constraint datasets_file_path_in_org check (split_part(file_path, '/', 1) = org_id::text)
);

create index datasets_org_id_created_at_idx on public.datasets (org_id, created_at desc);

alter table public.datasets enable row level security;

create policy "datasets: members read" on public.datasets
  for select to authenticated
  using (public.is_org_member(org_id));

create policy "datasets: members create" on public.datasets
  for insert to authenticated
  with check (public.is_org_member(org_id) and created_by = (select auth.uid()));

create policy "datasets: members rename" on public.datasets
  for update to authenticated
  using (public.is_org_member(org_id))
  with check (public.is_org_member(org_id));

create policy "datasets: owner/admin or uploader delete" on public.datasets
  for delete to authenticated
  using (
    public.has_org_role(org_id, array['owner', 'admin']::public.member_role[])
    or (created_by = (select auth.uid()) and public.is_org_member(org_id))
  );

-- Private bucket, 25 MB per file
insert into storage.buckets (id, name, public, file_size_limit)
values ('datasets', 'datasets', false, 26214400)
on conflict (id) do nothing;

create function public.storage_org_id(p_name text)
returns uuid
language plpgsql
immutable
as $$
begin
  return (string_to_array(p_name, '/'))[1]::uuid;
exception when others then
  return null;
end;
$$;

create policy "datasets bucket: members read" on storage.objects
  for select to authenticated
  using (bucket_id = 'datasets' and public.is_org_member(public.storage_org_id(name)));

create policy "datasets bucket: members upload" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'datasets' and public.is_org_member(public.storage_org_id(name)));

create policy "datasets bucket: members delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'datasets' and public.is_org_member(public.storage_org_id(name)));
