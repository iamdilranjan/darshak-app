-- SSL options for database connections: verify (default), encrypt-only or off,
-- plus an optional CA certificate for providers with their own CA (Supabase, RDS…).

alter table public.connections
  add column ssl_mode text not null default 'verify' check (ssl_mode in ('verify', 'require', 'disable')),
  add column ca_cert text check (char_length(ca_cert) <= 20000);

update public.connections set ssl_mode = 'disable' where ssl = false;

alter table public.connections drop column ssl;
