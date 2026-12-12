import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { Card } from '../components/Card';
import { useSavedState } from '../lib/useSavedState';
import { DOC_TYPES, docStatuses, isValidDate, type DocType, type TrackedDoc } from '../lib/docExpiry';

/** Document expiry tracker. Only types + dates are stored; never document images or numbers. */
const valid = (raw: unknown): TrackedDoc[] =>
  Array.isArray(raw) ? raw.filter((d): d is TrackedDoc => !!d && typeof d === 'object' && typeof (d as TrackedDoc).id === 'string' && typeof (d as TrackedDoc).expires === 'string') : [];
const today = () => new Date().toISOString().slice(0, 10);

export default function DocumentsScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [docs, setDocs] = useSavedState<TrackedDoc[]>('docexpiry', [], valid);
  const [type, setType] = useState<DocType>('passport');
  const [date, setDate] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const list = docStatuses(docs, today());

  const add = () => {
    if (!isValidDate(date)) return setErr('Use YYYY-MM-DD with a real date.');
    setErr(null);
    const label = DOC_TYPES.find((t) => t.value === type)!.label;
    setDocs([...docs, { id: `${Date.now()}`, type, label, expires: date }]);
    setDate('');
  };
  const color = (s: string) => (s === 'expired' || s === 'urgent' ? colors.danger : s === 'soon' ? colors.warning : colors.success);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[st.header, { paddingTop: insets.top + 8, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))} hitSlop={10} accessibilityRole="button" accessibilityLabel="Go back"><Ionicons name="chevron-back" size={22} color={colors.textPrimary} /></Pressable>
        <Text style={[st.title, { color: colors.textPrimary }]}>Document expiry</Text>
        <View style={{ width: 22 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 32, gap: 12 }} keyboardShouldPersistTaps="handled">
        <Text style={{ color: colors.textSecondary }}>Track when your documents expire. Only the type and date are saved on this phone: no scans, no document numbers.</Text>
        <View style={st.chips}>
          {DOC_TYPES.map((t) => (
            <Pressable key={t.value} onPress={() => setType(t.value)} accessibilityRole="button" accessibilityState={{ selected: type === t.value }}
              style={[st.chip, { borderColor: type === t.value ? colors.primary : colors.border, backgroundColor: type === t.value ? colors.primarySubtle : colors.surface }]}>
              <Text style={{ color: type === t.value ? colors.primary : colors.textSecondary }}>{t.label}</Text>
            </Pressable>
          ))}
        </View>
        <TextInput value={date} onChangeText={(v) => setDate(v.trim())} placeholder="Expiry date YYYY-MM-DD" placeholderTextColor={colors.textTertiary} maxLength={10} accessibilityLabel="Expiry date" style={[st.input, { color: colors.textPrimary, borderColor: err ? colors.danger : colors.border, backgroundColor: colors.surface }]} />
        {err ? <Text style={{ color: colors.danger }}>{err}</Text> : null}
        <Pressable onPress={add} style={[st.btn, { backgroundColor: colors.primary }]} accessibilityRole="button"><Text style={st.btnText}>Add document</Text></Pressable>
        {list.map((x) => (
          <Card key={x.doc.id}>
            <View style={st.rowBetween}>
              <Text style={[st.item, { color: colors.textPrimary }]}>{x.doc.label}</Text>
              <Pressable onPress={() => setDocs(docs.filter((d) => d.id !== x.doc.id))} accessibilityRole="button" accessibilityLabel={`Remove ${x.doc.label}`}><Ionicons name="trash-outline" size={20} color={colors.textTertiary} /></Pressable>
            </View>
            <Text style={{ color: color(x.status) }}>{x.doc.expires} · {x.daysLeft < 0 ? `expired ${-x.daysLeft} days ago` : `${x.daysLeft} days left`}</Text>
            {x.status !== 'ok' ? <Text style={{ color: colors.textSecondary, marginTop: 4 }}>{x.advice}</Text> : null}
          </Card>
        ))}
        <Text style={{ color: colors.textTertiary, fontSize: 12 }}>General information, not legal advice. Confirm with your international office.</Text>
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  title: { fontSize: 18, fontWeight: '700' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16 },
  btn: { borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '700' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  item: { fontSize: 16, fontWeight: '600' },
});
