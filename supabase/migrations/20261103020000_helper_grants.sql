-- Helper functions were executable by PUBLIC (which includes signed-out visitors).
-- Only signed-in users need them; the public share lookup is unaffected.
revoke execute on function public.is_org_member(uuid) from public, anon;
revoke execute on function public.has_org_role(uuid, public.member_role[]) from public, anon;
revoke execute on function public.same_org_dataset(uuid, uuid) from public, anon;
revoke execute on function public.same_org_dashboard(uuid, uuid) from public, anon;
revoke execute on function public.owns_chat(uuid, uuid) from public, anon;
grant execute on function public.is_org_member(uuid) to authenticated, service_role;
grant execute on function public.has_org_role(uuid, public.member_role[]) to authenticated, service_role;
grant execute on function public.same_org_dataset(uuid, uuid) to authenticated, service_role;
grant execute on function public.same_org_dashboard(uuid, uuid) to authenticated, service_role;
grant execute on function public.owns_chat(uuid, uuid) to authenticated, service_role;
