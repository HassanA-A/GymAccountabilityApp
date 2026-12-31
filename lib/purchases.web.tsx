import { createContext, useContext, type ReactNode } from 'react';

// Web stub for the RevenueCat plumbing. Metro resolves this file on web, so the
// native SDK (react-native-purchases) is never bundled for gymhud.app. The API
// matches lib/purchases.tsx exactly; in-app purchases simply aren't available
// on the web, so Pro is always off here.

export const ENTITLEMENT_ID = 'pro';

export type ProPackage = {
  id: string;
  type: string;
  priceString: string;
  title: string;
  raw: unknown;
};

export type ProValue = {
  isPro: boolean;
  loading: boolean;
  configured: boolean;
  packages: ProPackage[];
  purchase: (pkg: ProPackage) => Promise<{ error: string | null }>;
  restore: () => Promise<{ error: string | null }>;
  refresh: () => Promise<void>;
};

const WEB_VALUE: ProValue = {
  isPro: false,
  loading: false,
  configured: false,
  packages: [],
  async purchase() {
    return { error: 'In-app purchases aren’t available on the web — use the app.' };
  },
  async restore() {
    return { error: null };
  },
  async refresh() {},
};

const ProContext = createContext<ProValue>(WEB_VALUE);

export function ProProvider({ children }: { children: ReactNode }) {
  return <ProContext.Provider value={WEB_VALUE}>{children}</ProContext.Provider>;
}

export function usePro(): ProValue {
  return useContext(ProContext);
}
