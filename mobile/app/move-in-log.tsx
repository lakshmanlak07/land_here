import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet, Image, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as LocalAuthentication from 'expo-local-authentication';
import { useProGate } from '../lib/pro';
import { useTheme } from '../context/ThemeContext';
import { Card } from '../components/Card';
import { useSavedState } from '../lib/useSavedState';

/**
 * Move-in condition log: dated photos per room, kept on this device only, exportable as one PDF to email the landlord.
 * Photos are copied into the app's own folder so they survive the camera cache being cleared.
 * With ?kind=vault the same screen is the document vault: its own list, opened only after the phone's screen lock
 * (expo-local-authentication). Files sit in the app's private folder; they are not separately encrypted.
 * ponytail: the PDF embeds every photo as base64 in memory; fine for a few dozen, page it if logs get much larger.
 */
type Shot = { id: string; room: string; file: string; at: string };
const valid = (raw: unknown): Shot[] =>
  Array.isArray(raw) ? raw.filter((x): x is Shot => !!x && ['id', 'room', 'file', 'at'].every((k) => typeof (x as Record<string, unknown>)[k] === 'string') && /^[\w.-]+$/.test((x as Shot).file)) : [];
// Only the file name is saved: the folder's absolute path can change between app updates.
const uriOf = (file: string) => `${FileSystem.documentDirectory}${file}`;
const when = (iso: string) => new Date(iso).toLocaleString();
const esc = (t: string) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export default function MoveInLogScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const vault = useLocalSearchParams<{ kind?: string }>().kind === 'vault';
  // Adding to the vault is LandHere Pro. Viewing, exporting and deleting never are, so losing Pro never locks anyone out of their own files.
  const pro = useProGate('vault');
  const addGate = (fn: () => void) => (vault ? pro.gate(fn) : fn);
  const [shots, setShots, loaded] = useSavedState<Shot[]>(vault ? 'doc-vault' : 'move-in-log', [], valid);
  const [open, setOpen] = useState(!vault);
  const [noLock, setNoLock] = useState(false);
  const unlock = useCallback(async () => {
    try {
      if ((await LocalAuthentication.getEnrolledLevelAsync()) === LocalAuthentication.SecurityLevel.NONE) { setNoLock(true); setOpen(true); return; }
      if ((await LocalAuthentication.authenticateAsync({ promptMessage: 'Unlock your document vault' })).success) setOpen(true);
    } catch { /* stays locked; the Unlock button retries */ }
  }, []);
  useEffect(() => { if (vault) unlock(); }, [vault, unlock]);
  const name = vault ? 'Document vault' : 'Move-in photo log';
  const [room, setRoom] = useState('');
  const [busy, setBusy] = useState(false);

  const add = async (camera: boolean) => {
    if (!loaded || busy) return;
    setBusy(true);
    try {
      if (camera && !(await ImagePicker.requestCameraPermissionsAsync()).granted) { Alert.alert('Camera is off', 'Allow camera access in Settings, or choose an existing photo.'); return; }
      const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.5 };
      const res = camera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
      if (res.canceled || !res.assets[0]) return;
      const id = `${Date.now()}`;
      const file = `${vault ? 'vault' : 'movein'}-${id}.jpg`;
      await FileSystem.copyAsync({ from: res.assets[0].uri, to: uriOf(file) });
      setShots([...shots, { id, room: room.trim().slice(0, 60) || (vault ? 'Document' : 'Room'), file, at: new Date().toISOString() }]);
    } catch { Alert.alert('Could not save the photo', 'Please try again.'); } finally { setBusy(false); }
  };
  const remove = (shot: Shot) => {
    if (busy) return; // an add in flight holds the old list and would bring this photo back
    setShots(shots.filter((x) => x.id !== shot.id));
    FileSystem.deleteAsync(uriOf(shot.file), { idempotent: true }).catch(() => {});
  };
  const exportPdf = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const rows = await Promise.all(shots.map(async (x) => {
        const b64 = await FileSystem.readAsStringAsync(uriOf(x.file), { encoding: FileSystem.EncodingType.Base64 }).catch(() => null);
        return `<div class="p"><b>${esc(x.room)}</b> · logged ${esc(when(x.at))}<br>${b64 ? `<img src="data:image/jpeg;base64,${b64}">` : '<i>Photo file missing</i>'}</div>`;
      }));
      const html = `<html><head><meta charset="utf-8"><style>body{font-family:sans-serif;font-size:12px;margin:24px}img{max-width:100%;max-height:420px;margin-top:6px}.p{margin-bottom:18px;page-break-inside:avoid}</style></head><body><h1>${vault ? 'Documents' : 'Move-in condition log'}</h1><div>${shots.length} photos · exported ${esc(when(new Date().toISOString()))}</div><br>${rows.join('')}</body></html>`;
      const { uri } = await Print.printToFileAsync({ html });
      if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: vault ? 'Share your documents' : 'Send your move-in log' });
    } catch { Alert.alert('Could not make the PDF', 'Try again, or with fewer photos.'); } finally { setBusy(false); }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[s.header, { paddingTop: insets.top + 8, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))} hitSlop={10} accessibilityRole="button" accessibilityLabel="Go back"><Ionicons name="chevron-back" size={22} color={colors.textPrimary} /></Pressable>
        <Text style={[s.title, { color: colors.textPrimary }]}>{name}</Text>
        <View style={{ width: 22 }} />
      </View>
      {!open ? (
        <View style={{ padding: 24, gap: 16, alignItems: 'center' }}>
          <Ionicons name="lock-closed" size={40} color={colors.textTertiary} />
          <Text style={{ color: colors.textSecondary, textAlign: 'center' }}>Locked. Use your fingerprint, face or phone passcode to open your documents.</Text>
          <Pressable onPress={unlock} accessibilityRole="button" style={[s.btn, { backgroundColor: colors.primary, paddingHorizontal: 24 }]}><Text style={s.btnText}>Unlock</Text></Pressable>
        </View>
      ) : (
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 32, gap: 12 }} keyboardShouldPersistTaps="handled">
        <Text style={{ color: colors.textSecondary }}>{vault ? 'Keep photos of your passport, visa, I-20 and other papers for when you need a copy fast. They stay on this phone, behind your screen lock.' : 'Photograph every room before you unpack, then send the PDF to your landlord the same day. Photos stay on this phone.'}</Text>
        {noLock ? <Text style={{ color: colors.warning }}>This phone has no screen lock, so the vault opens without one. Set a passcode or fingerprint in your phone settings to protect it.</Text> : null}
        <TextInput value={room} onChangeText={setRoom} placeholder={vault ? 'Document, e.g. Passport photo page' : 'Room or item, e.g. Kitchen, oven'} placeholderTextColor={colors.textTertiary} accessibilityLabel={vault ? 'Document name' : 'Room or item'} maxLength={60}
          style={[s.input, { color: colors.textPrimary, borderColor: colors.border, backgroundColor: colors.surface }]} />
        <View style={s.row}>
          <Pressable onPress={addGate(() => add(true))} disabled={busy} accessibilityRole="button" style={[s.btn, { backgroundColor: colors.primary, flex: 1 }]}>
            <Ionicons name="camera" size={18} color="#fff" /><Text style={s.btnText}>{vault ? pro.label('Take photo') : 'Take photo'}</Text>
          </Pressable>
          <Pressable onPress={addGate(() => add(false))} disabled={busy} accessibilityRole="button" style={[s.btn, { borderColor: colors.primary, borderWidth: 1, flex: 1 }]}>
            <Ionicons name="images-outline" size={18} color={colors.primary} /><Text style={[s.btnText, { color: colors.primary }]}>Choose photo</Text>
          </Pressable>
        </View>
        {shots.length ? (
          <Pressable onPress={exportPdf} disabled={busy} accessibilityRole="button" style={[s.btn, { borderColor: colors.primary, borderWidth: 1 }]}>
            <Ionicons name="document-text-outline" size={18} color={colors.primary} /><Text style={[s.btnText, { color: colors.primary }]}>{busy ? 'Working…' : `Export ${shots.length} photos as PDF`}</Text>
          </Pressable>
        ) : null}
        {shots.map((x) => (
          <Card key={x.id}>
            <Image source={{ uri: uriOf(x.file) }} style={s.photo} accessibilityLabel={`Photo of ${x.room}`} />
            <View style={[s.row, { alignItems: 'center', marginTop: 8 }]}>
              <View style={{ flex: 1 }}>
                <Text style={[s.item, { color: colors.textPrimary }]}>{x.room}</Text>
                <Text style={{ color: colors.textSecondary }}>Logged {when(x.at)}</Text>
              </View>
              <Pressable onPress={() => remove(x)} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Delete photo of ${x.room}`}><Ionicons name="trash-outline" size={20} color={colors.textTertiary} /></Pressable>
            </View>
          </Card>
        ))}
        <Text style={{ color: colors.textTertiary, fontSize: 12 }}>{vault ? 'Photos are stored in LandHere\'s private folder and are not separately encrypted. Deleting the app deletes them; they are not in backups. Keep the originals safe.' : 'The time shown is when you added the photo to this log. Emailing the PDF gives you a dated record the landlord also holds.'}</Text>
      </ScrollView>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  title: { fontSize: 18, fontWeight: '700' },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16 },
  row: { flexDirection: 'row', gap: 12 },
  btn: { flexDirection: 'row', gap: 8, borderRadius: 10, paddingVertical: 12, alignItems: 'center', justifyContent: 'center' },
  btnText: { color: '#fff', fontWeight: '700' },
  photo: { width: '100%', height: 200, borderRadius: 8, backgroundColor: '#0001' },
  item: { fontSize: 16, fontWeight: '600' },
});
