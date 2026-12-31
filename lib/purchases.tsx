import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';
import Purchases, { type CustomerInfo, type PurchasesPackage } from 'react-native-purchases';
import { useAuth } from './auth';

// The RevenueCat entitlement that means "this user has Huddle Pro". Create an
// entitlement with this exact id in the RevenueCat dashboard and attach your
// subscription products to it.
export const ENTITLEMENT_ID = 'pro';

// Public RevenueCat SDK keys are client-safe (like the Supabase anon key), so
// they live in EXPO_PUBLIC_* env (set in eas.json). Until a key is filled in,
// the app runs exactly as before: configured=false, isPro=false, no paywall.
const IOS_KEY = process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY ?? '';
const ANDROID_KEY = process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY ?? '';
const API_KEY = Platform.OS === 'android' ? ANDROID_KEY : IOS_KEY;

export type ProPackage = {
  id: string;
  type: string; // MONTHLY, ANNUAL, etc.
  priceString: string; // e.g. "$2.99"
  title: string;
  raw: PurchasesPackage;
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

const ProContext = createContext<ProValue | undefined>(undefined);

// configure() must run exactly once per app process.
let configured = false;

export function ProProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [isPro, setIsPro] = useState(false);
  const [packages, setPackages] = useState<ProPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const ready = useRef(false);

  function applyInfo(info: CustomerInfo) {
    setIsPro(!!info.entitlements.active[ENTITLEMENT_ID]);
  }

  async function load() {
    try {
      applyInfo(await Purchases.getCustomerInfo());
      const current = (await Purchases.getOfferings()).current;
      if (current) {
        setPackages(
          current.availablePackages.map((p) => ({
            id: p.identifier,
            type: p.packageType,
            priceString: p.product.priceString,
            title: p.product.title,
            raw: p,
          }))
        );
      }
    } catch {
      // Offline, or products not set up in App Store Connect yet — leave as is.
    } finally {
      setLoading(false);
    }
  }

  // Configure once, only if a key exists. No key → nothing happens, app is free.
  useEffect(() => {
    if (!API_KEY) {
      setLoading(false);
      return;
    }
    try {
      if (!configured) {
        Purchases.configure({ apiKey: API_KEY });
        configured = true;
      }
      ready.current = true;
    } catch {
      setLoading(false);
      return;
    }
    const listener = (info: CustomerInfo) => applyInfo(info);
    Purchases.addCustomerInfoUpdateListener(listener);
    load();
    return () => {
      Purchases.removeCustomerInfoUpdateListener(listener);
    };
  }, []);

  // Tie the RevenueCat identity to the signed-in Supabase user so a person's
  // subscription follows their account across devices.
  useEffect(() => {
    if (!ready.current || !API_KEY) return;
    (async () => {
      try {
        if (user) await Purchases.logIn(user.id);
        else await Purchases.logOut();
        await load();
      } catch {
        // logOut throws for an anonymous user — harmless.
      }
    })();
  }, [user?.id]);

  const value: ProValue = {
    isPro,
    loading,
    configured: !!API_KEY,
    packages,
    async purchase(pkg) {
      try {
        const { customerInfo } = await Purchases.purchasePackage(pkg.raw);
        applyInfo(customerInfo);
        return { error: null };
      } catch (e: any) {
        if (e?.userCancelled) return { error: null }; // tapped "cancel", not an error
        return { error: e?.message ?? 'Purchase could not be completed.' };
      }
    },
    async restore() {
      try {
        applyInfo(await Purchases.restorePurchases());
        return { error: null };
      } catch (e: any) {
        return { error: e?.message ?? 'Could not restore purchases.' };
      }
    },
    async refresh() {
      await load();
    },
  };

  return <ProContext.Provider value={value}>{children}</ProContext.Provider>;
}

export function usePro(): ProValue {
  const ctx = useContext(ProContext);
  if (!ctx) throw new Error('usePro must be used within a ProProvider');
  return ctx;
}
