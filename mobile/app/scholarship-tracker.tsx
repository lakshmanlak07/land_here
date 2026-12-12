import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { Card } from '../components/Card';
import { useSavedState } from '../lib/useSavedState';
import { isValidDate } from '../lib/docExpiry';
import { E_VERIFY_SEARCH, safeUrl, sortScholarships, trackerOf, type ScholarshipStage, type TrackedScholarship } from '../lib/scholarshipTracker';
import { openExternal } from '../lib/openExternal';

const valid = (raw: unknown): TrackedScholarship[] =>
  Array.isArray(raw) ? raw.filter((d): d is TrackedScholarship => !!d && typeof d === 'object' && typeof (d as TrackedScholarship).id === 'string' && typeof (d as TrackedScholarship).name === 'string') : [];
const today = () => new Date().toISOString().slice(0, 10);

export default function ScholarshipTrackerScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  // ?kind=jobs|contacts|slots reuses this screen with its own saved list and wording (lib/scholarshipTracker.ts).
  const t = trackerOf(useLocalSearchParams<{ kind?: string }>().kind);
  const jobs = t.key === 'jobs';
  const [items, setItems] = useSavedState<TrackedScholarship[]>(t.key, [], valid);
  const [name, setName] = useState(''); const [deadline, setDeadline] = useState(''); const [url, setUrl] = useState('');
  const [err, setErr] = useState<string | null>(null);

  const add = () => {
    if (!name.trim()) return setErr('Give it a name.');
    if (!isValidDate(deadline)) return setErr('The date must be YYYY-MM-DD with a real date.');
    if (url.trim() && !safeUrl(url)) return setErr('Link must start with https://');
    setErr(null);
    setItems([...items, { id: `${Date.now()}`, name: name.trim().slice(0, 120), deadline, url: safeUrl(url) ?? undefined, stage: 'researching' }]);
    setName(''); setDeadline(''); setUrl('');
  };
  const setStage = (id: string, stage: ScholarshipStage) => setItems(items.map((i) => (i.id === id ? { ...i, stage } : i)));
  const input = (v: string, set: (s: string) => void, ph: string, label: string) => (
    <TextInput value={v} onChangeText={set} placeholder={ph} placeholderTextColor={colors.textTertiary} accessibilityLabel={label} autoCapitalize="none"
      style={[st.input, { color: colors.textPrimary, borderColor: colors.border, backgroundColor: colors.surface }]} />
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[st.header, { paddingTop: insets.top + 8, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))} hitSlop={10} accessibilityRole="button" accessibilityLabel="Go back"><Ionicons name="chevron-back" size={22} color={colors.textPrimary} /></Pressable>
        <Text style={[st.title, { color: colors.textPrimary }]}>{t.title}</Text>
        <View style={{ width: 22 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 32, gap: 12 }} keyboardShouldPersistTaps="handled">
        <Text style={{ color: colors.textSecondary }}>{t.intro}</Text>
        {jobs ? <Pressable onPress={() => openExternal(E_VERIFY_SEARCH)} accessibilityRole="link"><Text style={{ color: colors.primary }}>Official: check an employer is enrolled in E-Verify (needed for STEM OPT)</Text></Pressable> : null}
        {input(name, setName, t.name, t.name)}
        {input(deadline, (v) => setDeadline(v.trim()), t.date, t.date)}
        {input(url, setUrl, 'Link (optional, https://...)', 'Link')}
        {err ? <Text style={{ color: colors.danger }}>{err}</Text> : null}
        <Pressable onPress={add} style={[st.btn, { backgroundColor: colors.primary }]} accessibilityRole="button"><Text style={st.btnText}>{t.add}</Text></Pressable>
        {sortScholarships(items, today()).map(({ item, daysLeft, open, overdue }) => (
          <Card key={item.id}>
            <View style={st.rowBetween}>
              <Text style={[st.item, { color: colors.textPrimary, flex: 1 }]}>{item.name}</Text>
              <Pressable onPress={() => setItems(items.filter((i) => i.id !== item.id))} accessibilityRole="button" accessibilityLabel={`Remove ${item.name}`}><Ionicons name="trash-outline" size={20} color={colors.textTertiary} /></Pressable>
            </View>
            <Text style={{ color: overdue ? colors.danger : open && daysLeft !== null && daysLeft <= 14 ? colors.warning : colors.textSecondary }}>
              {item.deadline}{open && daysLeft !== null ? ` · ${daysLeft < 0 ? `${-daysLeft} days overdue` : `${daysLeft} days left`}` : ''}
            </Text>
            <View style={st.chips}>
              {t.stages.map((s) => (
                <Pressable key={s.value} onPress={() => setStage(item.id, s.value)} accessibilityRole="button" accessibilityState={{ selected: item.stage === s.value }}
                  style={[st.chip, { borderColor: item.stage === s.value ? colors.primary : colors.border }]}>
                  <Text style={{ color: item.stage === s.value ? colors.primary : colors.textSecondary, fontSize: 12 }}>{s.label}</Text>
                </Pressable>
              ))}
            </View>
            {jobs ? (
              <Pressable onPress={() => setItems(items.map((i) => (i.id === item.id ? { ...i, everify: !i.everify } : i)))} accessibilityRole="checkbox" accessibilityState={{ checked: !!item.everify }} style={{ flexDirection: 'row', gap: 6, alignItems: 'center', marginTop: 8 }}>
                <Ionicons name={item.everify ? 'checkbox' : 'square-outline'} size={18} color={item.everify ? colors.success : colors.textTertiary} />
                <Text style={{ color: colors.textSecondary }}>I checked: employer is in E-Verify</Text>
              </Pressable>
            ) : null}
            {item.url ? <Pressable onPress={() => openExternal(item.url)} accessibilityRole="link"><Text style={{ color: colors.primary }}>Open link</Text></Pressable> : null}
          </Card>
        ))}
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  title: { fontSize: 18, fontWeight: '700' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16 },
  btn: { borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '700' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  item: { fontSize: 16, fontWeight: '600' },
});
