-- One free workspace of your own per person. Invited people can still start one
-- (they own none), but nobody can open extra free workspaces to get around plan limits.
-- Workspaces made at sign-up go through handle_new_user, not this function.

create or replace function public.create_organization(p_name text)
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

  if exists (
    select 1
    from public.organizations o
    join public.members m on m.org_id = o.id and m.user_id = (select auth.uid()) and m.role = 'owner'
    where o.plan = 'free'
  ) then
    raise exception 'You already have a free workspace. Upgrade it to create another one.'
      using errcode = 'P0001';
  end if;

  insert into public.organizations (name, created_by)
  values (p_name, (select auth.uid()))
  returning id into v_org_id;

  insert into public.members (org_id, user_id, role)
  values (v_org_id, (select auth.uid()), 'owner');

  return v_org_id;
end;
$$;
