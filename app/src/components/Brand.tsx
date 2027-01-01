import { Image } from 'react-native';
import { usePrefs, setPref, type AppMode } from '../lib/prefs';
import { Segmented } from './ui';

/** The app logo: a tick that turns into an upward arrow. */
export function Logo({ size = 40 }: { size?: number }) {
  return (
    <Image
      source={require('../../assets/logo.png')}
      accessibilityLabel="FineTracker"
      style={{ width: size, height: size, borderRadius: size * 0.24 }}
    />
  );
}

/** Personal / Office switch. Office mode swaps the tabs and shows only office tasks. */
export function ModeSwitch() {
  const { mode } = usePrefs();
  return (
    <Segmented<AppMode>
      label="App mode"
      value={mode}
      onChange={(value) => setPref('mode', value)}
      options={[
        { value: 'PERSONAL', label: 'Personal' },
        { value: 'OFFICE', label: 'Office' },
      ]}
    />
  );
}
