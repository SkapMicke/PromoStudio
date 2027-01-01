-- Run in Supabase SQL Editor. Projects are private to their owner.
create table if not exists public.promohub_projects (
  id text not null,
  owner_id uuid not null references auth.users(id) on delete cascade,
  project jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (owner_id, id)
);

alter table public.promohub_projects enable row level security;
revoke all on public.promohub_projects from anon;
grant select, insert, update, delete on public.promohub_projects to authenticated;

drop policy if exists "Users can read their PromoHub projects" on public.promohub_projects;
create policy "Users can read their PromoHub projects"
  on public.promohub_projects for select to authenticated
  using (owner_id = (select auth.uid()));

drop policy if exists "Users can create their PromoHub projects" on public.promohub_projects;
create policy "Users can create their PromoHub projects"
  on public.promohub_projects for insert to authenticated
  with check (owner_id = (select auth.uid()));

drop policy if exists "Users can update their PromoHub projects" on public.promohub_projects;
create policy "Users can update their PromoHub projects"
  on public.promohub_projects for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

drop policy if exists "Users can delete their PromoHub projects" on public.promohub_projects;
create policy "Users can delete their PromoHub projects"
  on public.promohub_projects for delete to authenticated
  using (owner_id = (select auth.uid()));
