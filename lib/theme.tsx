import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Three swappable palettes. Token names stay stable so the whole app restyles
// by switching the active set: `coral` = primary accent, `teal` = secondary,
// `mint` = success, `gold` = reward, `danger` = destructive, and `onCoral` =
// the text/icon color that sits ON the accent fill.

export const lightColors = {
  bg: '#F7F4EE',
  bg2: '#EFEAE0',
  surface: '#FFFFFF',
  surface2: '#F1EBDF',
  ink: '#241E15',
  inkSoft: '#6B6154',
  inkFaint: '#A79C8B',
  line: '#E7E0D3',
  coral: '#B4823C',
  coralDeep: '#9A6C2C',
  blush: '#D8B98A',
  mint: '#5E8A3A',
  mintBg: '#E6EDD6',
  teal: '#B0714E',
  gold: '#B8862A',
  duck: '#E7B44E',
  white: '#FFFFFF',
  onCoral: '#FFFFFF',
  danger: '#C0503A',
} as const;

// Caffeine — warm premium dark (the default).
export const darkColors: ThemeColors = {
  bg: '#0E0D0C',
  bg2: '#16130F',
  surface: '#1A1917',
  surface2: '#232120',
  ink: '#F4EEE4',
  inkSoft: '#B7AB99',
  inkFaint: '#877C6B',
  line: '#2A2723',
  coral: '#DCB985',
  coralDeep: '#C9A46B',
  blush: '#E7CFA5',
  mint: '#C4D89A',
  mintBg: '#23261A',
  teal: '#D6A98C',
  gold: '#EBC06A',
  duck: '#F2C97A',
  white: '#FFFFFF',
  onCoral: '#1C1509',
  danger: '#E88A6F',
};

// Matcha — calm green dark.
export const matchaColors: ThemeColors = {
  bg: '#0A0F0A',
  bg2: '#0E140D',
  surface: '#131A12',
  surface2: '#1C241A',
  ink: '#EAF1E4',
  inkSoft: '#A6B79C',
  inkFaint: '#6F8168',
  line: '#243024',
  coral: '#A8D08A',
  coralDeep: '#8FBF6E',
  blush: '#C6E1AB',
  mint: '#7ED0A0',
  mintBg: '#152A1D',
  teal: '#D8C58A',
  gold: '#E6C866',
  duck: '#EAD98A',
  white: '#FFFFFF',
  onCoral: '#0C1A0C',
  danger: '#E88A6F',
};

// Ember — deep teal + cream + orange (the default / hero look).
export const emberColors: ThemeColors = {
  bg: '#0D1B19',
  bg2: '#102420',
  surface: '#13302C',
  surface2: '#1B3B35',
  ink: '#F1EBDD',
  inkSoft: '#AFC0BA',
  inkFaint: '#6E847E',
  line: '#22453E',
  coral: '#ED8137',
  coralDeep: '#D96E27',
  blush: '#F2A268',
  mint: '#6FC99A',
  mintBg: '#12332A',
  teal: '#35B39B',
  gold: '#EFC15B',
  duck: '#F5CE7A',
  white: '#FFFFFF',
  onCoral: '#241006',
  danger: '#E8745A',
};

// Lucent — obsidian + porcelain + ion blue.
export const lucentColors: ThemeColors = {
  bg: '#08090D',
  bg2: '#0D0F15',
  surface: '#13151C',
  surface2: '#1B1E27',
  ink: '#EEF0F6',
  inkSoft: '#A9AEBE',
  inkFaint: '#6B7080',
  line: '#232734',
  coral: '#2454FF',
  coralDeep: '#1B45E0',
  blush: '#5B7BFF',
  mint: '#3DD68C',
  mintBg: '#122A20',
  teal: '#3AA0FF',
  gold: '#E6B94E',
  duck: '#F0C768',
  white: '#FFFFFF',
  onCoral: '#FFFFFF',
  danger: '#FF6B5E',
};

// Clean — light, minimal, orange accent (Cal AI / Strava direction). Default.
export const cleanColors: ThemeColors = {
  bg: '#FFFFFF',
  bg2: '#F6F5F3',
  surface: '#FFFFFF',
  surface2: '#F6F5F3',
  ink: '#0B0B0C',
  inkSoft: '#6B7280',
  inkFaint: '#9CA3AF',
  line: '#ECEAE6',
  coral: '#F24E1E',
  coralDeep: '#D83E12',
  blush: '#FB8B64',
  mint: '#2E7D5B',
  mintBg: '#E7F1EC',
  teal: '#3A6EA5',
  gold: '#E0A43B',
  duck: '#F0B64E',
  white: '#FFFFFF',
  onCoral: '#FFFFFF',
  danger: '#E5484D',
};

// Onyx — clean, minimal DARK (same direction as Clean, default look).
export const onyxColors: ThemeColors = {
  bg: '#0B0B0C',
  bg2: '#151517',
  surface: '#141416',
  surface2: '#1D1D20',
  ink: '#F5F5F6',
  inkSoft: '#A1A1A8',
  inkFaint: '#6B6B72',
  line: '#262629',
  coral: '#F24E1E',
  coralDeep: '#D83E12',
  blush: '#FB8B64',
  mint: '#3DD68C',
  mintBg: '#12251C',
  teal: '#3A8BD0',
  gold: '#E0A43B',
  duck: '#F0B64E',
  white: '#FFFFFF',
  onCoral: '#FFFFFF',
  danger: '#FF5A52',
};

export type ThemeColors = { [K in keyof typeof lightColors]: string };

export type ThemeName = 'onyx' | 'clean' | 'ember' | 'caffeine' | 'lucent' | 'matcha' | 'cream';

export const THEMES: Record<ThemeName, { label: string; colors: ThemeColors; isDark: boolean; swatches: string[] }> = {
  onyx: { label: 'Onyx', colors: onyxColors, isDark: true, swatches: ['#0B0B0C', '#F5F5F6', '#F24E1E'] },
  clean: { label: 'Clean', colors: cleanColors, isDark: false, swatches: ['#FFFFFF', '#0B0B0C', '#F24E1E'] },
  ember: { label: 'Ember', colors: emberColors, isDark: true, swatches: ['#13302C', '#F1EBDD', '#ED8137'] },
  caffeine: { label: 'Caffeine', colors: darkColors, isDark: true, swatches: ['#6F4E37', '#DCB985', '#C4D89A'] },
  lucent: { label: 'Lucent', colors: lucentColors, isDark: true, swatches: ['#08090D', '#EEF0F6', '#2454FF'] },
  matcha: { label: 'Matcha', colors: matchaColors, isDark: true, swatches: ['#4E7A3E', '#A8D08A', '#D8C58A'] },
  cream: { label: 'Cream', colors: lightColors, isDark: false, swatches: ['#B4823C', '#5E8A3A', '#E7B44E'] },
};

// Onyx (clean dark) is the default. Clean (light), Ember, Caffeine and Lucent
// are alternatives; matcha/cream stay defined so a saved choice still loads.
const THEME_ORDER: ThemeName[] = ['onyx', 'clean', 'ember', 'caffeine', 'lucent'];
const STORAGE_KEY = 'huddle.theme';

// Web loads Bricolage Grotesque + Figtree via Google Fonts (see the PWA
// injector); native falls back to the system font until we ship font files.
export const fonts = {
  display: Platform.OS === 'web' ? 'Bricolage Grotesque' : undefined,
  ui: Platform.OS === 'web' ? 'Figtree' : undefined,
} as const;

type ThemeValue = {
  colors: ThemeColors;
  isDark: boolean;
  theme: ThemeName;
  setTheme: (name: ThemeName) => void;
  themes: { name: ThemeName; label: string; swatches: string[] }[];
};

const ThemeContext = createContext<ThemeValue>({
  colors: onyxColors,
  isDark: true,
  theme: 'onyx',
  setTheme: () => {},
  themes: [],
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeName>('onyx');

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((saved) => {
        if (saved && saved in THEMES) setThemeState(saved as ThemeName);
      })
      .catch(() => {});
  }, []);

  const setTheme = (name: ThemeName) => {
    setThemeState(name);
    AsyncStorage.setItem(STORAGE_KEY, name).catch(() => {});
  };

  const value = useMemo<ThemeValue>(() => {
    const t = THEMES[theme];
    return {
      colors: t.colors,
      isDark: t.isDark,
      theme,
      setTheme,
      themes: THEME_ORDER.map((name) => ({ name, label: THEMES[name].label, swatches: THEMES[name].swatches })),
    };
  }, [theme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeValue {
  return useContext(ThemeContext);
}

export const radius = {
  sm: 12,
  md: 18,
  lg: 24,
  xl: 30,
  pill: 999,
} as const;

export const space = (n: number) => n * 4;

export const type = {
  display: '800' as const,
  bold: '700' as const,
  semibold: '600' as const,
  regular: '400' as const,
};

export function shadows(colors: ThemeColors) {
  return {
    card: {
      shadowColor: '#000000',
      shadowOpacity: 0.4,
      shadowRadius: 18,
      shadowOffset: { width: 0, height: 8 },
      elevation: 3,
    },
    button: {
      shadowColor: '#000000',
      shadowOpacity: 0.35,
      shadowRadius: 14,
      shadowOffset: { width: 0, height: 6 },
      elevation: 4,
    },
  } as const;
}
