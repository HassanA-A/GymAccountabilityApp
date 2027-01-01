-- ============================================================
-- RESET FOR A FRESH BETA  —  ⚠️ DESTRUCTIVE, IRREVERSIBLE
-- ============================================================
-- Run this in the Supabase SQL editor ONLY when you want a clean
-- slate for a new round of testing. It deletes EVERY crew and all
-- activity, for all users. It does NOT delete accounts/logins, so
-- your friends can sign back in and start fresh (no re-signup).
--
-- This is NOT a migration — do not put it in migrations/.
-- Double-check you're on the right project before running.
-- ============================================================

begin;

-- Moderation + social data (no cascade from groups, clear explicitly)
delete from public.content_reports;
delete from public.blocked_users;
delete from public.daily_steps;

-- Deleting groups cascades to: group_members, check_ins,
-- check_in_reactions, and nudges (all FK group/check_in ON DELETE CASCADE).
delete from public.groups;

commit;

-- Optional: also clear saved push-notification tokens (harmless to keep).
-- delete from public.push_tokens;

-- Optional — FULL wipe incl. accounts (friends would have to re-sign-up).
-- Only if you truly want zero users. Run in the Supabase dashboard, not here,
-- via Authentication → Users → select all → delete, OR:
-- delete from auth.users;   -- cascades profiles + everything above
