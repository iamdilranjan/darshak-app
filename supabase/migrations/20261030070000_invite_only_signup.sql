-- Invited people join the workspace that invited them, not a new one of their own.
--
-- A brand-new user who already has a pending invite gets only a profile; they accept
-- the invite (from the link, or from the "no workspace" page) and land in that team's
-- workspace. Everyone else still gets a personal workspace on sign-up, as before.

create or replace function public.handle_new_user()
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

  if exists (
    select 1 from public.invites
    where email = lower(new.email) and expires_at > now()
  ) then
    return new;
  end if;

  insert into public.organizations (name, created_by)
  values (v_name || '''s workspace', new.id)
  returning id into v_org_id;

  insert into public.members (org_id, user_id, role)
  values (v_org_id, new.id, 'owner');

  return new;
end;
$$;

-- The signed-in person's own pending invites, for the "no workspace" page.
create function public.my_invites()
returns table (token text, org_name text, role public.member_role, invited_by text, expires_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select i.token, o.name, i.role, coalesce(p.full_name, p.email), i.expires_at
  from public.invites i
  join public.organizations o on o.id = i.org_id
  left join public.profiles p on p.id = i.invited_by
  where i.email = (select lower(email) from auth.users where id = (select auth.uid()))
    and i.expires_at > now()
  order by i.created_at desc;
$$;

revoke execute on function public.my_invites() from public, anon;
grant execute on function public.my_invites() to authenticated;
