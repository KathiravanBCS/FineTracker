import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { MonthPicker } from '../components/MonthPicker';
import { confirmDelete } from '../components/TaskRow';
import { Button, Card, Chip, IconButton, Input, Screen, Segmented, T, styles } from '../components/ui';
import { monthKey } from '../lib/dates';
import { calculateEmi, dueDateIn, monthlyRate } from '../lib/loans';
import { loanTypeInfo } from '../lib/loanTypes';
import { formatMoney, fromPaise, parseAmountInput, toPaise } from '../lib/money';
import { create, remove, update, useRecord, useRecords } from '../lib/store';
import { space, useColors } from '../lib/theme';
import type { LoanDirection, LoanType } from '../lib/types';

const loanTypes = Object.keys(loanTypeInfo) as LoanType[];

/** Add or edit a loan. A new loan can start part-way: past EMIs are filled in for you. */
export default function LoanFormScreen() {
  const c = useColors();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const loan = useRecord('loans', id);
  const payments = useRecords('loanPayments');

  const [direction, setDirection] = useState<LoanDirection>(loan?.direction ?? 'BORROWED');
  const [name, setName] = useState(loan?.name ?? '');
  const [lender, setLender] = useState(loan?.lender ?? '');
  const [loanType, setLoanType] = useState<LoanType>(loan?.loanType ?? 'HOME');
  const [principal, setPrincipal] = useState(loan ? String(Number(loan.principal)) : '');
  const [rate, setRate] = useState(loan ? String(Number(loan.interestRate)) : '');
  const [tenure, setTenure] = useState(loan ? String(loan.tenureMonths) : '');
  const [emi, setEmi] = useState(loan ? String(Number(loan.emiAmount)) : '');
  const [emiDay, setEmiDay] = useState(loan ? String(loan.emiDay) : '5');
  const [startMonth, setStartMonth] = useState(loan ? loan.startDate.slice(0, 7) : monthKey());
  const [alreadyPaid, setAlreadyPaid] = useState('');

  const cleanPrincipal = parseAmountInput(principal);
  const rateValue = rate.trim() === '' ? 0 : Number(rate.replace(',', '.'));
  const rateOk = Number.isFinite(rateValue) && rateValue >= 0 && rateValue <= 100;
  const months = Number(tenure);
  const tenureOk = Number.isInteger(months) && months >= 1 && months <= 600;
  const day = Number(emiDay);
  const dayOk = Number.isInteger(day) && day >= 1 && day <= 31;
  const suggested = cleanPrincipal && rateOk && tenureOk ? calculateEmi(toPaise(cleanPrincipal), rateValue, months) : 0;
  const cleanEmi = emi.trim() ? parseAmountInput(emi) : suggested ? fromPaise(suggested) : null;
  const paidCount = alreadyPaid.trim() ? Number(alreadyPaid) : 0;
  const paidOk = Number.isInteger(paidCount) && paidCount >= 0 && (!tenureOk || paidCount <= months);
  const valid = !!name.trim() && !!cleanPrincipal && rateOk && tenureOk && dayOk && !!cleanEmi && paidOk;

  function close() {
    if (router.canGoBack()) router.back();
    else router.replace('/money/loans');
  }

  function save() {
    if (!valid || !cleanPrincipal || !cleanEmi) return;
    const fields = {
      direction,
      name: name.trim(),
      lender: lender.trim() || null,
      loanType,
      principal: cleanPrincipal,
      interestRate: rateValue.toFixed(2),
      tenureMonths: months,
      emiAmount: cleanEmi,
      emiDay: day,
      startDate: `${startMonth}-01`,
    };

    if (loan) {
      update('loans', loan.id, fields);
    } else {
      const created = create('loans', { ...fields, status: 'ACTIVE', note: null });
      addPastEmis(created.id, toPaise(cleanPrincipal), toPaise(cleanEmi));
    }
    close();
  }

  /** Fills in EMIs paid before the loan was added, so the balance and schedule are right. */
  function addPastEmis(loanId: string, principalPaise: number, emiPaise: number) {
    const r = monthlyRate(rateValue);
    const [y, m] = startMonth.split('-').map(Number);
    let balance = principalPaise;
    for (let i = 0; i < paidCount && balance > 0; i++) {
      const interest = Math.round(balance * r);
      const principalPart = Math.min(Math.max(0, emiPaise - interest), balance);
      balance -= principalPart;
      create('loanPayments', {
        loanId,
        expenseId: null,
        kind: 'EMI',
        // First EMI is due the month after the loan starts.
        paidOn: dueDateIn(y, m - 1 + 1 + i, day),
        amount: fromPaise(principalPart + interest),
        principalPart: fromPaise(principalPart),
        interestPart: fromPaise(interest),
        note: 'Paid before it was added to FineTracker',
      });
    }
  }

  const hasPayments = loan ? payments.some((p) => p.loanId === loan.id) : false;

  return (
    <Screen
      title={loan ? 'Edit loan' : 'New loan'}
      back
      right={
        loan ? (
          <IconButton
            icon="trash-outline"
            label="Delete loan"
            color={c.danger}
            onPress={() =>
              confirmDelete(`${loan.name}${hasPayments ? ' and its payments' : ''}`, () => {
                payments.filter((p) => p.loanId === loan.id).forEach((p) => remove('loanPayments', p.id));
                remove('loans', loan.id);
                router.replace('/money/loans');
              })
            }
          />
        ) : undefined
      }
      footer={<Button style={{ flex: 1 }} label="Save loan" onPress={save} disabled={!valid} />}
    >
      <Segmented
        label="Loan direction"
        value={direction}
        onChange={setDirection}
        options={[
          { value: 'BORROWED', label: 'I borrowed' },
          { value: 'LENT', label: 'I lent' },
        ]}
      />

      <Input label="Name" value={name} onChangeText={setName} placeholder="Home loan" />
      <Input
        label={direction === 'BORROWED' ? 'Bank or lender (optional)' : 'Borrower (optional)'}
        value={lender}
        onChangeText={setLender}
        placeholder={direction === 'BORROWED' ? 'SBI' : 'Name'}
      />

      <View style={{ gap: space.sm }}>
        <T variant="label">Type</T>
        <View style={styles.wrap}>
          {loanTypes.map((t) => (
            <Chip key={t} label={loanTypeInfo[t].label} icon={loanTypeInfo[t].icon} selected={loanType === t} onPress={() => setLoanType(t)} />
          ))}
        </View>
      </View>

      <Input label="Loan amount" prefix="₹" value={principal} onChangeText={setPrincipal} keyboardType="decimal-pad" placeholder="1500000" />
      <View style={styles.grid2}>
        <View style={{ flex: 1 }}>
          <Input label="Interest % a year" value={rate} onChangeText={setRate} keyboardType="decimal-pad" placeholder="8.5" />
        </View>
        <View style={{ flex: 1 }}>
          <Input label="Months" value={tenure} onChangeText={setTenure} keyboardType="number-pad" placeholder="240" />
        </View>
      </View>
      {tenureOk ? (
        <T variant="label">
          {months} months is {Math.floor(months / 12)} years{months % 12 ? ` ${months % 12} months` : ''}
        </T>
      ) : null}
      {!rateOk ? (
        <T variant="label" color={c.danger}>
          Interest must be between 0 and 100
        </T>
      ) : null}

      <Card style={{ padding: space.md }}>
        <Input
          label="EMI every month"
          prefix="₹"
          value={emi}
          onChangeText={setEmi}
          keyboardType="decimal-pad"
          placeholder={suggested ? String(Math.round(suggested / 100)) : '12500'}
        />
        <T variant="label">
          {suggested
            ? `Worked out from amount, interest and months: ${formatMoney(Math.round(suggested / 100))}. Leave it empty to use that, or type your bank's EMI.`
            : 'Fill in amount, interest and months to work out the EMI.'}
        </T>
      </Card>

      <View style={styles.grid2}>
        <View style={{ flex: 1 }}>
          <Input label="EMI day of month" value={emiDay} onChangeText={setEmiDay} keyboardType="number-pad" placeholder="5" />
        </View>
        {loan ? null : (
          <View style={{ flex: 1 }}>
            <Input label="EMIs already paid" value={alreadyPaid} onChangeText={setAlreadyPaid} keyboardType="number-pad" placeholder="0" />
          </View>
        )}
      </View>
      {!paidOk ? (
        <T variant="label" color={c.danger}>
          EMIs already paid can't be more than the months
        </T>
      ) : null}

      <View style={{ gap: space.sm }}>
        <T variant="label">Loan started in (first EMI the month after)</T>
        <View style={{ alignSelf: 'flex-start' }}>
          <MonthPicker value={startMonth} onChange={setStartMonth} years />
        </View>
      </View>
    </Screen>
  );
}
