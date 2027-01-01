import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, Platform, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../lib/auth';
import { unlockWithBiometrics } from '../lib/biometrics';
import { usePrefs, usePrefsLoaded } from '../lib/prefs';
import { space, useColors } from '../lib/theme';
import { Logo } from './Brand';
import { T } from './ui';

/**
 * With "Unlock with fingerprint" on, the app covers itself with this screen when it opens and
 * when it comes back after the chosen time in the background. Not used on the web.
 */
export function AppLock({ children }: { children: ReactNode }) {
  const { user, signOut } = useAuth();
  const { biometricLock, lockAfter } = usePrefs();
  const prefsLoaded = usePrefsLoaded();
  const enabled = Platform.OS !== 'web' && biometricLock && !!user;
  const [locked, setLocked] = useState(true);
  const decided = useRef(false);
  const [failed, setFailed] = useState(false);
  const backgroundAt = useRef<number | null>(null);
  const prompting = useRef(false);

  const unlock = useCallback(async () => {
    if (prompting.current) return;
    prompting.current = true;
    const ok = await unlockWithBiometrics();
    prompting.current = false;
    setFailed(!ok);
    if (ok) setLocked(false);
  }, []);

  // On app start (once the saved session and settings are known): lock and ask right away. Turning
  // the setting on later, or signing in with the password, does not lock.
  useEffect(() => {
    if (user === undefined || !prefsLoaded || decided.current) return;
    decided.current = true;
    // Run after this render, so the state change does not cascade inside the effect.
    setTimeout(() => {
      if (enabled) void unlock();
      else setLocked(false);
    }, 0);
  }, [user, prefsLoaded, enabled, unlock]);

  useEffect(() => {
    if (!enabled) return;
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background') backgroundAt.current = Date.now();
      if (state === 'active' && backgroundAt.current !== null) {
        const away = (Date.now() - backgroundAt.current) / 1000;
        backgroundAt.current = null;
        if (away >= lockAfter) {
          setLocked(true);
          void unlock();
        }
      }
    });
    return () => sub.remove();
  }, [enabled, lockAfter, unlock]);

  return (
    <>
      {children}
      {enabled && locked ? <LockScreen failed={failed} onUnlock={() => void unlock()} onPassword={() => void signOut()} /> : null}
    </>
  );
}

function LockScreen({ failed, onUnlock, onPassword }: { failed: boolean; onUnlock: () => void; onPassword: () => void }) {
  const c = useColors();
  return (
    <SafeAreaView style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: c.background }}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'space-between', padding: space.xl, paddingTop: 72 }}>
        <View style={{ alignItems: 'center', gap: space.lg }}>
          <Logo size={88} />
          <T variant="display" accessibilityRole="header">
            Welcome back
          </T>
          <T variant="label">FineTracker is locked</T>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Unlock with fingerprint"
          onPress={onUnlock}
          style={({ pressed }) => ({
            width: 132,
            height: 132,
            borderRadius: 66,
            borderWidth: 2,
            borderColor: c.primary,
            backgroundColor: c.primarySoft,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: pressed ? 0.85 : 1,
          })}
        >
          <Ionicons name="finger-print" size={64} color={c.primary} />
        </Pressable>
        <View style={{ alignItems: 'center', gap: space.sm }}>
          <T weight="600">{failed ? 'Not recognised. Tap to try again' : 'Touch the fingerprint sensor'}</T>
          <T variant="label" style={{ textAlign: 'center' }}>
            Face unlock and your phone PIN work too
          </T>
        </View>
        <Pressable accessibilityRole="button" onPress={onPassword} style={{ minHeight: 48, justifyContent: 'center' }}>
          <T weight="600" color={c.primaryStrong}>
            Use password instead
          </T>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
