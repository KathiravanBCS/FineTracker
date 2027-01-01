import { router, type Href } from 'expo-router';
import { View } from 'react-native';
import { formatDay } from '../lib/dates';
import { isIncome } from '../lib/finance';
import { categoryIcons, formatMoney } from '../lib/money';
import { useColors } from '../lib/theme';
import type { Expense } from '../lib/types';
import { IconBadge, ListRow, Segmented, T, type IconName } from './ui';

export type MoneySection = 'overview' | 'loans' | 'people' | 'budgets';

const sections: { value: MoneySection; label: string; href: Href }[] = [
  { value: 'overview', label: 'Overview', href: '/money' },
  { value: 'loans', label: 'Loans', href: '/money/loans' },
  { value: 'people', label: 'People', href: '/money/people' },
  { value: 'budgets', label: 'Budgets', href: '/money/budgets' },
];

/** The top switcher of the Money tab. */
export function MoneyNav({ current }: { current: MoneySection }) {
  return (
    <Segmented
      label="Money sections"
      value={current}
      options={sections.map(({ value, label }) => ({ value, label }))}
      onChange={(value) => {
        if (value === current) return;
        const target = sections.find((s) => s.value === value);
        if (target) router.replace(target.href);
      }}
    />
  );
}

/** An amount with its sign: +₹65,000 for money in, −₹420 for money out. */
export function signed(amount: string | number, income: boolean) {
  return `${income ? '+' : '−'}${formatMoney(amount)}`;
}

export function TransactionRow({ expense, last, onPress }: { expense: Expense; last?: boolean; onPress?: () => void }) {
  const c = useColors();
  const income = isIncome(expense);
  const method = expense.paymentMethod ? ` · ${expense.paymentMethod[0]}${expense.paymentMethod.slice(1).toLowerCase()}` : '';
  return (
    <ListRow
      last={last}
      onPress={onPress}
      accessibilityLabel={`${income ? 'Income' : 'Expense'} ${expense.note ?? expense.category}, ${formatMoney(expense.amount)}`}
      left={
        <IconBadge
          icon={(categoryIcons[expense.category] ?? (income ? 'arrow-up' : 'arrow-down')) as IconName}
          color={income ? c.income : c.text}
          background={income ? c.incomeSoft : c.cardMuted}
        />
      }
      title={expense.note ?? expense.category}
      subtitle={`${expense.category}${method} · ${formatDay(expense.spentOn)}`}
      right={
        <View style={{ alignItems: 'flex-end' }}>
          <T weight="600" numeric color={income ? c.income : c.text}>
            {signed(expense.amount, income)}
          </T>
        </View>
      }
    />
  );
}
