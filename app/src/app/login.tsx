import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Text, View } from 'react-native';
import { Button, Card, Input, Screen } from '../components/ui';
import { ApiError, NetworkError } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useColors } from '../lib/theme';

export default function LoginScreen() {
  const c = useColors();
  const { signIn, register } = useAuth();
  const [mode, setMode] = useState<'signIn' | 'register'>('signIn');
  const [name, setName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setError(null);
    setBusy(true);
    try {
      const id = identifier.trim();
      if (mode === 'signIn') {
        await signIn(id, password);
      } else {
        await register({
          name: name.trim() || undefined,
          ...(id.includes('@') ? { email: id } : { phoneNumber: id }),
          password,
        });
      }
    } catch (e) {
      setError(
        e instanceof NetworkError
          ? 'Cannot reach the server. If it was asleep, try again in a minute.'
          : e instanceof ApiError
            ? e.message
            : 'Something went wrong',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen title="FineTracker">
        <Text style={{ color: c.muted, fontSize: 15 }}>Your tasks, habits and expenses, on every device.</Text>
        <Card>
          {mode === 'register' ? (
            <Input label="Name" value={name} onChangeText={setName} placeholder="Your name" autoComplete="name" />
          ) : null}
          <Input
            label="Email or phone (+91...)"
            value={identifier}
            onChangeText={setIdentifier}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            placeholder="you@example.com"
          />
          <Input
            label="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete={mode === 'signIn' ? 'current-password' : 'new-password'}
            placeholder={mode === 'register' ? 'At least 8 characters' : ''}
            onSubmitEditing={submit}
          />
          {error ? <Text style={{ color: c.danger }}>{error}</Text> : null}
          <Button
            label={mode === 'signIn' ? 'Sign in' : 'Create account'}
            onPress={submit}
            loading={busy}
            disabled={!identifier.trim() || !password}
          />
        </Card>
        <View>
          <Button
            variant="ghost"
            label={mode === 'signIn' ? 'New here? Create an account' : 'Have an account? Sign in'}
            onPress={() => {
              setMode(mode === 'signIn' ? 'register' : 'signIn');
              setError(null);
            }}
          />
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}
