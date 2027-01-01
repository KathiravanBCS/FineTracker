import * as LocalAuthentication from 'expo-local-authentication';
import { Platform } from 'react-native';

export type BiometricSupport = 'ready' | 'not-enrolled' | 'no-hardware' | 'web';

/** Whether this device can unlock with a fingerprint or face. The web has no such lock. */
export async function biometricSupport(): Promise<BiometricSupport> {
  if (Platform.OS === 'web') return 'web';
  try {
    if (!(await LocalAuthentication.hasHardwareAsync())) return 'no-hardware';
    if (!(await LocalAuthentication.isEnrolledAsync())) return 'not-enrolled';
    return 'ready';
  } catch {
    return 'no-hardware';
  }
}

/** Shows the phone's fingerprint / face prompt. The phone PIN works as a fallback. */
export async function unlockWithBiometrics(reason = 'Unlock FineTracker'): Promise<boolean> {
  try {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: reason,
      cancelLabel: 'Cancel',
      fallbackLabel: 'Use phone PIN',
    });
    return result.success;
  } catch {
    return false;
  }
}
