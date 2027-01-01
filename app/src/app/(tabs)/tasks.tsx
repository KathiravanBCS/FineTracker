import { useState } from 'react';
import { Text, View } from 'react-native';
import { SyncBadge } from '../../components/SyncBadge';
import { TaskRow } from '../../components/TaskRow';
import { Button, Card, Chip, Empty, Input, Screen, SectionTitle, styles } from '../../components/ui';
import { todayKey } from '../../lib/dates';
import { create, useRecords } from '../../lib/store';
import { useColors } from '../../lib/theme';
import type { TaskPriority } from '../../lib/types';

const dueOptions = [
  { label: 'No date', days: null },
  { label: 'Today', days: 0 },
  { label: 'Tomorrow', days: 1 },
  { label: 'Next week', days: 7 },
] as const;

export default function TasksScreen() {
  const c = useColors();
  const tasks = useRecords('tasks');
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('MEDIUM');
  const [due, setDue] = useState<number | null>(0);
  const [showDone, setShowDone] = useState(false);

  function add() {
    if (!title.trim()) return;
    const now = new Date();
    create('tasks', {
      title: title.trim(),
      notes: null,
      status: 'TODO',
      priority,
      dueDate: due === null ? null : todayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + due)),
      completedAt: null,
    });
    setTitle('');
  }

  const order = { HIGH: 0, MEDIUM: 1, LOW: 2 };
  const open = tasks
    .filter((t) => t.status !== 'DONE')
    .sort((a, b) => (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999') || order[a.priority] - order[b.priority]);
  const done = tasks
    .filter((t) => t.status === 'DONE')
    .sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''));

  return (
    <Screen title="Tasks" right={<SyncBadge />}>
      <Card>
        <Input value={title} onChangeText={setTitle} placeholder="Add a task" onSubmitEditing={add} returnKeyType="done" />
        <View style={styles.wrap}>
          {dueOptions.map((o) => (
            <Chip key={o.label} label={o.label} selected={due === o.days} onPress={() => setDue(o.days)} />
          ))}
        </View>
        <View style={styles.wrap}>
          {(['LOW', 'MEDIUM', 'HIGH'] as const).map((p) => (
            <Chip key={p} label={p.toLowerCase()} selected={priority === p} onPress={() => setPriority(p)} />
          ))}
        </View>
        <Button label="Add task" onPress={add} disabled={!title.trim()} />
      </Card>

      <SectionTitle>To do ({open.length})</SectionTitle>
      <Card>{open.length ? open.map((t) => <TaskRow key={t.id} task={t} />) : <Empty text="All clear." />}</Card>

      <Text onPress={() => setShowDone(!showDone)} style={{ color: c.primary, marginTop: 8 }}>
        {showDone ? 'Hide' : 'Show'} completed ({done.length})
      </Text>
      {showDone && done.length ? <Card>{done.map((t) => <TaskRow key={t.id} task={t} />)}</Card> : null}
    </Screen>
  );
}
