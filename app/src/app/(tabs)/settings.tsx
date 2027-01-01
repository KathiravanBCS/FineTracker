import { Text } from 'react-native';
import { Button, Card, Screen, SectionTitle } from '../../components/ui';
import { useAuth } from '../../lib/auth';
import { API_URL } from '../../lib/config';
import { sync, useStore } from '../../lib/store';
import { useColors } from '../../lib/theme';

export default function SettingsScreen() {
  const c = useColors();
  const { user, signOut } = useAuth();
  const syncing = useStore((s) => s.syncing);
  const lastSyncedAt = useStore((s) => s.lastSyncedAt);
  const syncError = useStore((s) => s.syncError);

  return (
    <Screen title="Me">
      <Card>
        <Text style={{ color: c.text, fontSize: 18, fontWeight: '600' }}>{user?.name ?? 'Your account'}</Text>
        <Text style={{ color: c.muted }}>{user?.email ?? user?.phoneNumber}</Text>
      </Card>

      <SectionTitle>Sync</SectionTitle>
      <Card>
        <Text style={{ color: c.text }}>
          {lastSyncedAt ? `Last synced ${new Date(lastSyncedAt).toLocaleString()}` : 'Not synced yet'}
        </Text>
        {syncError ? <Text style={{ color: c.warning }}>{syncError}</Text> : null}
        <Text style={{ color: c.muted, fontSize: 12 }}>Server: {API_URL}</Text>
        <Button label="Sync now" onPress={() => void sync()} loading={syncing} variant="ghost" />
      </Card>

      <Button label="Sign out" variant="danger" onPress={() => void signOut()} />
    </Screen>
  );
}
