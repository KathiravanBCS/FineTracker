import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { countsByDate, HabitRow } from '../../components/HabitRow';
import { ModeSwitch } from '../../components/Brand';
import { OfficeToday } from '../../components/OfficeToday';
import { SyncBadge } from '../../components/SyncBadge';
import { SpeakButton, VoiceSheet } from '../../components/VoiceSheet';
import { TaskRow } from '../../components/TaskRow';
import { TaskSheet } from '../../components/TaskSheet';
import { Card, Empty, IconBadge, ListRow, ProgressBar, Screen, SectionTitle, T, type IconName } from '../../components/ui';
import { useAuth } from '../../lib/auth';
import { daysFrom, daysLeftInMonth, formatDay, formatLongDay, monthKey, relativeDay, todayKey } from '../../lib/dates';
import { isIncome, monthTotals, personBalance } from '../../lib/finance';
import { summarizeLoan } from '../../lib/loans';
import { emiCategory, formatMoney, toPaise } from '../../lib/money';
import { inMode } from '../../lib/office';
import { usePrefs } from '../../lib/prefs';
import { useRecords } from '../../lib/store';
import { radius, space, useColors } from '../../lib/theme';
import type { Task } from '../../lib/types';

interface Upcoming {
  key: string;
  date: string;
  icon: IconName;
  tone: 'owed' | 'danger' | 'primary';
  title: string;
  amount: number;
  href: Href;
}

export default function TodayScreen() {
  const office = usePrefs().mode === 'OFFICE';
  return office ? <OfficeToday /> : <PersonalToday />;
}

function PersonalToday() {
  const c = useColors();
  const { user } = useAuth();
  const today = todayKey();
  const month = monthKey();
  const tasks = useRecords('tasks').filter((t) => inMode(t, 'PERSONAL'));
  const habits = useRecords('habits').filter((h) => !h.isArchived);
  const logs = useRecords('habitLogs');
  const expenses = useRecords('expenses');
  const budgets = useRecords('budgets');
  const loans = useRecords('loans');
  const payments = useRecords('loanPayments');
  const people = useRecords('people');
  const entries = useRecords('personEntries');
  const [editing, setEditing] = useState<Task | 'new' | null>(null);
  const [speaking, setSpeaking] = useState(false);

  // Money: what is left of this month's budgets (EMIs are planned, so they don't count against it).
  const totals = monthTotals(expenses, month);
  const budgetPaise = budgets.reduce((n, b) => n + toPaise(b.monthlyLimit), 0);
  const emiPaise = totals.byCategory.find((x) => x.category === emiCategory)?.paise ?? 0;
  const spentPaise = totals.spent - emiPaise;
  const leftPaise = budgetPaise - spentPaise;
  const spentToday = expenses
    .filter((e) => e.spentOn === today && !isIncome(e) && e.category !== emiCategory)
    .reduce((n, e) => n + toPaise(e.amount), 0);
  const daysLeft = daysLeftInMonth(today);

  // Coming up in the next 7 days: EMIs and money promised either way.
  const upcoming: Upcoming[] = [];
  for (const loan of loans) {
    if (loan.status !== 'ACTIVE') continue;
    const s = summarizeLoan(loan, payments);
    if (!s.nextDueDate || s.paidThisMonth || daysFrom(s.nextDueDate, today) > 7) continue;
    upcoming.push({
      key: loan.id,
      date: s.nextDueDate,
      icon: 'card-outline',
      tone: s.overdue ? 'danger' : 'primary',
      title: loan.direction === 'BORROWED' ? `${loan.name} EMI` : `EMI from ${loan.lender ?? loan.name}`,
      amount: s.emi,
      href: { pathname: '/money/loan/[id]', params: { id: loan.id } },
    });
  }
  for (const person of people) {
    const b = personBalance(person, entries);
    if (!b.balance || !b.dueDate || daysFrom(b.dueDate, today) > 7) continue;
    upcoming.push({
      key: person.id,
      date: b.dueDate,
      icon: b.balance > 0 ? 'arrow-down' : 'arrow-up',
      tone: b.balance > 0 ? 'owed' : b.dueDate < today ? 'danger' : 'primary',
      title: b.balance > 0 ? `${person.name} pays you back` : `Pay back ${person.name}`,
      amount: Math.abs(b.balance),
      href: { pathname: '/money/person/[id]', params: { id: person.id } },
    });
  }
  upcoming.sort((a, b) => a.date.localeCompare(b.date));

  const todays = tasks
    .filter((t) => t.status !== 'DONE' && t.dueDate !== null && t.dueDate <= today)
    .sort(
      (a, b) =>
        (a.dueDate ?? '').localeCompare(b.dueDate ?? '') || (a.dueTime ?? '99').localeCompare(b.dueTime ?? '99'),
    );
  const doneToday = tasks.filter((t) => t.status === 'DONE' && t.completedAt && todayKey(new Date(t.completedAt)) === today).length;
  const habitsDone = habits.filter((h) => (countsByDate(logs.filter((l) => l.habitId === h.id)).get(today) ?? 0) >= h.targetPerPeriod).length;

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const firstName = user?.name?.split(' ')[0];

  return (
    <Screen
      title={firstName ? `${greeting}, ${firstName}` : greeting}
      subtitle={formatLongDay(today)}
      right={<SyncBadge />}
      fab={<SpeakButton onPress={() => setSpeaking(true)} />}
    >
      <ModeSwitch />
      <Pressable
        accessibilityRole="button"
        accessibilityHint="Opens Money"
        onPress={() => router.push(budgetPaise ? '/money/budgets' : '/money')}
        style={({ pressed }) => ({ opacity: pressed ? 0.9 : 1 })}
      >
        <Card tone="hero">
          {budgetPaise ? (
            <>
              <T variant="label" color={c.heroMuted}>
                {leftPaise >= 0 ? 'Left to spend this month' : 'Over budget this month'}
              </T>
              <T variant="display" weight="600" numeric color={c.heroText}>
                {formatMoney(Math.abs(leftPaise) / 100)}
              </T>
              <ProgressBar
                value={budgetPaise ? spentPaise / budgetPaise : 0}
                color={leftPaise >= 0 ? c.heroText : '#FCA5A5'}
                track="rgba(255,255,255,0.25)"
                label={`${Math.round((spentPaise / budgetPaise) * 100)} percent of budget used`}
              />
              <T variant="label" color={c.heroMuted} numeric>
                {leftPaise > 0
                  ? `About ${formatMoney(Math.floor(leftPaise / daysLeft / 100))} a day for ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} · spent ${formatMoney(spentToday / 100)} today`
                  : `Spent ${formatMoney(spentToday / 100)} today`}
              </T>
            </>
          ) : (
            <>
              <T variant="label" color={c.heroMuted}>
                Spent this month
              </T>
              <T variant="display" weight="600" numeric color={c.heroText}>
                {formatMoney(spentPaise / 100)}
              </T>
              <T variant="label" color={c.heroMuted} numeric>
                {formatMoney(spentToday / 100)} today · set budgets to see what is left to spend
              </T>
            </>
          )}
        </Card>
      </Pressable>

      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <QuickAction icon="remove" label="Expense" color={c.danger} onPress={() => router.push('/add-entry')} />
        <QuickAction icon="add" label="Income" color={c.income} onPress={() => router.push({ pathname: '/add-entry', params: { kind: 'INCOME' } })} />
        <QuickAction icon="people-outline" label="Lent" color={c.owed} onPress={() => router.push('/money/people')} />
        <QuickAction icon="checkbox-outline" label="Task" color={c.primaryStrong} onPress={() => setEditing('new')} />
      </View>

      {upcoming.length ? (
        <>
          <SectionTitle>Coming up</SectionTitle>
          <Card flush>
            {upcoming.map((u, i) => {
              const color = u.tone === 'owed' ? c.owed : u.tone === 'danger' ? c.danger : c.primaryStrong;
              const bg = u.tone === 'owed' ? c.owedSoft : u.tone === 'danger' ? c.dangerSoft : c.primarySoft;
              const late = u.date < today;
              return (
                <ListRow
                  key={u.key}
                  last={i === upcoming.length - 1}
                  onPress={() => router.push(u.href)}
                  left={<IconBadge icon={u.icon} color={color} background={bg} />}
                  title={u.title}
                  subtitle={
                    <T variant="label" weight={late ? '600' : '400'} color={late ? c.danger : undefined}>
                      {late ? `Was due ${formatDay(u.date)}` : `${formatDay(u.date)} · ${relativeDay(u.date)}`}
                    </T>
                  }
                  right={
                    <T weight="600" numeric color={u.tone === 'owed' ? c.owed : undefined}>
                      {formatMoney(Math.round(u.amount / 100))}
                    </T>
                  }
                />
              );
            })}
          </Card>
        </>
      ) : null}

      <SectionTitle
        right={
          <Pressable accessibilityRole="button" onPress={() => router.push('/tasks')} style={{ minHeight: 44, justifyContent: 'center' }}>
            <T variant="label" weight="600" color={c.primaryStrong}>
              Plan
            </T>
          </Pressable>
        }
      >
        Today&apos;s plan
      </SectionTitle>
      <Card flush>
        {todays.length ? (
          todays.slice(0, 6).map((t, i) => (
            <TaskRow key={t.id} task={t} last={i === Math.min(todays.length, 6) - 1} onPress={() => setEditing(t)} />
          ))
        ) : (
          <Empty text={doneToday ? `All done. You finished ${doneToday} ${doneToday === 1 ? 'task' : 'tasks'} today.` : 'Nothing due today.'} />
        )}
        {todays.length > 6 ? (
          <Pressable accessibilityRole="button" onPress={() => router.push('/tasks')} style={{ minHeight: 44, justifyContent: 'center' }}>
            <T variant="label" weight="600" color={c.primaryStrong}>
              {todays.length - 6} more in Plan
            </T>
          </Pressable>
        ) : null}
      </Card>

      {habits.length ? (
        <>
          <SectionTitle
            right={
              <T variant="label" numeric>
                {habitsDone} of {habits.length} done
              </T>
            }
          >
            Habits
          </SectionTitle>
          <Card flush>
            {habits.map((h, i) => (
              <HabitRow key={h.id} habit={h} logs={logs.filter((l) => l.habitId === h.id)} compact last={i === habits.length - 1} />
            ))}
          </Card>
        </>
      ) : null}

      {editing ? <TaskSheet task={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} /> : null}
      {speaking ? <VoiceSheet onClose={() => setSpeaking(false)} /> : null}
    </Screen>
  );
}

function QuickAction({ icon, label, color, onPress }: { icon: IconName; label: string; color: string; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Add ${label.toLowerCase()}`}
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        minHeight: 72,
        borderRadius: radius.lg,
        backgroundColor: c.card,
        alignItems: 'center',
        justifyContent: 'center',
        gap: space.xs,
        opacity: pressed ? 0.8 : 1,
        shadowColor: c.shadow,
        shadowOpacity: 0.05,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 2 },
        elevation: 1,
      })}
    >
      <Ionicons name={icon} size={22} color={color} />
      <T variant="label" weight="600">
        {label}
      </T>
    </Pressable>
  );
}
