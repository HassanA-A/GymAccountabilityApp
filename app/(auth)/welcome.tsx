import { useMemo, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { select, tap } from '@/lib/haptics';
import { markWelcomeSeen, setOnboardingGoal } from '@/lib/onboarding-prefs';
import { fonts, radius, space, useTheme, type ThemeColors } from '@/lib/theme';

const GOAL_OPTIONS = [
  { n: 3, sub: 'Building the habit' },
  { n: 4, sub: 'Most popular' },
  { n: 5, sub: 'Serious routine' },
  { n: 6, sub: 'All in' },
];

const FREQ_OPTIONS = [
  { icon: '🌱', label: 'Just getting started' },
  { icon: '💪', label: '1–2× a week' },
  { icon: '🔥', label: '3–4× a week' },
  { icon: '⚡', label: 'Almost every day' },
];

const TOTAL_STEPS = 3; // goal, frequency, plan (welcome is step 0)

export default function Welcome() {
  const router = useRouter();
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const [step, setStep] = useState(0);
  const [goal, setGoal] = useState(4);
  const [freq, setFreq] = useState(1);

  function advance() {
    tap();
    if (step >= TOTAL_STEPS) return finish();
    setStep((s) => s + 1);
  }

  function back() {
    select();
    setStep((s) => Math.max(0, s - 1));
  }

  async function finish() {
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
      {/* Header: progress bar on question steps; sign-in link on welcome */}
      {step === 0 ? (
        <View style={styles.topBar}>
          <View style={styles.brandRow}>
            <Text style={styles.brand}>huddle</Text>
            <View style={styles.brandDot} />
          </View>
          <Pressable onPress={skipToSignIn} hitSlop={12} style={styles.signInLink}>
            <Text style={styles.signInText}>Sign in</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.progressBar}>
          <Pressable onPress={back} hitSlop={12}>
            <Text style={styles.backChev}>‹</Text>
          </Pressable>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${(step / TOTAL_STEPS) * 100}%` }]} />
          </View>
        </View>
      )}

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {step === 0 && <WelcomeStep colors={colors} styles={styles} />}
        {step === 1 && (
          <QuestionStep
            styles={styles}
            title="What's your weekly goal?"
            sub="How many days a week do you want to train with your crew?"
          >
            {GOAL_OPTIONS.map((o) => {
              const on = goal === o.n;
              return (
                <Pressable key={o.n} onPress={() => { select(); setGoal(o.n); }} style={[styles.opt, on && styles.optOn]}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.optLabel, on && styles.optLabelOn]}>{o.n} days</Text>
                    <Text style={[styles.optSub, on && styles.optSubOn]}>{o.sub}</Text>
                  </View>
                  <View style={[styles.tick, on && styles.tickOn]}>{on ? <Text style={styles.tickMark}>✓</Text> : null}</View>
                </Pressable>
              );
            })}
          </QuestionStep>
        )}
        {step === 2 && (
          <QuestionStep
            styles={styles}
            title="How often do you train now?"
            sub="No judgment — this just sets your starting point."
          >
            {FREQ_OPTIONS.map((o, i) => {
              const on = freq === i;
              return (
                <Pressable key={o.label} onPress={() => { select(); setFreq(i); }} style={[styles.opt, on && styles.optOn]}>
                  <View style={[styles.emoji, on && styles.emojiOn]}><Text style={styles.emojiText}>{o.icon}</Text></View>
                  <Text style={[styles.optLabel, on && styles.optLabelOn, { flex: 1 }]}>{o.label}</Text>
                </Pressable>
              );
            })}
          </QuestionStep>
        )}
        {step === 3 && <PlanStep colors={colors} styles={styles} goal={goal} freqLabel={FREQ_OPTIONS[freq].label} />}
      </ScrollView>

      <View style={styles.footer}>
        <Pressable onPress={advance} style={({ pressed }) => [styles.cta, pressed && { opacity: 0.88 }]}>
          <Text style={styles.ctaText}>
            {step === 0 ? 'Get started' : step === TOTAL_STEPS ? 'Create your crew' : 'Continue'}
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

function WelcomeStep({ colors, styles }: { colors: ThemeColors; styles: Styles }) {
  const avatars = [
    { t: 'H', c: colors.coral },
    { t: 'A', c: colors.mint },
    { t: 'M', c: colors.teal },
    { t: 'J', c: '#9333EA' },
  ];
  return (
    <View style={styles.welcomeWrap}>
      <View style={styles.hero}>
        <View style={styles.avStack}>
          {avatars.map((a, i) => (
            <View key={a.t} style={[styles.av, { backgroundColor: a.c, marginLeft: i === 0 ? 0 : -14 }]}>
              <Text style={styles.avText}>{a.t}</Text>
            </View>
          ))}
        </View>
        <View style={styles.streakChip}>
          <Text style={[styles.streakDot, { color: colors.coral }]}>●</Text>
          <Text style={styles.streakChipText}>12-week crew streak</Text>
        </View>
        <View style={styles.heroDots}>
          {[0, 1, 2, 3, 4].map((i) => (
            <View key={i} style={[styles.heroDot, { backgroundColor: i < 4 ? colors.coral : colors.line }]} />
          ))}
        </View>
      </View>
      <Text style={styles.welcomeTitle}>Work out with friends.{'\n'}Actually keep it up.</Text>
      <Text style={styles.welcomeBody}>Set a weekly goal with your crew, check in when you train, and keep each other honest.</Text>
    </View>
  );
}

function QuestionStep({ styles, title, sub, children }: { styles: Styles; title: string; sub: string; children: ReactNode }) {
  return (
    <View style={styles.qWrap}>
      <Text style={styles.qTitle}>{title}</Text>
      <Text style={styles.qSub}>{sub}</Text>
      <View style={styles.opts}>{children}</View>
    </View>
  );
}

function PlanStep({ colors, styles, goal, freqLabel }: { colors: ThemeColors; styles: Styles; goal: number; freqLabel: string }) {
  const heights = [20, 30, 42, 56, 72, 88]; // rising "projected consistency" bars
  return (
    <View style={styles.qWrap}>
      <Text style={styles.planKicker}>YOU'RE ALL SET</Text>
      <Text style={styles.qTitle}>Here's your plan</Text>
      <View style={styles.planCard}>
        <Row styles={styles} k="Weekly goal" v={`${goal} days / week`} />
        <Row styles={styles} k="Starting point" v={freqLabel} />
        <Row styles={styles} k="Crew" v="Next: create or join" last />
      </View>
      <View style={styles.planCard}>
        <Text style={styles.planGraphTitle}>Projected consistency</Text>
        <Text style={styles.planGraphSub}>Crews hit their goal 3× more often than going solo.</Text>
        <View style={styles.bars}>
          {heights.map((h, i) => (
            <View key={i} style={[styles.bar, { height: h, backgroundColor: i === heights.length - 1 ? colors.coral : colors.blush }]} />
          ))}
        </View>
        <View style={styles.barLabels}>
          <Text style={styles.barLabel}>Wk 1</Text>
          <Text style={styles.barLabel}>Wk 6</Text>
        </View>
      </View>
    </View>
  );
}

function Row({ styles, k, v, last }: { styles: Styles; k: string; v: string; last?: boolean }) {
  return (
    <View style={[styles.row, last && { borderBottomWidth: 0 }]}>
      <Text style={styles.rowK}>{k}</Text>
      <Text style={styles.rowV}>{v}</Text>
    </View>
  );
}

type Styles = ReturnType<typeof makeStyles>;

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.bg },
    topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space(6), paddingTop: space(2), paddingBottom: space(1) },
    brandRow: { flexDirection: 'row', alignItems: 'flex-start' },
    brand: { fontFamily: fonts.display, fontSize: 20, fontWeight: '800', color: colors.ink, letterSpacing: -0.5 },
    brandDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.coral, marginTop: 9, marginLeft: 2 },
    signInLink: { paddingVertical: space(1), paddingHorizontal: space(2) },
    signInText: { fontFamily: fonts.ui, fontSize: 15, fontWeight: '700', color: colors.inkSoft },

    progressBar: { flexDirection: 'row', alignItems: 'center', gap: space(3), paddingHorizontal: space(6), paddingTop: space(3), paddingBottom: space(1) },
    backChev: { fontSize: 26, color: colors.ink, width: 20 },
    track: { flex: 1, height: 6, borderRadius: 999, backgroundColor: colors.line, overflow: 'hidden' },
    fill: { height: '100%', borderRadius: 999, backgroundColor: colors.ink },

    scroll: { flexGrow: 1, paddingHorizontal: space(6) },

    // Welcome
    welcomeWrap: { flex: 1, justifyContent: 'center', gap: space(6), paddingVertical: space(6) },
    hero: { backgroundColor: colors.bg2, borderRadius: radius.xl, paddingVertical: space(8), paddingHorizontal: space(5), alignItems: 'center', gap: space(4) },
    avStack: { flexDirection: 'row' },
    av: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.surface },
    avText: { color: '#fff', fontFamily: fonts.display, fontWeight: '800', fontSize: 17 },
    streakChip: { flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: 999, paddingVertical: space(2), paddingHorizontal: space(4) },
    streakDot: { fontSize: 10 },
    streakChipText: { fontFamily: fonts.ui, fontWeight: '800', fontSize: 14, color: colors.ink },
    heroDots: { flexDirection: 'row', gap: 6 },
    heroDot: { width: 26, height: 26, borderRadius: 7 },
    welcomeTitle: { fontFamily: fonts.display, fontSize: 31, fontWeight: '800', color: colors.ink, letterSpacing: -1, lineHeight: 35 },
    welcomeBody: { fontFamily: fonts.ui, fontSize: 16, color: colors.inkSoft, lineHeight: 23 },

    // Question
    qWrap: { paddingTop: space(6), gap: space(3) },
    qTitle: { fontFamily: fonts.display, fontSize: 27, fontWeight: '800', color: colors.ink, letterSpacing: -0.6, lineHeight: 32 },
    qSub: { fontFamily: fonts.ui, fontSize: 15, color: colors.inkSoft, lineHeight: 21, marginBottom: space(3) },
    opts: { gap: space(3) },
    opt: { flexDirection: 'row', alignItems: 'center', gap: space(4), borderWidth: 1.5, borderColor: colors.line, borderRadius: radius.md, paddingVertical: space(5), paddingHorizontal: space(4), backgroundColor: colors.surface },
    optOn: { borderColor: colors.ink, backgroundColor: colors.ink },
    optLabel: { fontFamily: fonts.ui, fontWeight: '700', fontSize: 17, color: colors.ink },
    optLabelOn: { color: colors.bg },
    optSub: { fontFamily: fonts.ui, fontWeight: '500', fontSize: 13, color: colors.inkFaint, marginTop: 2 },
    optSubOn: { color: colors.bg, opacity: 0.6 },
    tick: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
    tickOn: { backgroundColor: colors.coral, borderColor: colors.coral },
    tickMark: { color: '#fff', fontSize: 12, fontWeight: '800' },
    emoji: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.bg2, alignItems: 'center', justifyContent: 'center' },
    emojiOn: { backgroundColor: 'rgba(255,255,255,0.14)' },
    emojiText: { fontSize: 20 },

    // Plan
    planKicker: { fontFamily: fonts.ui, fontWeight: '800', fontSize: 13, letterSpacing: 1.5, color: colors.coral },
    planCard: { borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg, padding: space(5), marginTop: space(4) },
    row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: space(3), borderBottomWidth: 1, borderBottomColor: colors.line },
    rowK: { fontFamily: fonts.ui, fontSize: 15, color: colors.inkSoft, fontWeight: '500' },
    rowV: { fontFamily: fonts.ui, fontSize: 15, color: colors.ink, fontWeight: '700' },
    planGraphTitle: { fontFamily: fonts.ui, fontWeight: '700', fontSize: 15, color: colors.ink },
    planGraphSub: { fontFamily: fonts.ui, fontSize: 13, color: colors.inkSoft, marginTop: 2, marginBottom: space(4) },
    bars: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: 92, gap: space(2) },
    bar: { flex: 1, borderRadius: 6 },
    barLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: space(2) },
    barLabel: { fontFamily: fonts.ui, fontSize: 11, color: colors.inkFaint, fontWeight: '600' },

    footer: { paddingHorizontal: space(6), paddingBottom: space(4), paddingTop: space(2) },
    cta: { backgroundColor: colors.ink, borderRadius: radius.md, height: 56, alignItems: 'center', justifyContent: 'center' },
    ctaText: { fontFamily: fonts.ui, fontWeight: '700', fontSize: 17, color: colors.bg },
  });
