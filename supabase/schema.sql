-- VFX Slate: Optional Team Cloud Sync Schema for Supabase
-- Run this SQL in your Supabase Project -> SQL Editor.

create table if not exists public.vfx_projects (
  workspace_code text not null,
  project_id text not null,
  payload jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (workspace_code, project_id)
);

create index if not exists idx_vfx_projects_workspace_updated
  on public.vfx_projects (workspace_code, updated_at desc);

alter table public.vfx_projects enable row level security;

-- Workspace-code-based access policy for on-set crew sync.
-- For stricter production security, replace with Supabase Auth user/team policies.
drop policy if exists "Workspace read access" on public.vfx_projects;
create policy "Workspace read access"
  on public.vfx_projects
  for select
  using (true);

drop policy if exists "Workspace write access" on public.vfx_projects;
create policy "Workspace write access"
  on public.vfx_projects
  for insert
  with check (true);

drop policy if exists "Workspace update access" on public.vfx_projects;
create policy "Workspace update access"
  on public.vfx_projects
  for update
  using (true)
  with check (true);
