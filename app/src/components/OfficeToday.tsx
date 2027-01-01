import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { formatLongDay, todayKey } from '../lib/dates';
import { checkIn, dayRecord, formatClock, formatDuration, inMode, minutesWorked } from '../lib/office';
import { targetMinutes, usePrefs } from '../lib/prefs';
import { useRecords } from '../lib/store';
import { radius, space, useColors } from '../lib/theme';
import type { Task } from '../lib/types';
import { useNow } from '../lib/useNow';
import { ModeSwitch } from './Brand';
import { CheckOutSheet } from './CheckOutSheet';
import { SyncBadge } from './SyncBadge';
import { TaskRow } from './TaskRow';
import { TaskSheet } from './TaskSheet';
import { Card, Empty, ProgressBar, Screen, SectionTitle, T } from './ui';
import { SpeakButton, VoiceSheet } from './VoiceSheet';

/** Today in Office mode: check in / out with a running timer, today's office tasks and work log. */
export function OfficeToday() {
  const c = useColors();
  const prefs = usePrefs();
  const now = useNow();
  const today = todayKey(now);
  const tasks = useRecords('tasks').filter((t) => inMode(t, 'OFFICE'));
  const record = dayRecord(useRecords('attendance'), today);
  const logs = useRecords('workLogs').filter((l) => l.logDate === today);
  const [editing, setEditing] = useState<Task | 'new' | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [checkingOut, setCheckingOut] = useState(false);

  const target = targetMinutes(prefs);
  const worked = minutesWorked(record, now);
  const atWork = !!record?.checkInAt && !record.checkOutAt;
  const off = record?.status === 'LEAVE' || record?.status === 'HOLIDAY';
  const leaveAt = record?.checkInAt ? new Date(new Date(record.checkInAt).getTime() + target * 60000) : null;

  const todays = tasks
    .filter((t) => t.status !== 'DONE' && t.dueDate !== null && t.dueDate <= today)
    .sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? '') || (a.dueTime ?? '99').localeCompare(b.dueTime ?? '99'));
  const doneToday = tasks.filter((t) => t.status === 'DONE' && t.completedAt && todayKey(new Date(t.completedAt)) === today);

  return (
    <Screen title="Work day" subtitle={formatLongDay(today)} right={<SyncBadge />} fab={<SpeakButton onPress={() => setSpeaking(true)} />}>
      <ModeSwitch />

      <Card tone="hero">
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>
            <T variant="label" color={c.heroMuted}>
              {off
                ? record?.status === 'LEAVE'
                  ? 'On leave today'
                  : 'Holiday today'
                : record?.checkInAt
                  ? atWork
                    ? `Checked in at ${formatClock(record.checkInAt)}`
                    : `${formatClock(record.checkInAt)} to ${formatClock(record.checkOutAt)}`
                  : `Office hours ${prefs.officeStart} to ${prefs.officeEnd}`}
            </T>
            <T variant="display" weight="600" numeric color={c.heroText}>
              {record?.checkInAt ? formatDuration(worked) : off ? 'Day off' : 'Not checked in'}
            </T>
          </View>
          {atWork ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: radius.pill, paddingHorizontal: space.md, minHeight: 32 }}>
              <Ionicons name="time-outline" size={16} color={c.heroText} />
              <T variant="label" color={c.heroText}>
                At work
              </T>
            </View>
          ) : null}
        </View>
        {record?.checkInAt ? (
          <>
            <ProgressBar value={worked / target} color={c.heroText} track="rgba(255,255,255,0.25)" label={`${Math.round((worked / target) * 100)} percent of the work day`} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <T variant="label" color={c.heroMuted} numeric>
                Target {formatDuration(target)}
              </T>
              {atWork && leaveAt ? (
                <T variant="label" color={c.heroMuted} numeric>
                  {worked >= target ? 'Target reached' : `Leave around ${formatClock(leaveAt.toISOString())}`}
                </T>
              ) : null}
            </View>
          </>
        ) : null}
        <Pressable
          accessibilityRole="button"
          onPress={() => (atWork ? setCheckingOut(true) : checkIn())}
          style={({ pressed }) => ({
            minHeight: 48,
            borderRadius: radius.md,
            backgroundColor: '#FFFFFF',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: space.sm,
            opacity: pressed ? 0.85 : 1,
          })}
        >
          <Ionicons name={atWork ? 'log-out-outline' : 'log-in-outline'} size={20} color="#1E3A8A" />
          <T weight="600" color="#1E3A8A">
            {atWork ? 'Check out' : record?.checkOutAt ? 'Check in again' : 'Check in'}
          </T>
        </Pressable>
      </Card>

      <SectionTitle
        right={
          <T variant="label" numeric>
            {doneToday.length} done
          </T>
        }
      >
        Office tasks today
      </SectionTitle>
      <Card flush>
        {todays.length ? (
          todays.slice(0, 8).map((t, i) => <TaskRow key={t.id} task={t} last={i === Math.min(todays.length, 8) - 1} onPress={() => setEditing(t)} />)
        ) : (
          <Empty
            text={doneToday.length ? 'All office tasks done for today.' : 'No office tasks for today.'}
          />
        )}
        <Pressable accessibilityRole="button" onPress={() => setEditing('new')} style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <Ionicons name="add" size={20} color={c.primaryStrong} />
          <T weight="600" color={c.primaryStrong}>
            Add office task
          </T>
        </Pressable>
      </Card>

      <SectionTitle
        right={
          <Pressable accessibilityRole="button" onPress={() => router.push('/worklog')} style={{ minHeight: 44, justifyContent: 'center' }}>
            <T variant="label" weight="600" color={c.primaryStrong}>
              Work log
            </T>
          </Pressable>
        }
      >
        Done today
      </SectionTitle>
      <Card flush>
        {logs.length ? (
          logs
            .sort((a, b) => a.modifiedAt.localeCompare(b.modifiedAt))
            .slice(-5)
            .map((l, i, list) => (
              <View key={l.id} style={{ minHeight: 48, justifyContent: 'center', borderBottomWidth: i === list.length - 1 ? 0 : 1, borderColor: c.border, paddingVertical: space.sm }}>
                <T>{l.content}</T>
              </View>
            ))
        ) : (
          <Empty text="Nothing logged yet. Finished office tasks appear here, or say what you did." />
        )}
      </Card>

      {editing ? <TaskSheet task={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} /> : null}
      {speaking ? <VoiceSheet onClose={() => setSpeaking(false)} /> : null}
      {checkingOut ? <CheckOutSheet onClose={() => setCheckingOut(false)} /> : null}
    </Screen>
  );
}

