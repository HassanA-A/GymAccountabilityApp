import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import { decode } from 'base64-arraybuffer';
import { supabase } from './supabase';
import { todayLocal, weekDates, weekDayLabels } from './date';

export type Activity = 'gym' | 'run' | 'lift' | 'other';

export type Profile = {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  timezone: string;
};

export type Group = {
  id: string;
  name: string;
  invite_code: string;
  created_by: string;
  target_days_per_week: number;
  week_start_dow: number;
  steps_enabled: boolean;
};

/** One crew member's step summary: today, the trailing 7-day total, and how
 *  many of those days they logged (so averages don't punish empty days). */
export type MemberSteps = {
  profile: Profile;
  today: number;
  weekTotal: number;
  daysLogged: number;
  isMe: boolean;
};

export type CheckIn = {
  id: string;
  user_id: string;
  group_id: string;
  local_date: string;
  activity: Activity;
  note: string | null;
  photo_url: string | null;
  lat: number | null;
  lng: number | null;
  location_granted: boolean | null;
  duration_min: number | null;
};

export type CrewMember = {
  profile: Profile;
  days: boolean[]; // 7 flags for the current week
  daysHit: number;
  streak: number;
  isMe: boolean;
};

export type CrewView = {
  group: Group;
  members: CrewMember[];
  targetHit: number; // total check-ins this week across the crew
  targetTotal: number; // members * target
};

/** Make sure the signed-in user has a profile row. Safe to call repeatedly. */
export async function ensureProfile(
  userId: string,
  displayName: string,
  username: string,
  avatarUrl?: string | null
): Promise<void> {
  const { data } = await supabase.from('profiles').select('id').eq('id', userId).maybeSingle();
  if (data) return;
  const tz =
    Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const { error } = await supabase.from('profiles').insert({
    id: userId,
    display_name: displayName.trim() || 'Friend',
    username: username.trim().toLowerCase(),
    avatar_url: avatarUrl || null,
    timezone: tz,
  });
  if (error) throw new Error(error.message);
}

/** Update the signed-in user's display name and/or username. */
export async function updateProfile(
  userId: string,
  fields: { display_name?: string; username?: string }
): Promise<void> {
  const patch: Record<string, string> = {};
  if (fields.display_name !== undefined) patch.display_name = fields.display_name.trim();
  if (fields.username !== undefined) patch.username = fields.username.trim().toLowerCase();
  const { error } = await supabase.from('profiles').update(patch).eq('id', userId);
  if (error) {
    if (error.code === '23505' || /duplicate|unique/i.test(error.message)) {
      throw new Error('That username is already taken.');
    }
    if (error.code === '23514' || /check/i.test(error.message)) {
      throw new Error('Username must be 2–24 characters.');
    }
    throw new Error(error.message);
  }
}

/** Permanently delete the signed-in user's account and all their data. */
export async function deleteAccount(): Promise<void> {
  const { error } = await supabase.rpc('delete_own_account');
  if (error) throw new Error(error.message);
}

export async function getMyProfile(userId: string): Promise<Profile | null> {
  const { data } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();
  return (data as Profile) ?? null;
}

/** Groups the signed-in user belongs to. */
export async function getMyGroups(): Promise<Group[]> {
  // RLS lets you read every member of crews you're in, so without this filter
  // the query returns one row per member (i.e. the same crew repeated). Scope
  // it to your own membership rows — one row per crew.
  const { data: { session } } = await supabase.auth.getSession();
  const uid = session?.user?.id;
  if (!uid) return [];
  const { data, error } = await supabase
    .from('group_members')
    .select('groups(*)')
    .eq('user_id', uid)
    .order('joined_at', { ascending: true });
  if (error) throw new Error(error.message);
  return ((data ?? []).map((row: any) => row.groups).filter(Boolean)) as Group[];
}

export async function createGroup(name: string, target: number): Promise<Group> {
  const { data, error } = await supabase.rpc('create_group', {
    p_name: name.trim(),
    p_target: target,
  });
  if (error) throw new Error(error.message);
  return data as Group;
}

/** Leave a crew (hands off ownership if you created it). */
export async function leaveGroup(groupId: string): Promise<void> {
  const { error } = await supabase.rpc('leave_group', { p_group_id: groupId });
  if (error) throw new Error(error.message);
}

/** Delete a crew entirely — creator only. */
export async function deleteGroup(groupId: string): Promise<void> {
  const { error } = await supabase.rpc('delete_group', { p_group_id: groupId });
  if (error) throw new Error(error.message);
}

/** Creator-only: rename a crew. Returns the updated group. */
export async function renameGroup(groupId: string, name: string): Promise<Group> {
  const { data, error } = await supabase.rpc('rename_group', {
    p_group_id: groupId,
    p_name: name,
  });
  if (error) throw new Error(error.message);
  return data as Group;
}

export async function joinGroupByCode(code: string): Promise<Group> {
  const { data, error } = await supabase.rpc('join_group_by_code', {
    p_code: code.trim().toUpperCase(),
  });
  if (error) throw new Error(error.message);
  return data as Group;
}

/** Creator-only: turn the crew's step-tracking feature on or off. */
export async function setStepsEnabled(groupId: string, enabled: boolean): Promise<Group> {
  const { data, error } = await supabase
    .from('groups')
    .update({ steps_enabled: enabled })
    .eq('id', groupId)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as Group;
}

/** Every member's step summary for a step-enabled crew, for the walked board. */
export async function getCrewSteps(group: Group, myUserId: string): Promise<MemberSteps[]> {
  const { data, error } = await supabase.rpc('crew_steps', {
    p_group_id: group.id,
    p_today: todayLocal(),
  });
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as { user_id: string; today: number; week_total: number; days_logged: number }[];
  if (rows.length === 0) return [];

  const { data: profs } = await supabase
    .from('profiles')
    .select('*')
    .in('id', rows.map((r) => r.user_id));
  const byId = new Map((profs ?? []).map((p: any) => [p.id, p as Profile]));

  return rows
    .map((r) => {
      const profile = byId.get(r.user_id);
      if (!profile) return null;
      return {
        profile,
        today: r.today,
        weekTotal: r.week_total,
        daysLogged: r.days_logged,
        isMe: r.user_id === myUserId,
      } satisfies MemberSteps;
    })
    .filter((m): m is MemberSteps => m !== null)
    .sort((a, b) => b.today - a.today || b.weekTotal - a.weekTotal);
}

export async function getTodayCheckIn(groupId: string, userId: string): Promise<CheckIn | null> {
  const { data } = await supabase
    .from('check_ins')
    .select('*')
    .eq('group_id', groupId)
    .eq('user_id', userId)
    .eq('local_date', todayLocal())
    .maybeSingle();
  return (data as CheckIn) ?? null;
}

/** How many of the crew have checked in today, and how many members total. */
export async function getTodayStatus(
  groupId: string
): Promise<{ inCount: number; total: number }> {
  const [{ count: total }, { data: today }] = await Promise.all([
    supabase
      .from('group_members')
      .select('*', { count: 'exact', head: true })
      .eq('group_id', groupId),
    supabase
      .from('check_ins')
      .select('user_id')
      .eq('group_id', groupId)
      .eq('local_date', todayLocal()),
  ]);
  const inCount = new Set((today ?? []).map((r: any) => r.user_id)).size;
  return { inCount, total: total ?? 0 };
}

export type WeekStatus = {
  streak: number;
  daysThisWeek: number;
  target: number;
  daysLeftInWeek: number; // remaining days in the week, including today
};

/** The signed-in user's progress this week in one group — powers Milo's mood. */
export async function getMyWeekStatus(group: Group, userId: string): Promise<WeekStatus> {
  const week = weekDates(group.week_start_dow);
  const [{ data: rows }, streak] = await Promise.all([
    supabase
      .from('check_ins')
      .select('local_date')
      .eq('group_id', group.id)
      .eq('user_id', userId)
      .gte('local_date', week[0]),
    getStreak(userId, group.id),
  ]);
  const daysThisWeek = new Set((rows ?? []).map((r: any) => r.local_date)).size;
  const idx = week.indexOf(todayLocal());
  const daysLeftInWeek = idx >= 0 ? 7 - idx : 7;
  return { streak, daysThisWeek, target: group.target_days_per_week, daysLeftInWeek };
}

/**
 * Upload an image to a bucket and return its public URL. Handles both web
 * (fetch -> Blob) and native (expo-file-system -> base64 -> ArrayBuffer),
 * since expo-file-system's readAsStringAsync doesn't work on web.
 * keyPrefix should start with the user's id folder so storage RLS passes.
 */
async function uploadImage(bucket: string, keyPrefix: string, uri: string): Promise<string> {
  let body: Blob | ArrayBuffer;
  let contentType: string;

  if (Platform.OS === 'web') {
    const blob = await (await fetch(uri)).blob();
    body = blob;
    contentType = blob.type || 'image/jpeg';
  } else {
    const ext = (uri.split('.').pop() || 'jpg').toLowerCase().split('?')[0];
    contentType = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
    const base64 = await FileSystem.readAsStringAsync(uri, { encoding: 'base64' });
    body = decode(base64);
  }

  const ext = contentType.includes('png') ? 'png' : contentType.includes('webp') ? 'webp' : 'jpg';
  const path = `${keyPrefix}-${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from(bucket).upload(path, body, {
    contentType,
    upsert: true,
  });
  if (error) throw new Error(error.message);
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

/** Upload/replace the signed-in user's avatar and save it on their profile. */
export async function updateAvatar(userId: string, uri: string): Promise<string> {
  // Reuses the existing public "check-ins" bucket (folder = user id), so no
  // extra Supabase setup is needed — its RLS policies already cover this path.
  const url = await uploadImage('check-ins', `${userId}/avatar`, uri);
  const { error } = await supabase.from('profiles').update({ avatar_url: url }).eq('id', userId);
  if (error) throw new Error(error.message);
  return url;
}

export async function createCheckIn(opts: {
  groupId: string;
  userId: string;
  activity: Activity;
  note?: string;
  photoUri?: string | null;
  lat?: number | null;
  lng?: number | null;
  locationGranted?: boolean | null;
  durationMin?: number | null;
}): Promise<CheckIn> {
  let photo_url: string | null = null;
  if (opts.photoUri) {
    photo_url = await uploadImage('check-ins', `${opts.userId}/${opts.groupId}/checkin`, opts.photoUri);
  }
  const { data, error } = await supabase
    .from('check_ins')
    .insert({
      group_id: opts.groupId,
      user_id: opts.userId,
      local_date: todayLocal(),
      activity: opts.activity,
      note: opts.note?.trim() || null,
      photo_url,
      lat: opts.lat ?? null,
      lng: opts.lng ?? null,
      location_granted: opts.locationGranted ?? null,
      duration_min: opts.durationMin ?? null,
    })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as CheckIn;
}

/** Which of the user's crews they've already checked into today. */
export async function getTodayCheckedGroups(userId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('check_ins')
    .select('group_id')
    .eq('user_id', userId)
    .eq('local_date', todayLocal());
  if (error) return [];
  return ((data ?? []) as { group_id: string }[]).map((r) => r.group_id);
}

/** Post the same check-in to several crews at once (photo uploaded once). */
export async function createCheckInsMulti(
  groupIds: string[],
  opts: {
    userId: string;
    activity: Activity;
    note?: string;
    photoUri?: string | null;
    lat?: number | null;
    lng?: number | null;
    locationGranted?: boolean | null;
    durationMin?: number | null;
  }
): Promise<CheckIn[]> {
  if (groupIds.length === 0) return [];
  let photo_url: string | null = null;
  if (opts.photoUri) {
    photo_url = await uploadImage('check-ins', `${opts.userId}/checkin`, opts.photoUri);
  }
  const local_date = todayLocal();
  const rows = groupIds.map((group_id) => ({
    group_id,
    user_id: opts.userId,
    local_date,
    activity: opts.activity,
    note: opts.note?.trim() || null,
    photo_url,
    lat: opts.lat ?? null,
    lng: opts.lng ?? null,
    location_granted: opts.locationGranted ?? null,
    duration_min: opts.durationMin ?? null,
  }));
  const { data, error } = await supabase.from('check_ins').insert(rows).select('*');
  if (error) throw new Error(error.message);
  return (data ?? []) as CheckIn[];
}

export async function undoTodayCheckIn(checkInId: string): Promise<void> {
  const { error } = await supabase.from('check_ins').delete().eq('id', checkInId);
  if (error) throw new Error(error.message);
}

export async function savePushToken(userId: string, token: string): Promise<void> {
  void userId; // The RPC binds ownership to auth.uid(); never trust a client-supplied id.
  const { error } = await supabase.rpc('register_push_token', {
    p_token: token,
    p_platform: Platform.OS,
  });
  if (error) throw new Error(error.message);
}

export type NudgeResult = {
  delivered: boolean;
  reason?: 'not_registered' | 'rate_limited' | 'delivery_failed' | 'self' | 'not_in_group' | 'not_authenticated';
};

// Nudges are delivered in-app: send_nudge records the nudge (with a membership
// check + rate limit), and the recipient sees it on their Today screen next
// time they open the app. Real push notifications can layer on later without
// changing this call.
export async function sendNudge(groupId: string, recipientId: string): Promise<NudgeResult> {
  const { data, error } = await supabase.rpc('send_nudge', {
    p_group_id: groupId,
    p_recipient_id: recipientId,
  });
  if (error) throw new Error(error.message);
  return data as NudgeResult;
}

export type IncomingNudge = {
  id: string;
  group_id: string;
  group_name: string;
  sender_name: string;
  created_at: string;
};

/** Unseen nudges sent to the signed-in user, newest first. */
export async function getIncomingNudges(): Promise<IncomingNudge[]> {
  const { data, error } = await supabase.rpc('incoming_nudges');
  if (error) return [];
  return (data ?? []) as IncomingNudge[];
}

/** Clear the signed-in user's unseen nudges once they've been shown. */
export async function markNudgesSeen(): Promise<void> {
  await supabase.rpc('mark_nudges_seen');
}

async function getStreak(userId: string, groupId: string): Promise<number> {
  const { data, error } = await supabase.rpc('weekly_streak', {
    p_user_id: userId,
    p_group_id: groupId,
  });
  if (error) return 0;
  return (data as number) ?? 0;
}

/** Everything the Crew screen needs: roster, this-week dots, and streaks. */
export async function getCrew(group: Group, myUserId: string): Promise<CrewView> {
  // Three fixed round-trips regardless of crew size (streaks are batched into
  // one RPC instead of one query per member).
  const [{ data: memberRows }, { data: checkRows }, { data: streakRows }, blocked] = await Promise.all([
    supabase.from('group_members').select('profiles(*)').eq('group_id', group.id),
    supabase
      .from('check_ins')
      .select('user_id, local_date')
      .eq('group_id', group.id)
      .gte('local_date', weekDates(group.week_start_dow)[0]),
    supabase.rpc('group_streaks', { p_group_id: group.id }),
    getBlockedIds(),
  ]);

  const week = weekDates(group.week_start_dow);
  const profiles = (((memberRows ?? []).map((r: any) => r.profiles).filter(Boolean)) as Profile[])
    .filter((p) => !blocked.has(p.id));
  const checks = (checkRows ?? []) as { user_id: string; local_date: string }[];
  const streaks = new Map<string, number>(
    ((streakRows ?? []) as { user_id: string; streak: number }[]).map((r) => [r.user_id, r.streak])
  );

  const members: CrewMember[] = profiles.map((profile) => {
    const mine = checks.filter((c) => c.user_id === profile.id);
    const days = week.map((d) => mine.some((c) => c.local_date === d));
    return {
      profile,
      days,
      daysHit: days.filter(Boolean).length,
      streak: streaks.get(profile.id) ?? 0,
      isMe: profile.id === myUserId,
    };
  });

  // Me first, then most active.
  members.sort((a, b) => (a.isMe ? -1 : b.isMe ? 1 : b.daysHit - a.daysHit));

  const targetHit = members.reduce((sum, m) => sum + m.daysHit, 0);
  return {
    group,
    members,
    targetHit,
    targetTotal: members.length * group.target_days_per_week,
  };
}

export type MyStats = {
  sessions: number;
  hours: number; // total in the window, one decimal
  streak: number;
  weekly: { label: string; hours: number }[]; // last 4 weeks, oldest → newest
  byType: { activity: Activity; sessions: number }[];
  byDay: { label: string; sessions: number }[]; // ordered by the crew's week
};

const ACTIVITIES: Activity[] = ['gym', 'run', 'lift', 'other'];

/** Aggregate the signed-in user's recent check-ins in a crew for the You tab. */
export async function getMyStats(userId: string, group: Group): Promise<MyStats> {
  // Four crew-weeks back, oldest first.
  const weeks = [] as { label: string; dates: Set<string>; hours: number }[];
  for (let w = 3; w >= 0; w--) {
    const ref = new Date();
    ref.setDate(ref.getDate() - w * 7);
    weeks.push({ label: `Week ${4 - w}`, dates: new Set(weekDates(group.week_start_dow, ref)), hours: 0 });
  }
  const windowStart = [...weeks[0].dates].sort()[0];

  const { data, error } = await supabase
    .from('check_ins')
    .select('local_date, activity, duration_min')
    .eq('user_id', userId)
    .eq('group_id', group.id)
    .gte('local_date', windowStart);
  if (error) throw new Error(error.message);

  const rows = (data ?? []) as { local_date: string; activity: Activity; duration_min: number | null }[];
  const typeCount: Record<Activity, number> = { gym: 0, run: 0, lift: 0, other: 0 };
  const dayLabels = weekDayLabels(group.week_start_dow);
  const dayCount = new Array(7).fill(0) as number[];
  let totalMin = 0;

  for (const r of rows) {
    totalMin += r.duration_min ?? 0;
    if (r.activity in typeCount) typeCount[r.activity] += 1;
    const wk = weeks.find((x) => x.dates.has(r.local_date));
    if (wk) wk.hours += (r.duration_min ?? 0) / 60;
    const dayIdx = weekDates(group.week_start_dow, new Date(`${r.local_date}T12:00:00`)).indexOf(r.local_date);
    if (dayIdx >= 0) dayCount[dayIdx] += 1;
  }

  const streak = await getStreak(userId, group.id);

  return {
    sessions: rows.length,
    hours: Math.round((totalMin / 60) * 10) / 10,
    streak,
    weekly: weeks.map((w) => ({ label: w.label, hours: Math.round(w.hours * 10) / 10 })),
    byType: ACTIVITIES.map((a) => ({ activity: a, sessions: typeCount[a] })).filter((t) => t.sessions > 0),
    byDay: dayLabels.map((label, i) => ({ label, sessions: dayCount[i] })),
  };
}

export const REACTION_EMOJIS = ['🔥', '💪', '👏', '🎉'] as const;
export type ReactionEmoji = (typeof REACTION_EMOJIS)[number];

export type ReactionSummary = {
  counts: Record<string, number>; // emoji -> how many people reacted with it
  mine: string[]; // emojis the current user has added
};

export type FeedItem = {
  id: string;
  user_id: string;
  local_date: string;
  activity: Activity;
  note: string | null;
  photo_url: string | null;
  created_at: string;
  author: { id: string; display_name: string; avatar_url: string | null };
  reactions: ReactionSummary;
};

/** The crew's recent check-ins, newest first — the daily feed, with reactions. */
export async function getFeed(groupId: string, myUserId: string, limit = 80): Promise<FeedItem[]> {
  const [{ data, error }, blocked] = await Promise.all([
    supabase
      .from('check_ins')
      .select(
        'id, user_id, local_date, activity, note, photo_url, created_at, profiles(id, display_name, avatar_url)'
      )
      .eq('group_id', groupId)
      .order('local_date', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(limit),
    getBlockedIds(),
  ]);
  if (error) throw new Error(error.message);

  const base = (data ?? [])
    .map((r: any) => ({
      id: r.id as string,
      user_id: r.user_id as string,
      local_date: r.local_date as string,
      activity: r.activity as Activity,
      note: r.note as string | null,
      photo_url: r.photo_url as string | null,
      created_at: r.created_at as string,
      author: r.profiles as FeedItem['author'],
    }))
    .filter((f) => f.author && !blocked.has(f.user_id));

  const summaries = new Map<string, ReactionSummary>();
  const ids = base.map((f) => f.id);
  if (ids.length) {
    const { data: rx } = await supabase
      .from('check_in_reactions')
      .select('check_in_id, emoji, user_id')
      .in('check_in_id', ids);
    for (const r of (rx ?? []) as { check_in_id: string; emoji: string; user_id: string }[]) {
      let s = summaries.get(r.check_in_id);
      if (!s) {
        s = { counts: {}, mine: [] };
        summaries.set(r.check_in_id, s);
      }
      s.counts[r.emoji] = (s.counts[r.emoji] ?? 0) + 1;
      if (r.user_id === myUserId) s.mine.push(r.emoji);
    }
  }

  return base.map((f) => ({ ...f, reactions: summaries.get(f.id) ?? { counts: {}, mine: [] } }));
}

/** Add or remove one of your reactions on a check-in. */
export async function toggleReaction(
  checkInId: string,
  userId: string,
  emoji: string,
  currentlyMine: boolean
): Promise<void> {
  if (currentlyMine) {
    const { error } = await supabase
      .from('check_in_reactions')
      .delete()
      .eq('check_in_id', checkInId)
      .eq('user_id', userId)
      .eq('emoji', emoji);
    if (error) throw new Error(error.message);
  } else {
    const { error } = await supabase
      .from('check_in_reactions')
      .insert({ check_in_id: checkInId, user_id: userId, emoji });
    if (error) throw new Error(error.message);
  }
}

/** IDs of users the signed-in user has blocked. Returns an empty set on any
 *  error so the feed still renders. */
export async function getBlockedIds(): Promise<Set<string>> {
  const { data, error } = await supabase.from('blocked_users').select('blocked_id');
  if (error) return new Set();
  return new Set((data ?? []).map((r: any) => r.blocked_id as string));
}

/** Block a user — their check-ins and presence are hidden from you everywhere.
 *  blocker_id defaults to auth.uid() in the database. */
export async function blockUser(blockedId: string): Promise<void> {
  const { error } = await supabase.from('blocked_users').insert({ blocked_id: blockedId });
  if (error && !/duplicate|unique/i.test(error.message)) throw new Error(error.message);
}

/** Reverse a block. */
export async function unblockUser(blockedId: string): Promise<void> {
  const { error } = await supabase.from('blocked_users').delete().eq('blocked_id', blockedId);
  if (error) throw new Error(error.message);
}

/** Report a check-in for objectionable content. Reviewed manually in the
 *  Supabase dashboard (content_reports table). */
export async function reportCheckIn(
  checkInId: string,
  reportedUserId: string,
  reason: string
): Promise<void> {
  const { error } = await supabase
    .from('content_reports')
    .insert({ check_in_id: checkInId, reported_user_id: reportedUserId, reason });
  if (error) throw new Error(error.message);
}
