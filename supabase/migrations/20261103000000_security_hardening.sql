-- Security hardening from the pre-production audit.
--
-- 1. Ownership columns can't be rewritten by users: a row can't be moved to another
--    workspace (org_id), handed to someone else (created_by / user_id), and a profile's
--    email can't be changed to someone else's address (it's used as a recipient check).
-- 2. A dataset's stored file must live in its own workspace's storage folder, so a
--    report can't be pointed at another workspace's file.
-- 3. Helper functions are not callable by signed-out (anon) visitors.
--
-- Server jobs using the service key (no auth.uid()) are not affected by the guards.

create function public.guard_owner_columns()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  col text;
begin
  if (select auth.uid()) is null then
    return new;
  end if;
  foreach col in array tg_argv loop
    if (to_jsonb(new) -> col) is distinct from (to_jsonb(old) -> col) then
      raise exception '% can''t be changed.', col using errcode = '42501';
    end if;
  end loop;
  return new;
end;
$$;

create trigger members_guard before update on public.members
  for each row execute function public.guard_owner_columns('org_id', 'user_id');
create trigger profiles_guard before update on public.profiles
  for each row execute function public.guard_owner_columns('id', 'email');
create trigger datasets_guard before update on public.datasets
  for each row execute function public.guard_owner_columns('org_id', 'created_by');
create trigger dashboards_guard before update on public.dashboards
  for each row execute function public.guard_owner_columns('org_id', 'created_by');
create trigger widgets_guard before update on public.widgets
  for each row execute function public.guard_owner_columns('org_id', 'dashboard_id');
create trigger connections_guard before update on public.connections
  for each row execute function public.guard_owner_columns('org_id', 'created_by');
create trigger app_connections_guard before update on public.app_connections
  for each row execute function public.guard_owner_columns('org_id', 'created_by');
create trigger automations_guard before update on public.automations
  for each row execute function public.guard_owner_columns('org_id', 'created_by');
create trigger chats_guard before update on public.chats
  for each row execute function public.guard_owner_columns('org_id', 'user_id');

-- A dataset's file sits under "<org_id>/..." in storage.
alter table public.datasets
  add constraint datasets_file_in_own_folder check (starts_with(file_path, org_id::text || '/')) not valid;
alter table public.datasets validate constraint datasets_file_in_own_folder;

-- Signed-out visitors only need the public share lookup.
revoke execute on function public.is_org_member(uuid) from anon;
revoke execute on function public.has_org_role(uuid, public.member_role[]) from anon;
revoke execute on function public.same_org_dataset(uuid, uuid) from anon;
revoke execute on function public.same_org_dashboard(uuid, uuid) from anon;
revoke execute on function public.owns_chat(uuid, uuid) from anon;
