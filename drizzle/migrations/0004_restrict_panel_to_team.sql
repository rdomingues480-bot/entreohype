create type public.app_role as enum ('admin');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);

grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;

alter table public.user_roles enable row level security;

create policy "users read own roles" on public.user_roles
  for select to authenticated
  using (user_id = (select auth.uid()));

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles where user_id = _user_id and role = _role
  )
$$;

revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

-- The owner's two existing accounts are the team.
insert into public.user_roles (user_id, role) values
  ('776178cf-d878-474c-968f-841e949b9494', 'admin'),
  ('7a7336a8-b4d0-4799-be0d-e5d06b839e09', 'admin');

drop policy "signed in read articles" on public.articles;
create policy "team reads articles" on public.articles
  for select to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

drop policy "signed in read sources" on public.sources;
create policy "team reads sources" on public.sources
  for select to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

drop policy "signed in read insights" on public.event_insights;
create policy "team reads insights" on public.event_insights
  for select to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

drop policy "signed in read jobs" on public.job_runs;
create policy "team reads jobs" on public.job_runs
  for select to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

drop policy "signed in read creator posts" on public.creator_posts;
create policy "team reads creator posts" on public.creator_posts
  for select to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

drop policy "signed in read creators" on public.creators;
create policy "team reads creators" on public.creators
  for select to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

drop policy "signed in update creators" on public.creators;
create policy "team updates creators" on public.creators
  for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));

drop policy "signed in delete creators" on public.creators;
create policy "team deletes creators" on public.creators
  for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));