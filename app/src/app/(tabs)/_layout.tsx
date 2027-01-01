import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router/tabs';
import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { InTabsContext } from '../../components/keyboard';
import { usePrefs } from '../../lib/prefs';
import { useColors } from '../../lib/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

function icon(name: IconName) {
  function TabIcon({ color, size }: { color: ColorValue; size: number }) {
    return <Ionicons name={name} color={color as string} size={size} />;
  }
  return TabIcon;
}

export default function TabsLayout() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const office = usePrefs().mode === 'OFFICE';
  // Personal: Today, Money, Plan, Habits, Me. Office: Today, Tasks, Work log, Attendance, Me.
  const personalOnly = office ? { href: null } : {};
  const officeOnly = office ? {} : { href: null };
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
        <Tabs.Screen name="money" options={{ title: 'Money', tabBarIcon: icon('wallet-outline'), ...personalOnly }} />
        <Tabs.Screen name="tasks" options={{ title: office ? 'Tasks' : 'Plan', tabBarIcon: icon('checkbox-outline') }} />
        <Tabs.Screen name="worklog" options={{ title: 'Work log', tabBarIcon: icon('document-text-outline'), ...officeOnly }} />
        <Tabs.Screen name="attendance" options={{ title: 'Attendance', tabBarIcon: icon('time-outline'), ...officeOnly }} />
        <Tabs.Screen name="habits" options={{ title: 'Habits', tabBarIcon: icon('repeat-outline'), ...personalOnly }} />
        <Tabs.Screen name="settings" options={{ title: 'Me', tabBarIcon: icon('person-circle-outline') }} />
      </Tabs>
    </InTabsContext.Provider>
  );
}
