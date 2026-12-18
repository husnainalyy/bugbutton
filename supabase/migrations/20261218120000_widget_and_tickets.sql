-- The real widget: its look, what a report carries, the pictures, the ticket fields and the limits.

-- Two more steps between "new" and "resolved". "Copied" stays for the free plan's simple flow.
alter type public.report_status add value if not exists 'in_progress';
alter type public.report_status add value if not exists 'closed';

create type public.report_kind as enum ('broken', 'looks_wrong', 'idea');
create type public.report_priority as enum ('low', 'normal', 'high', 'urgent');

-- How the button looks. The app checks the shape when it reads and writes it.
alter table public.sites
  add column widget jsonb not null default '{}' check (jsonb_typeof(widget) = 'object' and pg_column_size(widget) < 4000),
  -- Null means the owner's own login email. Set by the server only, after the address was confirmed.
  add column notify_email text check (char_length(notify_email) <= 254);

grant update (widget) on table public.sites to authenticated;

alter table public.reports
  add column kind public.report_kind not null default 'broken',
  add column priority public.report_priority not null default 'normal',
  add column ticket_no integer,
  add column reporter_name text check (char_length(reporter_name) <= 80),
  add column reporter_email text check (char_length(reporter_email) <= 254),
  add column account jsonb,
  add column context jsonb not null default '{}',
  add column attachment_paths text[] not null default '{}' check (cardinality(attachment_paths) <= 3),
  add column reporter_told_at timestamptz;

grant update (priority) on table public.reports to authenticated;

-- Every owner has their own count: 1, 2, 3. The lock stops two reports at once from sharing a number.
with numbered as (
  select id, row_number() over (partition by owner_id order by created_at, id) as n
  from public.reports
)
update public.reports r set ticket_no = numbered.n from numbered where numbered.id = r.id;

alter table public.reports alter column ticket_no set not null;
alter table public.reports alter column ticket_no set default 0;
create unique index reports_ticket_no_idx on public.reports (owner_id, ticket_no);

create function public.set_ticket_no()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(new.owner_id::text, 7));
  select coalesce(max(ticket_no), 0) + 1 into new.ticket_no
  from public.reports
  where owner_id = new.owner_id;
  return new;
end;
$$;

revoke all on function public.set_ticket_no() from public, anon, authenticated;

create trigger reports_ticket_no
  before insert on public.reports
  for each row
  execute function public.set_ticket_no();

-- Notes the owner writes on a ticket, and the steps it went through.
create table public.report_events (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports (id) on delete cascade,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('note', 'status', 'priority', 'told')),
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index report_events_report_idx on public.report_events (report_id, created_at);

alter table public.report_events enable row level security;
revoke all on table public.report_events from public, anon, authenticated;
grant all on table public.report_events to service_role;
grant select, delete on table public.report_events to authenticated;
grant insert (report_id, kind, body) on table public.report_events to authenticated;

-- Reports are read with the owner's own rights here, so a locked or foreign report never matches.
create policy report_events_owner_select on public.report_events
  for select to authenticated
  using ((select auth.uid()) = owner_id and exists (select 1 from public.reports r where r.id = report_id));

create policy report_events_owner_insert on public.report_events
  for insert to authenticated
  with check (
    (select auth.uid()) = owner_id
    and exists (select 1 from public.reports r where r.id = report_id and r.owner_id = (select auth.uid()))
  );

create policy report_events_owner_delete on public.report_events
  for delete to authenticated
  using ((select auth.uid()) = owner_id and kind = 'note');

-- How often one visitor, one site or one address may do something. Only the server touches it.
create table public.rate_limits (
  key text not null,
  window_start timestamptz not null,
  count integer not null default 0,
  primary key (key, window_start)
);

alter table public.rate_limits enable row level security;
revoke all on table public.rate_limits from public, anon, authenticated;
grant all on table public.rate_limits to service_role;

-- Counts one try and says whether it is still allowed.
create function public.hit_limit(limit_key text, max_count integer, window_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  slot timestamptz := to_timestamp(floor(extract(epoch from now()) / window_seconds) * window_seconds);
  used integer;
begin
  insert into public.rate_limits as r (key, window_start, count)
  values (limit_key, slot, 1)
  on conflict (key, window_start) do update set count = r.count + 1
  returning r.count into used;

  if random() < 0.02 then
    delete from public.rate_limits where window_start < now() - interval '2 days';
  end if;
  return used <= max_count;
end;
$$;

revoke all on function public.hit_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.hit_limit(text, integer, integer) to service_role;

-- Pictures. Private: the server writes them, and the report page makes links that last a minute.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('screenshots', 'screenshots', false, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
