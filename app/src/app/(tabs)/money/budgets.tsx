import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { MonthPicker } from '../../../components/MonthPicker';
import { MoneyNav } from '../../../components/money';
import { confirmDelete } from '../../../components/TaskRow';
import { Button, Card, Chip, Empty, Input, ProgressBar, Screen, Sheet, Stat, T, styles } from '../../../components/ui';
import { daysLeftInMonth, monthKey } from '../../../lib/dates';
import { budgetUsage, monthTotals } from '../../../lib/finance';
import { expenseCategories, formatMoney, parseAmountInput, toPaise } from '../../../lib/money';
import { create, remove, update, useRecords } from '../../../lib/store';
import { radius, space, useColors } from '../../../lib/theme';
import type { Budget } from '../../../lib/types';

export default function BudgetsScreen() {
  const c = useColors();
  const [month, setMonth] = useState(monthKey());
  const budgets = useRecords('budgets');
  const expenses = useRecords('expenses');
  const [editing, setEditing] = useState<Budget | 'new' | null>(null);

  const totals = monthTotals(expenses, month);
  const usage = budgetUsage(budgets, totals);
  const limit = usage.reduce((n, u) => n + u.limit, 0);
  const spent = usage.reduce((n, u) => n + u.spent, 0);
  const left = Math.max(0, limit - spent);
  const isCurrent = month === monthKey();
  const daysLeft = isCurrent ? daysLeftInMonth() : 0;

  return (
    <Screen title="Money" right={<MonthPicker value={month} onChange={setMonth} />}>
      <MoneyNav current="budgets" />

      {usage.length ? (
        <Card>
          <Stat label="Used this month" value={`${formatMoney(spent / 100)} of ${formatMoney(limit / 100)}`} size="title" />
          <ProgressBar
            value={limit ? spent / limit : 0}
            color={spent > limit ? c.danger : c.primary}
            label={`Budgets ${limit ? Math.round((spent / limit) * 100) : 0} percent used`}
          />
          <T variant="label">
            {spent > limit
              ? `Over your budgets by ${formatMoney((spent - limit) / 100)}`
              : isCurrent && daysLeft > 0
                ? `About ${formatMoney(Math.floor(left / daysLeft / 100))} a day for the next ${daysLeft} days`
                : `${formatMoney(left / 100)} left`}
          </T>
        </Card>
      ) : null}

      <Card flush>
        {usage.length ? (
          usage.map((u, i) => {
            const warn = !u.over && u.ratio >= 0.8;
            const color = u.over ? c.danger : warn ? c.warning : c.primary;
            return (
              <Pressable
                key={u.budget.id}
                accessibilityRole="button"
                accessibilityLabel={`${u.budget.category} budget, ${formatMoney(u.spent / 100)} of ${formatMoney(u.limit / 100)}. Edit`}
                onPress={() => setEditing(u.budget)}
                style={{
                  gap: space.sm,
                  paddingVertical: space.md,
                  borderBottomWidth: i === usage.length - 1 ? 0 : 1,
                  borderBottomColor: c.border,
                }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
                  <T weight="600">{u.budget.category}</T>
                  <T numeric>
                    {formatMoney(u.spent / 100)}{' '}
                    <T variant="label" numeric>
                      / {formatMoney(u.limit / 100)}
                    </T>
                  </T>
                </View>
                <ProgressBar value={u.ratio} color={color} label={`${u.budget.category} ${Math.round(u.ratio * 100)} percent used`} />
                <View style={[styles.row, { gap: space.xs }]}>
                  {u.over ? <Ionicons name="warning-outline" size={14} color={c.danger} /> : null}
                  <T variant="label" numeric color={u.over ? c.danger : undefined} weight={u.over ? '600' : '400'}>
                    {u.over ? `Over by ${formatMoney((u.spent - u.limit) / 100)}` : `${formatMoney((u.limit - u.spent) / 100)} left`}
                  </T>
                </View>
              </Pressable>
            );
          })
        ) : (
          <Empty text="Set a monthly limit for a category and see how much is left as you spend." />
        )}
      </Card>

      <Pressable
        accessibilityRole="button"
        onPress={() => setEditing('new')}
        style={({ pressed }) => ({
          minHeight: 52,
          borderRadius: radius.md,
          borderWidth: 1,
          borderStyle: 'dashed',
          borderColor: c.borderStrong,
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          gap: space.sm,
          opacity: pressed ? 0.7 : 1,
        })}
      >
        <Ionicons name="add" size={20} color={c.primaryStrong} />
        <T weight="600" color={c.primaryStrong}>
          Add a budget
        </T>
      </Pressable>

      {editing ? (
        <BudgetSheet
          budget={editing === 'new' ? null : editing}
          taken={budgets.map((b) => b.category)}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </Screen>
  );
}

function BudgetSheet({ budget, taken, onClose }: { budget: Budget | null; taken: string[]; onClose: () => void }) {
  const free = [...expenseCategories, 'EMI'].filter((cat) => !taken.includes(cat) || cat === budget?.category);
  const [category, setCategory] = useState(budget?.category ?? free[0] ?? 'Other');
  const [limit, setLimit] = useState(budget ? String(toPaise(budget.monthlyLimit) / 100) : '');
  const clean = parseAmountInput(limit);

  function save() {
    if (!clean) return;
    if (budget) update('budgets', budget.id, { category, monthlyLimit: clean });
    else create('budgets', { category, monthlyLimit: clean });
    onClose();
  }

  return (
    <Sheet
      visible
      onClose={onClose}
      title={budget ? `${budget.category} budget` : 'New budget'}
      footer={
        <View style={styles.grid2}>
          {budget ? (
            <Button
              variant="danger"
              label="Delete"
              onPress={() =>
                confirmDelete('this budget', () => {
                  remove('budgets', budget.id);
                  onClose();
                })
              }
            />
          ) : null}
          <Button style={{ flex: 1 }} label="Save budget" onPress={save} disabled={!clean} />
        </View>
      }
    >
      {budget ? null : (
        <View style={{ gap: space.sm }}>
          <T variant="label">Category</T>
          <View style={styles.wrap}>
            {free.map((cat) => (
              <Chip key={cat} label={cat} selected={category === cat} onPress={() => setCategory(cat)} />
            ))}
          </View>
        </View>
      )}
      <Input
        label="Limit every month"
        prefix="₹"
        value={limit}
        onChangeText={setLimit}
        keyboardType="decimal-pad"
        placeholder="6000"
        onSubmitEditing={save}
      />
    </Sheet>
  );
}
