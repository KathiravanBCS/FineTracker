import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { SyncBadge } from '../../components/SyncBadge';
import { confirmDelete } from '../../components/TaskRow';
import { Button, Card, Chip, Empty, Input, Screen, SectionTitle, styles } from '../../components/ui';
import { formatDay, monthKey, todayKey } from '../../lib/dates';
import { expenseCategories, formatMoney, sumAmounts } from '../../lib/money';
import { create, remove, useRecords } from '../../lib/store';
import { useColors } from '../../lib/theme';
import type { PaymentMethod } from '../../lib/types';

const methods: PaymentMethod[] = ['UPI', 'CASH', 'CARD', 'BANK'];

export default function ExpensesScreen() {
  const c = useColors();
  const expenses = useRecords('expenses');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(expenseCategories[0]);
  const [method, setMethod] = useState<PaymentMethod>('UPI');
  const [note, setNote] = useState('');

  const cleanAmount = amount.replace(',', '.').trim();
  const valid = /^\d{1,10}(\.\d{1,2})?$/.test(cleanAmount) && Number(cleanAmount) > 0;

  function add() {
    if (!valid) return;
    create('expenses', {
      amount: Number(cleanAmount).toFixed(2),
      currency: 'INR',
      category,
      note: note.trim() || null,
      paymentMethod: method,
      spentOn: todayKey(),
    });
    setAmount('');
    setNote('');
  }

  const month = monthKey();
  const thisMonth = expenses
    .filter((e) => e.spentOn.startsWith(month))
    .sort((a, b) => b.spentOn.localeCompare(a.spentOn) || b.modifiedAt.localeCompare(a.modifiedAt));
  const total = sumAmounts(thisMonth.map((e) => e.amount));
  const byCategory = [...new Set(thisMonth.map((e) => e.category))]
    .map((cat) => ({ cat, total: sumAmounts(thisMonth.filter((e) => e.category === cat).map((e) => e.amount)) }))
    .sort((a, b) => Number(b.total) - Number(a.total));

  return (
    <Screen title="Expenses" right={<SyncBadge />}>
      <Card>
        <Input value={amount} onChangeText={setAmount} placeholder="Amount (₹)" keyboardType="decimal-pad" style={{ fontSize: 22 }} />
        <View style={styles.wrap}>
          {expenseCategories.map((cat) => (
            <Chip key={cat} label={cat} selected={category === cat} onPress={() => setCategory(cat)} />
          ))}
        </View>
        <View style={styles.wrap}>
          {methods.map((m) => (
            <Chip key={m} label={m} selected={method === m} onPress={() => setMethod(m)} />
          ))}
        </View>
        <Input value={note} onChangeText={setNote} placeholder="Note (optional)" onSubmitEditing={add} />
        <Button label="Add expense" onPress={add} disabled={!valid} />
      </Card>

      <SectionTitle>This month</SectionTitle>
      <Card>
        <Text style={{ color: c.text, fontSize: 26, fontWeight: '700' }}>{formatMoney(total)}</Text>
        {byCategory.map(({ cat, total: t }) => (
          <View key={cat} style={{ gap: 4 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ color: c.text }}>{cat}</Text>
              <Text style={{ color: c.muted }}>{formatMoney(t)}</Text>
            </View>
            <View style={{ height: 6, borderRadius: 3, backgroundColor: c.chip }}>
              <View
                style={{
                  height: 6,
                  borderRadius: 3,
                  backgroundColor: c.primary,
                  width: `${Number(total) ? (Number(t) / Number(total)) * 100 : 0}%`,
                }}
              />
            </View>
          </View>
        ))}
      </Card>

      <SectionTitle>Recent</SectionTitle>
      <Card>
        {thisMonth.length ? (
          thisMonth.map((e) => (
            <View key={e.id} style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: c.text, fontSize: 15 }}>
                  {e.category}
                  {e.note ? <Text style={{ color: c.muted }}> · {e.note}</Text> : null}
                </Text>
                <Text style={{ color: c.muted, fontSize: 12 }}>
                  {formatDay(e.spentOn)}
                  {e.paymentMethod ? ` · ${e.paymentMethod}` : ''}
                </Text>
              </View>
              <Text style={{ color: c.text, fontWeight: '600' }}>{formatMoney(e.amount, e.currency)}</Text>
              <Pressable accessibilityLabel="Delete expense" hitSlop={8} onPress={() => confirmDelete('this expense', () => remove('expenses', e.id))}>
                <Ionicons name="trash-outline" size={18} color={c.muted} />
              </Pressable>
            </View>
          ))
        ) : (
          <Empty text="No expenses this month." />
        )}
      </Card>
    </Screen>
  );
}
