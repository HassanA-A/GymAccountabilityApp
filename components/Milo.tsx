import { View } from 'react-native';
import { useTheme } from '@/lib/theme';

// The mascot was a cartoon panda; the clean direction drops it for a simple,
// scalable "activity ring" brand mark. The component name + props are kept so
// every screen that renders it updates automatically. `mood` is accepted but
// no longer changes the art.
export type Mood = 'happy' | 'pumped' | 'sleepy' | 'worried';

export function Milo({ mood = 'happy', size = 160 }: { mood?: Mood; size?: number }) {
  const { colors } = useTheme();
  const ring = Math.max(6, Math.round(size * 0.08));
  const inner = Math.round(size * 0.44);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: ring,
        borderColor: colors.coral,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.bg2,
      }}
    >
      <View
        style={{
          width: inner,
          height: inner,
          borderRadius: inner / 2,
          backgroundColor: colors.coral,
        }}
      />
    </View>
  );
}
