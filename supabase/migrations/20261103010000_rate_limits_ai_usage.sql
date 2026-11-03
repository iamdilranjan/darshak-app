-- Rate limits and an AI usage log people can't edit.

-- Fixed-window counters per person and bucket ("chat", "invite", ...). Only reachable
-- through take_rate_limit, which always uses the caller's own id.
create table public.rate_limits (
  user_id uuid not null references auth.users (id) on delete cascade,
  bucket text not null check (char_length(bucket) between 1 and 64),
  window_start timestamptz not null,
  hits integer not null default 0,
  primary key (user_id, bucket, window_start)
);
alter table public.rate_limits enable row level security;

-- Records one hit and returns true while the caller is within p_limit per p_window_seconds.
create function public.take_rate_limit(p_bucket text, p_limit integer, p_window_seconds integer)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_window integer := greatest(1, least(p_window_seconds, 86400 * 7));
  v_start timestamptz := to_timestamp(floor(extract(epoch from now()) / v_window) * v_window);
  v_hits integer;
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;
  insert into public.rate_limits (user_id, bucket, window_start, hits)
  values (v_uid, left(p_bucket, 64), v_start, 1)
  on conflict (user_id, bucket, window_start) do update set hits = public.rate_limits.hits + 1
  returning hits into v_hits;
  -- Housekeeping now and then.
  if random() < 0.01 then
    delete from public.rate_limits where window_start < now() - interval '8 days';
  end if;
  return v_hits <= p_limit;
end;
$$;

revoke execute on function public.take_rate_limit(text, integer, integer) from public, anon;
grant execute on function public.take_rate_limit(text, integer, integer) to authenticated;

-- One row per AI answer, written before the model runs. No update or delete for anyone,
-- so deleting chats doesn't give the daily allowance back.
create table public.ai_usage (
  id bigint generated always as identity primary key,
  org_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index ai_usage_org_time_idx on public.ai_usage (org_id, created_at desc);
alter table public.ai_usage enable row level security;
create policy "ai usage: members read" on public.ai_usage
  for select to authenticated using (public.is_org_member(org_id));

-- Counts the workspace's answers in the last 24 hours and records one more if it's under
-- the limit. Serialized per workspace so parallel requests can't slip past the cap.
create function public.use_ai_answer(p_org_id uuid, p_limit integer)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_used integer;
begin
  if not public.is_org_member(p_org_id) then
    return false;
  end if;
  perform pg_advisory_xact_lock(hashtextextended('ai_usage:' || p_org_id::text, 0));
  select count(*) into v_used from public.ai_usage
  where org_id = p_org_id and created_at > now() - interval '24 hours';
  if v_used >= p_limit then
    return false;
  end if;
  insert into public.ai_usage (org_id, user_id) values (p_org_id, (select auth.uid()));
  return true;
end;
$$;

revoke execute on function public.use_ai_answer(uuid, integer) from public, anon;
grant execute on function public.use_ai_answer(uuid, integer) to authenticated;

-- "AI answers today" now reads the usage log.
create or replace function public.ai_answers_today(p_org_id uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select case when public.is_org_member(p_org_id) then (
    select count(*)::integer from public.ai_usage
    where org_id = p_org_id and created_at > now() - interval '24 hours'
  ) end;
$$;

-- Uploads: only spreadsheet-type files, at most 25 MB each.
update storage.buckets
set file_size_limit = 26214400,
    allowed_mime_types = array[
      'text/csv', 'text/plain', 'application/json', 'application/octet-stream',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ]
where id = 'datasets';

-- Share links: at most 200 per workspace and 50 new ones a day per person.
create function public.enforce_share_limits()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.report_shares where org_id = new.org_id) >= 200 then
    raise exception 'This workspace has 200 share links. Turn some off to make new ones.' using errcode = 'P0001';
  end if;
  if (select auth.uid()) is not null and not public.take_rate_limit('share', 50, 86400) then
    raise exception 'You''ve made a lot of share links today. Try again tomorrow.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger report_shares_limits
  before insert on public.report_shares
  for each row execute function public.enforce_share_limits();
