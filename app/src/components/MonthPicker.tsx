import { View } from 'react-native';
import { formatMonth, monthKey } from '../lib/dates';
import { IconButton, T } from './ui';

export function shiftMonth(month: string, by: number): string {
  const [y, m] = month.split('-').map(Number);
  return monthKey(new Date(y, m - 1 + by, 1));
}

/** "‹ January 2027 ›" in the screen header. */
export function MonthPicker({
  value,
  onChange,
  years,
}: {
  value: string;
  onChange: (month: string) => void;
  /** Also show buttons that jump a whole year (for dates long ago, like a loan's start). */
  years?: boolean;
}) {
  const isCurrent = value >= monthKey();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      {years ? (
        <IconButton icon="play-back-outline" label="A year earlier" onPress={() => onChange(shiftMonth(value, -12))} />
      ) : null}
      <IconButton icon="chevron-back" label="Previous month" onPress={() => onChange(shiftMonth(value, -1))} />
      <T variant="label" weight="600" style={{ minWidth: 104, textAlign: 'center' }}>
        {formatMonth(value)}
      </T>
      <View style={{ opacity: isCurrent ? 0.3 : 1 }}>
        <IconButton
          icon="chevron-forward"
          label="Next month"
          onPress={() => {
            if (!isCurrent) onChange(shiftMonth(value, 1));
          }}
        />
      </View>
      {years ? (
        <View style={{ opacity: shiftMonth(value, 12) > monthKey() ? 0.3 : 1 }}>
          <IconButton
            icon="play-forward-outline"
            label="A year later"
            onPress={() => {
              if (shiftMonth(value, 12) <= monthKey()) onChange(shiftMonth(value, 12));
            }}
          />
        </View>
      ) : null}
    </View>
  );
}
