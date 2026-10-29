-- Comments on report charts. Everyone in the workspace, viewers included, can
-- read and write them; you can delete your own, owners/admins any.
create table public.widget_comments (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  dataset_id uuid not null references public.datasets (id) on delete cascade,
  widget_id uuid not null references public.widgets (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);

create index widget_comments_dataset_idx on public.widget_comments (dataset_id, created_at);

alter table public.widget_comments enable row level security;

create policy "comments: members read" on public.widget_comments
  for select to authenticated using (public.is_org_member(org_id));
create policy "comments: members write own" on public.widget_comments
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and public.is_org_member(org_id)
    and public.same_org_dataset(dataset_id, org_id)
    and exists (select 1 from public.widgets w where w.id = widget_id and w.org_id = widget_comments.org_id)
  );
create policy "comments: own or owner/admin delete" on public.widget_comments
  for delete to authenticated using (
    (user_id = (select auth.uid()) and public.is_org_member(org_id))
    or public.has_org_role(org_id, array['owner', 'admin']::public.member_role[])
  );
