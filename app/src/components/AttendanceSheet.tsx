import { useState } from 'react';
import { View } from 'react-native';
import { todayKey } from '../lib/dates';
import { dayRecord, formatClock } from '../lib/office';
import { create, getRecords, remove, update } from '../lib/store';
import { space } from '../lib/theme';
import type { Attendance, AttendanceStatus } from '../lib/types';
import { DateStepper } from './DateStepper';
import { confirmDelete } from './TaskRow';
import { Button, Input, Segmented, Sheet, T } from './ui';

const timePattern = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;

function onDay(day: string, time: string): string | null {
  if (!timePattern.test(time)) return null;
  const [y, m, d] = day.split('-').map(Number);
  const [h, min] = time.split(':').map(Number);
  return new Date(y, m - 1, d, h, min).toISOString();
}

/** Fix a day: times you forgot to tap, or mark leave, work from home or a holiday. */
export function AttendanceSheet({ record, onClose }: { record?: Attendance; onClose: () => void }) {
  const [day, setDay] = useState(record?.workDate ?? todayKey());
  const [status, setStatus] = useState<AttendanceStatus>(record?.status ?? 'PRESENT');
  const [inTime, setInTime] = useState(record?.checkInAt ? formatClock(record.checkInAt) : '');
  const [outTime, setOutTime] = useState(record?.checkOutAt ? formatClock(record.checkOutAt) : '');
  const working = status === 'PRESENT' || status === 'WFH';
  const inOk = !inTime || timePattern.test(inTime);
  const outOk = !outTime || timePattern.test(outTime);
  const order = !inTime || !outTime || !inOk || !outOk || inTime <= outTime;

  function save() {
    const fields = {
      workDate: day,
      status,
      checkInAt: working && inTime ? onDay(day, inTime) : null,
      checkOutAt: working && outTime ? onDay(day, outTime) : null,
    };
    const existing = record ?? dayRecord(getRecords('attendance'), day);
    if (existing) update('attendance', existing.id, fields);
    else create('attendance', { ...fields, note: null });
    onClose();
  }

  return (
    <Sheet
      visible
      onClose={onClose}
      title={record ? 'Edit day' : 'Add a day'}
      footer={
        <View style={{ flexDirection: 'row', gap: space.md, paddingTop: space.sm }}>
          {record ? (
            <Button
              variant="danger"
              label="Delete"
              onPress={() =>
                confirmDelete('this day', () => {
                  remove('attendance', record.id);
                  onClose();
                })
              }
            />
          ) : null}
          <Button label="Save" onPress={save} disabled={!inOk || !outOk || !order} style={{ flex: 1 }} />
        </View>
      }
    >
      {record ? null : <DateStepper value={day} onChange={setDay} label="Day" />}
      <Segmented<AttendanceStatus>
        label="Day type"
        value={status}
        onChange={setStatus}
        options={[
          { value: 'PRESENT', label: 'Office' },
          { value: 'WFH', label: 'Home' },
          { value: 'LEAVE', label: 'Leave' },
          { value: 'HOLIDAY', label: 'Holiday' },
        ]}
      />
      {working ? (
        <View style={{ flexDirection: 'row', gap: space.md }}>
          <View style={{ flex: 1 }}>
            <Input label="Check in (HH:MM)" value={inTime} onChangeText={setInTime} placeholder="09:30" keyboardType="numbers-and-punctuation" maxLength={5} />
          </View>
          <View style={{ flex: 1 }}>
            <Input label="Check out (HH:MM)" value={outTime} onChangeText={setOutTime} placeholder="18:30" keyboardType="numbers-and-punctuation" maxLength={5} />
          </View>
        </View>
      ) : null}
      {!inOk || !outOk ? <T variant="label">Write times as HH:MM, like 09:30.</T> : !order ? <T variant="label">Check out must be after check in.</T> : null}
    </Sheet>
  );
}
