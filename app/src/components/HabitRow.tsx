import { Ionicons } from '@expo/vector-icons';
import { Pressable, View } from 'react-native';
import { formatLongDay, lastDays, shortDay, todayKey } from '../lib/dates';
import { create, remove, update } from '../lib/store';
import { radius, space, useColors } from '../lib/theme';
import type { Habit, HabitLog } from '../lib/types';
import { T } from './ui';

/** Habit colours. All are dark enough for a white tick (at least 4.5:1). */
export const habitColors = ['#15803D', '#1D4ED8', '#7E22CE', '#C2410C', '#BE185D', '#0F766E'];

/** Current run of days (ending today or yesterday) where the daily target was met. */
export function streak(countByDate: Map<string, number>, target: number): number {
  const days = lastDays(366).reverse();
  const met = (d: string) => (countByDate.get(d) ?? 0) >= target;
  const start = met(days[0]) ? 0 : 1;
  let count = 0;
  for (let i = start; i < days.length && met(days[i]); i++) count++;
  return count;
}

export function countsByDate(logs: HabitLog[]) {
  const map = new Map<string, number>();
  for (const log of logs) map.set(log.logDate, (map.get(log.logDate) ?? 0) + log.count);
  return map;
}

/** One check-in: adds 1 up to the target; tapping a finished day clears it. */
export function checkIn(habit: Habit, logs: HabitLog[], date: string) {
  const existing = logs.filter((l) => l.logDate === date);
  const total = existing.reduce((n, l) => n + l.count, 0);
  if (total >= habit.targetPerPeriod) existing.forEach((l) => remove('habitLogs', l.id));
  else if (existing.length) update('habitLogs', existing[0].id, { count: existing[0].count + 1 });
  else create('habitLogs', { habitId: habit.id, logDate: date, count: 1, note: null });
}

/**
 * A habit card: name, streak, the last 7 days, and one big button for today.
 * compact hides the week (used on Today).
 */
export function HabitRow({
  habit,
  logs,
  compact = false,
  onEdit,
  last,
}: {
  habit: Habit;
  logs: HabitLog[];
  compact?: boolean;
  onEdit?: () => void;
  last?: boolean;
}) {
  const c = useColors();
  const color = habit.color ?? habitColors[0];
  const today = todayKey();
  const counts = countsByDate(logs);
  const todayCount = counts.get(today) ?? 0;
  const target = habit.targetPerPeriod;
  const doneToday = todayCount >= target;
  const days = streak(counts, target);
  const counter = target > 1;

  const subtitle = [
    counter ? `${Math.min(todayCount, target)} of ${target} today` : doneToday ? 'Done today' : 'Not done yet',
    days ? `${days} day streak` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <View
      style={{
        gap: space.md,
        paddingVertical: space.md,
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: c.border,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <View style={{ width: 4, alignSelf: 'stretch', borderRadius: 2, backgroundColor: color }} />
        <Pressable
          accessibilityRole={onEdit ? 'button' : undefined}
          accessibilityHint={onEdit ? 'Opens the habit' : undefined}
          disabled={!onEdit}
          onPress={onEdit}
          style={{ flex: 1, minWidth: 0, minHeight: 44, justifyContent: 'center' }}
        >
          <T weight="600" numberOfLines={1}>
            {habit.name}
          </T>
          <T variant="label" color={doneToday ? c.income : undefined}>
            {subtitle}
          </T>
        </Pressable>
        {days >= 3 ? (
          <View accessible accessibilityLabel={`${days} day streak`} style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
            <Ionicons name="flame" size={16} color={c.owed} />
            <T variant="label" weight="600" numeric color={c.owed}>
              {days}
            </T>
          </View>
        ) : null}
        <Pressable
          accessibilityRole={counter ? 'button' : 'checkbox'}
          accessibilityState={counter ? undefined : { checked: doneToday }}
          accessibilityLabel={
            counter
              ? doneToday
                ? `${habit.name} done, ${todayCount} of ${target}. Tap to clear`
                : `Add one to ${habit.name}, ${todayCount} of ${target}`
              : `${habit.name} done today`
          }
          onPress={() => checkIn(habit, logs, today)}
          style={({ pressed }) => ({
            minWidth: 52,
            height: 52,
            paddingHorizontal: counter && !doneToday ? space.md : 0,
            borderRadius: 26,
            alignItems: 'center',
            justifyContent: 'center',
            flexDirection: 'row',
            gap: 4,
            backgroundColor: doneToday ? color : c.card,
            borderWidth: 2,
            borderColor: doneToday ? color : c.borderStrong,
            opacity: pressed ? 0.8 : 1,
            transform: [{ scale: pressed ? 0.96 : 1 }],
          })}
        >
          {doneToday ? (
            <Ionicons name="checkmark" size={26} color="#FFFFFF" />
          ) : counter ? (
            <>
              <Ionicons name="add" size={18} color={c.text} />
              <T weight="600" numeric>
                {todayCount}/{target}
              </T>
            </>
          ) : null}
        </Pressable>
      </View>

      {compact ? null : (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingLeft: space.lg }}>
          {lastDays(7).map((day) => {
            const n = counts.get(day) ?? 0;
            const full = n >= target;
            const partial = n > 0 && !full;
            const isToday = day === today;
            return (
              <Pressable
                key={day}
                accessibilityRole="button"
                accessibilityLabel={`${formatLongDay(day)}: ${full ? 'done' : partial ? `${n} of ${target}` : 'not done'}. Tap to change`}
                onPress={() => checkIn(habit, logs, day)}
                style={{ alignItems: 'center', gap: space.xs, minWidth: 40, minHeight: 44 }}
              >
                <T variant="small" weight={isToday ? '600' : '400'} color={isToday ? c.text : c.muted}>
                  {shortDay(day)}
                </T>
                <View
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: radius.sm,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: full ? color : partial ? c.cardMuted : 'transparent',
                    borderWidth: full ? 0 : 1.5,
                    borderColor: partial ? color : c.border,
                  }}
                >
                  {full ? <Ionicons name="checkmark" size={16} color="#FFFFFF" /> : partial ? <T variant="small" numeric>{n}</T> : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}
