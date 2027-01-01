import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { MoneyNav } from '../../../components/money';
import { PersonSheet } from '../../../components/PersonSheets';
import { Card, Empty, Fab, IconBadge, Input, ListRow, Screen, Stat, T, styles } from '../../../components/ui';
import { formatDay, relativeDay, todayKey } from '../../../lib/dates';
import { peopleTotals, personBalance, type PersonBalance } from '../../../lib/finance';
import { formatMoney } from '../../../lib/money';
import { useRecords } from '../../../lib/store';
import { space, useColors } from '../../../lib/theme';

export default function PeopleScreen() {
  const c = useColors();
  const people = useRecords('people');
  const entries = useRecords('personEntries');
  const [query, setQuery] = useState('');
  const [adding, setAdding] = useState(false);

  const balances = people.map((p) => personBalance(p, entries));
  const totals = peopleTotals(balances);
  const q = query.trim().toLowerCase();
  // Who owes you most first, then who you owe, then settled.
  const shown = balances
    .filter((b) => !q || b.person.name.toLowerCase().includes(q))
    .sort((a, b) => b.balance - a.balance || a.person.name.localeCompare(b.person.name));

  return (
    <Screen title="Money" fab={<Fab label="Add person" text="Add person" onPress={() => setAdding(true)} />}>
      <MoneyNav current="people" />

      <View style={styles.grid2}>
        <Card tone="owed" style={{ flex: 1 }}>
          <Stat label="You will get" value={formatMoney(totals.owedToYou / 100)} color={c.owed} />
          <T variant="label" color={c.owedStrong}>
            from {totals.owedToYouCount} {totals.owedToYouCount === 1 ? 'person' : 'people'}
          </T>
        </Card>
        <Card style={{ flex: 1 }}>
          <Stat label="You will give" value={formatMoney(totals.youOwe / 100)} />
          <T variant="label">
            to {totals.youOweCount} {totals.youOweCount === 1 ? 'person' : 'people'}
          </T>
        </Card>
      </View>

      {people.length > 5 ? <Input value={query} onChangeText={setQuery} placeholder="Search people" accessibilityLabel="Search people" /> : null}

      <Card flush>
        {shown.length ? (
          shown.map((b, i) => <PersonRow key={b.person.id} balance={b} last={i === shown.length - 1} />)
        ) : (
          <Empty text={q ? 'Nobody with that name.' : 'Add the people you lend to or borrow from. Each one keeps a running balance.'} />
        )}
      </Card>

      {adding ? (
        <PersonSheet
          onClose={() => setAdding(false)}
          onSaved={(id) => router.push({ pathname: '/money/person/[id]', params: { id } })}
        />
      ) : null}
    </Screen>
  );
}

function PersonRow({ balance, last }: { balance: PersonBalance; last: boolean }) {
  const c = useColors();
  const { person } = balance;
  const owesYou = balance.balance > 0;
  const youOwe = balance.balance < 0;
  const color = owesYou ? c.owed : c.text;
  const today = todayKey();
  const subtitle = balance.dueDate
    ? balance.dueDate < today
      ? `Was due ${formatDay(balance.dueDate)}`
      : `Promised ${relativeDay(balance.dueDate)}`
    : balance.lastEntryDate
      ? `Last entry ${formatDay(balance.lastEntryDate)}`
      : 'No entries yet';
  return (
    <ListRow
      last={last}
      onPress={() => router.push({ pathname: '/money/person/[id]', params: { id: person.id } })}
      accessibilityLabel={`${person.name}, ${owesYou ? `owes you ${formatMoney(balance.balance / 100)}` : youOwe ? `you owe ${formatMoney(-balance.balance / 100)}` : 'settled'}`}
      left={
        <IconBadge
          round
          letter={person.name.slice(0, 1).toUpperCase()}
          color={owesYou ? c.owed : c.text}
          background={owesYou ? c.owedSoft : c.cardMuted}
        />
      }
      title={
        <T weight="600" numberOfLines={1}>
          {person.name}
        </T>
      }
      subtitle={
        <T variant="label" color={balance.dueDate && balance.dueDate < today && balance.balance !== 0 ? c.danger : undefined}>
          {subtitle}
        </T>
      }
      right={
        <View style={{ alignItems: 'flex-end', gap: 2, marginLeft: space.sm }}>
          <T weight="600" numeric color={color}>
            {formatMoney(Math.abs(balance.balance) / 100)}
          </T>
          <T variant="label">{owesYou ? 'owes you' : youOwe ? 'you owe' : 'settled'}</T>
        </View>
      }
    />
  );
}
