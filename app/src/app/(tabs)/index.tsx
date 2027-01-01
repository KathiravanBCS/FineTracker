import { Text, View } from 'react-native';
import { HabitRow } from '../../components/HabitRow';
import { SyncBadge } from '../../components/SyncBadge';
import { TaskRow } from '../../components/TaskRow';
import { Card, Empty, Screen, SectionTitle } from '../../components/ui';
import { useAuth } from '../../lib/auth';
import { todayKey } from '../../lib/dates';
import { formatMoney, sumAmounts } from '../../lib/money';
import { useRecords } from '../../lib/store';
import { useColors } from '../../lib/theme';

export default function TodayScreen() {
  const c = useColors();
  const { user } = useAuth();
  const today = todayKey();
  const tasks = useRecords('tasks');
  const habits = useRecords('habits').filter((h) => !h.isArchived);
  const logs = useRecords('habitLogs');
  const expenses = useRecords('expenses');

  const dueTasks = tasks
    .filter((t) => t.status !== 'DONE' && t.dueDate !== null && t.dueDate <= today)
    .sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''));
  const spentToday = sumAmounts(expenses.filter((e) => e.spentOn === today).map((e) => e.amount));
  const habitsDone = habits.filter((h) => logs.some((l) => l.habitId === h.id && l.logDate === today)).length;

  return (
    <Screen title={`Hi${user?.name ? `, ${user.name.split(' ')[0]}` : ''}`} right={<SyncBadge />}>
      <Text style={{ color: c.muted }}>
        {new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}
      </Text>

      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Card style={{ flex: 1 }}>
          <Text style={{ color: c.muted, fontSize: 12 }}>Habits</Text>
          <Text style={{ color: c.text, fontSize: 22, fontWeight: '700' }}>
            {habitsDone}/{habits.length}
          </Text>
        </Card>
        <Card style={{ flex: 1 }}>
          <Text style={{ color: c.muted, fontSize: 12 }}>Spent today</Text>
          <Text style={{ color: c.text, fontSize: 22, fontWeight: '700' }}>{formatMoney(spentToday)}</Text>
        </Card>
      </View>

      <SectionTitle>Due today and overdue</SectionTitle>
      <Card>
        {dueTasks.length ? dueTasks.map((t) => <TaskRow key={t.id} task={t} />) : <Empty text="Nothing due. Nice." />}
      </Card>

      <SectionTitle>Habits</SectionTitle>
      <Card>
        {habits.length ? (
          habits.map((h) => <HabitRow key={h.id} habit={h} logs={logs.filter((l) => l.habitId === h.id)} showWeek={false} />)
        ) : (
          <Empty text="Add a habit in the Habits tab." />
        )}
      </Card>
    </Screen>
  );
}
