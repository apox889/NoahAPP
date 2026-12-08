-- BabySync Supabase Database Schema
-- Paste this entire script into the Supabase SQL Editor and run it.

-- Enable pgcrypto for gen_random_uuid() if not already enabled
create extension if not exists "pgcrypto";

-- ==========================================
-- 1. LOGS TABLE (Sleep, Feeding, Diapers)
-- ==========================================
create table if not exists public.logs (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('sleep', 'feed', 'diaper')),
  action text not null check (
    action in (
      'sleep_start',
      'sleep_end',
      'breastfed',
      'expressed',
      'solid',
      'pee',
      'poop',
      'both'
    )
  ),
  logged_by text not null check (logged_by in ('Mom', 'Dad')),
  logged_at timestamptz not null default now(),
  amount_ml integer check (amount_ml is null or amount_ml > 0),
  duration_minutes integer check (duration_minutes is null or duration_minutes >= 0),
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists idx_logs_logged_at on public.logs (logged_at desc);
create index if not exists idx_logs_category_logged_at on public.logs (category, logged_at desc);

-- ==========================================
-- 2. TASKS TABLE (Co-Parenting Tasks)
-- ==========================================
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  status text not null default 'pending' check (status in ('pending', 'later', 'done')),
  added_by text not null check (added_by in ('Mom', 'Dad')),
  completed_by text check (completed_by in ('Mom', 'Dad')),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_tasks_created_at on public.tasks (created_at desc);

-- ==========================================
-- 3. REMINDERS TABLE (Daily Medicines & Upcoming Events)
-- ==========================================
create table if not exists public.reminders (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('medicine', 'event')),
  title text not null,
  event_type text check (event_type in ('daily_med', 'vaccine', 'pediatrician', 'milestone')),
  event_date date,
  notes text,
  last_given_date date,
  last_given_by text check (last_given_by in ('Mom', 'Dad')),
  last_given_at timestamptz,
  created_by text not null default 'Mom' check (created_by in ('Mom', 'Dad')),
  created_at timestamptz not null default now()
);

create index if not exists idx_reminders_kind_date on public.reminders (kind, event_date asc);

-- ==========================================
-- 4. SOS ALERTS TABLE (Pinned Urgent Banner)
-- ==========================================
create table if not exists public.sos_alerts (
  id uuid primary key default gen_random_uuid(),
  message text not null,
  posted_by text not null check (posted_by in ('Mom', 'Dad')),
  posted_at timestamptz not null default now(),
  acknowledged_by text check (acknowledged_by in ('Mom', 'Dad')),
  acknowledged_at timestamptz,
  is_active boolean not null default true,
  cleared_by text check (cleared_by in ('Mom', 'Dad')),
  cleared_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_sos_active on public.sos_alerts (is_active, posted_at desc);

-- ==========================================
-- 5. CHECKLIST PROGRESS TABLE (10-Day Sleep Plan)
-- ==========================================
create table if not exists public.checklist_progress (
  id text primary key,
  completed boolean not null default false,
  updated_by text check (updated_by in ('Mom', 'Dad')),
  updated_at timestamptz not null default now()
);

-- ==========================================
-- 6. TABLE PRIVILEGES & ROW LEVEL SECURITY (RLS)
-- ==========================================
-- Note: BabySync uses a client-side 4-digit Family PIN gate with the Supabase
-- publishable/anon key for seamless 2-parent real-time sync.
-- Postgres table-level GRANTs are required in addition to RLS policies.

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.logs to anon, authenticated;
grant select, insert, update, delete on table public.tasks to anon, authenticated;
grant select, insert, update, delete on table public.reminders to anon, authenticated;
grant select, insert, update, delete on table public.sos_alerts to anon, authenticated;
grant select, insert, update, delete on table public.checklist_progress to anon, authenticated;

alter table public.logs enable row level security;
alter table public.tasks enable row level security;
alter table public.reminders enable row level security;
alter table public.sos_alerts enable row level security;
alter table public.checklist_progress enable row level security;

drop policy if exists "Family full access on logs" on public.logs;
create policy "Family full access on logs"
  on public.logs for all
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "Family full access on tasks" on public.tasks;
create policy "Family full access on tasks"
  on public.tasks for all
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "Family full access on reminders" on public.reminders;
create policy "Family full access on reminders"
  on public.reminders for all
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "Family full access on sos_alerts" on public.sos_alerts;
create policy "Family full access on sos_alerts"
  on public.sos_alerts for all
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "Family full access on checklist_progress" on public.checklist_progress;
create policy "Family full access on checklist_progress"
  on public.checklist_progress for all
  to anon, authenticated
  using (true)
  with check (true);

-- ==========================================
-- 7. SUPABASE REALTIME REPLICATION
-- ==========================================
alter table public.logs replica identity full;
alter table public.tasks replica identity full;
alter table public.reminders replica identity full;
alter table public.sos_alerts replica identity full;
alter table public.checklist_progress replica identity full;

do $$
declare
  tbl text;
begin
  foreach tbl in array array['logs', 'tasks', 'reminders', 'sos_alerts', 'checklist_progress']
  loop
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = tbl
    ) then
      execute format('alter publication supabase_realtime add table public.%I', tbl);
    end if;
  end loop;
end $$;

-- ==========================================
-- 8. OPTIONAL INITIAL SEED (Daily Medicine)
-- ==========================================
insert into public.reminders (kind, title, event_type, notes, created_by)
select 'medicine', 'Vitamin D3 Drops (400 IU)', 'daily_med', '1 drop daily with morning feed', 'Mom'
where not exists (
  select 1 from public.reminders where kind = 'medicine' and title = 'Vitamin D3 Drops (400 IU)'
);
