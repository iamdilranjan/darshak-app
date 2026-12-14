-- Security checks for the live database. Everything runs inside one transaction and
-- ends with an exception, so no test data is ever kept. Run with:
--   node scripts/run-sql-test.cjs supabase/tests/security.sql
-- Output "RESULT PASS n checks" or "RESULT FAIL ..." with the failing checks.
do $$
declare
  a uuid := gen_random_uuid();   -- owner of workspace A
  v uuid := gen_random_uuid();   -- viewer in A
  b uuid := gen_random_uuid();   -- owner of workspace B (the "victim")
  n_new uuid := gen_random_uuid(); -- new user who signs up with an invite
  org_a uuid; org_b uuid; ds_a uuid; ds_b uuid; conn_b uuid; share_tok text; inv_tok text;
  n int; ok boolean; j jsonb;
  checks int := 0; fails text := '';
begin
  insert into auth.users (id, email, instance_id, aud, role) values
    (a, 'a_' || a || '@t.test', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated'),
    (v, 'v_' || v || '@t.test', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated'),
    (b, 'b_' || b || '@t.test', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated');
  select org_id into org_a from public.members where user_id = a;
  select org_id into org_b from public.members where user_id = b;
  update public.organizations set plan = 'pro' where id = org_a;  -- room for a third member
  insert into public.members (org_id, user_id, role) values (org_a, v, 'viewer');

  insert into public.datasets (org_id, name, file_name, file_path, file_type, file_size, created_by)
  values (org_a, 'A sales', 'a.csv', org_a || '/a.csv', 'csv', 1, a) returning id into ds_a;
  insert into public.datasets (org_id, name, file_name, file_path, file_type, file_size, created_by)
  values (org_b, 'B sales', 'b.csv', org_b || '/b.csv', 'csv', 1, b) returning id into ds_b;
  insert into public.connections (org_id, name, engine, host, port, database, username, password_encrypted, created_by)
  values (org_b, 'B db', 'postgres', 'db.example.com', 5432, 'prod', 'ro', 'cipher', b) returning id into conn_b;

  -- ── As A (owner of A) ─────────────────────────────────────────────
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  checks := checks + 1;
  select count(*) into n from public.datasets where org_id = org_b;
  if n <> 0 then fails := fails || 'A sees B datasets; '; end if;

  checks := checks + 1;
  select count(*) into n from public.connections where id = conn_b;
  if n <> 0 then fails := fails || 'A sees B connection; '; end if;

  checks := checks + 1;
  begin
    insert into public.datasets (org_id, name, file_name, file_path, file_type, file_size)
    values (org_b, 'x', 'x.csv', org_b || '/x.csv', 'csv', 1);
    fails := fails || 'A wrote into B; ';
  exception when others then null; end;

  checks := checks + 1;
  begin
    update public.datasets set org_id = org_b where id = ds_a;
    fails := fails || 'dataset moved to B; ';
  exception when others then null; end;

  checks := checks + 1;
  begin
    update public.datasets set file_path = org_b || '/b.csv' where id = ds_a;
    fails := fails || 'dataset pointed at B file; ';
  exception when others then null; end;

  checks := checks + 1;
  begin
    update public.profiles set email = 'someone@else.test' where id = a;
    fails := fails || 'profile email changed; ';
  exception when others then null; end;

  checks := checks + 1;
  begin
    update public.members set org_id = org_b where user_id = v and org_id = org_a;
    fails := fails || 'member moved to B; ';
  exception when others then null; end;

  checks := checks + 1;
  ok := public.use_ai_answer(org_b, 1000);
  if ok then fails := fails || 'AI usage recorded on B; '; end if;

  checks := checks + 1;
  for n in 1..3 loop ok := public.take_rate_limit('security-test', 2, 60); end loop;
  if ok then fails := fails || 'rate limit not enforced; '; end if;

  insert into public.report_shares (dataset_id, org_id, snapshot) values (ds_a, org_a, '{"name":"A sales"}') returning token into share_tok;
  insert into public.invites (org_id, email, role) values (org_a, 'n_' || n_new || '@t.test', 'member') returning token into inv_tok;
  execute 'reset role';

  -- ── As the viewer in A ─────────────────────────────────────────────
  perform set_config('request.jwt.claims', json_build_object('sub', v, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  checks := checks + 1;
  select count(*) into n from public.datasets where id = ds_a;
  if n <> 1 then fails := fails || 'viewer cannot read own workspace; '; end if;

  checks := checks + 1;
  update public.datasets set name = 'hacked' where id = ds_a;
  get diagnostics n = row_count;
  if n <> 0 then fails := fails || 'viewer edited a report; '; end if;

  checks := checks + 1;
  delete from public.datasets where id = ds_a;
  get diagnostics n = row_count;
  if n <> 0 then fails := fails || 'viewer deleted a report; '; end if;

  checks := checks + 1;
  begin
    insert into public.report_shares (dataset_id, org_id, snapshot) values (ds_a, org_a, '{}');
    fails := fails || 'viewer made a share link; ';
  exception when others then null; end;

  checks := checks + 1;
  begin
    insert into public.invites (org_id, email) values (org_a, 'x@t.test');
    fails := fails || 'viewer invited someone; ';
  exception when others then null; end;
  execute 'reset role';

  -- ── As B (owns one free workspace) ─────────────────────────────────
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  checks := checks + 1;
  begin
    perform public.create_organization('Second free');
    fails := fails || 'second free workspace allowed; ';
  exception when others then null; end;
  execute 'reset role';

  -- ── Signed out ──────────────────────────────────────────────────────
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  execute 'set local role anon';

  checks := checks + 1;
  select count(*) into n from public.datasets;
  if n <> 0 then fails := fails || 'anon reads datasets; '; end if;

  checks := checks + 1;
  j := public.get_shared_report(share_tok);
  if j is null then fails := fails || 'share link not readable; '; end if;

  checks := checks + 1;
  j := public.get_shared_report(repeat('0', 64));
  if j is not null then fails := fails || 'bad share token returned data; '; end if;

  checks := checks + 1;
  begin
    perform public.is_org_member(org_a);
    fails := fails || 'anon can call helpers; ';
  exception when others then null; end;
  execute 'reset role';

  -- ── New user signing up with an invite ─────────────────────────────
  insert into auth.users (id, email, instance_id, aud, role) values
    (n_new, 'n_' || n_new || '@t.test', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated');

  checks := checks + 1;
  select count(*) into n from public.members where user_id = n_new;
  if n <> 0 then fails := fails || 'invited user got a personal workspace; '; end if;

  perform set_config('request.jwt.claims', json_build_object('sub', n_new, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  checks := checks + 1;
  if public.accept_invite(inv_tok) is distinct from org_a then fails := fails || 'invite did not join A; '; end if;
  execute 'reset role';

  if fails = '' then
    raise exception 'RESULT PASS % checks', checks;
  else
    raise exception 'RESULT FAIL (% checks): %', checks, fails;
  end if;
end $$;
