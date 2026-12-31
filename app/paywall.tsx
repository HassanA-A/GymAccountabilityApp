import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { PrimaryButton } from '@/components/ui';
import { usePro, type ProPackage } from '@/lib/purchases';
import { showMessage } from '@/lib/dialog';
import { tap, success } from '@/lib/haptics';
import { fonts, radius, space, useTheme, type ThemeColors } from '@/lib/theme';

// What Pro will unlock. Nothing is gated yet (plumbing-only) — this is the
// screen the purchase flow lives in, ready to flip on feature by feature.
const PERKS: { icon: string; title: string; sub: string }[] = [
  { icon: '🐼', title: 'Pet outfits & themes', sub: 'Dress up your crew’s panda and unlock extra color themes.' },
  { icon: '👥', title: 'Unlimited crews', sub: 'Run as many crews as you want, not just a couple.' },
  { icon: '📊', title: 'Full stats history', sub: 'See your streaks, hours, and steps beyond the last few weeks.' },
  { icon: '🚶', title: 'Steps leaderboard history', sub: 'Track your crew’s walked totals over time.' },
  { icon: '🔔', title: 'Custom reminders', sub: 'Pick exactly when Huddle nudges you to show up.' },
];

function periodLabel(type: string): string {
  switch (type) {
    case 'ANNUAL': return 'per year';
    case 'MONTHLY': return 'per month';
    case 'WEEKLY': return 'per week';
    case 'LIFETIME': return 'one time';
    default: return '';
  }
}

export default function Paywall() {
  const router = useRouter();
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { isPro, loading, configured, packages, purchase, restore } = usePro();
  const [busy, setBusy] = useState<string | null>(null);

  function close() {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  async function onBuy(pkg: ProPackage) {
    tap();
    setBusy(pkg.id);
    const { error } = await purchase(pkg);
    setBusy(null);
    if (error) showMessage('Purchase didn’t go through', error);
    else success();
  }

  async function onRestore() {
    setBusy('restore');
    const { error } = await restore();
    setBusy(null);
    if (error) showMessage('Couldn’t restore', error);
    else showMessage('Restored', 'Any past purchases on this Apple ID are back.');
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topBar}>
        <Text style={styles.brand}>Huddle Pro</Text>
        <Pressable onPress={close} hitSlop={12} style={styles.close}>
          <Text style={styles.closeText}>Done</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.hero}>Get more out of your crew</Text>
        <Text style={styles.sub}>The whole accountability loop stays free. Pro adds the extras.</Text>

        <View style={styles.perks}>
          {PERKS.map((p) => (
            <View key={p.title} style={styles.perk}>
              <Text style={styles.perkIcon}>{p.icon}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.perkTitle}>{p.title}</Text>
                <Text style={styles.perkSub}>{p.sub}</Text>
              </View>
            </View>
          ))}
        </View>

        {isPro ? (
          <View style={styles.proBanner}>
            <Text style={styles.proBannerText}>You’re on Huddle Pro ✓</Text>
            <Text style={styles.proBannerSub}>Thanks for supporting the app.</Text>
          </View>
        ) : loading ? (
          <ActivityIndicator color={colors.coral} style={{ marginTop: space(6) }} />
        ) : !configured || packages.length === 0 ? (
          <View style={styles.soon}>
            <Text style={styles.soonText}>Pro is almost ready</Text>
            <Text style={styles.soonSub}>
              Subscriptions aren’t switched on yet. Everything in Huddle is free for now.
            </Text>
          </View>
        ) : (
          <View style={{ gap: space(3), marginTop: space(2) }}>
            {packages.map((pkg) => (
              <Pressable
                key={pkg.id}
                onPress={() => onBuy(pkg)}
                disabled={!!busy}
                style={({ pressed }) => [styles.plan, pressed && { opacity: 0.85 }]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.planType}>{pkg.type === 'ANNUAL' ? 'Yearly' : pkg.type === 'MONTHLY' ? 'Monthly' : pkg.title}</Text>
                  <Text style={styles.planPeriod}>{periodLabel(pkg.type)}</Text>
                </View>
                {busy === pkg.id ? (
                  <ActivityIndicator color={colors.onCoral} />
                ) : (
                  <Text style={styles.planPrice}>{pkg.priceString}</Text>
                )}
              </Pressable>
            ))}
            <Pressable onPress={onRestore} disabled={!!busy} style={styles.restore}>
              <Text style={styles.restoreText}>Restore purchases</Text>
            </Pressable>
          </View>
        )}

        <Text style={styles.legal}>
          Subscriptions renew automatically until cancelled. Manage or cancel anytime in your
          device’s Settings. Prices shown include your local currency and taxes where applicable.
        </Text>
        <View style={{ height: space(8) }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (colors: ThemeColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  topBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: space(6), paddingVertical: space(3),
    borderBottomWidth: 1, borderBottomColor: colors.line,
  },
  brand: { fontFamily: fonts.display, fontSize: 18, fontWeight: '800', color: colors.ink, letterSpacing: -0.3 },
  close: { paddingHorizontal: space(2), paddingVertical: space(1) },
  closeText: { fontFamily: fonts.ui, fontSize: 15, fontWeight: '800', color: colors.coral },

  scroll: { paddingHorizontal: space(6), paddingTop: space(5), paddingBottom: space(10), maxWidth: 640, width: '100%', alignSelf: 'center' },
  hero: { fontFamily: fonts.display, fontSize: 28, fontWeight: '800', color: colors.ink, letterSpacing: -0.5 },
  sub: { fontFamily: fonts.ui, fontSize: 15, color: colors.inkSoft, marginTop: space(2), lineHeight: 21 },

  perks: { marginTop: space(6), gap: space(4) },
  perk: { flexDirection: 'row', gap: space(3), alignItems: 'flex-start' },
  perkIcon: { fontSize: 24, width: 32, textAlign: 'center' },
  perkTitle: { fontFamily: fonts.display, fontSize: 16, fontWeight: '800', color: colors.ink, letterSpacing: -0.2 },
  perkSub: { fontFamily: fonts.ui, fontSize: 13.5, color: colors.inkSoft, marginTop: 1, lineHeight: 19 },

  proBanner: { marginTop: space(6), backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.mint, borderRadius: radius.lg, padding: space(5), alignItems: 'center', gap: space(1) },
  proBannerText: { fontFamily: fonts.display, fontSize: 18, fontWeight: '800', color: colors.ink },
  proBannerSub: { fontFamily: fonts.ui, fontSize: 13.5, color: colors.inkSoft },

  soon: { marginTop: space(6), backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.lg, padding: space(5), alignItems: 'center', gap: space(1) },
  soonText: { fontFamily: fonts.display, fontSize: 17, fontWeight: '800', color: colors.ink },
  soonSub: { fontFamily: fonts.ui, fontSize: 13.5, color: colors.inkSoft, textAlign: 'center', lineHeight: 19, maxWidth: 320 },

  plan: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.coral, borderRadius: radius.lg, paddingVertical: space(4), paddingHorizontal: space(5) },
  planType: { fontFamily: fonts.display, fontSize: 17, fontWeight: '800', color: colors.onCoral },
  planPeriod: { fontFamily: fonts.ui, fontSize: 12.5, fontWeight: '600', color: colors.onCoral, opacity: 0.8, marginTop: 1 },
  planPrice: { fontFamily: fonts.display, fontSize: 20, fontWeight: '800', color: colors.onCoral },
  restore: { alignItems: 'center', paddingVertical: space(3) },
  restoreText: { fontFamily: fonts.ui, fontSize: 14, fontWeight: '700', color: colors.inkSoft },

  legal: { fontFamily: fonts.ui, fontSize: 11.5, color: colors.inkFaint, lineHeight: 17, marginTop: space(6), textAlign: 'center' },
});
