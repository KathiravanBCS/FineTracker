import NetInfo from '@react-native-community/netinfo';
import { Platform } from 'react-native';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  api,
  clearSession,
  getStoredRefreshToken,
  NetworkError,
  refreshSession,
  saveSession,
  setSignedOutHandler,
} from './api';
import { secureStorage } from './secure-storage';
import { closeStore, openStore, sync } from './store';
import type { AuthResponse, AuthUser } from './types';

const userKey = 'finetracker.user';

interface AuthContextValue {
  /** undefined while the saved session is being loaded. */
  user: AuthUser | null | undefined;
  signIn(identifier: string, password: string): Promise<void>;
  register(input: { name?: string; email?: string; phoneNumber?: string; password: string }): Promise<void>;
  signOut(): Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const deviceName = `FineTracker ${Platform.OS}`;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null | undefined>(undefined);

  const startSession = useCallback(async (session: AuthResponse) => {
    await saveSession(session);
    await secureStorage.set(userKey, JSON.stringify(session.user));
    await openStore(session.user.id);
    setUser(session.user);
    void sync();
  }, []);

  const forget = useCallback(async () => {
    await clearSession();
    await secureStorage.remove(userKey);
    await closeStore();
    setUser(null);
  }, []);

  // App start: reopen the saved session. Offline, the app still opens with the local copy.
  useEffect(() => {
    setSignedOutHandler(() => void forget());

    void (async () => {
      const [refreshToken, savedUser] = await Promise.all([
        getStoredRefreshToken(),
        secureStorage.get(userKey),
      ]);

      if (!refreshToken || !savedUser) {
        setUser(null);
        return;
      }

      const cached = JSON.parse(savedUser) as AuthUser;
      await openStore(cached.id);
      setUser(cached);

      try {
        if (await refreshSession()) {
          const fresh = await api<AuthUser>('/auth/me');
          await secureStorage.set(userKey, JSON.stringify(fresh));
          setUser(fresh);
          void sync();
        }
      } catch (error) {
        if (!(error instanceof NetworkError)) console.warn(error);
      }
    })();
  }, [forget]);

  // Sync when the network comes back and every minute while the app is open.
  useEffect(() => {
    if (!user) return;
    const unsubscribe = NetInfo.addEventListener((net) => {
      if (net.isConnected) void sync();
    });
    const timer = setInterval(() => void sync(), 60_000);
    return () => {
      unsubscribe();
      clearInterval(timer);
    };
  }, [user]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      async signIn(identifier, password) {
        await startSession(
          await api<AuthResponse>('/auth/login', {
            method: 'POST',
            auth: false,
            body: { identifier, password, deviceName },
          }),
        );
      },
      async register(input) {
        await startSession(
          await api<AuthResponse>('/auth/register', {
            method: 'POST',
            auth: false,
            body: { ...input, deviceName },
          }),
        );
      },
      async signOut() {
        // Push what is left first, so nothing made offline is lost.
        await sync().catch(() => undefined);
        const refreshToken = await getStoredRefreshToken();
        if (refreshToken) {
          await api('/auth/logout', { method: 'POST', auth: false, body: { refreshToken } }).catch(
            () => undefined,
          );
        }
        await forget();
      },
    }),
    [user, startSession, forget],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
