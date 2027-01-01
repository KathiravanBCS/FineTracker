import { Ionicons } from '@expo/vector-icons';
import { Alert, Platform, Pressable, View } from 'react-native';
import { formatDay, todayKey } from '../lib/dates';
import { update } from '../lib/store';
import { space, useColors } from '../lib/theme';
import type { Task, TaskCategory } from '../lib/types';
import { T } from './ui';

export function confirmDelete(what: string, onConfirm: () => void) {
  if (Platform.OS === 'web') {
    // window.confirm is the web's own dialog; it is clear and accessible.
    if (typeof window === 'undefined' || window.confirm(`Delete ${what}?`)) onConfirm();
    return;
  }
  Alert.alert(`Delete ${what}?`, undefined, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: onConfirm },
  ]);
}

export const taskCategoryLabels: Record<TaskCategory, string> = {
  PERSONAL: 'Personal',
  HOME: 'Home',
  WORK: 'Work',
  MONEY: 'Money',
};

export function toggleTask(task: Task) {
  const done = task.status === 'DONE';
  update('tasks', task.id, { status: done ? 'TODO' : 'DONE', completedAt: done ? null : new Date().toISOString() });
}

/** A task with a big checkbox. Tapping the text opens it (onPress). */
export function TaskRow({ task, last, onPress, showDate }: { task: Task; last?: boolean; onPress?: () => void; showDate?: boolean }) {
  const c = useColors();
  const done = task.status === 'DONE';
  const today = todayKey();
  const overdue = !done && task.dueDate !== null && task.dueDate < today;

  const meta = [
    done && task.completedAt
      ? `Done at ${new Date(task.completedAt).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}`
      : overdue && task.dueDate
        ? `Was due ${formatDay(task.dueDate)}`
        : showDate && task.dueDate
          ? task.dueDate === today
            ? 'Today'
            : formatDay(task.dueDate)
          : null,
    !done && task.dueTime ? task.dueTime : null,
    task.category ? taskCategoryLabels[task.category] : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.sm,
        minHeight: 60,
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: c.border,
      }}
    >
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done }}
        accessibilityLabel={task.title}
        onPress={() => toggleTask(task)}
        style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginLeft: -10 }}
      >
        <Ionicons name={done ? 'checkbox' : 'square-outline'} size={26} color={done ? c.primary : c.borderStrong} />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityHint="Opens the task"
        onPress={onPress}
        style={{ flex: 1, minWidth: 0, minHeight: 44, justifyContent: 'center' }}
      >
        <T color={done ? c.faint : c.text} style={done ? { textDecorationLine: 'line-through' } : null} numberOfLines={2}>
          {task.title}
        </T>
        {meta ? (
          <T variant="label" color={overdue ? c.danger : undefined}>
            {meta}
          </T>
        ) : null}
      </Pressable>
      {task.priority === 'HIGH' && !done ? (
        <View style={{ backgroundColor: c.dangerSoft, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 }}>
          <T variant="small" weight="600" color={c.danger}>
            High
          </T>
        </View>
      ) : null}
    </View>
  );
}
