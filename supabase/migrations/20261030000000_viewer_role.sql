-- Viewer: can open reports and ask the AI, but can't change anything.
-- (A new enum value must be committed before policies can use it, so it gets its own migration.)
alter type public.member_role add value if not exists 'viewer';
