import { useState } from 'react';
import { View } from 'react-native';
import { todayKey } from '../lib/dates';
import { parseAmountInput } from '../lib/money';
import { create, remove, update } from '../lib/store';
import { confirmDelete } from './TaskRow';
import { space, useColors } from '../lib/theme';
import type { PaymentMethod, Person, PersonEntry } from '../lib/types';
import { DateStepper } from './DateStepper';
import { Button, Chip, Input, Sheet, T, styles } from './ui';

/** Add or rename a person. Calls onSaved with the person's id. */
export function PersonSheet({ person, onClose, onSaved }: { person?: Person; onClose: () => void; onSaved?: (id: string) => void }) {
  const [name, setName] = useState(person?.name ?? '');
  const [phone, setPhone] = useState(person?.phone ?? '');
  const phoneClean = phone.trim();
  const phoneOk = !phoneClean || /^\+?[0-9 ]{6,19}$/.test(phoneClean);

  function save() {
    if (!name.trim() || !phoneOk) return;
    const fields = { name: name.trim(), phone: phoneClean || null };
    if (person) {
      update('people', person.id, fields);
      onSaved?.(person.id);
    } else {
      const created = create('people', { ...fields, note: null });
      onSaved?.(created.id);
    }
    onClose();
  }

  return (
    <Sheet
      visible
      onClose={onClose}
      title={person ? 'Edit person' : 'Add person'}
      footer={<Button label="Save" onPress={save} disabled={!name.trim() || !phoneOk} />}
    >
      <Input label="Name" value={name} onChangeText={setName} placeholder="Meena" autoFocus={!person} />
      <Input label="Phone (optional, for reminders)" value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="+91 98765 43210" />
      {!phoneOk ? <T variant="label">Use only digits, spaces and an optional +</T> : null}
    </Sheet>
  );
}

const methods: { value: PaymentMethod; label: string }[] = [
  { value: 'UPI', label: 'UPI' },
  { value: 'CASH', label: 'Cash' },
  { value: 'BANK', label: 'Bank' },
];

/** Money you gave to or got from a person. */
export function EntrySheet({
  person,
  direction,
  entry,
  onClose,
}: {
  person: Person;
  direction: 'GAVE' | 'GOT';
  entry?: PersonEntry;
  onClose: () => void;
}) {
  const c = useColors();
  const [amount, setAmount] = useState(entry ? String(Number(entry.amount)) : '');
  const [date, setDate] = useState(entry?.entryDate ?? todayKey());
  const [method, setMethod] = useState<PaymentMethod>(entry?.paymentMethod ?? 'UPI');
  const [note, setNote] = useState(entry?.note ?? '');
  const [dueDate, setDueDate] = useState<string | null>(entry?.dueDate ?? null);
  const clean = parseAmountInput(amount);
  const gave = (entry?.direction ?? direction) === 'GAVE';

  function save() {
    if (!clean) return;
    const fields = {
      direction: entry?.direction ?? direction,
      amount: clean,
      entryDate: date,
      paymentMethod: method,
      note: note.trim() || null,
      dueDate,
    };
    if (entry) update('personEntries', entry.id, fields);
    else create('personEntries', { ...fields, personId: person.id });
    onClose();
  }

  return (
    <Sheet
      visible
      onClose={onClose}
      title={gave ? `You gave ${person.name}` : `You got from ${person.name}`}
      footer={
        <View style={styles.grid2}>
          {entry ? (
            <Button
              variant="danger"
              label="Delete"
              onPress={() =>
                confirmDelete('this entry', () => {
                  remove('personEntries', entry.id);
                  onClose();
                })
              }
            />
          ) : null}
          <Button style={{ flex: 1 }} label="Save" onPress={save} disabled={!clean} color={gave ? c.owed : c.income} />
        </View>
      }
    >
      <Input label="Amount" prefix="₹" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="5000" autoFocus={!entry} />
      <View style={{ gap: space.sm }}>
        <T variant="label">How</T>
        <View style={styles.wrap}>
          {methods.map((m) => (
            <Chip key={m.value} label={m.label} selected={method === m.value} onPress={() => setMethod(m.value)} />
          ))}
        </View>
      </View>
      <DateStepper value={date} onChange={setDate} />
      <Input label="Note (optional)" value={note} onChangeText={setNote} placeholder={gave ? 'For school fees' : 'Paid back part'} />
      <View style={{ gap: space.sm }}>
        <T variant="label">{gave ? 'Promised to pay back by' : 'You promised to pay back by'}</T>
        {dueDate ? (
          <>
            <DateStepper label="Date" value={dueDate} onChange={setDueDate} allowFuture />
            <Button variant="ghost" label="No date" onPress={() => setDueDate(null)} />
          </>
        ) : (
          <View style={styles.wrap}>
            <Chip label="In a week" onPress={() => setDueDate(addDaysFromToday(7))} />
            <Chip label="In 2 weeks" onPress={() => setDueDate(addDaysFromToday(14))} />
            <Chip label="In a month" onPress={() => setDueDate(addDaysFromToday(30))} />
          </View>
        )}
      </View>
    </Sheet>
  );
}

function addDaysFromToday(days: number) {
  const now = new Date();
  return todayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + days));
}
