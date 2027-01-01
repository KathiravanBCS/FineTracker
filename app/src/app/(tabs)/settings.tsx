import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Platform, Switch, Text, View } from 'react-native';
import { Logo } from '../../components/Brand';
import { Button, Card, Input, Screen, SectionTitle, Segmented, T } from '../../components/ui';
import { useAuth } from '../../lib/auth';
import { biometricSupport, unlockWithBiometrics, type BiometricSupport } from '../../lib/biometrics';
import { API_URL } from '../../lib/config';
import { formatDuration } from '../../lib/office';
import { setPref, targetMinutes, usePrefs, type AppMode, type ThemePreference, type VoiceLanguage } from '../../lib/prefs';
import { sync, useStore } from '../../lib/store';
import { space, useColors } from '../../lib/theme';

const timePattern = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;

export default function SettingsScreen() {
  const c = useColors();
  const prefs = usePrefs();
  const { user, signOut } = useAuth();
  const syncing = useStore((s) => s.syncing);
  const lastSyncedAt = useStore((s) => s.lastSyncedAt);
  const syncError = useStore((s) => s.syncError);
  const [support, setSupport] = useState<BiometricSupport | null>(null);
  const [bioError, setBioError] = useState('');
  const [start, setStart] = useState(prefs.officeStart);
  const [end, setEnd] = useState(prefs.officeEnd);

  useEffect(() => {
    void biometricSupport().then(setSupport);
  }, []);

  async function toggleBiometric(on: boolean) {
    setBioError('');
    if (!on) {
      setPref('biometricLock', false);
      return;
    }
    const now = await biometricSupport();
    setSupport(now);
    if (now === 'not-enrolled') {
      setBioError('Add a fingerprint or face in your phone settings first.');
      return;
    }
    if (now !== 'ready') {
      setBioError('This device has no fingerprint or face unlock.');
      return;
    }
    // Confirm it works before turning it on, so nobody gets locked out.
    if (await unlockWithBiometrics('Confirm to turn on fingerprint unlock')) setPref('biometricLock', true);
    else setBioError('Not confirmed, so it stays off.');
  }

  function saveHours(nextStart: string, nextEnd: string) {
    if (timePattern.test(nextStart) && timePattern.test(nextEnd) && nextStart < nextEnd) {
      setPref('officeStart', nextStart);
      setPref('officeEnd', nextEnd);
    }
  }

  const hoursOk = timePattern.test(start) && timePattern.test(end) && start < end;

  return (
    <Screen title="Me">
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <Logo size={48} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: c.text, fontSize: 18, fontWeight: '600' }}>{user?.name ?? 'Your account'}</Text>
            <Text style={{ color: c.muted }}>{user?.email ?? user?.phoneNumber}</Text>
          </View>
        </View>
      </Card>

      <SectionTitle>Mode</SectionTitle>
      <Segmented<AppMode>
        label="App mode"
        value={prefs.mode}
        onChange={(v) => setPref('mode', v)}
        options={[
          { value: 'PERSONAL', label: 'Personal' },
          { value: 'OFFICE', label: 'Office' },
        ]}
      />
      <T variant="small">Office mode shows office tasks, the work log and attendance. Money and habits stay in Personal.</T>

      <SectionTitle>Appearance</SectionTitle>
      <Segmented<ThemePreference>
        label="Theme"
        value={prefs.theme}
        onChange={(v) => setPref('theme', v)}
        options={[
          { value: 'system', label: 'System' },
          { value: 'light', label: 'Light' },
          { value: 'dark', label: 'Dark' },
        ]}
      />

      {Platform.OS !== 'web' ? (
        <>
          <SectionTitle>Security</SectionTitle>
          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 48 }}>
              <Ionicons name="finger-print" size={24} color={c.muted} />
              <View style={{ flex: 1 }}>
                <T>Unlock with fingerprint</T>
                <T variant="small">
                  {support === 'no-hardware'
                    ? 'Not available on this phone'
                    : support === 'not-enrolled'
                      ? 'Add a fingerprint or face in phone settings first'
                      : 'Asks when you open the app. Face unlock works too.'}
                </T>
              </View>
              <Switch
                accessibilityLabel="Unlock with fingerprint"
                value={prefs.biometricLock}
                onValueChange={(on) => void toggleBiometric(on)}
                disabled={support === 'no-hardware'}
                trackColor={{ true: c.primary, false: c.borderStrong }}
              />
            </View>
            {bioError ? <T variant="label" color={c.danger}>{bioError}</T> : null}
            {prefs.biometricLock ? (
              <Segmented<string>
                label="Lock again after"
                value={String(prefs.lockAfter)}
                onChange={(v) => setPref('lockAfter', Number(v))}
                options={[
                  { value: '0', label: 'At once' },
                  { value: '60', label: '1 min' },
                  { value: '300', label: '5 min' },
                  { value: '1800', label: '30 min' },
                ]}
              />
            ) : null}
          </Card>
        </>
      ) : null}

      <SectionTitle>Office hours</SectionTitle>
      <Card>
        <View style={{ flexDirection: 'row', gap: space.md }}>
          <View style={{ flex: 1 }}>
            <Input
              label="Start (HH:MM)"
              value={start}
              onChangeText={(v) => {
                setStart(v);
                saveHours(v, end);
              }}
              maxLength={5}
              keyboardType="numbers-and-punctuation"
            />
          </View>
          <View style={{ flex: 1 }}>
            <Input
              label="End (HH:MM)"
              value={end}
              onChangeText={(v) => {
                setEnd(v);
                saveHours(start, v);
              }}
              maxLength={5}
              keyboardType="numbers-and-punctuation"
            />
          </View>
        </View>
        <T variant="small" color={hoursOk ? undefined : c.danger}>
          {hoursOk ? `A work day is ${formatDuration(targetMinutes(prefs))}. Used for the timer on Today.` : 'Write times as HH:MM, with the end after the start.'}
        </T>
      </Card>

      <SectionTitle>Voice</SectionTitle>
      <Segmented<VoiceLanguage>
        label="Language I speak"
        value={prefs.voiceLanguage}
        onChange={(v) => setPref('voiceLanguage', v)}
        options={[
          { value: 'auto', label: 'Any / mixed' },
          { value: 'en', label: 'English' },
          { value: 'ta', label: 'Tamil' },
        ]}
      />
      <T variant="small">Tamil uses a slower, more accurate speech model.</T>

      <SectionTitle>Sync</SectionTitle>
      <Card>
        <Text style={{ color: c.text }}>
          {lastSyncedAt ? `Last synced ${new Date(lastSyncedAt).toLocaleString()}` : 'Not synced yet'}
        </Text>
        {syncError ? <Text style={{ color: c.warning }}>{syncError}</Text> : null}
        <Text style={{ color: c.muted, fontSize: 12 }}>Server: {API_URL}</Text>
        <Button label="Sync now" onPress={() => void sync()} loading={syncing} variant="ghost" />
      </Card>

      <Button label="Sign out" variant="danger" onPress={() => void signOut()} />
    </Screen>
  );
}
