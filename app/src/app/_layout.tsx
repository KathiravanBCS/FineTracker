import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppLock } from '../components/AppLock';
import { AuthProvider, useAuth } from '../lib/auth';
import { loadPrefs, usePrefsLoaded } from '../lib/prefs';
import { useColors, useScheme } from '../lib/theme';

function RootStack() {
  const { user } = useAuth();
  const c = useColors();
  const prefsLoaded = usePrefsLoaded();

  if (user === undefined || !prefsLoaded) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: c.background }}>
        <ActivityIndicator color={c.primary} />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.background } }}>
      <Stack.Protected guard={!!user}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="add-entry" options={{ presentation: 'modal' }} />
        <Stack.Screen name="loan-form" options={{ presentation: 'modal' }} />
      </Stack.Protected>
      <Stack.Protected guard={!user}>
        <Stack.Screen name="login" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const scheme = useScheme();
  useEffect(() => {
    void loadPrefs();
  }, []);

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
        <AppLock>
          <RootStack />
        </AppLock>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
