import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

/**
 * Settings kept on this device only (not synced): theme, app mode, fingerprint lock, office hours
 * and the voice language. Each phone or browser can choose its own.
 */
export type ThemePreference = 'system' | 'light' | 'dark';
export type AppMode = 'PERSONAL' | 'OFFICE';
export type VoiceLanguage = 'auto' | 'en' | 'ta';

export interface Prefs {
  theme: ThemePreference;
  mode: AppMode;
  /** Ask for fingerprint / face unlock when the app opens. */
  biometricLock: boolean;
  /** Seconds in the background before the app locks again. */
  lockAfter: number;
  /** HH:MM */
  officeStart: string;
  /** HH:MM */
  officeEnd: string;
  voiceLanguage: VoiceLanguage;
}

const defaults: Prefs = {
  theme: 'system',
  mode: 'PERSONAL',
  biometricLock: false,
  lockAfter: 60,
  officeStart: '09:30',
  officeEnd: '18:30',
  voiceLanguage: 'auto',
};

const key = 'finetracker.prefs';
let prefs: Prefs = defaults;
let loaded = false;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Reads saved settings once at app start. */
export async function loadPrefs(): Promise<void> {
  try {
    const saved = await AsyncStorage.getItem(key);
    if (saved) prefs = { ...defaults, ...(JSON.parse(saved) as Partial<Prefs>) };
  } catch {
    prefs = defaults;
  }
  loaded = true;
  listeners.forEach((l) => l());
}

export function setPref<K extends keyof Prefs>(name: K, value: Prefs[K]): void {
  prefs = { ...prefs, [name]: value };
  listeners.forEach((l) => l());
  void AsyncStorage.setItem(key, JSON.stringify(prefs));
}

export function getPrefs(): Prefs {
  return prefs;
}

export function usePrefs(): Prefs {
  return useSyncExternalStore(subscribe, () => prefs, () => prefs);
}

export function usePrefsLoaded(): boolean {
  return useSyncExternalStore(subscribe, () => loaded, () => loaded);
}

/** Office hours as minutes: the target length of a work day. */
export function targetMinutes(p: Prefs = prefs): number {
  const [sh, sm] = p.officeStart.split(':').map(Number);
  const [eh, em] = p.officeEnd.split(':').map(Number);
  const minutes = eh * 60 + em - (sh * 60 + sm);
  return minutes > 0 ? minutes : 9 * 60;
}
