import { Stack } from 'expo-router';
import { useColors } from '../../../lib/theme';

export default function MoneyLayout() {
  const c = useColors();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: c.background },
        // Switching between Overview, Loans, People and Budgets should feel like tabs, not pushes.
        animation: 'none',
      }}
    >
      <Stack.Screen name="loan/[id]" options={{ animation: 'default' }} />
      <Stack.Screen name="person/[id]" options={{ animation: 'default' }} />
      <Stack.Screen name="transactions" options={{ animation: 'default' }} />
    </Stack>
  );
}
