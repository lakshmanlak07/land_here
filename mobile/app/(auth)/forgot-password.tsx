import { useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import api, { getErrorMessage } from '../../lib/api';
import { useTheme } from '../../context/ThemeContext';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/;

/** Forgot password: email an 8-digit code (POST /auth/password/forgot), then set a new password with it (POST /auth/password/reset). */
export default function ForgotPasswordScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; bad: boolean } | null>(null);

  const send = async () => {
    if (!EMAIL_RE.test(email.trim())) { setMsg({ text: 'Please enter a valid email address.', bad: true }); return; }
    setBusy(true); setMsg(null);
    try {
      await api.post('/auth/password/forgot', { email: email.trim() });
      setSent(true);
      setMsg({ text: 'If that email has an account, an 8-digit code is on its way. It works for 15 minutes. Check spam too.', bad: false });
    } catch (e) { setMsg({ text: getErrorMessage(e), bad: true }); } finally { setBusy(false); }
  };
  const reset = async () => {
    if (!/^[0-9]{8}$/.test(code.trim())) { setMsg({ text: 'The code is the 8 digits in the email.', bad: true }); return; }
    if (password.length < 8) { setMsg({ text: 'Use at least 8 characters for your new password.', bad: true }); return; }
    setBusy(true); setMsg(null);
    try {
      await api.post('/auth/password/reset', { email: email.trim(), code: code.trim(), new_password: password });
      setMsg({ text: 'Password changed. You have been signed out everywhere; log in with the new password.', bad: false });
      setTimeout(() => router.replace('/(auth)/login'), 1500);
    } catch (e) { setMsg({ text: getErrorMessage(e), bad: true }); } finally { setBusy(false); }
  };

  const input = [s.input, { color: colors.textPrimary, borderColor: colors.border, backgroundColor: colors.surface }];
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[s.header, { paddingTop: insets.top + 8, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/(auth)/login'))} hitSlop={10} accessibilityRole="button" accessibilityLabel="Go back"><Ionicons name="chevron-back" size={22} color={colors.textPrimary} /></Pressable>
        <Text style={[s.title, { color: colors.textPrimary }]}>Reset password</Text>
        <View style={{ width: 22 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 14 }} keyboardShouldPersistTaps="handled">
        <Text style={{ color: colors.textSecondary }}>We will email you a code. Enter it here with your new password.</Text>
        <TextInput value={email} onChangeText={setEmail} placeholder="you@email.com" placeholderTextColor={colors.textTertiary} keyboardType="email-address" autoCapitalize="none" autoComplete="email" accessibilityLabel="Email" editable={!sent} style={input} />
        {!sent ? (
          <Pressable onPress={send} disabled={busy} accessibilityRole="button" style={[s.btn, { backgroundColor: colors.primary, opacity: busy ? 0.6 : 1 }]}>
            {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.btnText}>Email me a code</Text>}
          </Pressable>
        ) : (<>
          <TextInput value={code} onChangeText={setCode} placeholder="8-digit code" placeholderTextColor={colors.textTertiary} keyboardType="number-pad" maxLength={8} autoComplete="one-time-code" textContentType="oneTimeCode" accessibilityLabel="Code from the email" style={input} />
          <TextInput value={password} onChangeText={setPassword} placeholder="New password (8+ characters)" placeholderTextColor={colors.textTertiary} secureTextEntry autoComplete="new-password" textContentType="newPassword" accessibilityLabel="New password" style={input} />
          <Pressable onPress={reset} disabled={busy} accessibilityRole="button" style={[s.btn, { backgroundColor: colors.primary, opacity: busy ? 0.6 : 1 }]}>
            {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.btnText}>Set new password</Text>}
          </Pressable>
          <Pressable onPress={() => { setSent(false); setCode(''); setMsg(null); }} accessibilityRole="button"><Text style={{ color: colors.primary, textAlign: 'center' }}>Send a new code</Text></Pressable>
        </>)}
        {msg ? <Text style={{ color: msg.bad ? colors.danger : colors.textPrimary }} accessibilityLiveRegion="polite">{msg.text}</Text> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  title: { fontSize: 18, fontWeight: '700' },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, fontSize: 16 },
  btn: { borderRadius: 10, paddingVertical: 14, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
