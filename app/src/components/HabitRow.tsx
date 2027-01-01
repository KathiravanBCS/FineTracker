import { Ionicons } from '@expo/vector-icons';
import { Pressable, Text, View } from 'react-native';
import { lastDays, shortDay, todayKey } from '../lib/dates';
import { create, remove, update } from '../lib/store';
import { useColors } from '../lib/theme';
import type { Habit, HabitLog } from '../lib/types';
import { confirmDelete } from './TaskRow';

/** Current run of days (ending today or yesterday) with at least one check-in. */
export function streak(logDates: Set<string>): number {
  const days = lastDays(366).reverse();
  const start = logDates.has(days[0]) ? 0 : 1;
  let count = 0;
  for (let i = start; i < days.length && logDates.has(days[i]); i++) count++;
  return count;
}

export function HabitRow({ habit, logs, showWeek = true }: { habit: Habit; logs: HabitLog[]; showWeek?: boolean }) {
  const c = useColors();
  const color = habit.color ?? c.success;
  const today = todayKey();
  const byDate = new Map<string, HabitLog[]>();
  for (const log of logs) byDate.set(log.logDate, [...(byDate.get(log.logDate) ?? []), log]);
  const todayCount = (byDate.get(today) ?? []).reduce((n, l) => n + l.count, 0);
  const doneToday = todayCount >= habit.targetPerPeriod;

  function toggle(date: string) {
    const existing = byDate.get(date) ?? [];
    if (existing.length && existing.reduce((n, l) => n + l.count, 0) >= habit.targetPerPeriod) {
      existing.forEach((l) => remove('habitLogs', l.id));
    } else if (existing.length) {
      update('habitLogs', existing[0].id, { count: existing[0].count + 1 });
    } else {
      create('habitLogs', { habitId: habit.id, logDate: date, count: 1, note: null });
    }
  }

  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Pressable accessibilityLabel={`Check in ${habit.name} today`} onPress={() => toggle(today)} hitSlop={8}>
          <Ionicons name={doneToday ? 'checkmark-circle' : 'ellipse-outline'} size={28} color={doneToday ? color : c.muted} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={{ color: c.text, fontSize: 16 }}>{habit.name}</Text>
          <Text style={{ color: c.muted, fontSize: 12 }}>
            {habit.targetPerPeriod > 1 ? `${todayCount}/${habit.targetPerPeriod} today · ` : ''}
            {streak(new Set(logs.map((l) => l.logDate)))} day streak
          </Text>
        </View>
        {showWeek ? (
          <Pressable accessibilityLabel="Delete habit" hitSlop={8} onPress={() => confirmDelete(habit.name, () => remove('habits', habit.id))}>
            <Ionicons name="trash-outline" size={18} color={c.muted} />
          </Pressable>
        ) : null}
      </View>
      {showWeek ? (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingLeft: 40 }}>
          {lastDays(7).map((day) => {
            const done = byDate.has(day);
            return (
              <Pressable key={day} onPress={() => toggle(day)} style={{ alignItems: 'center', gap: 4 }}>
                <Text style={{ color: c.muted, fontSize: 11 }}>{shortDay(day)}</Text>
                <View
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 12,
                    backgroundColor: done ? color : 'transparent',
                    borderWidth: 1.5,
                    borderColor: done ? color : c.border,
                  }}
                />
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}
