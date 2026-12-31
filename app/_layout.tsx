import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider, useAuth } from '@/lib/auth';
import { ProProvider } from '@/lib/purchases';
import { ActiveGroupProvider } from '@/lib/active-group';
import { NotificationRegistrar } from '@/lib/notifications';
import { ThemeProvider, useTheme } from '@/lib/theme';
import { Milo } from '@/components/Milo';
import { InstallPrompt } from '@/components/InstallPrompt';
import { hasSeenWelcome } from '@/lib/onboarding-prefs';

function Gate() {
  const { session, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const { colors } = useTheme();
  // null = still checking whether this device has seen the intro carousel.
  const [welcomeSeen, setWelcomeSeen] = useState<boolean | null>(null);

  useEffect(() => {
    hasSeenWelcome().then(setWelcomeSeen);
  }, []);

  useEffect(() => {
    if (loading || welcomeSeen === null) return;
    const inAuth = segments[0] === '(auth)';
    // /privacy is public — the App Store reviewer and anyone else can read it
    // without an account, so it must never bounce to sign-in.
    const isPublic = segments[0] === 'privacy';
    if (!session && !inAuth && !isPublic) {
      // First launch gets the welcome intro; after that, straight to sign-in.
      router.replace(welcomeSeen ? '/(auth)/sign-in' : '/(auth)/welcome');
    } else if (session && inAuth) {
      router.replace('/');
    }
  }, [session, loading, segments, router, welcomeSeen]);

  // While the saved session is still loading (happens on every reload), show
  // a splash and render nothing else. Without this, the screen you reloaded
  // mounts before auth is known and can bounce you to sign-in / break.
  if (loading || welcomeSeen === null) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
        <Milo mood="happy" size={140} />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.bg },
        animation: 'fade',
      }}
    />
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <ProProvider>
            <ActiveGroupProvider>
              <NotificationRegistrar>
                <ThemedApp />
              </NotificationRegistrar>
            </ActiveGroupProvider>
          </ProProvider>
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

function ThemedApp() {
  const { isDark } = useTheme();
  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Gate />
      <InstallPrompt />
    </>
  );
}
