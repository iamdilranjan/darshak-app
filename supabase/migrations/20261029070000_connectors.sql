-- Data connectors: saved database connections and where each dataset's data comes from.

create table public.connections (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  engine text not null check (engine in ('postgres', 'mysql')),
  host text not null check (char_length(host) between 1 and 255),
  port integer not null check (port between 1 and 65535),
  database text not null check (char_length(database) between 1 and 128),
  username text not null check (char_length(username) between 1 and 128),
  -- AES-256-GCM ciphertext; the key lives only in the server environment.
  password_encrypted text not null,
  ssl boolean not null default true,
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);

create index connections_org_idx on public.connections (org_id, created_at desc);

alter table public.connections enable row level security;

create policy "connections: members read" on public.connections
  for select to authenticated using (public.is_org_member(org_id));
create policy "connections: members create" on public.connections
  for insert to authenticated with check (public.is_org_member(org_id) and created_by = (select auth.uid()));
create policy "connections: owner/admin or creator delete" on public.connections
  for delete to authenticated using (
    public.has_org_role(org_id, array['owner', 'admin']::public.member_role[])
    or (created_by = (select auth.uid()) and public.is_org_member(org_id))
  );

-- { kind: 'upload' } | { kind: 'gsheet', url } | { kind: 'database', connectionId, query }
alter table public.datasets
  add column source jsonb not null default '{"kind":"upload"}'::jsonb,
  add column synced_at timestamptz;
