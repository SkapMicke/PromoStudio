-- Run after promohub-projects.sql. Existing projects and Auth users are preserved.
create table if not exists public.studio_customers (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  band_name text not null default '',
  company_name text not null default '',
  contact_details text not null default '',
  active boolean not null default true,
  expires_at timestamptz,
  must_change_password boolean not null default true,
  password_version integer not null default 0,
  password_in_progress boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.studio_customers add column if not exists password_in_progress boolean not null default false;

create table if not exists public.studio_admin (
  singleton boolean primary key default true check (singleton),
  user_id uuid not null references auth.users(id) on delete cascade
);

alter table public.studio_customers enable row level security;
alter table public.studio_admin enable row level security;
revoke all on public.studio_customers, public.studio_admin from public, anon, authenticated;
grant select, insert, update, delete on public.studio_customers, public.studio_admin to service_role;

-- This function answers only whether the current caller may access their projects.
create or replace function public.studio_project_access()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.studio_admin a where a.user_id = (select auth.uid())
  ) or exists (
    select 1 from public.studio_customers c
    where c.user_id = (select auth.uid())
      and c.active
      and (c.expires_at is null or c.expires_at > now())
      and not c.must_change_password
  );
$$;
revoke all on function public.studio_project_access() from public, anon;
grant execute on function public.studio_project_access() to authenticated;

alter table public.promohub_projects enable row level security;
revoke all on public.promohub_projects from public, anon;
grant select, insert, update, delete on public.promohub_projects to authenticated;
drop policy if exists "Users can read their PromoHub projects" on public.promohub_projects;
drop policy if exists "Users can create their PromoHub projects" on public.promohub_projects;
drop policy if exists "Users can update their PromoHub projects" on public.promohub_projects;
drop policy if exists "Users can delete their PromoHub projects" on public.promohub_projects;
drop policy if exists "Active users can read their PromoHub projects" on public.promohub_projects;
drop policy if exists "Active users can create their PromoHub projects" on public.promohub_projects;
drop policy if exists "Active users can update their PromoHub projects" on public.promohub_projects;
drop policy if exists "Active users can delete their PromoHub projects" on public.promohub_projects;
drop policy if exists "Project access guard" on public.promohub_projects;

create policy "Project access guard" on public.promohub_projects as restrictive
  for all to authenticated
  using (owner_id = (select auth.uid()) and (select public.studio_project_access()))
  with check (owner_id = (select auth.uid()) and (select public.studio_project_access()));

create policy "Active users can read their PromoHub projects" on public.promohub_projects
  for select to authenticated using (owner_id = (select auth.uid()) and (select public.studio_project_access()));
create policy "Active users can create their PromoHub projects" on public.promohub_projects
  for insert to authenticated with check (owner_id = (select auth.uid()) and (select public.studio_project_access()));
create policy "Active users can update their PromoHub projects" on public.promohub_projects
  for update to authenticated using (owner_id = (select auth.uid()) and (select public.studio_project_access()))
  with check (owner_id = (select auth.uid()) and (select public.studio_project_access()));
create policy "Active users can delete their PromoHub projects" on public.promohub_projects
  for delete to authenticated using (owner_id = (select auth.uid()) and (select public.studio_project_access()));
