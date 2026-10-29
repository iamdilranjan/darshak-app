-- Phase 3: store computed stats, insights and chart data per dataset

alter table public.datasets
  add column analysis jsonb,
  add column analyzed_at timestamptz;
