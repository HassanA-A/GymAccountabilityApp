-- Blocking + content reports.
-- Required for App Store review of apps with user-generated content
-- (Guideline 1.2): users must be able to block abusive members and report
-- objectionable content.

-- Users you have blocked. Their check-ins and presence are filtered out of
-- your feed, members list and leaderboards (client-side in lib/db.ts).
create table if not exists public.blocked_users (
  blocker_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  blocked_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  constraint no_self_block check (blocker_id <> blocked_id)
);

alter table public.blocked_users enable row level security;

create policy "blocked_users: read own"
  on public.blocked_users for select
  using (auth.uid() = blocker_id);

create policy "blocked_users: insert own"
  on public.blocked_users for insert
  with check (auth.uid() = blocker_id);

create policy "blocked_users: delete own"
  on public.blocked_users for delete
  using (auth.uid() = blocker_id);

-- Reports of objectionable check-ins. Reviewed manually in the Supabase
-- dashboard; reporters can only see their own reports.
create table if not exists public.content_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  check_in_id uuid references public.check_ins(id) on delete cascade,
  reported_user_id uuid references auth.users(id) on delete set null,
  reason text,
  created_at timestamptz not null default now()
);

alter table public.content_reports enable row level security;

create policy "content_reports: insert own"
  on public.content_reports for insert
  with check (auth.uid() = reporter_id);

create policy "content_reports: read own"
  on public.content_reports for select
  using (auth.uid() = reporter_id);

create index if not exists content_reports_created_idx
  on public.content_reports (created_at desc);
