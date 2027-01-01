import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { SyncBadge } from '../../components/SyncBadge';
import { TaskRow, taskCategoryLabels } from '../../components/TaskRow';
import { TaskSheet } from '../../components/TaskSheet';
import { Card, Chip, Empty, Screen, SectionTitle, T, styles } from '../../components/ui';
import { formatLongDay, todayKey, weekOf } from '../../lib/dates';
import { inMode } from '../../lib/office';
import { usePrefs } from '../../lib/prefs';
import { create, useRecords } from '../../lib/store';
import { radius, space, type, useColors } from '../../lib/theme';
import type { Task, TaskCategory } from '../../lib/types';

const priorityOrder = { HIGH: 0, MEDIUM: 1, LOW: 2 };

function byTime(a: Task, b: Task) {
  return (
    (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999') ||
    (a.dueTime ?? '99').localeCompare(b.dueTime ?? '99') ||
    priorityOrder[a.priority] - priorityOrder[b.priority]
  );
}

export default function PlanScreen() {
  const c = useColors();
  const today = todayKey();
  const mode = usePrefs().mode;
  const office = mode === 'OFFICE';
  // Personal and office tasks never mix: each mode shows its own.
  const tasks = useRecords('tasks').filter((t) => inMode(t, mode));
  const [day, setDay] = useState(today);
  const [category, setCategory] = useState<TaskCategory | 'ALL'>('ALL');
  const [quick, setQuick] = useState('');
  const [editing, setEditing] = useState<Task | 'new' | null>(null);
  const [showDone, setShowDone] = useState(false);

  const week = weekOf(day);
  const filtered = tasks.filter((t) => category === 'ALL' || t.category === category);
  const open = filtered.filter((t) => t.status !== 'DONE');
  const isToday = day === today;

  // Today's view also shows overdue work and work without a date; other days show only that day.
  const overdue = isToday ? open.filter((t) => t.dueDate !== null && t.dueDate < today).sort(byTime) : [];
  const onDay = open.filter((t) => t.dueDate === day).sort(byTime);
  const later = isToday ? open.filter((t) => t.dueDate !== null && t.dueDate > today).sort(byTime).slice(0, 10) : [];
  const someday = isToday ? open.filter((t) => t.dueDate === null).sort(byTime) : [];
  const doneOnDay = filtered
    .filter((t) => t.status === 'DONE' && (t.dueDate === day || (t.completedAt && todayKey(new Date(t.completedAt)) === day)))
    .sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''));

  const openCountByDay = new Map<string, number>();
  for (const t of open) if (t.dueDate) openCountByDay.set(t.dueDate, (openCountByDay.get(t.dueDate) ?? 0) + 1);

  function quickAdd() {
    if (!quick.trim()) return;
    create('tasks', {
      title: quick.trim(),
      notes: null,
      status: 'TODO',
      priority: 'MEDIUM',
      dueDate: day,
      dueTime: null,
      category: category === 'ALL' ? (office ? 'WORK' : null) : category,
      workspace: mode,
      completedAt: null,
    });
    setQuick('');
  }

  const group = (title: string, list: Task[], opts?: { color?: string; showDate?: boolean }) =>
    list.length ? (
      <>
        <SectionTitle>
          <T variant="label" weight="600" color={opts?.color}>
            {title} · {list.length}
          </T>
        </SectionTitle>
        <Card flush>
          {list.map((t, i) => (
            <TaskRow key={t.id} task={t} last={i === list.length - 1} onPress={() => setEditing(t)} showDate={opts?.showDate} />
          ))}
        </Card>
      </>
    ) : null;

  return (
    <Screen
      title={office ? 'Office tasks' : 'Plan'}
      subtitle={formatLongDay(day)}
      right={<SyncBadge />}
      footer={
        <View style={[styles.inputBox, { flex: 1, borderColor: c.borderStrong, backgroundColor: c.card }]}>
          <Ionicons name="add" size={22} color={c.muted} />
          <TextInput
            value={quick}
            onChangeText={setQuick}
            onSubmitEditing={quickAdd}
            placeholder={isToday ? 'Add a task for today' : `Add a task for ${formatLongDay(day).split(',')[0]}`}
            placeholderTextColor={c.faint}
            accessibilityLabel="Quick add task"
            returnKeyType="done"
            style={[type.body, { flex: 1, color: c.text, minHeight: 48 }]}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="More options for a new task"
            onPress={() => setEditing('new')}
            style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
          >
            <Ionicons name="options-outline" size={22} color={c.primaryStrong} />
          </Pressable>
        </View>
      }
    >
      <View accessibilityRole="tablist" accessibilityLabel="Days of the week" style={{ flexDirection: 'row', gap: space.xs }}>
        {week.map((d) => {
          const selected = d === day;
          const count = openCountByDay.get(d) ?? 0;
          const [y, m, dd] = d.split('-').map(Number);
          const date = new Date(y, m - 1, dd);
          return (
            <Pressable
              key={d}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              accessibilityLabel={`${formatLongDay(d)}, ${count} open tasks`}
              onPress={() => setDay(d)}
              style={{
                flex: 1,
                minHeight: 64,
                borderRadius: radius.md,
                alignItems: 'center',
                justifyContent: 'center',
                gap: 2,
                backgroundColor: selected ? c.text : c.card,
                borderWidth: d === today && !selected ? 1 : 0,
                borderColor: c.primary,
              }}
            >
              <T variant="small" color={selected ? c.background : c.muted}>
                {date.toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 3)}
              </T>
              <T weight="600" numeric color={selected ? c.background : c.text}>
                {dd}
              </T>
              <View
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: 3,
                  backgroundColor: count ? (selected ? c.background : c.primary) : 'transparent',
                }}
              />
            </Pressable>
          );
        })}
      </View>
      <View style={[styles.row, { justifyContent: 'space-between' }]}>
        <Pressable accessibilityRole="button" onPress={() => setDay(shift(day, -7))} style={{ minHeight: 44, justifyContent: 'center' }}>
          <T variant="label" weight="600" color={c.primaryStrong}>
            ‹ Last week
          </T>
        </Pressable>
        {!week.includes(today) ? (
          <Pressable accessibilityRole="button" onPress={() => setDay(today)} style={{ minHeight: 44, justifyContent: 'center' }}>
            <T variant="label" weight="600" color={c.primaryStrong}>
              Today
            </T>
          </Pressable>
        ) : null}
        <Pressable accessibilityRole="button" onPress={() => setDay(shift(day, 7))} style={{ minHeight: 44, justifyContent: 'center' }}>
          <T variant="label" weight="600" color={c.primaryStrong}>
            Next week ›
          </T>
        </Pressable>
      </View>

      {office ? null : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
          <Chip label="All" selected={category === 'ALL'} onPress={() => setCategory('ALL')} />
          {(Object.keys(taskCategoryLabels) as TaskCategory[]).map((cat) => (
            <Chip key={cat} label={taskCategoryLabels[cat]} selected={category === cat} onPress={() => setCategory(cat)} />
          ))}
        </ScrollView>
      )}

      {group('Overdue', overdue, { color: c.danger })}
      {group(isToday ? 'Today' : formatLongDay(day), onDay)}
      {!overdue.length && !onDay.length ? (
        <Card>
          <Empty text={isToday ? 'Nothing planned for today. Add a task below.' : 'Nothing planned for this day.'} />
        </Card>
      ) : null}
      {group('Coming up', later, { showDate: true })}
      {group('Some day', someday)}

      {doneOnDay.length ? (
        <>
          <Pressable accessibilityRole="button" onPress={() => setShowDone(!showDone)} style={{ minHeight: 44, justifyContent: 'center' }}>
            <T weight="600" color={c.primaryStrong}>
              {showDone ? 'Hide' : 'Show'} done · {doneOnDay.length}
            </T>
          </Pressable>
          {showDone ? (
            <Card flush>
              {doneOnDay.map((t, i) => (
                <TaskRow key={t.id} task={t} last={i === doneOnDay.length - 1} onPress={() => setEditing(t)} />
              ))}
            </Card>
          ) : null}
        </>
      ) : null}

      {editing ? (
        <TaskSheet task={editing === 'new' ? undefined : editing} initialDate={day} onClose={() => setEditing(null)} />
      ) : null}
    </Screen>
  );
}

function shift(day: string, days: number) {
  const [y, m, d] = day.split('-').map(Number);
  return todayKey(new Date(y, m - 1, d + days));
}
