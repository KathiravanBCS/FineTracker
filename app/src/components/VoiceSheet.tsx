import { Ionicons } from '@expo/vector-icons';
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
  type RecordingOptions,
} from 'expo-audio';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, TextInput, View } from 'react-native';
import { ApiError, NetworkError } from '../lib/api';
import { formatDay, relativeDay, todayKey } from '../lib/dates';
import { formatMoney, parseAmountInput } from '../lib/money';
import { usePrefs } from '../lib/prefs';
import { radius, space, type, useColors } from '../lib/theme';
import { fileToBase64, parseVoice, saveVoiceItem, type VoiceItem } from '../lib/voice';
import { Button, Sheet, T } from './ui';

/** Small mono files are enough for speech and upload fast on mobile data. */
const recordingOptions: RecordingOptions = {
  ...RecordingPresets.HIGH_QUALITY,
  sampleRate: 16000,
  numberOfChannels: 1,
  bitRate: 48000,
  web: { mimeType: 'audio/webm', bitsPerSecond: 48000 },
};

const maxSeconds = 60;

type Phase = 'ready' | 'recording' | 'working' | 'review' | 'error';

interface Draft extends VoiceItem {
  keep: boolean;
  amountText: string;
}

const typeLabels: Record<VoiceItem['type'], string> = {
  expense: 'EXPENSE',
  income: 'INCOME',
  task: 'TASK',
  work_log: 'WORK LOG',
  check_in: 'CHECK IN',
  check_out: 'CHECK OUT',
};

/**
 * Tap the mic, speak, check what was understood, save. Also takes a typed sentence. Nothing is
 * saved until Save is tapped, so a wrong guess never lands in the books.
 */
export function VoiceSheet({ onClose, startTyping }: { onClose: () => void; startTyping?: boolean }) {
  const c = useColors();
  const { mode, voiceLanguage } = usePrefs();
  const recorder = useAudioRecorder(recordingOptions);
  const recState = useAudioRecorderState(recorder, 250);
  const [phase, setPhase] = useState<Phase>('ready');
  const [typing, setTyping] = useState(!!startTyping);
  const [text, setText] = useState('');
  const [transcript, setTranscript] = useState('');
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [error, setError] = useState('');
  const stopping = useRef(false);

  const seconds = Math.floor((recState.durationMillis ?? 0) / 1000);

  // Stop by itself at the limit.
  useEffect(() => {
    if (phase === 'recording' && seconds >= maxSeconds) void stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seconds, phase]);

  // Never leave the microphone on when the sheet closes.
  useEffect(
    () => () => {
      if (recorder.isRecording) void recorder.stop().catch(() => undefined);
    },
    [recorder],
  );

  async function start() {
    setError('');
    const permission = await requestRecordingPermissionsAsync().catch(() => null);
    if (!permission?.granted) {
      setError('Microphone access is off. Allow it in settings, or type what you want instead.');
      setTyping(true);
      setPhase('error');
      return;
    }
    try {
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
      stopping.current = false;
      setPhase('recording');
    } catch {
      setError('Could not start the microphone. Type what you want instead.');
      setTyping(true);
      setPhase('error');
    }
  }

  async function stop() {
    if (stopping.current) return;
    stopping.current = true;
    setPhase('working');
    try {
      await recorder.stop();
      await setAudioModeAsync({ allowsRecording: false }).catch(() => undefined);
      const uri = recorder.uri;
      if (!uri) throw new Error('No recording');
      const audioBase64 = await fileToBase64(uri);
      await understand({ audioBase64, mimeType: Platform.OS === 'web' ? 'audio/webm' : 'audio/m4a' });
    } catch (e) {
      fail(e);
    }
  }

  async function sendText() {
    if (!text.trim()) return;
    setPhase('working');
    try {
      await understand({ text: text.trim() });
    } catch (e) {
      fail(e);
    }
  }

  async function understand(input: { audioBase64?: string; mimeType?: string; text?: string }) {
    const result = await parseVoice({ ...input, mode, language: voiceLanguage });
    setTranscript(result.transcript);
    setDrafts(result.items.map((i) => ({ ...i, keep: true, amountText: i.amount ? String(Number(i.amount)) : '' })));
    if (!result.transcript) {
      setError("I didn't catch anything. Try again, a little closer to the phone.");
      setPhase('error');
    } else setPhase('review');
  }

  function fail(e: unknown) {
    setError(
      e instanceof NetworkError
        ? 'No internet. Voice needs a connection; you can still add things by hand.'
        : e instanceof ApiError
          ? e.message
          : 'Something went wrong. Try again.',
    );
    setPhase('error');
  }

  function edit(index: number, changes: Partial<Draft>) {
    setDrafts((list) => list.map((d, i) => (i === index ? { ...d, ...changes } : d)));
  }

  const kept = drafts.filter((d) => d.keep);
  const invalid = kept.some(
    (d) => !d.title.trim() || ((d.type === 'expense' || d.type === 'income') && !parseAmountInput(d.amountText)),
  );

  function saveAll() {
    for (const d of kept) {
      const money = d.type === 'expense' || d.type === 'income';
      saveVoiceItem({ ...d, title: d.title.trim(), amount: money ? parseAmountInput(d.amountText) : null });
    }
    onClose();
  }

  function reset() {
    setPhase('ready');
    setDrafts([]);
    setTranscript('');
    setError('');
    setText('');
  }

  const title =
    phase === 'recording' ? 'Listening…' : phase === 'working' ? 'Understanding…' : phase === 'review' ? "Here's what I got" : 'Speak to add';

  const footer =
    phase === 'review' ? (
      <View style={{ flexDirection: 'row', gap: space.md, paddingTop: space.sm }}>
        <Button variant="secondary" label="Again" icon="mic-outline" onPress={reset} style={{ flex: 1 }} />
        <Button
          label={kept.length ? `Save ${kept.length} ${kept.length === 1 ? 'item' : 'items'}` : 'Nothing to save'}
          onPress={saveAll}
          disabled={!kept.length || invalid}
          style={{ flex: 2 }}
        />
      </View>
    ) : phase === 'recording' ? (
      <View style={{ flexDirection: 'row', gap: space.md, paddingTop: space.sm }}>
        <Button
          variant="secondary"
          label="Cancel"
          onPress={() => {
            stopping.current = true;
            void recorder.stop().catch(() => undefined);
            reset();
          }}
          style={{ flex: 1 }}
        />
        <Button label="Done" icon="checkmark" onPress={() => void stop()} style={{ flex: 2 }} />
      </View>
    ) : undefined;

  return (
    <Sheet visible onClose={onClose} title={title} footer={footer}>
      {phase === 'ready' || phase === 'error' || phase === 'recording' ? (
        <View style={{ alignItems: 'center', gap: space.lg }}>
          {!typing || phase === 'recording' ? (
            <>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={phase === 'recording' ? 'Stop and send' : 'Start speaking'}
                onPress={() => void (phase === 'recording' ? stop() : start())}
                style={({ pressed }) => ({
                  width: 168,
                  height: 168,
                  borderRadius: 84,
                  backgroundColor: c.primarySoft,
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: pressed ? 0.85 : 1,
                })}
              >
                <View
                  style={{
                    width: phase === 'recording' ? 128 : 96,
                    height: phase === 'recording' ? 128 : 96,
                    borderRadius: 64,
                    backgroundColor: phase === 'recording' ? c.danger : c.primary,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Ionicons name={phase === 'recording' ? 'stop' : 'mic'} size={44} color="#FFFFFF" />
                </View>
              </Pressable>
              <T variant="label" numeric>
                {phase === 'recording'
                  ? `0:${String(seconds).padStart(2, '0')} · tap Done when you finish`
                  : mode === 'OFFICE'
                    ? 'Try: "Check me in", "I finished the weekly report", "Add task: send invoice by 5"'
                    : 'Try: "Spent 250 on lunch by UPI", "Got salary 45,000", "Remind me to pay rent on the 5th"'}
              </T>
            </>
          ) : null}

          {error ? (
            <T color={c.danger} style={{ textAlign: 'center' }}>
              {error}
            </T>
          ) : null}

          {phase !== 'recording' ? (
            typing ? (
              <View style={{ alignSelf: 'stretch', gap: space.sm }}>
                <TextInput
                  value={text}
                  onChangeText={setText}
                  placeholder="Spent 250 on lunch and call the electrician tomorrow at 10"
                  placeholderTextColor={c.faint}
                  accessibilityLabel="Type what you want to add"
                  multiline
                  autoFocus
                  style={[
                    type.body,
                    {
                      minHeight: 88,
                      borderWidth: 1,
                      borderColor: c.borderStrong,
                      borderRadius: radius.md,
                      padding: space.md,
                      color: c.text,
                      backgroundColor: c.cardMuted,
                      textAlignVertical: 'top',
                    },
                  ]}
                />
                <Button label="Understand" icon="sparkles-outline" onPress={() => void sendText()} disabled={!text.trim()} />
                <Button variant="ghost" label="Speak instead" icon="mic-outline" onPress={() => setTyping(false)} />
              </View>
            ) : (
              <Button variant="ghost" label="Type instead" icon="create-outline" onPress={() => setTyping(true)} />
            )
          ) : null}
        </View>
      ) : null}

      {phase === 'working' ? (
        <View style={{ alignItems: 'center', gap: space.md, paddingVertical: space.xxl }}>
          <ActivityIndicator size="large" color={c.primary} />
          <T variant="label">Turning your words into entries…</T>
        </View>
      ) : null}

      {phase === 'review' ? (
        <View style={{ gap: space.md }}>
          <T variant="label" style={{ lineHeight: 20 }}>
            &ldquo;{transcript}&rdquo;
          </T>
          {drafts.length === 0 ? (
            <T>I couldn&apos;t find an expense, income, task or work log in that. Try saying it another way.</T>
          ) : null}
          {drafts.map((d, i) => (
            <DraftCard key={i} draft={d} onChange={(changes) => edit(i, changes)} />
          ))}
          {drafts.length ? (
            <T variant="small">Untick anything that&apos;s wrong, or fix the words before saving.</T>
          ) : null}
        </View>
      ) : null}
    </Sheet>
  );
}

function DraftCard({ draft, onChange }: { draft: Draft; onChange: (changes: Partial<Draft>) => void }) {
  const c = useColors();
  const money = draft.type === 'expense' || draft.type === 'income';
  const color =
    draft.type === 'expense' ? c.danger : draft.type === 'income' ? c.income : draft.type === 'task' ? c.primaryStrong : c.owed;
  const today = todayKey();
  const meta = [
    draft.category,
    draft.date ? (draft.date === today ? 'Today' : `${formatDay(draft.date)} · ${relativeDay(draft.date)}`) : draft.type === 'task' ? 'Today' : null,
    draft.time,
    draft.paymentMethod,
    draft.type === 'task' ? (draft.workspace === 'OFFICE' ? 'Office' : 'Personal') : null,
    draft.priority && draft.priority !== 'MEDIUM' ? `${draft.priority[0]}${draft.priority.slice(1).toLowerCase()} priority` : null,
  ].filter(Boolean);
  const amount = parseAmountInput(draft.amountText);

  return (
    <View
      style={{
        borderWidth: 1,
        borderColor: c.border,
        borderRadius: radius.lg,
        padding: space.md,
        gap: space.sm,
        opacity: draft.keep ? 1 : 0.55,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: draft.keep }}
          accessibilityLabel={`Keep ${draft.title}`}
          onPress={() => onChange({ keep: !draft.keep })}
          style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
        >
          <Ionicons name={draft.keep ? 'checkbox' : 'square-outline'} size={26} color={draft.keep ? c.primary : c.muted} />
        </Pressable>
        <T variant="small" weight="600" color={color}>
          {typeLabels[draft.type]}
        </T>
        <View style={{ flex: 1 }} />
        {money && amount ? (
          <T weight="600" numeric color={color}>
            {draft.type === 'expense' ? '−' : '+'}
            {formatMoney(amount)}
          </T>
        ) : null}
      </View>
      {draft.type === 'check_in' || draft.type === 'check_out' ? (
        <T weight="600">
          {draft.title}
          {draft.time ? ` at ${draft.time}` : ' now'}
        </T>
      ) : (
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <TextInput
            value={draft.title}
            onChangeText={(title) => onChange({ title })}
            accessibilityLabel="What it is"
            style={[type.body, { flex: 1, fontWeight: '600', color: c.text, minHeight: 44, borderBottomWidth: 1, borderColor: c.border }]}
          />
          {money ? (
            <TextInput
              value={draft.amountText}
              onChangeText={(amountText) => onChange({ amountText })}
              keyboardType="decimal-pad"
              accessibilityLabel="Amount in rupees"
              style={[
                type.body,
                {
                  width: 104,
                  textAlign: 'right',
                  color: amount ? c.text : c.danger,
                  minHeight: 44,
                  borderBottomWidth: 1,
                  borderColor: amount ? c.border : c.danger,
                },
              ]}
            />
          ) : null}
        </View>
      )}
      {meta.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
          {meta.map((m) => (
            <View key={m} style={{ backgroundColor: c.cardMuted, borderRadius: radius.pill, paddingHorizontal: space.sm, paddingVertical: 4 }}>
              <T variant="small">{m}</T>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

/** The blue "Speak" pill that floats above the tab bar. */
export function SpeakButton({ onPress }: { onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Speak to add an expense, income or task"
      onPress={onPress}
      style={({ pressed }) => ({
        position: 'absolute',
        right: space.lg,
        bottom: space.lg,
        height: 56,
        paddingLeft: space.lg,
        paddingRight: space.xl,
        borderRadius: 28,
        backgroundColor: c.primary,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.sm,
        opacity: pressed ? 0.85 : 1,
        shadowColor: c.shadow,
        shadowOpacity: 0.25,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
        elevation: 6,
      })}
    >
      <Ionicons name="mic" size={22} color={c.primaryText} />
      <T weight="600" color={c.primaryText}>
        Speak
      </T>
    </Pressable>
  );
}
