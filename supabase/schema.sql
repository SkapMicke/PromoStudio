-- Run in Supabase SQL Editor. Do not expose service-role keys to the browser.
create table if not exists public.autopromo_workspace (
  id text primary key,
  state jsonb not null default '{"bands":[],"events":[],"lastSync":null}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.autopromo_workspace enable row level security;
revoke all on public.autopromo_workspace from anon, authenticated;
grant select, insert, update, delete on public.autopromo_workspace to service_role;
insert into public.autopromo_workspace(id) values ('main') on conflict do nothing;
-- Set ARCHIVE_BUCKET to your existing private SDM image bucket.
-- No changes are made to your existing storage objects or policies.
