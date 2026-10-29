-- Everyone except viewers may add and edit workspace content.
create function public.can_edit_org(p_org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.has_org_role(p_org_id, array['owner', 'admin', 'member']::public.member_role[]);
$$;

revoke execute on function public.can_edit_org(uuid) from public, anon;
grant execute on function public.can_edit_org(uuid) to authenticated;

-- datasets
drop policy "datasets: members create" on public.datasets;
drop policy "datasets: members rename" on public.datasets;
drop policy "datasets: owner/admin or uploader delete" on public.datasets;
create policy "datasets: editors create" on public.datasets
  for insert to authenticated
  with check (public.can_edit_org(org_id) and created_by = (select auth.uid()));
create policy "datasets: editors update" on public.datasets
  for update to authenticated
  using (public.can_edit_org(org_id))
  with check (public.can_edit_org(org_id));
create policy "datasets: owner/admin or uploader delete" on public.datasets
  for delete to authenticated
  using (
    public.has_org_role(org_id, array['owner', 'admin']::public.member_role[])
    or (created_by = (select auth.uid()) and public.can_edit_org(org_id))
  );

-- data files
drop policy "datasets bucket: members upload" on storage.objects;
drop policy "datasets bucket: members delete" on storage.objects;
create policy "datasets bucket: editors upload" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'datasets' and public.can_edit_org(public.storage_org_id(name)));
create policy "datasets bucket: editors delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'datasets' and public.can_edit_org(public.storage_org_id(name)));

-- dashboards, widgets, metrics
drop policy "dashboards: members create" on public.dashboards;
drop policy "dashboards: members edit" on public.dashboards;
drop policy "dashboards: owner/admin or creator delete" on public.dashboards;
create policy "dashboards: editors create" on public.dashboards
  for insert to authenticated with check (public.can_edit_org(org_id) and created_by = (select auth.uid()));
create policy "dashboards: editors edit" on public.dashboards
  for update to authenticated using (public.can_edit_org(org_id)) with check (public.can_edit_org(org_id));
create policy "dashboards: owner/admin or creator delete" on public.dashboards
  for delete to authenticated using (
    public.has_org_role(org_id, array['owner', 'admin']::public.member_role[])
    or (created_by = (select auth.uid()) and public.can_edit_org(org_id))
  );

drop policy "widgets: members create" on public.widgets;
drop policy "widgets: members edit" on public.widgets;
drop policy "widgets: members delete" on public.widgets;
create policy "widgets: editors create" on public.widgets
  for insert to authenticated with check (
    public.can_edit_org(org_id)
    and public.same_org_dashboard(dashboard_id, org_id)
    and public.same_org_dataset(dataset_id, org_id)
  );
create policy "widgets: editors edit" on public.widgets
  for update to authenticated using (public.can_edit_org(org_id)) with check (
    public.can_edit_org(org_id)
    and public.same_org_dashboard(dashboard_id, org_id)
    and public.same_org_dataset(dataset_id, org_id)
  );
create policy "widgets: editors delete" on public.widgets
  for delete to authenticated using (public.can_edit_org(org_id));

drop policy "metrics: members create" on public.dataset_metrics;
drop policy "metrics: members edit" on public.dataset_metrics;
drop policy "metrics: members delete" on public.dataset_metrics;
create policy "metrics: editors create" on public.dataset_metrics
  for insert to authenticated with check (public.can_edit_org(org_id) and public.same_org_dataset(dataset_id, org_id));
create policy "metrics: editors edit" on public.dataset_metrics
  for update to authenticated using (public.can_edit_org(org_id))
  with check (public.can_edit_org(org_id) and public.same_org_dataset(dataset_id, org_id));
create policy "metrics: editors delete" on public.dataset_metrics
  for delete to authenticated using (public.can_edit_org(org_id));

-- share links
drop policy "shares: members create" on public.report_shares;
drop policy "shares: members revoke" on public.report_shares;
create policy "shares: editors create" on public.report_shares
  for insert to authenticated
  with check (public.can_edit_org(org_id) and public.same_org_dataset(dataset_id, org_id) and created_by = (select auth.uid()));
create policy "shares: editors revoke" on public.report_shares
  for delete to authenticated using (public.can_edit_org(org_id));

-- database connections
drop policy "connections: members create" on public.connections;
drop policy "connections: owner/admin or creator delete" on public.connections;
create policy "connections: editors create" on public.connections
  for insert to authenticated with check (public.can_edit_org(org_id) and created_by = (select auth.uid()));
create policy "connections: owner/admin or creator delete" on public.connections
  for delete to authenticated using (
    public.has_org_role(org_id, array['owner', 'admin']::public.member_role[])
    or (created_by = (select auth.uid()) and public.can_edit_org(org_id))
  );
