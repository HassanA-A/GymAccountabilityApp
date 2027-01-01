import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { fonts, radius, space, useTheme, type ThemeColors } from '@/lib/theme';
import { useAuth } from '@/lib/auth';
import { useActiveGroup } from '@/lib/active-group';
import { getMyProfile, getMyStats, type MyStats, type Profile } from '@/lib/db';
import { Milo } from '@/components/Milo';
import { PrimaryButton } from '@/components/ui';
import { shareCardImage } from '@/lib/shareCard';
import { showMessage } from '@/lib/dialog';

export default function ShareScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { user } = useAuth();
  const { activeGroup } = useActiveGroup();

  const cardRef = useRef<View>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [stats, setStats] = useState<MyStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [sharing, setSharing] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!user) return;
      try {
        const [p, s] = await Promise.all([
          getMyProfile(user.id),
          activeGroup ? getMyStats(user.id, activeGroup) : Promise.resolve(null),
        ]);
        if (!alive) return;
        setProfile(p);
        setStats(s);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [user, activeGroup]);

  function close() {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  async function onShare() {
    setSharing(true);
    const result = await shareCardImage(cardRef);
    setSharing(false);
    if (result === 'unavailable') {
      showMessage('Sharing unavailable', 'Sharing your streak card works from the Huddle app on your phone.');
    } else if (result === 'error') {
      showMessage('Could not create your card', 'Please try again in a moment.');
    }
  }

  const streak = stats?.streak ?? 0;
  const sessions = stats?.sessions ?? 0;
  const hours = stats?.hours ?? 0;
  const days = stats?.byDay ?? [];
  const mood = streak > 0 ? 'pumped' : 'happy';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topBar}>
        <Text style={styles.brand}>Share</Text>
        <Pressable onPress={close} hitSlop={12} style={styles.done}>
          <Text style={styles.doneText}>Done</Text>
        </Pressable>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.coral} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll}>
          {/* The captured card */}
          <View ref={cardRef} collapsable={false} style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardBrand}>HUDDLE</Text>
              {profile?.username ? <Text style={styles.cardHandle}>@{profile.username}</Text> : null}
            </View>

            <View style={styles.pandaWrap}>
              <Milo mood={mood} size={116} />
            </View>

            <Text style={styles.streakNum}>{streak}</Text>
            <Text style={styles.streakLabel}>WEEK STREAK</Text>

            {days.length > 0 ? (
              <View style={styles.dots}>
                {days.map((d, i) => (
                  <View key={`${d.label}-${i}`} style={styles.dotCol}>
                    <View style={[styles.dot, d.sessions > 0 ? styles.dotOn : styles.dotOff]} />
                    <Text style={styles.dotLabel}>{d.label.charAt(0)}</Text>
                  </View>
                ))}
              </View>
            ) : null}

            <View style={styles.tiles}>
              <View style={styles.tile}>
                <Text style={styles.tileNum}>{sessions}</Text>
                <Text style={styles.tileLabel}>Workouts</Text>
              </View>
              <View style={styles.tileDivider} />
              <View style={styles.tile}>
                <Text style={styles.tileNum}>{hours}</Text>
                <Text style={styles.tileLabel}>Hours</Text>
              </View>
            </View>

            <Text style={styles.cardFoot}>gymhud.app</Text>
          </View>

          <Text style={styles.hint}>Shares a photo you can post to your Instagram Story.</Text>
          <PrimaryButton label={sharing ? 'Preparing…' : 'Share my streak'} onPress={onShare} disabled={sharing} />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function makeStyles(colors: ThemeColors) {
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.bg },
    topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: space(5),
      paddingVertical: space(3),
    },
    brand: { fontFamily: fonts.display, fontWeight: '800', fontSize: 20, color: colors.ink },
    done: { paddingHorizontal: space(2), paddingVertical: space(1) },
    doneText: { fontFamily: fonts.ui, fontWeight: '700', fontSize: 16, color: colors.coral },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    scroll: { padding: space(5), alignItems: 'center', gap: space(5) },

    card: {
      width: '100%',
      maxWidth: 360,
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.line,
      paddingVertical: space(7),
      paddingHorizontal: space(6),
      alignItems: 'center',
    },
    cardHeader: {
      width: '100%',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    cardBrand: { fontFamily: fonts.display, fontWeight: '800', fontSize: 18, letterSpacing: 2, color: colors.coral },
    cardHandle: { fontFamily: fonts.ui, fontWeight: '600', fontSize: 14, color: colors.inkSoft },

    pandaWrap: { marginTop: space(3), marginBottom: space(2) },
    streakNum: { fontFamily: fonts.display, fontWeight: '800', fontSize: 72, lineHeight: 78, color: colors.ink },
    streakLabel: { fontFamily: fonts.ui, fontWeight: '800', fontSize: 13, letterSpacing: 3, color: colors.inkSoft, marginTop: space(1) },

    dots: { flexDirection: 'row', gap: space(2), marginTop: space(5) },
    dotCol: { alignItems: 'center', gap: space(1) },
    dot: { width: 20, height: 20, borderRadius: 10 },
    dotOn: { backgroundColor: colors.coral },
    dotOff: { backgroundColor: colors.line },
    dotLabel: { fontFamily: fonts.ui, fontWeight: '700', fontSize: 11, color: colors.inkFaint },

    tiles: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: space(6),
      gap: space(6),
    },
    tile: { alignItems: 'center', minWidth: 80 },
    tileDivider: { width: 1, height: 36, backgroundColor: colors.line },
    tileNum: { fontFamily: fonts.display, fontWeight: '800', fontSize: 30, color: colors.ink },
    tileLabel: { fontFamily: fonts.ui, fontWeight: '600', fontSize: 13, color: colors.inkSoft, marginTop: space(1) },

    cardFoot: { fontFamily: fonts.ui, fontWeight: '700', fontSize: 12, letterSpacing: 1, color: colors.inkFaint, marginTop: space(6) },

    hint: { fontFamily: fonts.ui, fontSize: 13, color: colors.inkSoft, textAlign: 'center' },
  });
}
