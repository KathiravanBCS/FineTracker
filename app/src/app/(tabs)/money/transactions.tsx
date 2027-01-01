import { router } from 'expo-router';
import { useState } from 'react';
import { MonthPicker } from '../../../components/MonthPicker';
import { TransactionRow } from '../../../components/money';
import { Card, Empty, Fab, Screen, Segmented, T } from '../../../components/ui';
import { formatLongDay, monthKey } from '../../../lib/dates';
import { isIncome } from '../../../lib/finance';
import { useRecords } from '../../../lib/store';

type Filter = 'ALL' | 'EXPENSE' | 'INCOME';

export default function TransactionsScreen() {
  const [month, setMonth] = useState(monthKey());
  const [filter, setFilter] = useState<Filter>('ALL');
  const expenses = useRecords('expenses')
    .filter((e) => e.spentOn.startsWith(month))
    .filter((e) => filter === 'ALL' || (filter === 'INCOME') === isIncome(e))
    .sort((a, b) => b.spentOn.localeCompare(a.spentOn) || b.modifiedAt.localeCompare(a.modifiedAt));

  const days = [...new Set(expenses.map((e) => e.spentOn))];

  return (
    <Screen
      title="Transactions"
      back
      right={<MonthPicker value={month} onChange={setMonth} />}
      fab={<Fab label="Add income or expense" onPress={() => router.push('/add-entry')} />}
    >
      <Segmented
        label="Show"
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'ALL', label: 'All' },
          { value: 'EXPENSE', label: 'Expenses' },
          { value: 'INCOME', label: 'Income' },
        ]}
      />
      {days.length ? (
        days.map((day) => {
          const rows = expenses.filter((e) => e.spentOn === day);
          return (
            <Card key={day} flush>
              <T variant="label" weight="600" style={{ paddingTop: 12 }}>
                {formatLongDay(day)}
              </T>
              {rows.map((e, i) => (
                <TransactionRow
                  key={e.id}
                  expense={e}
                  last={i === rows.length - 1}
                  onPress={() => router.push({ pathname: '/add-entry', params: { id: e.id } })}
                />
              ))}
            </Card>
          );
        })
      ) : (
        <Card>
          <Empty text="Nothing recorded in this month." />
        </Card>
      )}
    </Screen>
  );
}
