-- Phase 5: AI chat history (private to each user) + workspace AI context

alter table public.organizations
  add column ai_context text check (char_length(ai_context) <= 2000);

create table public.chats (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  dataset_id uuid references public.datasets (id) on delete set null,
  title text not null default 'New chat' check (char_length(title) between 1 and 200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index chats_user_idx on public.chats (user_id, updated_at desc);

create table public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  chat_id uuid not null references public.chats (id) on delete cascade,
  org_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  role text not null check (role in ('user', 'assistant')),
  content text not null default '' check (char_length(content) <= 20000),
  -- charts / KPIs / tables produced while answering: [{ datasetId, config, result }]
  visuals jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index chat_messages_chat_idx on public.chat_messages (chat_id, created_at);
create index chat_messages_usage_idx on public.chat_messages (user_id, created_at) where role = 'assistant';

alter table public.chats enable row level security;
alter table public.chat_messages enable row level security;

-- Chats belong to one user inside a workspace they are a member of.
create policy "chats: own" on public.chats
  for all to authenticated
  using (user_id = (select auth.uid()) and public.is_org_member(org_id))
  with check (
    user_id = (select auth.uid())
    and public.is_org_member(org_id)
    and public.same_org_dataset(dataset_id, org_id)
  );

create function public.owns_chat(p_chat_id uuid, p_org_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.chats
    where id = p_chat_id and org_id = p_org_id and user_id = (select auth.uid())
  );
$$;

create policy "chat messages: own" on public.chat_messages
  for all to authenticated
  using (user_id = (select auth.uid()) and public.owns_chat(chat_id, org_id))
  with check (user_id = (select auth.uid()) and public.owns_chat(chat_id, org_id));

create trigger chats_touch before update on public.chats
  for each row execute function public.touch_updated_at();
