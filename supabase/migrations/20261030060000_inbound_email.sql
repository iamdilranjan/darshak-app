-- Update a report by email: each report can get a secret address; files emailed
-- there by workspace members replace its data.
alter table public.datasets
  add column inbound_token text unique check (inbound_token ~ '^[a-f0-9]{24}$');
