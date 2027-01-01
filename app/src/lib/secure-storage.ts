import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/**
 * Small secrets (the refresh token). The phone keeps them in the Keychain / Keystore. A browser
 * has no such store, so the web app keeps them in local storage.
 */
export const secureStorage = {
  get(key: string): Promise<string | null> {
    return Platform.OS === 'web'
      ? AsyncStorage.getItem(key)
      : SecureStore.getItemAsync(key);
  },
  set(key: string, value: string): Promise<void> {
    return Platform.OS === 'web'
      ? AsyncStorage.setItem(key, value)
      : SecureStore.setItemAsync(key, value);
  },
  remove(key: string): Promise<void> {
    return Platform.OS === 'web'
      ? AsyncStorage.removeItem(key)
      : SecureStore.deleteItemAsync(key);
  },
};
