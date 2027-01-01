import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, Share, View } from 'react-native';
import { EntrySheet, PersonSheet } from '../../../../components/PersonSheets';
import { confirmDelete } from '../../../../components/TaskRow';
import { Button, Card, Empty, IconBadge, IconButton, ListRow, Screen, SectionTitle, Stat, T, styles } from '../../../../components/ui';
import { formatDay, relativeDay, todayKey } from '../../../../lib/dates';
import { personBalance, runningBalances } from '../../../../lib/finance';
import { formatMoney } from '../../../../lib/money';
import { remove, useRecord, useRecords } from '../../../../lib/store';
import { space, useColors } from '../../../../lib/theme';
import type { PersonEntry } from '../../../../lib/types';

export default function PersonLedgerScreen() {
  const c = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const person = useRecord('people', id);
  const entries = useRecords('personEntries');
  const [adding, setAdding] = useState<'GAVE' | 'GOT' | null>(null);
  const [editing, setEditing] = useState<PersonEntry | null>(null);
  const [editingPerson, setEditingPerson] = useState(false);

  if (!person) {
    return (
      <Screen title="Person" back>
        <Card>
          <Empty text="This person was deleted." />
        </Card>
      </Screen>
    );
  }

  const b = personBalance(person, entries);
  const running = runningBalances(b.entries);
  const owesYou = b.balance > 0;
  const youOwe = b.balance < 0;
  const amount = formatMoney(Math.abs(b.balance) / 100);
  const today = todayKey();

  async function remind() {
    if (!person) return;
    const message = `Hi ${person.name}, a gentle reminder about the ${amount}${
      b.dueDate ? ` you said you'd return by ${formatDay(b.dueDate)}` : ''
    }. Thank you!`;
    if (person.phone) {
      const url = `sms:${person.phone.replace(/\s/g, '')}?body=${encodeURIComponent(message)}`;
      if (await Linking.canOpenURL(url).catch(() => false)) {
        await Linking.openURL(url);
        return;
      }
    }
    await Share.share({ message });
  }

  return (
    <Screen
      title={person.name}
      subtitle={person.phone ?? undefined}
      back
      right={
        <View style={styles.row}>
          {person.phone ? (
            <IconButton
              icon="call-outline"
              label={`Call ${person.name}`}
              color={c.primaryStrong}
              background={c.card}
              onPress={() => void Linking.openURL(`tel:${person.phone?.replace(/\s/g, '')}`)}
            />
          ) : null}
          <IconButton icon="create-outline" label="Edit person" onPress={() => setEditingPerson(true)} />
        </View>
      }
      footer={
        <>
          <Button style={{ flex: 1 }} label="You gave" icon="arrow-up" color={c.owed} onPress={() => setAdding('GAVE')} />
          <Button style={{ flex: 1 }} label="You got" icon="arrow-down" color={c.income} onPress={() => setAdding('GOT')} />
        </>
      }
    >
      <Card tone={owesYou ? 'owed' : undefined}>
        <Stat
          label={owesYou ? `${person.name} owes you` : youOwe ? `You owe ${person.name}` : 'All settled'}
          value={amount}
          size="display"
          color={owesYou ? c.owed : undefined}
        />
        {b.dueDate && b.balance !== 0 ? (
          <T variant="label" color={b.dueDate < today ? c.danger : owesYou ? c.owedStrong : undefined} weight={b.dueDate < today ? '600' : '400'}>
            {b.dueDate < today ? `Was due ${formatDay(b.dueDate)}` : `Promised by ${formatDay(b.dueDate)} · ${relativeDay(b.dueDate)}`}
          </T>
        ) : null}
        {owesYou ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => void remind()}
            style={({ pressed }) => ({
              alignSelf: 'flex-start',
              minHeight: 44,
              paddingHorizontal: space.lg,
              borderRadius: 22,
              borderWidth: 1,
              borderColor: c.owed,
              backgroundColor: c.card,
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.sm,
              opacity: pressed ? 0.7 : 1,
            })}
          >
            <Ionicons name="chatbubble-outline" size={16} color={c.owedStrong} />
            <T variant="label" weight="600" color={c.owedStrong}>
              Send a reminder
            </T>
          </Pressable>
        ) : null}
      </Card>

      <SectionTitle>History</SectionTitle>
      <Card flush>
        {b.entries.length ? (
          b.entries.map((e, i) => {
            const gave = e.direction === 'GAVE';
            const color = gave ? c.owed : c.income;
            const bal = Number(running.get(e.id) ?? '0');
            return (
              <ListRow
                key={e.id}
                last={i === b.entries.length - 1}
                onPress={() => setEditing(e)}
                accessibilityLabel={`${gave ? 'You gave' : 'You got'} ${formatMoney(Number(e.amount))} on ${formatDay(e.entryDate)}. Edit`}
                left={<IconBadge icon={gave ? 'arrow-up' : 'arrow-down'} color={color} background={gave ? c.owedSoft : c.incomeSoft} />}
                title={`${gave ? 'You gave' : 'You got'} · ${formatDay(e.entryDate)}`}
                subtitle={[e.note, e.paymentMethod ? e.paymentMethod[0] + e.paymentMethod.slice(1).toLowerCase() : null].filter(Boolean).join(' · ') || undefined}
                right={
                  <View style={{ alignItems: 'flex-end', gap: 2 }}>
                    <T weight="600" numeric color={color}>
                      {formatMoney(Number(e.amount))}
                    </T>
                    <T variant="label" numeric>
                      {bal === 0 ? 'Settled' : `Balance ${formatMoney(Math.abs(bal))}`}
                    </T>
                  </View>
                }
              />
            );
          })
        ) : (
          <Empty text={`Tap "You gave" when you lend ${person.name} money, and "You got" when they pay you back.`} />
        )}
      </Card>

      <Button
        variant="danger"
        label={`Delete ${person.name}`}
        onPress={() =>
          confirmDelete(`${person.name} and their history`, () => {
            b.entries.forEach((e) => remove('personEntries', e.id));
            remove('people', person.id);
            router.replace('/money/people');
          })
        }
      />

      {adding ? <EntrySheet person={person} direction={adding} onClose={() => setAdding(null)} /> : null}
      {editing ? <EntrySheet person={person} direction={editing.direction} entry={editing} onClose={() => setEditing(null)} /> : null}
      {editingPerson ? <PersonSheet person={person} onClose={() => setEditingPerson(false)} /> : null}
    </Screen>
  );
}
