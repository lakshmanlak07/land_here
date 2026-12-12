import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet, Alert, Switch } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { useTheme } from '../context/ThemeContext';
import { useAuthStore } from '../lib/store';
import { parseBackup } from '../lib/backup';
import api, { getErrorMessage } from '../lib/api';
import { useProGate } from '../lib/pro';
import { downloadSaved, localBackup, setSyncOn, syncOn, uploadNow } from '../lib/sync';
import { useGameStore } from '../lib/gameStore';
import { useProgressStore } from '../lib/progressStore';

/**
 * Backup and restore: everything saved on this phone for this account, as one JSON file (lib/backup.ts),
 * and an opt-in copy in the account (lib/sync.ts, PUT /account/data) that uploads when the app goes to the background.
 * ponytail: restore is paste-in (no file picker dependency); add expo-document-picker if students ask for it.
 */
export default function BackupScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const userId = useAuthStore((s) => s.user?.id ?? 'guest');
  const [text, setText] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const suffix = `:${userId}`;
  const signedIn = userId !== 'guest';
  const [auto, setAuto] = useState(false);
  useEffect(() => { syncOn(userId).then(setAuto).catch(() => {}); }, [userId]);

  const exportAll = async () => {
    if (busy) return;
    setBusy(true); setNote('');
    try {
      const uri = `${FileSystem.cacheDirectory}landhere-backup.json`;
      await FileSystem.writeAsStringAsync(uri, await localBackup(userId));
      if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: 'application/json', UTI: 'public.json', dialogTitle: 'Save your LandHere backup' });
      else setNote('Sharing files is not available on this device.');
    } catch { setNote('Could not create the backup. Please try again.'); } finally { setBusy(false); }
  };
  const pro = useProGate('account-copy');
  const toggleAuto = async (on: boolean) => {
    if (busy) return;
    // Keeping a copy is LandHere Pro (the server enforces it too). Turning it off and restoring are always free.
    if (on && !pro.unlocked) { pro.gate(() => {})(); return; }
    setBusy(true); setNote('');
    try {
      if (on) {
        // A new phone or reinstall starts with sync off and little saved locally. Never let the
        // first upload silently replace a copy that is already in the account.
        const existing = await downloadSaved();
        if (existing && !(await confirmReplace(existing.updated_at))) { setNote('Nothing changed. Tap "Restore from my account" to bring your copy to this phone first.'); return; }
        await uploadNow(userId); await setSyncOn(userId, true); setAuto(true); setNote('Saved to your account. LandHere updates the copy when you leave the app.');
      }
      else { await setSyncOn(userId, false); setAuto(false); await api.delete('/account/data'); setNote('Turned off, and the copy in your account was deleted.'); }
    } catch (e) { setNote(getErrorMessage(e, 'Could not reach LandHere. Try again when you are online.')); } finally { setBusy(false); }
  };
  const confirmReplace = (updatedAt: string) => new Promise<boolean>((resolve) => {
    Alert.alert('Replace the copy in your account?', `Your account already has a copy from ${new Date(updatedAt).toLocaleString()}. Turning this on replaces it with what is on this phone.`, [
      { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
      { text: 'Replace', style: 'destructive', onPress: () => resolve(true) },
    ], { cancelable: true, onDismiss: () => resolve(false) });
  });
  const restoreFromAccount = async () => {
    if (busy) return;
    setBusy(true); setNote('');
    try {
      const saved = await downloadSaved();
      if (!saved) setNote('There is no copy in your account yet.');
      else restore(saved.data, `your account copy from ${new Date(saved.updated_at).toLocaleString()}`);
    } catch (e) { setNote(getErrorMessage(e, 'Could not reach LandHere. Try again when you are online.')); } finally { setBusy(false); }
  };
  const restore = (raw: string, from = 'the backup') => {
    setNote('');
    const parsed = parseBackup(raw.trim());
    if ('error' in parsed) { setNote(parsed.error); return; }
    Alert.alert('Replace saved data?', `This overwrites ${parsed.data.length} saved items on this phone with ${from}. It cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Replace', style: 'destructive', onPress: () => {
        AsyncStorage.multiSet(parsed.data.map(([name, raw]) => [`${name}${suffix}`, raw]))
          .then(async () => {
            setText('');
            // Reload what lives in memory so the next save does not write the old values back.
            await useGameStore.getState().load(userId);
            await useProgressStore.getState().hydrate(userId);
            setNote('Restored. Close LandHere fully and open it again to see everything.');
          })
          .catch(() => setNote('Could not restore. Nothing may have changed; please try again.'));
      } },
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[s.header, { paddingTop: insets.top + 8, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))} hitSlop={10} accessibilityRole="button" accessibilityLabel="Go back"><Ionicons name="chevron-back" size={22} color={colors.textPrimary} /></Pressable>
        <Text style={[s.title, { color: colors.textPrimary }]}>Backup and restore</Text>
        <View style={{ width: 22 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 32, gap: 12 }} keyboardShouldPersistTaps="handled">
        <Text style={{ color: colors.textSecondary }}>Your ticks, dates, trackers and tool inputs live only on this phone. Save a backup before you switch phones or reinstall.</Text>
        <Pressable onPress={exportAll} disabled={busy} accessibilityRole="button" style={[s.btn, { backgroundColor: colors.primary }]}>
          <Ionicons name="download-outline" size={18} color="#fff" /><Text style={{ color: '#fff', fontWeight: '700' }}>{busy ? 'Working…' : 'Save a backup file'}</Text>
        </Pressable>
        <Text style={{ color: colors.warning }}>The backup file is not encrypted. It holds what you typed (dates, employers, contacts, costs). Keep it somewhere only you can open. Photos in the move-in log and document vault are not included.</Text>
        {signedIn ? (<>
          <Text style={[s.section, { color: colors.textPrimary }]}>Copy in your account</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Text style={{ color: colors.textSecondary, flex: 1 }}>{pro.unlocked ? '' : 'LandHere Pro: '}Keep a copy in your LandHere account, updated when you leave the app. Then a new phone only needs you to sign in and restore.</Text>
            <Switch value={auto} onValueChange={toggleAuto} disabled={busy} accessibilityLabel="Keep a copy in my account" />
          </View>
          <Pressable onPress={restoreFromAccount} disabled={busy} accessibilityRole="button" style={[s.btn, { borderColor: colors.primary, borderWidth: 1 }]}>
            <Ionicons name="cloud-download-outline" size={18} color={colors.primary} /><Text style={{ color: colors.primary, fontWeight: '700' }}>Restore from my account</Text>
          </Pressable>
          <Text style={{ color: colors.textTertiary, fontSize: 12 }}>The copy is stored on LandHere's servers with your account, sent over HTTPS, and deleted when you turn this off or delete your account. Photos are never uploaded.</Text>
        </>) : null}
        <Text style={[s.section, { color: colors.textPrimary }]}>Restore from a file</Text>
        <Text style={{ color: colors.textSecondary }}>Sign in with the same account, open the backup file, copy everything in it, and paste it here.</Text>
        <TextInput value={text} onChangeText={setText} multiline placeholder="Paste the backup here" placeholderTextColor={colors.textTertiary} accessibilityLabel="Backup text" autoCapitalize="none" autoCorrect={false}
          style={[s.input, { color: colors.textPrimary, borderColor: colors.border, backgroundColor: colors.surface }]} />
        <Pressable onPress={() => restore(text)} disabled={!text.trim()} accessibilityRole="button" style={[s.btn, { borderColor: colors.primary, borderWidth: 1, opacity: text.trim() ? 1 : 0.5 }]}>
          <Ionicons name="refresh-outline" size={18} color={colors.primary} /><Text style={{ color: colors.primary, fontWeight: '700' }}>Restore from pasted backup</Text>
        </Pressable>
        {note ? <Text style={{ color: colors.textPrimary, fontWeight: '600' }} accessibilityLiveRegion="polite">{note}</Text> : null}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  title: { fontSize: 18, fontWeight: '700' },
  section: { fontSize: 16, fontWeight: '800', marginTop: 8 },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13, minHeight: 100, maxHeight: 180, textAlignVertical: 'top' },
  btn: { flexDirection: 'row', gap: 8, borderRadius: 10, paddingVertical: 12, alignItems: 'center', justifyContent: 'center' },
});
