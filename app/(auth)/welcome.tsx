import { useMemo, useRef, useState } from 'react';
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Milo, type Mood } from '@/components/Milo';
import { PrimaryButton } from '@/components/ui';
import { select, tap } from '@/lib/haptics';
import { markWelcomeSeen, setOnboardingGoal } from '@/lib/onboarding-prefs';
import { fonts, radius, space, useTheme, type ThemeColors } from '@/lib/theme';

type Slide = { mood: Mood; title: string; body: string };

const SLIDES: Slide[] = [
  {
    mood: 'happy',
    title: 'Show up. Together.',
    body: 'Huddle keeps you and your friends consistent at the gym — as a team, not alone.',
  },
  {
    mood: 'pumped',
    title: 'Make it a team sport',
    body: 'Form a crew, check in when you move, and see who else showed up today.',
  },
  {
    mood: 'happy',
    title: 'Never skip alone',
    body: 'Streaks, a weekly leaderboard, and a quick nudge for whoever’s falling behind.',
  },
];

const GOAL_OPTIONS = [3, 4, 5, 6];

export default function Welcome() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const scroller = useRef<ScrollView>(null);
  const [index, setIndex] = useState(0);
  const [goal, setGoal] = useState(4);

  // One extra "page" after the value props: the goal question.
  const pageCount = SLIDES.length + 1;
  const isLast = index === pageCount - 1;

  function onScroll(e: NativeSyntheticEvent<NativeScrollEvent>) {
    const i = Math.round(e.nativeEvent.contentOffset.x / width);
    if (i !== index) {
      setIndex(i);
      select();
    }
  }

  function next() {
    if (isLast) {
      finish();
      return;
    }
    tap();
    scroller.current?.scrollTo({ x: (index + 1) * width, animated: true });
  }

  async function finish() {
    tap();
    await setOnboardingGoal(goal);
    await markWelcomeSeen();
    router.replace('/(auth)/sign-in');
  }

  async function skipToSignIn() {
    await markWelcomeSeen();
    router.replace('/(auth)/sign-in');
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topBar}>
        <Pressable onPress={skipToSignIn} hitSlop={12} style={styles.signInLink}>
          <Text style={styles.signInText}>Sign in</Text>
        </Pressable>
      </View>

      <ScrollView
        ref={scroller}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onScroll}
        scrollEventThrottle={16}
        style={styles.flex}
      >
        {SLIDES.map((s, i) => (
          <View key={i} style={[styles.page, { width }]}>
            <Milo mood={s.mood} size={168} />
            <Text style={styles.title}>{s.title}</Text>
            <Text style={styles.body}>{s.body}</Text>
          </View>
        ))}

        {/* Goal question — the "asks you something" beat before sign-in. */}
        <View style={[styles.page, { width }]}>
          <Milo mood="pumped" size={132} />
          <Text style={styles.title}>What’s your goal?</Text>
          <Text style={styles.body}>How many days a week do you want to train? You can change this anytime.</Text>
          <View style={styles.goals}>
            {GOAL_OPTIONS.map((n) => {
              const on = goal === n;
              return (
                <Pressable
                  key={n}
                  onPress={() => { select(); setGoal(n); }}
                  style={[styles.goal, on && styles.goalOn]}
                >
                  <Text style={[styles.goalNum, on && styles.goalNumOn]}>{n}×</Text>
                  <Text style={[styles.goalSub, on && styles.goalSubOn]}>/ week</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <View style={styles.dots}>
          {Array.from({ length: pageCount }).map((_, i) => (
            <View key={i} style={[styles.dot, i === index && styles.dotOn]} />
          ))}
        </View>
        <PrimaryButton label={isLast ? 'Get started' : 'Continue'} onPress={next} />
      </View>
    </SafeAreaView>
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  topBar: { flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: space(6), paddingTop: space(2) },
  signInLink: { paddingVertical: space(1), paddingHorizontal: space(2) },
  signInText: { fontFamily: fonts.ui, fontSize: 15, fontWeight: '800', color: colors.coral },

  page: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space(8), gap: space(3) },
  title: { fontFamily: fonts.display, fontSize: 30, fontWeight: '800', color: colors.ink, textAlign: 'center', letterSpacing: -0.6, marginTop: space(2) },
  body: { fontFamily: fonts.ui, fontSize: 16, color: colors.inkSoft, textAlign: 'center', lineHeight: 23, maxWidth: 320 },

  goals: { flexDirection: 'row', gap: space(3), marginTop: space(4) },
  goal: { width: 64, paddingVertical: space(3), borderRadius: radius.lg, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', gap: 1 },
  goalOn: { backgroundColor: colors.coral, borderColor: colors.coral },
  goalNum: { fontFamily: fonts.display, fontSize: 20, fontWeight: '800', color: colors.ink },
  goalNumOn: { color: colors.onCoral },
  goalSub: { fontFamily: fonts.ui, fontSize: 10.5, fontWeight: '700', color: colors.inkFaint },
  goalSubOn: { color: colors.onCoral, opacity: 0.85 },

  footer: { paddingHorizontal: space(6), paddingBottom: space(4), gap: space(4) },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: space(2) },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.line },
  dotOn: { backgroundColor: colors.coral, width: 20 },
});
