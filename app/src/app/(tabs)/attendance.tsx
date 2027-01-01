import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { AttendanceSheet } from '../../components/AttendanceSheet';
import { MonthPicker } from '../../components/MonthPicker';
import { Card, Empty, Screen, SectionTitle, Stat, T } from '../../components/ui';
import { formatLongDay, monthKey, todayKey } from '../../lib/dates';
import { formatClock, formatDuration, minutesWorked } from '../../lib/office';
import { useRecords } from '../../lib/store';
import { radius, space, useColors } from '../../lib/theme';
import type { Attendance } from '../../lib/types';
import { useNow } from '../../lib/useNow';

const weekdays = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

/** Check-in / check-out history by month, with leave and holidays. */
export default function AttendanceScreen() {
  const c = useColors();
  const now = useNow(60_000);
  const today = todayKey(now);
  const [month, setMonth] = useState(monthKey());
  const [editing, setEditing] = useState<Attendance | 'new' | null>(null);
  const all = useRecords('attendance');

  // One record per day (the newest wins if two devices made one).
  const byDay = new Map<string, Attendance>();
  for (const r of all.filter((r) => r.workDate.startsWith(month)).sort((a, b) => a.modifiedAt.localeCompare(b.modifiedAt))) {
    byDay.set(r.workDate, r);
  }
  const days = [...byDay.values()].sort((a, b) => b.workDate.localeCompare(a.workDate));
  const worked = days.filter((d) => d.checkInAt);
  const totalMinutes = worked.reduce((n, d) => n + minutesWorked(d, now), 0);
  const avgIn = worked.length
    ? Math.round(worked.reduce((n, d) => { const t = new Date(d.checkInAt as string); return n + t.getHours() * 60 + t.getMinutes(); }, 0) / worked.length)
    : null;
  const leaves = days.filter((d) => d.status === 'LEAVE').length;

  const [y, m] = month.split('-').map(Number);
  const firstWeekday = (new Date(y, m - 1, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(y, m, 0).getDate();

  return (
    <Screen
      title="Attendance"
      right={
        <Pressable accessibilityRole="button" accessibilityLabel="Add a missed day" onPress={() => setEditing('new')} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="add" size={26} color={c.primaryStrong} />
        </Pressable>
      }
    >
      <MonthPicker value={month} onChange={setMonth} />

      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <Card style={{ flex: 1 }}>
          <Stat label="Days in" value={String(worked.length)} size="body" />
        </Card>
        <Card style={{ flex: 1 }}>
          <Stat label="Hours" value={formatDuration(totalMinutes)} size="body" />
        </Card>
        <Card style={{ flex: 1 }}>
          <Stat
            label={leaves ? `Avg in · ${leaves} leave` : 'Avg check-in'}
            value={avgIn === null ? '—' : `${String(Math.floor(avgIn / 60)).padStart(2, '0')}:${String(avgIn % 60).padStart(2, '0')}`}
            size="body"
          />
        </Card>
      </View>

      <Card>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {weekdays.map((d, i) => (
            <View key={`h${i}`} style={{ width: `${100 / 7}%`, alignItems: 'center', paddingBottom: space.xs }}>
              <T variant="small">{d}</T>
            </View>
          ))}
          {Array.from({ length: firstWeekday }, (_, i) => (
            <View key={`b${i}`} style={{ width: `${100 / 7}%`, height: 40 }} />
          ))}
          {Array.from({ length: daysInMonth }, (_, i) => {
            const key = `${month}-${String(i + 1).padStart(2, '0')}`;
            const rec = byDay.get(key);
            const bg = !rec ? 'transparent' : rec.status === 'LEAVE' ? c.owedSoft : rec.status === 'HOLIDAY' ? c.cardMuted : c.primarySoft;
            const fg = !rec ? c.faint : rec.status === 'LEAVE' ? c.owed : rec.status === 'HOLIDAY' ? c.muted : c.primaryStrong;
            return (
              <View key={key} style={{ width: `${100 / 7}%`, padding: 2 }}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${formatLongDay(key)}${rec ? `, ${rec.status.toLowerCase()}` : ''}`}
                  onPress={() => (rec ? setEditing(rec) : key <= today ? setEditing('new') : undefined)}
                  style={{
                    height: 40,
                    borderRadius: radius.sm,
                    backgroundColor: bg,
                    borderWidth: key === today ? 1.5 : 0,
                    borderColor: c.primary,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <T variant="label" numeric weight={rec ? '600' : '400'} color={fg}>
                    {i + 1}
                  </T>
                </Pressable>
              </View>
            );
          })}
        </View>
        <T variant="small">Blue: worked · Orange: leave · Grey: holiday. Tap a day to fix it.</T>
      </Card>

      <SectionTitle>Log</SectionTitle>
      <Card flush>
        {days.length ? (
          days.map((d, i) => (
            <Pressable
              key={d.id}
              accessibilityRole="button"
              onPress={() => setEditing(d)}
              style={{ minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: space.md, borderBottomWidth: i === days.length - 1 ? 0 : 1, borderColor: c.border }}
            >
              <View style={{ flex: 1 }}>
                <T weight="600">{formatLongDay(d.workDate)}</T>
                <T variant="label" numeric>
                  {d.status === 'LEAVE'
                    ? 'Leave'
                    : d.status === 'HOLIDAY'
                      ? 'Holiday'
                      : `${d.status === 'WFH' ? 'Home · ' : ''}${formatClock(d.checkInAt)} → ${d.checkOutAt ? formatClock(d.checkOutAt) : d.workDate === today ? 'now' : '—'}`}
                </T>
              </View>
              <T weight="600" numeric color={d.status === 'LEAVE' ? c.owed : d.checkInAt && !d.checkOutAt && d.workDate === today ? c.primaryStrong : undefined}>
                {d.checkInAt ? formatDuration(minutesWorked(d, now)) : ''}
              </T>
            </Pressable>
          ))
        ) : (
          <Empty text="No days recorded this month. Check in from Today, or tap + to add a day." />
        )}
      </Card>

      {editing ? <AttendanceSheet record={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} /> : null}
    </Screen>
  );
}
