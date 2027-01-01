import { View } from 'react-native';
import { addDays, formatLongDay, relativeDay, todayKey } from '../lib/dates';
import { radius, space, useColors } from '../lib/theme';
import { IconButton, T } from './ui';

/** Picks a date one day at a time: fast for the usual "today" or "yesterday", no extra library. */
export function DateStepper({
  value,
  onChange,
  label = 'Date',
  allowFuture = false,
}: {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  allowFuture?: boolean;
}) {
  const c = useColors();
  const today = todayKey();
  const canGoForward = allowFuture || value < today;
  const rel = relativeDay(value, today);
  return (
    <View style={{ gap: space.sm }}>
      <T variant="label">{label}</T>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          borderWidth: 1,
          borderColor: c.borderStrong,
          borderRadius: radius.md,
          backgroundColor: c.card,
        }}
      >
        <IconButton icon="chevron-back" label="Previous day" onPress={() => onChange(addDays(value, -1))} />
        <View style={{ flex: 1, alignItems: 'center' }} accessibilityLiveRegion="polite">
          <T weight="600">{formatLongDay(value)}</T>
          <T variant="small">{rel[0].toUpperCase() + rel.slice(1)}</T>
        </View>
        <View style={{ opacity: canGoForward ? 1 : 0.3 }}>
          <IconButton
            icon="chevron-forward"
            label="Next day"
            onPress={() => {
              if (canGoForward) onChange(addDays(value, 1));
            }}
          />
        </View>
      </View>
    </View>
  );
}
