import { useState } from 'react';
import { View } from 'react-native';
import { HabitRow } from '../../components/HabitRow';
import { SyncBadge } from '../../components/SyncBadge';
import { Button, Card, Chip, Empty, Input, Screen, SectionTitle, styles } from '../../components/ui';
import { create, useRecords } from '../../lib/store';

const colors = ['#22C55E', '#3B82F6', '#A855F7', '#F97316', '#EC4899', '#14B8A6'];

export default function HabitsScreen() {
  const habits = useRecords('habits').filter((h) => !h.isArchived);
  const logs = useRecords('habitLogs');
  const [name, setName] = useState('');
  const [target, setTarget] = useState(1);
  const [color, setColor] = useState(colors[0]);

  function add() {
    if (!name.trim()) return;
    create('habits', {
      name: name.trim(),
      description: null,
      frequency: 'DAILY',
      targetPerPeriod: target,
      color,
      isArchived: false,
    });
    setName('');
    setTarget(1);
  }

  return (
    <Screen title="Habits" right={<SyncBadge />}>
      <Card>
        <Input value={name} onChangeText={setName} placeholder="New habit, e.g. Morning walk" onSubmitEditing={add} />
        <View style={styles.wrap}>
          {[1, 2, 3, 5, 8].map((n) => (
            <Chip key={n} label={`${n}× a day`} selected={target === n} onPress={() => setTarget(n)} />
          ))}
        </View>
        <View style={styles.wrap}>
          {colors.map((col) => (
            <Chip key={col} label="  " color={col} selected={color === col} onPress={() => setColor(col)} />
          ))}
        </View>
        <Button label="Add habit" onPress={add} disabled={!name.trim()} />
      </Card>

      <SectionTitle>Last 7 days</SectionTitle>
      <Card style={{ gap: 18 }}>
        {habits.length ? (
          habits.map((h) => <HabitRow key={h.id} habit={h} logs={logs.filter((l) => l.habitId === h.id)} />)
        ) : (
          <Empty text="No habits yet." />
        )}
      </Card>
    </Screen>
  );
}
