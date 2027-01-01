import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { todayKey } from '../lib/dates';
import { addWorkLog, checkOut, dayRecord, formatDuration, minutesWorked } from '../lib/office';
import { useRecords } from '../lib/store';
import { radius, space, type, useColors } from '../lib/theme';
import { Button, Sheet, T } from './ui';

/** Check-out asks "anything else you did today?" so the day's work log is complete. */
export function CheckOutSheet({ onClose }: { onClose: () => void }) {
  const c = useColors();
  const today = todayKey();
  const record = dayRecord(useRecords('attendance'), today);
  const logs = useRecords('workLogs').filter((l) => l.logDate === today);
  const [text, setText] = useState('');

  function done() {
    // One line per line typed, so a list pasted or typed becomes separate log items.
    text
      .split('\n')
      .map((line) => line.replace(/^[-•*]\s*/, '').trim())
      .filter(Boolean)
      .forEach((line) => addWorkLog(line, 'TYPED'));
    checkOut();
    onClose();
  }

  return (
    <Sheet
      visible
      onClose={onClose}
      title="Check out"
      footer={<Button label="Check out" icon="log-out-outline" onPress={done} style={{ marginTop: space.sm }} />}
    >
      <T variant="label" numeric>
        {formatDuration(minutesWorked(record))} at work today · {logs.length} {logs.length === 1 ? 'item' : 'items'} in the work log
      </T>
      <View style={{ gap: space.sm }}>
        <T weight="600">Anything else you did today?</T>
        <TextInput
          value={text}
          onChangeText={setText}
          multiline
          placeholder={'One per line, e.g.\nReviewed the payment screen\nCall with the client'}
          placeholderTextColor={c.faint}
          accessibilityLabel="Anything else you did today"
          style={[
            type.body,
            { minHeight: 96, borderWidth: 1, borderColor: c.borderStrong, borderRadius: radius.md, padding: space.md, color: c.text, backgroundColor: c.cardMuted, textAlignVertical: 'top' },
          ]}
        />
      </View>
    </Sheet>
  );
}
