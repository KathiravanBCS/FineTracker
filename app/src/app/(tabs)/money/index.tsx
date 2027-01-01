import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { MonthPicker } from '../../../components/MonthPicker';
import { MoneyNav, TransactionRow } from '../../../components/money';
import { Card, Empty, Fab, ProgressBar, Screen, SectionTitle, Stat, T, styles } from '../../../components/ui';
import { monthKey } from '../../../lib/dates';
import { monthTotals, peopleTotals, personBalance } from '../../../lib/finance';
import { summarizeLoan } from '../../../lib/loans';
import { formatMoney, formatMoneyShort } from '../../../lib/money';
import { useRecords } from '../../../lib/store';
import { radius, space, useColors } from '../../../lib/theme';

export default function MoneyOverviewScreen() {
  const c = useColors();
  const [month, setMonth] = useState(monthKey());
  const expenses = useRecords('expenses');
  const loans = useRecords('loans');
  const payments = useRecords('loanPayments');
  const people = useRecords('people');
  const entries = useRecords('personEntries');

  const totals = monthTotals(expenses, month);
  const loansLeft = loans
    .filter((l) => l.direction === 'BORROWED' && l.status === 'ACTIVE')
    .reduce((n, l) => n + summarizeLoan(l, payments).remaining, 0);
  const owed = peopleTotals(people.map((p) => personBalance(p, entries)));
  const top = totals.byCategory.slice(0, 5);
  const recent = expenses
    .filter((e) => e.spentOn.startsWith(month))
    .sort((a, b) => b.spentOn.localeCompare(a.spentOn) || b.modifiedAt.localeCompare(a.modifiedAt))
    .slice(0, 5);

  return (
    <Screen
      title="Money"
      right={<MonthPicker value={month} onChange={setMonth} />}
      fab={<Fab label="Add income or expense" onPress={() => router.push('/add-entry')} />}
    >
      <MoneyNav current="overview" />

      <Card>
        <Stat
          label={totals.saved >= 0 ? 'Saved this month' : 'Overspent this month'}
          value={formatMoney(Math.abs(totals.saved) / 100)}
          size="display"
          color={totals.saved < 0 ? c.danger : undefined}
        />
        <View style={styles.grid2}>
          <View style={{ flex: 1, backgroundColor: c.incomeSoft, borderRadius: 12, padding: space.md, gap: 2 }}>
            <View style={[styles.row, { gap: space.xs }]}>
              <Ionicons name="arrow-up" size={14} color={c.income} />
              <T variant="label">Income</T>
            </View>
            <T variant="title" weight="600" numeric color={c.income}>
              {formatMoney(totals.income / 100)}
            </T>
          </View>
          <View style={{ flex: 1, backgroundColor: c.dangerSoft, borderRadius: 12, padding: space.md, gap: 2 }}>
            <View style={[styles.row, { gap: space.xs }]}>
              <Ionicons name="arrow-down" size={14} color={c.danger} />
              <T variant="label">Spent + EMIs</T>
            </View>
            <T variant="title" weight="600" numeric color={c.danger}>
              {formatMoney(totals.spent / 100)}
            </T>
          </View>
        </View>
      </Card>

      <View style={styles.grid2}>
        <MiniStat label="Loans left" value={formatMoneyShort(loansLeft / 100)} onPress={() => router.replace('/money/loans')} />
        <MiniStat
          label="Owed to you"
          value={formatMoneyShort(owed.owedToYou / 100)}
          color={owed.owedToYou ? c.owed : undefined}
          onPress={() => router.replace('/money/people')}
        />
        <MiniStat label="You owe" value={formatMoneyShort(owed.youOwe / 100)} onPress={() => router.replace('/money/people')} />
      </View>

      <Card>
        <T variant="body" weight="600" accessibilityRole="header">
          Where it went
        </T>
        {top.length ? (
          top.map(({ category, paise }) => (
            <View key={category} style={{ gap: space.xs }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <T variant="label" color={c.text}>
                  {category}
                </T>
                <T variant="label" numeric>
                  {formatMoney(paise / 100)}
                </T>
              </View>
              <ProgressBar
                value={paise / top[0].paise}
                height={6}
                color={category === 'EMI' ? c.hero : c.primary}
                label={`${category}, ${formatMoney(paise / 100)}`}
              />
            </View>
          ))
        ) : (
          <Empty text="No spending this month yet." />
        )}
      </Card>

      <SectionTitle
        right={
          <Pressable accessibilityRole="link" onPress={() => router.push('/money/transactions')} style={{ minHeight: 44, justifyContent: 'center' }}>
            <T variant="label" weight="600" color={c.primaryStrong}>
              See all
            </T>
          </Pressable>
        }
      >
        Recent
      </SectionTitle>
      <Card flush>
        {recent.length ? (
          recent.map((e, i) => (
            <TransactionRow
              key={e.id}
              expense={e}
              last={i === recent.length - 1}
              onPress={() => router.push({ pathname: '/add-entry', params: { id: e.id } })}
            />
          ))
        ) : (
          <Empty text="Tap + to add your first income or expense." />
        )}
      </Card>
    </Screen>
  );
}

function MiniStat({ label, value, color, onPress }: { label: string; value: string; color?: string; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}`}
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        backgroundColor: c.card,
        borderRadius: radius.lg,
        padding: space.md,
        gap: 2,
        opacity: pressed ? 0.7 : 1,
        shadowColor: c.shadow,
        shadowOpacity: 0.06,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
        elevation: 2,
      })}
    >
      <T variant="label" numberOfLines={1}>
        {label}
      </T>
      <T weight="600" numeric color={color} numberOfLines={1}>
        {value}
      </T>
    </Pressable>
  );
}
