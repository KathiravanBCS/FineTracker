import { Ionicons } from '@expo/vector-icons';
import { Pressable, Text } from 'react-native';
import { sync, useStore } from '../lib/store';
import { useColors } from '../lib/theme';

/** Shows whether everything is synced; tap to sync now. */
export function SyncBadge() {
  const c = useColors();
  const syncing = useStore((s) => s.syncing);
  const error = useStore((s) => s.syncError);
  const pending = useStore((s) =>
    Object.values(s.tables).reduce(
      (n, rows) => n + Object.values(rows).filter((r) => (r as { _dirty?: boolean })._dirty).length,
      0,
    ),
  );

  const label = syncing ? 'Syncing' : error ? 'Offline' : pending ? `${pending} to sync` : 'Synced';
  const color = error ? c.warning : pending || syncing ? c.muted : c.success;

  return (
    <Pressable onPress={() => void sync()} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <Ionicons name={error ? 'cloud-offline-outline' : 'cloud-done-outline'} size={18} color={color} />
      <Text style={{ color, fontSize: 13 }}>{label}</Text>
    </Pressable>
  );
}
