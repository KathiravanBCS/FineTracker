import { useColorScheme } from 'react-native';

const light = {
  background: '#F6F7F9',
  card: '#FFFFFF',
  text: '#111827',
  muted: '#6B7280',
  border: '#E5E7EB',
  primary: '#2563EB',
  primaryText: '#FFFFFF',
  success: '#16A34A',
  danger: '#DC2626',
  warning: '#D97706',
  chip: '#EEF2FF',
};

const dark: typeof light = {
  background: '#0B0F17',
  card: '#151B26',
  text: '#F3F4F6',
  muted: '#9CA3AF',
  border: '#263041',
  primary: '#60A5FA',
  primaryText: '#0B0F17',
  success: '#22C55E',
  danger: '#F87171',
  warning: '#FBBF24',
  chip: '#1E293B',
};

export type Colors = typeof light;

export function useColors(): Colors {
  return useColorScheme() === 'dark' ? dark : light;
}
