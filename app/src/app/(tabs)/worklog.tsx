import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { DateStepper } from '../../components/DateStepper';
import { confirmDelete } from '../../components/TaskRow';
import { Card, Empty, Screen, SectionTitle, T } from '../../components/ui';
import { SpeakButton, VoiceSheet } from '../../components/VoiceSheet';
import { formatLongDay, todayKey } from '../../lib/dates';
import { addWorkLog, dayRecord, formatClock, formatDuration, minutesWorked, workLogText } from '../../lib/office';
import { shareText } from '../../lib/share';
import { remove, update, useRecords } from '../../lib/store';
import { radius, space, type, useColors } from '../../lib/theme';
import type { WorkLog } from '../../lib/types';

const sourceLabels: Record<WorkLog['source'], { label: string; icon: 'checkbox-outline' | 'mic-outline' | 'create-outline' }> = {
  TASK: { label: 'From a task', icon: 'checkbox-outline' },
  VOICE: { label: 'Said by voice', icon: 'mic-outline' },
  TYPED: { label: 'Typed', icon: 'create-outline' },
};

/** What was done at the office, day by day. */
export default function WorkLogScreen() {
  const c = useColors();
  const today = todayKey();
  const [day, setDay] = useState(today);
  const [text, setText] = useState('');
  const [speaking, setSpeaking] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [shareNote, setShareNote] = useState('');
  const all = useRecords('workLogs');
  const attendance = useRecords('attendance');
  const record = dayRecord(attendance, day);
  const logs = all.filter((l) => l.logDate === day).sort((a, b) => a.modifiedAt.localeCompare(b.modifiedAt));

  // Earlier days with something logged, newest first (for a quick look back).
  const earlier = [...new Set(all.map((l) => l.logDate))].filter((d) => d < day).sort().reverse().slice(0, 14);

  function add() {
    text
      .split('\n')
      .map((line) => line.replace(/^[-•*]\s*/, '').trim())
      .filter(Boolean)
      .forEach((line) => addWorkLog(line, 'TYPED', day));
    setText('');
  }

  async function share() {
    const result = await shareText(workLogText(day, logs, record));
    setShareNote(result === 'copied' ? 'Copied. Paste it in your timesheet or message.' : result === 'failed' ? 'Could not share. Try again.' : '');
  }

  return (
    <Screen
      title="Work log"
      right={
        logs.length ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Share this day's work log" onPress={() => void share()} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="share-outline" size={22} color={c.primaryStrong} />
          </Pressable>
        ) : undefined
      }
      fab={day === today ? <SpeakButton onPress={() => setSpeaking(true)} /> : undefined}
    >
      <DateStepper value={day} onChange={setDay} label="Day" />

      <Card>
        <T variant="label" weight="600">
          What did you get done?
        </T>
        <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'flex-end' }}>
          <TextInput
            value={text}
            onChangeText={setText}
            onSubmitEditing={add}
            placeholder="Fixed the login bug, reviewed the report…"
            placeholderTextColor={c.faint}
            accessibilityLabel="What you did"
            returnKeyType="done"
            style={[type.body, { flex: 1, minHeight: 48, borderWidth: 1, borderColor: c.borderStrong, borderRadius: radius.md, paddingHorizontal: space.md, color: c.text, backgroundColor: c.cardMuted }]}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add to the work log"
            onPress={add}
            disabled={!text.trim()}
            style={{ width: 48, height: 48, borderRadius: radius.md, backgroundColor: text.trim() ? c.primary : c.segment, alignItems: 'center', justifyContent: 'center' }}
          >
            <Ionicons name="add" size={24} color={text.trim() ? c.primaryText : c.muted} />
          </Pressable>
        </View>
      </Card>

      <SectionTitle
        right={
          <T variant="label" numeric>
            {logs.length} {logs.length === 1 ? 'item' : 'items'}
            {record?.checkInAt ? ` · ${formatDuration(minutesWorked(record))} at work` : ''}
          </T>
        }
      >
        {day === today ? 'Today' : formatLongDay(day)}
      </SectionTitle>
      {shareNote ? <T variant="label" color={c.success}>{shareNote}</T> : null}
      <Card flush>
        {logs.length ? (
          logs.map((l, i) => (
            <View key={l.id} style={{ flexDirection: 'row', gap: space.md, paddingVertical: space.md, borderBottomWidth: i === logs.length - 1 ? 0 : 1, borderColor: c.border }}>
              <T variant="label" numeric style={{ width: 44, paddingTop: 2 }}>
                {formatClock(l.modifiedAt)}
              </T>
              <View style={{ flex: 1, gap: 4 }}>
                {editing === l.id ? (
                  <TextInput
                    value={editText}
                    onChangeText={setEditText}
                    autoFocus
                    accessibilityLabel="Edit this item"
                    onSubmitEditing={() => {
                      if (editText.trim()) update('workLogs', l.id, { content: editText.trim() });
                      setEditing(null);
                    }}
                    onBlur={() => {
                      if (editText.trim()) update('workLogs', l.id, { content: editText.trim() });
                      setEditing(null);
                    }}
                    style={[type.body, { color: c.text, minHeight: 40, borderBottomWidth: 1, borderColor: c.primary }]}
                  />
                ) : (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityHint="Edit"
                    onPress={() => {
                      setEditing(l.id);
                      setEditText(l.content);
                    }}
                  >
                    <T style={{ lineHeight: 22 }}>{l.content}</T>
                  </Pressable>
                )}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Ionicons name={sourceLabels[l.source].icon} size={14} color={c.muted} />
                  <T variant="small">{sourceLabels[l.source].label}</T>
                </View>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Delete ${l.content}`}
                onPress={() => confirmDelete('this item', () => remove('workLogs', l.id))}
                style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
              >
                <Ionicons name="trash-outline" size={20} color={c.muted} />
              </Pressable>
            </View>
          ))
        ) : (
          <Empty text={day === today ? 'Nothing logged yet today. Type above, tap Speak, or finish an office task.' : 'Nothing logged on this day.'} />
        )}
      </Card>

      {earlier.length ? (
        <>
          <SectionTitle>Earlier</SectionTitle>
          <Card flush>
            {earlier.map((d, i) => {
              const items = all.filter((l) => l.logDate === d);
              const rec = dayRecord(attendance, d);
              return (
                <Pressable
                  key={d}
                  accessibilityRole="button"
                  onPress={() => setDay(d)}
                  style={{ minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: space.md, borderBottomWidth: i === earlier.length - 1 ? 0 : 1, borderColor: c.border }}
                >
                  <View style={{ flex: 1 }}>
                    <T weight="600">{formatLongDay(d)}</T>
                    <T variant="label" numberOfLines={1}>
                      {items[0]?.content}
                      {items.length > 1 ? `, +${items.length - 1} more` : ''}
                    </T>
                  </View>
                  <T variant="label" numeric>
                    {rec?.checkInAt ? formatDuration(minutesWorked(rec)) : ''}
                  </T>
                  <Ionicons name="chevron-forward" size={18} color={c.muted} />
                </Pressable>
              );
            })}
          </Card>
        </>
      ) : null}

      {speaking ? <VoiceSheet onClose={() => setSpeaking(false)} /> : null}
    </Screen>
  );
}
