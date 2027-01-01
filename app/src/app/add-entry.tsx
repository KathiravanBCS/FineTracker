import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, Text, TextInput, View } from 'react-native';
import { DateStepper } from '../components/DateStepper';
import { confirmDelete } from '../components/TaskRow';
import { Button, Chip, IconButton, Input, Screen, Segmented, T, styles, type IconName } from '../components/ui';
import { todayKey } from '../lib/dates';
import { categoryIcons, expenseCategories, incomeCategories, parseAmountInput } from '../lib/money';
import { create, remove, update, useRecord } from '../lib/store';
import { radius, space, type, useColors } from '../lib/theme';
import type { PaymentMethod, TransactionKind } from '../lib/types';

const methods: { value: PaymentMethod; label: string }[] = [
  { value: 'UPI', label: 'UPI' },
  { value: 'CASH', label: 'Cash' },
  { value: 'CARD', label: 'Card' },
  { value: 'BANK', label: 'Bank' },
];

/** Add or edit one income or expense. Opens as a sheet over the current screen. */
export default function AddEntryScreen() {
  const c = useColors();
  const params = useLocalSearchParams<{ kind?: string; id?: string }>();
  const existing = useRecord('expenses', params.id);
  const [kind, setKind] = useState<TransactionKind>(
    existing?.kind ?? (params.kind === 'INCOME' ? 'INCOME' : 'EXPENSE'),
  );
  const [amount, setAmount] = useState(existing ? String(Number(existing.amount)) : '');
  const [category, setCategory] = useState(existing?.category ?? (kind === 'INCOME' ? incomeCategories[0] : expenseCategories[0]));
  const [method, setMethod] = useState<PaymentMethod>(existing?.paymentMethod ?? 'UPI');
  const [date, setDate] = useState(existing?.spentOn ?? todayKey());
  const [note, setNote] = useState(existing?.note ?? '');

  const categories = kind === 'INCOME' ? incomeCategories : expenseCategories;
  const clean = parseAmountInput(amount);
  const kindColor = kind === 'INCOME' ? c.income : c.danger;

  function changeKind(next: TransactionKind) {
    setKind(next);
    const list = next === 'INCOME' ? incomeCategories : expenseCategories;
    if (!list.includes(category)) setCategory(list[0]);
  }

  function save() {
    if (!clean) return;
    const fields = {
      kind,
      amount: clean,
      currency: 'INR',
      category,
      note: note.trim() || null,
      paymentMethod: method,
      spentOn: date,
    };
    if (existing) update('expenses', existing.id, fields);
    else create('expenses', fields);
    close();
  }

  function close() {
    if (router.canGoBack()) router.back();
    else router.replace('/money');
  }

  return (
    <Screen
      title={existing ? 'Edit entry' : 'New entry'}
      back
      right={
        existing ? (
          <IconButton
            icon="trash-outline"
            label="Delete entry"
            color={c.danger}
            onPress={() =>
              confirmDelete('this entry', () => {
                remove('expenses', existing.id);
                close();
              })
            }
          />
        ) : undefined
      }
      footer={
        <Button
          style={{ flex: 1 }}
          label={kind === 'INCOME' ? 'Save income' : 'Save expense'}
          onPress={save}
          disabled={!clean}
        />
      }
    >
      <Segmented
        label="Entry type"
        value={kind}
        onChange={changeKind}
        options={[
          { value: 'EXPENSE', label: 'Expense', color: c.danger },
          { value: 'INCOME', label: 'Income', color: c.income },
        ]}
      />

      <View style={{ alignItems: 'center', gap: space.xs }}>
        <T variant="label">Amount</T>
        <View style={[styles.row, { gap: space.xs }]}>
          <Text style={[type.display, { fontSize: 40, color: c.muted }]}>₹</Text>
          <TextInput
            accessibilityLabel="Amount in rupees"
            value={amount}
            onChangeText={setAmount}
            placeholder="0"
            placeholderTextColor={c.faint}
            keyboardType="decimal-pad"
            autoFocus={!existing}
            style={[type.display, { fontSize: 40, color: kindColor, minWidth: 80, textAlign: 'center', fontVariant: ['tabular-nums'] }, Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null]}
          />
        </View>
        {amount && !clean ? (
          <T variant="label" color={c.danger}>
            Enter an amount above 0 with at most 2 decimals
          </T>
        ) : null}
      </View>

      <View style={{ gap: space.sm }}>
        <T variant="label">Category</T>
        <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {categories.map((cat) => {
            const selected = cat === category;
            return (
              <Pressable
                key={cat}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                onPress={() => setCategory(cat)}
                style={{
                  width: '23%',
                  flexGrow: 1,
                  minHeight: 64,
                  borderRadius: radius.md,
                  borderWidth: 2,
                  borderColor: selected ? c.primary : 'transparent',
                  backgroundColor: selected ? c.primarySoft : c.cardMuted,
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: space.xs,
                }}
              >
                <Ionicons
                  name={(categoryIcons[cat] ?? 'ellipsis-horizontal-outline') as IconName}
                  size={20}
                  color={selected ? c.primaryStrong : c.text}
                />
                <T variant="small" color={selected ? c.primaryStrong : c.text}>
                  {cat}
                </T>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={{ gap: space.sm }}>
        <T variant="label">{kind === 'INCOME' ? 'Received in' : 'Paid with'}</T>
        <View style={styles.wrap}>
          {methods.map((m) => (
            <Chip key={m.value} label={m.label} selected={method === m.value} onPress={() => setMethod(m.value)} />
          ))}
        </View>
      </View>

      <DateStepper value={date} onChange={setDate} />

      <Input label="Note (optional)" value={note} onChangeText={setNote} placeholder={kind === 'INCOME' ? 'January salary' : 'Lunch with team'} onSubmitEditing={save} />
    </Screen>
  );
}
