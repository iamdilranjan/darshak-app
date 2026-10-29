-- Phase 1: profiles, organizations, members + RLS

create type public.member_role as enum ('owner', 'admin', 'member');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text,
  avatar_url text,
  created_at timestamptz not null default now()
);

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 100),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.members (
  org_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.member_role not null default 'member',
  created_at timestamptz not null default now(),
  primary key (org_id, user_id)
);

create index members_user_id_idx on public.members (user_id);

-- Helpers (security definer so RLS policies on members don't recurse)

create function public.is_org_member(p_org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.members
    where org_id = p_org_id and user_id = (select auth.uid())
  );
$$;

create function public.has_org_role(p_org_id uuid, p_roles public.member_role[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.members
    where org_id = p_org_id and user_id = (select auth.uid()) and role = any (p_roles)
  );
$$;

-- RLS

alter table public.profiles enable row level security;
alter table public.organizations enable row level security;
alter table public.members enable row level security;

create policy "profiles: read self and teammates" on public.profiles
  for select to authenticated
  using (
    id = (select auth.uid())
    or exists (
      select 1 from public.members m
      where m.user_id = profiles.id and public.is_org_member(m.org_id)
    )
  );

create policy "profiles: update self" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy "organizations: members read" on public.organizations
  for select to authenticated
  using (public.is_org_member(id));

create policy "organizations: owner/admin update" on public.organizations
  for update to authenticated
  using (public.has_org_role(id, array['owner', 'admin']::public.member_role[]));

create policy "organizations: owner delete" on public.organizations
  for delete to authenticated
  using (public.has_org_role(id, array['owner']::public.member_role[]));

create policy "members: members read" on public.members
  for select to authenticated
  using (public.is_org_member(org_id));

create policy "members: owner/admin manage non-owners" on public.members
  for update to authenticated
  using (public.has_org_role(org_id, array['owner', 'admin']::public.member_role[]) and role <> 'owner')
  with check (role <> 'owner' or public.has_org_role(org_id, array['owner']::public.member_role[]));

create policy "members: remove self or by owner/admin" on public.members
  for delete to authenticated
  using (
    (user_id = (select auth.uid()) and role <> 'owner')
    or (public.has_org_role(org_id, array['owner', 'admin']::public.member_role[]) and role <> 'owner')
  );

-- Creating an org also makes the caller its owner, so it goes through a function

create function public.create_organization(p_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_org_id uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'not authenticated';
  end if;

  insert into public.organizations (name, created_by)
  values (p_name, (select auth.uid()))
  returning id into v_org_id;

  insert into public.members (org_id, user_id, role)
  values (v_org_id, (select auth.uid()), 'owner');

  return v_org_id;
end;
$$;

revoke execute on function public.create_organization(text) from public, anon;
grant execute on function public.create_organization(text) to authenticated;

-- New user → profile + personal organization

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := coalesce(
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'name',
    split_part(new.email, '@', 1)
  );
  v_org_id uuid;
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (new.id, new.email, v_name, new.raw_user_meta_data ->> 'avatar_url');

  insert into public.organizations (name, created_by)
  values (v_name || '''s workspace', new.id)
  returning id into v_org_id;

  insert into public.members (org_id, user_id, role)
  values (v_org_id, new.id, 'owner');

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
