import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router/tabs';
import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { InTabsContext } from '../../components/keyboard';
import { useColors } from '../../lib/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

const icon =
  (name: IconName) =>
  ({ color, size }: { color: ColorValue; size: number }) => <Ionicons name={name} color={color as string} size={size} />;

export default function TabsLayout() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  return (
    <InTabsContext.Provider value>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarHideOnKeyboard: true,
          tabBarActiveTintColor: c.primary,
          tabBarInactiveTintColor: c.muted,
          tabBarStyle: {
            backgroundColor: c.card,
            borderTopColor: c.border,
            height: 64 + insets.bottom,
            paddingTop: 6,
            paddingBottom: 8 + insets.bottom,
          },
          tabBarLabelStyle: { fontSize: 12, lineHeight: 16 },
          sceneStyle: { backgroundColor: c.background },
        }}
      >
        <Tabs.Screen name="index" options={{ title: 'Today', tabBarIcon: icon('sunny-outline') }} />
        <Tabs.Screen name="money" options={{ title: 'Money', tabBarIcon: icon('wallet-outline') }} />
        <Tabs.Screen name="tasks" options={{ title: 'Plan', tabBarIcon: icon('checkbox-outline') }} />
        <Tabs.Screen name="habits" options={{ title: 'Habits', tabBarIcon: icon('repeat-outline') }} />
        <Tabs.Screen name="settings" options={{ title: 'Me', tabBarIcon: icon('person-circle-outline') }} />
      </Tabs>
    </InTabsContext.Provider>
  );
}
