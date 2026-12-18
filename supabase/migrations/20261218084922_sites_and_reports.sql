-- Sites an owner has added, and the reports their visitors send.
-- Owners read their own rows. Only the server (service role) creates reports.

create type public.report_status as enum ('new', 'copied', 'resolved');
create type public.ai_status as enum ('pending', 'done', 'fallback', 'skipped');

create table public.sites (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  url text not null check (char_length(url) <= 500 and url ~ '^https?://'),
  public_key text not null unique default ('bb_pk_' || replace(gen_random_uuid()::text, '-', '')),
  allowed_origins text[] not null default '{}',
  last_rejected_origin text,
  first_seen_at timestamptz,
  last_seen_at timestamptz,
  created_at timestamptz not null default now(),
  unique (id, owner_id)
);

create index sites_owner_idx on public.sites (owner_id);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null,
  owner_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  message text not null check (char_length(message) between 1 and 1000),
  page_path text,
  user_agent text,
  viewport jsonb,
  console_errors jsonb not null default '[]',
  failed_requests jsonb not null default '[]',
  recent_clicks jsonb not null default '[]',
  picked_element jsonb,
  screenshot_path text,
  status public.report_status not null default 'new',
  locked boolean not null default false,
  ai_status public.ai_status not null default 'pending',
  ai_summary text,
  ai_cause text,
  fix_prompt text,
  -- A report always belongs to the same owner as its site.
  foreign key (site_id, owner_id) references public.sites (id, owner_id) on delete cascade
);

create index reports_owner_idx on public.reports (owner_id, created_at desc);
create index reports_site_idx on public.reports (site_id, created_at desc);

-- The free plan allows one site. The row lock stops two requests at once
-- from both counting zero.
create function public.enforce_site_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  current_plan public.plan_tier;
begin
  select plan into current_plan
  from public.subscriptions
  where user_id = new.owner_id
  for update;

  if coalesce(current_plan, 'free') = 'free'
    and exists (select 1 from public.sites where owner_id = new.owner_id) then
    raise exception 'site_limit_reached' using errcode = 'P0001';
  end if;

  return new;
end;
$$;

revoke all on function public.enforce_site_limit() from public, anon, authenticated;

create trigger sites_limit
  before insert on public.sites
  for each row
  execute function public.enforce_site_limit();

alter table public.sites enable row level security;
alter table public.reports enable row level security;

revoke all on table public.sites, public.reports from public, anon, authenticated;
grant all on table public.sites, public.reports to service_role;

-- Owners cannot set the key or the install times.
grant select, delete on table public.sites to authenticated;
grant insert (name, url, allowed_origins) on table public.sites to authenticated;
grant update (name, url, allowed_origins) on table public.sites to authenticated;

-- Owners can change the status of a report and nothing else.
grant select, delete on table public.reports to authenticated;
grant update (status) on table public.reports to authenticated;

create policy sites_owner_all
  on public.sites
  for all
  to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

-- A locked report is not readable at all, so upgrading is the only way to see it.
create policy reports_owner_select
  on public.reports
  for select
  to authenticated
  using ((select auth.uid()) = owner_id and not locked);

create policy reports_owner_update
  on public.reports
  for update
  to authenticated
  using ((select auth.uid()) = owner_id and not locked)
  with check ((select auth.uid()) = owner_id and not locked);

create policy reports_owner_delete
  on public.reports
  for delete
  to authenticated
  using ((select auth.uid()) = owner_id);

-- What the dashboard may show for a locked report: the page and the time.
create function public.locked_reports()
returns table (id uuid, site_id uuid, page_path text, created_at timestamptz)
language sql
stable
security definer
set search_path = public
as $$
  select r.id, r.site_id, r.page_path, r.created_at
  from public.reports r
  where r.owner_id = (select auth.uid()) and r.locked
  order by r.created_at desc;
$$;

revoke all on function public.locked_reports() from public, anon;
grant execute on function public.locked_reports() to authenticated;
