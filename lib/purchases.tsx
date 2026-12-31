import { createContext, useContext, type ReactNode } from 'react';

// Dormant RevenueCat plumbing. The real native SDK (react-native-purchases)
// requires React Native >= 0.88, but this app is on RN 0.86 (Expo SDK 57), so
// pulling in the native pod breaks the iOS build. Since nothing is gated yet and
// no RevenueCat key is configured, we ship this no-op stub instead: the Pro
// provider, paywall screen and settings row all stay in place and behave exactly
// as they did (Pro is always off, "Pro almost ready"). When it's time to charge,
// re-add react-native-purchases on a version that matches the SDK and restore
// the live implementation from git history (commit 19dbc45).

export const ENTITLEMENT_ID = 'pro';

export type ProPackage = {
  id: string;
  type: string; // MONTHLY, ANNUAL, etc.
  priceString: string; // e.g. "$2.99"
  title: string;
  raw: unknown;
};

export type ProValue = {
  isPro: boolean;
  loading: boolean;
  configured: boolean; // whether a RevenueCat key is wired up yet
  packages: ProPackage[];
  purchase: (pkg: ProPackage) => Promise<{ error: string | null }>;
  restore: () => Promise<{ error: string | null }>;
  refresh: () => Promise<void>;
};

const DORMANT_VALUE: ProValue = {
  isPro: false,
  loading: false,
  configured: false,
  packages: [],
  async purchase() {
    return { error: 'Huddle Pro isn’t available yet — check back soon.' };
  },
  async restore() {
    return { error: null };
  },
  async refresh() {},
};

const ProContext = createContext<ProValue>(DORMANT_VALUE);

export function ProProvider({ children }: { children: ReactNode }) {
  return <ProContext.Provider value={DORMANT_VALUE}>{children}</ProContext.Provider>;
}

export function usePro(): ProValue {
  return useContext(ProContext);
}
