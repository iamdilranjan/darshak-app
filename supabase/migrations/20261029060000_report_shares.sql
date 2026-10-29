-- Read-only share links. Each link stores a snapshot of the report's KPIs, charts
-- and summary (computed results only — never the raw data file).

create table public.report_shares (
  id uuid primary key default gen_random_uuid(),
  token text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  dataset_id uuid not null references public.datasets (id) on delete cascade,
  org_id uuid not null references public.organizations (id) on delete cascade,
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  snapshot jsonb not null,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  constraint report_shares_snapshot_size check (pg_column_size(snapshot) < 2000000)
);

create index report_shares_dataset_idx on public.report_shares (dataset_id, created_at desc);

alter table public.report_shares enable row level security;

create policy "shares: members read" on public.report_shares
  for select to authenticated using (public.is_org_member(org_id));
create policy "shares: members create" on public.report_shares
  for insert to authenticated
  with check (public.is_org_member(org_id) and public.same_org_dataset(dataset_id, org_id) and created_by = (select auth.uid()));
create policy "shares: members revoke" on public.report_shares
  for delete to authenticated using (public.is_org_member(org_id));

-- The only way anyone without an account can read a share: by its exact token.
create function public.get_shared_report(p_token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select s.snapshot || jsonb_build_object('shared_at', s.created_at, 'expires_at', s.expires_at)
  from public.report_shares s
  where s.token = p_token
    and length(p_token) = 64
    and (s.expires_at is null or s.expires_at > now());
$$;

revoke execute on function public.get_shared_report(text) from public;
grant execute on function public.get_shared_report(text) to anon, authenticated;
