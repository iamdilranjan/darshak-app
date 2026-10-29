-- Unified reports: every dataset gets exactly one report dashboard (its KPIs + charts).

alter table public.dashboards
  add column dataset_id uuid unique references public.datasets (id) on delete cascade;

-- A report dashboard must live in the same workspace as its dataset.
alter policy "dashboards: members create" on public.dashboards
  with check (
    public.is_org_member(org_id)
    and created_by = (select auth.uid())
    and public.same_org_dataset(dataset_id, org_id)
  );

alter policy "dashboards: members edit" on public.dashboards
  using (public.is_org_member(org_id))
  with check (public.is_org_member(org_id) and public.same_org_dataset(dataset_id, org_id));
