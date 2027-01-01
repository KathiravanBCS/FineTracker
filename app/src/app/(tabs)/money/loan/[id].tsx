import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { confirmDelete } from '../../../../components/TaskRow';
import { Button, Card, Empty, Input, ProgressBar, Screen, SectionTitle, Sheet, Stat, T, styles } from '../../../../components/ui';
import { formatDay, formatMonth, relativeDay, todayKey } from '../../../../lib/dates';
import { nextEmiPayment, summarizeLoan, upcomingSchedule } from '../../../../lib/loans';
import { emiCategory, formatMoney, fromPaise, parseAmountInput } from '../../../../lib/money';
import { create, remove, useRecord, useRecords } from '../../../../lib/store';
import { space, useColors } from '../../../../lib/theme';
import type { Loan, LoanPayment } from '../../../../lib/types';

export default function LoanDetailScreen() {
  const c = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const loan = useRecord('loans', id);
  const payments = useRecords('loanPayments');
  const [prepayOpen, setPrepayOpen] = useState(false);
  const [selected, setSelected] = useState<LoanPayment | null>(null);

  if (!loan) {
    return (
      <Screen title="Loan" back>
        <Card>
          <Empty text="This loan was deleted." />
        </Card>
      </Screen>
    );
  }

  const summary = summarizeLoan(loan, payments);
  const upcoming = upcomingSchedule(loan, summary, 3);
  const lastPaid = summary.payments.filter((p) => p.kind === 'EMI').at(-1);
  const history = [...summary.payments].reverse();
  const borrowed = loan.direction === 'BORROWED';
  const closed = summary.remaining === 0 || loan.status === 'CLOSED';
  const monthName = new Date().toLocaleDateString(undefined, { month: 'short' });

  function markEmiPaid() {
    if (!loan) return;
    const next = nextEmiPayment(summary);
    recordPayment(loan, { kind: 'EMI', ...next, note: null });
  }

  return (
    <Screen
      title={loan.name}
      subtitle={[loan.lender, `started ${formatMonth(loan.startDate.slice(0, 7))}`].filter(Boolean).join(' · ')}
      back
      right={
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push({ pathname: '/loan-form', params: { id: loan.id } })}
          style={{ minHeight: 44, paddingHorizontal: space.md, justifyContent: 'center' }}
        >
          <T weight="600" color={c.primaryStrong}>
            Edit
          </T>
        </Pressable>
      }
      footer={
        closed ? undefined : (
          <>
            <Button
              style={{ flex: 2 }}
              icon={summary.paidThisMonth ? 'checkmark' : undefined}
              label={summary.paidThisMonth ? `${monthName} EMI ${borrowed ? 'paid' : 'received'}` : `Mark ${monthName} EMI ${borrowed ? 'paid' : 'received'}`}
              onPress={markEmiPaid}
              disabled={summary.paidThisMonth}
            />
            <Button style={{ flex: 1 }} variant="secondary" label={borrowed ? 'Prepay' : 'Extra'} onPress={() => setPrepayOpen(true)} />
          </>
        )
      }
    >
      <Card>
        <Stat label={borrowed ? 'Left to repay' : 'Still to get back'} value={formatMoney(summary.remaining / 100)} size="display" />
        <T variant="label" numeric>
          of {formatMoney(summary.principal / 100)} {borrowed ? 'borrowed' : 'lent'} · {Math.round(summary.progress * 100)}% repaid
        </T>
        <ProgressBar value={summary.progress} color={c.hero} label={`${Math.round(summary.progress * 100)} percent repaid`} />
        <View style={[styles.grid2, { flexWrap: 'wrap', rowGap: space.md }]}>
          <View style={{ width: '48%' }}>
            <Stat label="Monthly EMI" value={`${formatMoney(summary.emi / 100)} on ${loan.emiDay}`} size="body" />
          </View>
          <View style={{ width: '48%' }}>
            <Stat label="Interest rate" value={`${Number(loan.interestRate)}% a year`} size="body" />
          </View>
          <View style={{ width: '48%' }}>
            <Stat label="EMIs paid" value={`${summary.emisPaid} of ${loan.tenureMonths}`} size="body" />
          </View>
          <View style={{ width: '48%' }}>
            <Stat label="Last EMI" value={formatMonth(summary.lastDueDate.slice(0, 7))} size="body" />
          </View>
          <View style={{ width: '48%' }}>
            <Stat label="Interest paid so far" value={formatMoney(Math.round(summary.interestPaid / 100))} size="body" />
          </View>
        </View>
      </Card>

      {summary.overdue && summary.nextDueDate ? (
        <Card style={{ backgroundColor: c.dangerSoft, flexDirection: 'row', alignItems: 'center' }}>
          <Ionicons name="alert-circle-outline" size={20} color={c.danger} />
          <T weight="600" color={c.danger} style={{ flex: 1 }}>
            EMI of {formatDay(summary.nextDueDate)} is {relativeDay(summary.nextDueDate).replace(' ago', '')} late
          </T>
        </Card>
      ) : null}

      <SectionTitle>EMI schedule</SectionTitle>
      <Card>
        {lastPaid ? (
          <TimelineRow
            state="paid"
            title={formatDay(lastPaid.paidOn)}
            status={`Paid ${relativeDay(lastPaid.paidOn)}`}
            amount={formatMoney(Number(lastPaid.amount))}
            split={`${formatMoney(Math.round(lastPaid.principalPaise / 100))} principal · ${formatMoney(Math.round(lastPaid.interestPaise / 100))} interest`}
            last={!upcoming.length}
          />
        ) : null}
        {upcoming.map((row, i) => (
          <TimelineRow
            key={row.dueDate}
            state={i === 0 ? (summary.overdue ? 'late' : 'due') : 'upcoming'}
            title={`${formatDay(row.dueDate)} · EMI ${row.number}`}
            status={i === 0 ? `Due ${relativeDay(row.dueDate)}` : 'Upcoming'}
            amount={formatMoney(Math.round(row.emi / 100))}
            split={`${formatMoney(Math.round(row.principal / 100))} principal · ${formatMoney(Math.round(row.interest / 100))} interest`}
            last={i === upcoming.length - 1}
          />
        ))}
        {!lastPaid && !upcoming.length ? <Empty text="This loan is fully repaid." /> : null}
      </Card>

      {history.length ? (
        <>
          <SectionTitle>Payments</SectionTitle>
          <Card flush>
            {history.slice(0, 24).map((p, i) => (
              <Pressable
                key={p.id}
                accessibilityRole="button"
                accessibilityLabel={`${p.kind === 'EMI' ? 'EMI' : 'Prepayment'} of ${formatMoney(Number(p.amount))} on ${formatDay(p.paidOn)}. Options`}
                onPress={() => setSelected(p)}
                style={[
                  styles.row,
                  { minHeight: 56, borderBottomWidth: i === Math.min(history.length, 24) - 1 ? 0 : 1, borderBottomColor: c.border },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <T>{p.kind === 'EMI' ? 'EMI' : 'Prepayment'}</T>
                  <T variant="label">{formatDay(p.paidOn)} {p.paidOn.slice(0, 4)}</T>
                </View>
                <T weight="600" numeric>
                  {formatMoney(Number(p.amount))}
                </T>
              </Pressable>
            ))}
            {history.length > 24 ? (
              <T variant="label" style={{ paddingVertical: space.md }}>
                and {history.length - 24} earlier payments
              </T>
            ) : null}
          </Card>
        </>
      ) : null}

      {prepayOpen ? <PrepaySheet loan={loan} onClose={() => setPrepayOpen(false)} /> : null}
      {selected ? (
        <Sheet
          visible
          onClose={() => setSelected(null)}
          title={`${selected.kind === 'EMI' ? 'EMI' : 'Prepayment'} of ${formatDay(selected.paidOn)}`}
          footer={
            <Button
              variant="danger"
              label="Delete this payment"
              onPress={() =>
                confirmDelete('this payment', () => {
                  remove('loanPayments', selected.id);
                  if (selected.expenseId) remove('expenses', selected.expenseId);
                  setSelected(null);
                })
              }
            />
          }
        >
          <Stat label="Amount" value={formatMoney(Number(selected.amount))} />
          <T variant="label">
            {selected.expenseId
              ? 'Deleting it also removes the EMI expense that was recorded for it.'
              : 'Deleting it puts this amount back on the loan.'}
          </T>
        </Sheet>
      ) : null}
    </Screen>
  );
}

/** Saves a payment; for a loan you borrowed it also records the money as an "EMI" expense. */
function recordPayment(
  loan: Loan,
  payment: { kind: 'EMI' | 'PREPAYMENT'; amount: string; principalPart: string; interestPart: string; note: string | null },
) {
  const paidOn = todayKey();
  const expense =
    loan.direction === 'BORROWED'
      ? create('expenses', {
          kind: 'EXPENSE',
          amount: payment.amount,
          currency: 'INR',
          category: emiCategory,
          note: payment.kind === 'EMI' ? loan.name : `${loan.name} prepayment`,
          paymentMethod: 'BANK',
          spentOn: paidOn,
        })
      : null;
  create('loanPayments', { loanId: loan.id, expenseId: expense?.id ?? null, paidOn, ...payment });
}

function PrepaySheet({ loan, onClose }: { loan: Loan; onClose: () => void }) {
  const [amount, setAmount] = useState('');
  const clean = parseAmountInput(amount);
  function save() {
    if (!clean) return;
    recordPayment(loan, { kind: 'PREPAYMENT', amount: clean, principalPart: clean, interestPart: fromPaise(0), note: null });
    onClose();
  }
  return (
    <Sheet
      visible
      onClose={onClose}
      title={loan.direction === 'BORROWED' ? 'Prepay the loan' : 'Extra amount received'}
      footer={<Button label="Save" onPress={save} disabled={!clean} />}
    >
      <Input label="Amount" prefix="₹" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="50000" autoFocus onSubmitEditing={save} />
      <T variant="label">All of it goes to the principal, so the balance drops and the last EMIs come off the end.</T>
    </Sheet>
  );
}

function TimelineRow({
  state,
  title,
  status,
  amount,
  split,
  last,
}: {
  state: 'paid' | 'due' | 'late' | 'upcoming';
  title: string;
  status: string;
  amount: string;
  split: string;
  last: boolean;
}) {
  const c = useColors();
  const statusColor = state === 'paid' ? c.income : state === 'late' ? c.danger : state === 'due' ? c.primaryStrong : c.muted;
  return (
    <View style={{ flexDirection: 'row', gap: space.md }}>
      <View style={{ alignItems: 'center', gap: space.xs }}>
        {state === 'paid' ? (
          <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: c.income, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="checkmark" size={14} color="#FFFFFF" />
          </View>
        ) : (
          <View
            style={{
              width: 24,
              height: 24,
              borderRadius: 12,
              borderWidth: state === 'upcoming' ? 2 : 3,
              borderColor: state === 'upcoming' ? c.borderStrong : statusColor,
              backgroundColor: c.card,
            }}
          />
        )}
        {last ? null : <View style={{ flex: 1, width: 2, minHeight: 24, backgroundColor: c.border }} />}
      </View>
      <View style={{ flex: 1, paddingBottom: last ? 0 : space.md }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <T weight="600">{title}</T>
          <T weight="600" numeric>
            {amount}
          </T>
        </View>
        <T variant="label" weight="600" color={statusColor}>
          {status}
        </T>
        <T variant="label" numeric>
          {split}
        </T>
      </View>
    </View>
  );
}
