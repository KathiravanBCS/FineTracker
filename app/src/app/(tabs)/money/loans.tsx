import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { MoneyNav } from '../../../components/money';
import { Card, Chip, Empty, Fab, IconBadge, ProgressBar, Screen, Stat, T, styles } from '../../../components/ui';
import { formatDay, relativeDay } from '../../../lib/dates';
import { summarizeLoan, type LoanSummary } from '../../../lib/loans';
import { loanTypeInfo } from '../../../lib/loanTypes';
import { formatMoney } from '../../../lib/money';
import { useRecords } from '../../../lib/store';
import { space, useColors } from '../../../lib/theme';
import type { Loan } from '../../../lib/types';

type Filter = 'BORROWED' | 'LENT' | 'CLOSED';

export default function LoansScreen() {
  const c = useColors();
  const loans = useRecords('loans');
  const payments = useRecords('loanPayments');
  const [filter, setFilter] = useState<Filter>('BORROWED');

  const summaries = loans.map((loan) => ({ loan, summary: summarizeLoan(loan, payments) }));
  const isClosed = (s: { loan: Loan; summary: LoanSummary }) => s.loan.status === 'CLOSED' || s.summary.remaining === 0;
  const active = summaries.filter((s) => !isClosed(s));
  const borrowed = active.filter((s) => s.loan.direction === 'BORROWED');
  const lent = active.filter((s) => s.loan.direction === 'LENT');
  const closed = summaries.filter(isClosed);
  const shown = (filter === 'BORROWED' ? borrowed : filter === 'LENT' ? lent : closed).sort((a, b) =>
    (a.summary.nextDueDate ?? '9999').localeCompare(b.summary.nextDueDate ?? '9999'),
  );

  const toRepay = borrowed.reduce((n, s) => n + s.summary.remaining, 0);
  const emisThisMonth = borrowed.reduce((n, s) => n + s.summary.emi, 0);

  return (
    <Screen title="Money" fab={<Fab label="Add a loan" onPress={() => router.push('/loan-form')} />}>
      <MoneyNav current="loans" />

      <View style={styles.grid2}>
        <Card style={{ flex: 1, padding: space.md }}>
          <Stat label="Still to repay" value={formatMoney(toRepay / 100)} />
        </Card>
        <Card style={{ flex: 1, padding: space.md }}>
          <Stat label="EMIs each month" value={formatMoney(emisThisMonth / 100)} />
        </Card>
      </View>

      <View style={styles.wrap} accessibilityRole="radiogroup" accessibilityLabel="Show loans">
        <Chip label={`I borrowed · ${borrowed.length}`} selected={filter === 'BORROWED'} onPress={() => setFilter('BORROWED')} />
        <Chip label={`I lent · ${lent.length}`} selected={filter === 'LENT'} onPress={() => setFilter('LENT')} />
        <Chip label={`Closed · ${closed.length}`} selected={filter === 'CLOSED'} onPress={() => setFilter('CLOSED')} />
      </View>

      {shown.length ? (
        shown.map(({ loan, summary }) => <LoanCard key={loan.id} loan={loan} summary={summary} />)
      ) : (
        <Card>
          <Empty
            text={
              filter === 'CLOSED'
                ? 'Loans you finish repaying show up here.'
                : filter === 'LENT'
                  ? 'Add a loan you gave to track the EMIs you get back.'
                  : 'Add your home loan, bike loan or card EMI to see what is left and when each EMI is due.'
            }
          />
        </Card>
      )}
    </Screen>
  );
}

function LoanCard({ loan, summary }: { loan: Loan; summary: LoanSummary }) {
  const c = useColors();
  const info = loanTypeInfo[loan.loanType];
  const sub = [loan.lender, `${Number(loan.interestRate)}%`, `${summary.emisPaid}/${loan.tenureMonths} paid`]
    .filter(Boolean)
    .join(' · ');

  let badge: { text: string; color: string; bg: string; icon?: 'checkmark' | 'alert-circle-outline' } | null = null;
  if (summary.remaining === 0 || loan.status === 'CLOSED') badge = { text: 'Closed', color: c.muted, bg: c.cardMuted };
  else if (summary.overdue && summary.nextDueDate)
    badge = { text: `Overdue ${formatDay(summary.nextDueDate)}`, color: c.danger, bg: c.dangerSoft, icon: 'alert-circle-outline' };
  else if (summary.paidThisMonth) badge = { text: 'Paid this month', color: c.income, bg: c.incomeSoft, icon: 'checkmark' };
  else if (summary.nextDueDate) badge = { text: `Due ${formatDay(summary.nextDueDate)}`, color: c.primaryStrong, bg: c.primarySoft };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${loan.name}, ${formatMoney(summary.remaining / 100)} left${
        summary.nextDueDate ? `, next EMI ${relativeDay(summary.nextDueDate)}` : ''
      }`}
      onPress={() => router.push({ pathname: '/money/loan/[id]', params: { id: loan.id } })}
      style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}
    >
      <Card>
        <View style={styles.row}>
          <IconBadge icon={info.icon} color={c.primaryStrong} background={c.primarySoft} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <T weight="600" numberOfLines={1}>
              {loan.name}
            </T>
            <T variant="label" numberOfLines={1}>
              {sub}
            </T>
          </View>
          {badge ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: badge.bg, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 }}>
              {badge.icon ? <Ionicons name={badge.icon} size={12} color={badge.color} /> : null}
              <T variant="small" weight="600" color={badge.color}>
                {badge.text}
              </T>
            </View>
          ) : null}
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <T variant="title" weight="600" numeric>
            {formatMoney(summary.remaining / 100)} <T variant="label">left</T>
          </T>
          <T variant="label" numeric>
            EMI {formatMoney(summary.emi / 100)}
          </T>
        </View>
        <ProgressBar value={summary.progress} height={6} color={c.hero} label={`${loan.name} ${Math.round(summary.progress * 100)} percent repaid`} />
      </Card>
    </Pressable>
  );
}
