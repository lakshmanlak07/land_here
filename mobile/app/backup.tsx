import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { useTheme } from '../context/ThemeContext';
import { useAuthStore } from '../lib/store';
import { makeBackup, parseBackup } from '../lib/backup';

/**
 * Backup and restore: everything saved on this phone for this account, as one JSON file (lib/backup.ts).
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

  const exportAll = async () => {
    if (busy) return;
    setBusy(true); setNote('');
    try {
      const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.endsWith(suffix));
      const pairs = (await AsyncStorage.multiGet(keys)).map(([k, raw]) => [k.slice(0, -suffix.length), raw] as const);
      const uri = `${FileSystem.cacheDirectory}landhere-backup.json`;
      await FileSystem.writeAsStringAsync(uri, makeBackup(pairs, new Date().toISOString()));
      if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: 'application/json', UTI: 'public.json', dialogTitle: 'Save your LandHere backup' });
      else setNote('Sharing files is not available on this device.');
    } catch { setNote('Could not create the backup. Please try again.'); } finally { setBusy(false); }
  };
  const restore = () => {
    setNote('');
    const parsed = parseBackup(text.trim());
    if ('error' in parsed) { setNote(parsed.error); return; }
    Alert.alert('Replace saved data?', `This overwrites ${parsed.data.length} saved items on this phone with the backup. It cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Replace', style: 'destructive', onPress: () => {
        AsyncStorage.multiSet(parsed.data.map(([name, raw]) => [`${name}${suffix}`, raw]))
          .then(() => { setText(''); setNote('Restored. Close LandHere fully and open it again to see everything.'); })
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
        <Text style={[s.section, { color: colors.textPrimary }]}>Restore</Text>
        <Text style={{ color: colors.textSecondary }}>Sign in with the same account, open the backup file, copy everything in it, and paste it here.</Text>
        <TextInput value={text} onChangeText={setText} multiline placeholder="Paste the backup here" placeholderTextColor={colors.textTertiary} accessibilityLabel="Backup text" autoCapitalize="none" autoCorrect={false}
          style={[s.input, { color: colors.textPrimary, borderColor: colors.border, backgroundColor: colors.surface }]} />
        <Pressable onPress={restore} disabled={!text.trim()} accessibilityRole="button" style={[s.btn, { borderColor: colors.primary, borderWidth: 1, opacity: text.trim() ? 1 : 0.5 }]}>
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
