import { useColorScheme } from 'react-native';
import { usePrefs } from './prefs';

/**
 * Design tokens from the screen designs. Text colours are checked for at least 4.5:1 contrast on
 * both `background` and `card`; colours that carry meaning (income, owed, danger) always come with
 * an icon, a sign or a word too.
 */
const light = {
  background: '#F6F7F9',
  card: '#FFFFFF',
  cardMuted: '#F1F3F6',
  text: '#111827',
  /** Secondary text: 7.5:1 on white. */
  muted: '#4B5563',
  /** Placeholder and done text: 4.8:1 on white. */
  faint: '#6B7280',
  border: '#E5E7EB',
  /** Borders of inputs and chips: 3:1 against white for non-text contrast. */
  borderStrong: '#949BA6',
  track: '#EEF2F7',
  primary: '#2563EB',
  primaryStrong: '#1D4ED8',
  primarySoft: '#EFF6FF',
  primaryText: '#FFFFFF',
  hero: '#1E3A8A',
  heroText: '#FFFFFF',
  heroMuted: '#DBEAFE',
  income: '#15803D',
  incomeSoft: '#F0FDF4',
  owed: '#C2410C',
  owedStrong: '#7C2D12',
  owedSoft: '#FFF7ED',
  owedBorder: '#FED7AA',
  success: '#15803D',
  danger: '#B91C1C',
  dangerSoft: '#FEF2F2',
  warning: '#B45309',
  chip: '#EEF2FF',
  segment: '#E9EBEF',
  shadow: '#111827',
};

const dark: typeof light = {
  background: '#0B0F17',
  card: '#151B26',
  cardMuted: '#1C2431',
  text: '#F3F4F6',
  muted: '#A8B0BD',
  faint: '#8B94A3',
  border: '#263041',
  borderStrong: '#5B6678',
  track: '#263041',
  primary: '#60A5FA',
  primaryStrong: '#93C5FD',
  primarySoft: '#172554',
  primaryText: '#0B0F17',
  hero: '#1E3A8A',
  heroText: '#FFFFFF',
  heroMuted: '#DBEAFE',
  income: '#4ADE80',
  incomeSoft: '#052E16',
  owed: '#FB923C',
  owedStrong: '#FED7AA',
  owedSoft: '#2A1608',
  owedBorder: '#7C2D12',
  success: '#22C55E',
  danger: '#F87171',
  dangerSoft: '#2A1010',
  warning: '#FBBF24',
  chip: '#1E293B',
  segment: '#1C2431',
  shadow: '#000000',
};

export type Colors = typeof light;

/** 'light' or 'dark': the user's choice in Me > Appearance, or the phone's setting for System. */
export function useScheme(): 'light' | 'dark' {
  const system = useColorScheme();
  const { theme } = usePrefs();
  if (theme === 'light' || theme === 'dark') return theme;
  return system === 'dark' ? 'dark' : 'light';
}

export function useColors(): Colors {
  return useScheme() === 'dark' ? dark : light;
}

/** Spacing on a 4/8 px grid. */
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

/** Four text sizes and two weights (plus 12 px for tab and chip labels). */
export const type = {
  display: { fontSize: 28, fontWeight: '600', letterSpacing: -0.4 },
  title: { fontSize: 17, fontWeight: '600' },
  body: { fontSize: 15, fontWeight: '400' },
  label: { fontSize: 13, fontWeight: '400' },
  small: { fontSize: 12, fontWeight: '400' },
} as const;

export const radius = { sm: 10, md: 14, lg: 16, xl: 24, pill: 999 } as const;

/** Smallest touch target (Apple HIG 44 pt, Material 48 dp). */
export const minTouch = 44;
