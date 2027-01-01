import { Ionicons } from '@expo/vector-icons';
import { Alert, Platform, Pressable, Text, View } from 'react-native';
import { formatDay, todayKey } from '../lib/dates';
import { remove, update } from '../lib/store';
import { useColors } from '../lib/theme';
import type { Task } from '../lib/types';

export function confirmDelete(what: string, onConfirm: () => void) {
  if (Platform.OS === 'web') {
    onConfirm();
    return;
  }
  Alert.alert(`Delete ${what}?`, undefined, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: onConfirm },
  ]);
}

export function TaskRow({ task }: { task: Task }) {
  const c = useColors();
  const done = task.status === 'DONE';
  const overdue = !done && task.dueDate !== null && task.dueDate < todayKey();
  const priorityColor = task.priority === 'HIGH' ? c.danger : task.priority === 'LOW' ? c.muted : c.warning;

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Pressable
        accessibilityLabel={done ? 'Mark as not done' : 'Mark as done'}
        onPress={() => update('tasks', task.id, { status: done ? 'TODO' : 'DONE', completedAt: done ? null : new Date().toISOString() })}
        hitSlop={8}
      >
        <Ionicons name={done ? 'checkmark-circle' : 'ellipse-outline'} size={26} color={done ? c.success : c.muted} />
      </Pressable>
      <View style={{ flex: 1 }}>
        <Text style={{ color: done ? c.muted : c.text, fontSize: 16, textDecorationLine: done ? 'line-through' : 'none' }}>
          {task.title}
        </Text>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 2 }}>
          <Text style={{ color: priorityColor, fontSize: 12 }}>{task.priority.toLowerCase()}</Text>
          {task.dueDate ? (
            <Text style={{ color: overdue ? c.danger : c.muted, fontSize: 12 }}>
              {task.dueDate === todayKey() ? 'today' : formatDay(task.dueDate)}
              {overdue ? ' · overdue' : ''}
            </Text>
          ) : null}
        </View>
      </View>
      <Pressable accessibilityLabel="Delete task" hitSlop={8} onPress={() => confirmDelete('this task', () => remove('tasks', task.id))}>
        <Ionicons name="trash-outline" size={18} color={c.muted} />
      </Pressable>
    </View>
  );
}
