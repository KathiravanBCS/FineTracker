import { useState } from 'react';
import { View } from 'react-native';
import { countsByDate, habitColors, HabitRow } from '../../components/HabitRow';
import { SyncBadge } from '../../components/SyncBadge';
import { confirmDelete } from '../../components/TaskRow';
import { Button, Card, Chip, Empty, Fab, Input, ProgressBar, Screen, SectionTitle, Sheet, Stat, T, styles } from '../../components/ui';
import { lastDays, todayKey } from '../../lib/dates';
import { create, remove, update, useRecords } from '../../lib/store';
import { space, useColors } from '../../lib/theme';
import type { Habit } from '../../lib/types';

export default function HabitsScreen() {
  const c = useColors();
  const allHabits = useRecords('habits');
  const habits = allHabits.filter((h) => !h.isArchived);
  const archived = allHabits.filter((h) => h.isArchived);
  const logs = useRecords('habitLogs');
  const [editing, setEditing] = useState<Habit | 'new' | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const today = todayKey();

  const logsOf = (h: Habit) => logs.filter((l) => l.habitId === h.id);
  const doneToday = habits.filter((h) => (countsByDate(logsOf(h)).get(today) ?? 0) >= h.targetPerPeriod).length;

  // Share of habit-days done over the last 7 days.
  const week = lastDays(7);
  let met = 0;
  for (const h of habits) {
    const counts = countsByDate(logsOf(h));
    for (const d of week) if ((counts.get(d) ?? 0) >= h.targetPerPeriod) met++;
  }
  const weekRate = habits.length ? met / (habits.length * 7) : 0;
  const allDone = habits.length > 0 && doneToday === habits.length;

  return (
    <Screen title="Habits" right={<SyncBadge />} fab={<Fab label="Add habit" onPress={() => setEditing('new')} />}>
      {habits.length ? (
        <Card>
          <View style={styles.grid2}>
            <View style={{ flex: 1 }}>
              <Stat label="Today" value={`${doneToday} of ${habits.length} done`} color={allDone ? c.income : undefined} />
            </View>
            <View style={{ flex: 1 }}>
              <Stat label="Last 7 days" value={`${Math.round(weekRate * 100)}%`} />
            </View>
          </View>
          <ProgressBar value={habits.length ? doneToday / habits.length : 0} color={c.income} label={`${doneToday} of ${habits.length} habits done today`} />
          {allDone ? (
            <T variant="label" weight="600" color={c.income}>
              Every habit done today. Well done!
            </T>
          ) : null}
        </Card>
      ) : null}

      <Card flush>
        {habits.length ? (
          habits.map((h, i) => <HabitRow key={h.id} habit={h} logs={logsOf(h)} onEdit={() => setEditing(h)} last={i === habits.length - 1} />)
        ) : (
          <Empty
            text="Habits are small things you want to do every day, like a morning walk or 8 glasses of water."
            action={<Button label="Add your first habit" onPress={() => setEditing('new')} />}
          />
        )}
      </Card>
      {habits.length ? (
        <T variant="label">Tap the circle to check in. Tap a past day to fix it.</T>
      ) : null}

      {archived.length ? (
        <>
          <Button variant="ghost" label={`${showArchived ? 'Hide' : 'Show'} paused habits · ${archived.length}`} onPress={() => setShowArchived(!showArchived)} />
          {showArchived ? (
            <>
              <SectionTitle>Paused</SectionTitle>
              <Card flush>
                {archived.map((h, i) => (
                  <HabitRow key={h.id} habit={h} logs={logsOf(h)} compact onEdit={() => setEditing(h)} last={i === archived.length - 1} />
                ))}
              </Card>
            </>
          ) : null}
        </>
      ) : null}

      {editing ? <HabitSheet habit={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} /> : null}
    </Screen>
  );
}

const suggestions = ['Morning walk', 'Drink water', 'Read 20 minutes', 'No sugar', 'Meditate', 'Sleep by 11'];

function HabitSheet({ habit, onClose }: { habit?: Habit; onClose: () => void }) {
  const [name, setName] = useState(habit?.name ?? '');
  const [target, setTarget] = useState(habit?.targetPerPeriod ?? 1);
  const [color, setColor] = useState(habit?.color ?? habitColors[0]);
  const allLogs = useRecords('habitLogs');

  function save() {
    if (!name.trim()) return;
    if (habit) update('habits', habit.id, { name: name.trim(), targetPerPeriod: target, color });
    else
      create('habits', {
        name: name.trim(),
        description: null,
        frequency: 'DAILY',
        targetPerPeriod: target,
        color,
        isArchived: false,
      });
    onClose();
  }

  return (
    <Sheet visible onClose={onClose} title={habit ? 'Edit habit' : 'New habit'} footer={<Button label="Save" onPress={save} disabled={!name.trim()} />}>
      <Input label="Habit" value={name} onChangeText={setName} placeholder="Morning walk" autoFocus={!habit} />
      {!habit ? (
        <View style={styles.wrap}>
          {suggestions.map((s) => (
            <Chip key={s} label={s} selected={name === s} onPress={() => setName(s)} />
          ))}
        </View>
      ) : null}
      <View style={{ gap: space.sm }}>
        <T variant="label">How many times a day</T>
        <View style={styles.wrap}>
          {[1, 2, 3, 5, 8].map((n) => (
            <Chip key={n} label={n === 1 ? 'Once' : `${n} times`} selected={target === n} onPress={() => setTarget(n)} />
          ))}
        </View>
      </View>
      <View style={{ gap: space.sm }}>
        <T variant="label">Colour</T>
        <View style={styles.wrap}>
          {habitColors.map((col, i) => (
            <Chip key={col} label={`${i + 1}`} color={col} selected={color === col} onPress={() => setColor(col)} />
          ))}
        </View>
      </View>
      {habit ? (
        <View style={styles.grid2}>
          <Button
            style={{ flex: 1 }}
            variant="secondary"
            label={habit.isArchived ? 'Resume' : 'Pause'}
            onPress={() => {
              update('habits', habit.id, { isArchived: !habit.isArchived });
              onClose();
            }}
          />
          <Button
            style={{ flex: 1 }}
            variant="danger"
            label="Delete"
            onPress={() =>
              confirmDelete(`${habit.name} and its history`, () => {
                allLogs.filter((l) => l.habitId === habit.id).forEach((l) => remove('habitLogs', l.id));
                remove('habits', habit.id);
                onClose();
              })
            }
          />
        </View>
      ) : null}
    </Sheet>
  );
}
