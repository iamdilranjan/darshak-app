-- Business-app connections (Shopify, WooCommerce, Razorpay, Zoho Books, Google
-- Analytics, Tally). Non-secret settings in `config`; keys and tokens encrypted
-- with the server's DATA_ENCRYPTION_KEY in `secret_encrypted`.
create table public.app_connections (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  app text not null check (app in ('shopify', 'woocommerce', 'razorpay', 'zoho_books', 'google_analytics', 'tally')),
  name text not null check (char_length(name) between 1 and 80),
  config jsonb not null default '{}'::jsonb check (pg_column_size(config) < 4000),
  secret_encrypted text not null check (char_length(secret_encrypted) < 20000),
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);

create index app_connections_org_idx on public.app_connections (org_id, created_at desc);

alter table public.app_connections enable row level security;

create policy "app connections: members read" on public.app_connections
  for select to authenticated using (public.is_org_member(org_id));
create policy "app connections: editors create" on public.app_connections
  for insert to authenticated with check (public.can_edit_org(org_id) and created_by = (select auth.uid()));
create policy "app connections: owner/admin or creator delete" on public.app_connections
  for delete to authenticated using (
    public.has_org_role(org_id, array['owner', 'admin']::public.member_role[])
    or (created_by = (select auth.uid()) and public.can_edit_org(org_id))
  );
