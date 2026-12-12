import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../context/ThemeContext';
import { Card } from '../components/Card';
import { useAuthStore } from '../lib/store';
import { summarizeWeeks, weekStartOf, WEEKLY_LIMIT_IN_SESSION, WORK_RULE_SOURCE, type Shift, type WeekSummary } from '../lib/workHours';
import { openExternal } from '../lib/openExternal';

/** On-campus hours log: weekly totals vs the F-1 20-hour in-session limit. Maths in lib/workHours.ts. Saved per account. */
type Saved = { shifts: Shift[]; breakWeeks: string[] };
const EMPTY: Saved = { shifts: [], breakWeeks: [] };
const today = () => new Date().toISOString().slice(0, 10);

export default function HoursLogScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const userId = useAuthStore((s) => s.user?.id ?? 'guest');
  const key = `hourslog:${userId}`;
  const [saved, setSaved] = useState<Saved>(EMPTY);
  const [date, setDate] = useState(today());
  const [hours, setHours] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    AsyncStorage.getItem(key).then((raw) => {
      if (!alive) return;
      try {
        const p = raw ? JSON.parse(raw) : null;
        setSaved({ shifts: Array.isArray(p?.shifts) ? p.shifts : [], breakWeeks: Array.isArray(p?.breakWeeks) ? p.breakWeeks : [] });
      } catch { setSaved(EMPTY); }
    }).catch(() => {});
    return () => { alive = false; };
  }, [key]);

  const persist = (next: Saved) => { setSaved(next); AsyncStorage.setItem(key, JSON.stringify(next)).catch(() => {}); };
  const weeks = useMemo(() => summarizeWeeks(saved.shifts, saved.breakWeeks), [saved]);

  const add = () => {
    const h = Number(hours.replace(',', '.'));
    if (!weekStartOf(date)) return setError('Date must be a real date as YYYY-MM-DD.');
    if (!Number.isFinite(h) || h <= 0 || h > 24) return setError('Hours must be more than 0 and at most 24.');
    setError(null);
    setHours('');
    persist({ ...saved, shifts: [...saved.shifts, { date, hours: h }] });
  };
  const toggleBreak = (w: WeekSummary) =>
    persist({ ...saved, breakWeeks: saved.breakWeeks.includes(w.weekStart) ? saved.breakWeeks.filter((b) => b !== w.weekStart) : [...saved.breakWeeks, w.weekStart] });
  const removeWeek = (w: WeekSummary) =>
    persist({ ...saved, shifts: saved.shifts.filter((s) => weekStartOf(s.date) !== w.weekStart) });

  const tone = (w: WeekSummary) => (w.status === 'over' ? colors.danger : w.status === 'near' ? colors.warning : colors.success);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[s.header, { paddingTop: insets.top + 8, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))} hitSlop={10} accessibilityRole="button" accessibilityLabel="Go back">
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={[s.title, { color: colors.textPrimary }]}>On-campus hours</Text>
        <View style={{ width: 22 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 32, gap: 12 }} keyboardShouldPersistTaps="handled">
        <Text style={{ color: colors.textSecondary }}>
          F-1 students can work up to {WEEKLY_LIMIT_IN_SESSION} hours a week on campus while school is in session, and full-time during official breaks. Off-campus work needs separate authorization.
        </Text>
        <Pressable onPress={() => openExternal(WORK_RULE_SOURCE)} accessibilityRole="link">
          <Text style={{ color: colors.primary }}>Official rule · USCIS</Text>
        </Pressable>
        <Card>
          <View style={{ gap: 8 }}>
            <TextInput value={date} onChangeText={(v) => setDate(v.trim())} placeholder="YYYY-MM-DD" placeholderTextColor={colors.textTertiary} maxLength={10} accessibilityLabel="Shift date" style={[s.input, { color: colors.textPrimary, borderColor: colors.border, backgroundColor: colors.surface }]} />
            <TextInput value={hours} onChangeText={setHours} placeholder="Hours worked" placeholderTextColor={colors.textTertiary} keyboardType="decimal-pad" accessibilityLabel="Hours worked" style={[s.input, { color: colors.textPrimary, borderColor: colors.border, backgroundColor: colors.surface }]} />
            {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
            <Pressable onPress={add} style={[s.btn, { backgroundColor: colors.primary }]} accessibilityRole="button" accessibilityLabel="Add shift">
              <Text style={s.btnText}>Add shift</Text>
            </Pressable>
          </View>
        </Card>
        {weeks.length === 0 ? <Text style={{ color: colors.textSecondary }}>No shifts yet.</Text> : null}
        {weeks.map((w) => (
          <Card key={w.weekStart}>
            <Text style={[s.item, { color: colors.textPrimary }]}>Week of {w.weekStart}</Text>
            <Text style={{ color: w.status === 'break' ? colors.textSecondary : tone(w) }}>
              {w.status === 'break' ? `${w.hours} h · official break (full-time allowed)` : `${w.hours} / ${w.limit} h · ${w.status === 'over' ? `over by ${Math.round((w.hours - (w.limit ?? 0)) * 100) / 100} h` : `${w.remaining} h left`}`}
            </Text>
            <View style={s.actions}>
              <Pressable onPress={() => toggleBreak(w)} accessibilityRole="button"><Text style={{ color: colors.primary }}>{w.status === 'break' ? 'Not a break week' : 'Mark as break week'}</Text></Pressable>
              <Pressable onPress={() => removeWeek(w)} accessibilityRole="button"><Text style={{ color: colors.danger }}>Clear week</Text></Pressable>
            </View>
          </Card>
        ))}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  title: { fontSize: 18, fontWeight: '700' },
  item: { fontSize: 16, fontWeight: '600' },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16 },
  btn: { borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '700' },
  actions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
});
