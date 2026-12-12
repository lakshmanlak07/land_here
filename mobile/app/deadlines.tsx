import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../context/ThemeContext';
import { Card } from '../components/Card';
import { useAuthStore } from '../lib/store';
import { buildDeadlines, nextDeadline, parseDate, type Deadline } from '../lib/deadlines';
import { openExternal } from '../lib/openExternal';

/**
 * My deadlines: a dated F-1 checklist from the I-20 program start date (and visa interview date).
 * All date maths is in lib/deadlines.ts (checked by lib/deadlines.check.ts).
 * Saved per account (key includes the user id) so it never leaks to another account on the device.
 */
type Saved = { programStart: string; interviewDate: string; completed: string[] };
const EMPTY: Saved = { programStart: '', interviewDate: '', completed: [] };

export default function DeadlinesScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const userId = useAuthStore((s) => s.user?.id ?? 'guest');
  const key = `deadlines:${userId}`;
  const [saved, setSaved] = useState<Saved>(EMPTY);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoaded(false);
    AsyncStorage.getItem(key)
      .then((raw) => {
        if (!alive) return;
        try {
          const p = raw ? (JSON.parse(raw) as Partial<Saved>) : null;
          setSaved({ ...EMPTY, ...(p && typeof p === 'object' ? p : {}), completed: Array.isArray(p?.completed) ? p!.completed! : [] });
        } catch { setSaved(EMPTY); }
      })
      .catch(() => alive && setSaved(EMPTY))
      .finally(() => alive && setLoaded(true));
    return () => { alive = false; };
  }, [key]);

  const update = (next: Saved) => {
    setSaved(next);
    AsyncStorage.setItem(key, JSON.stringify(next)).catch(() => {});
  };

  const startOk = !!parseDate(saved.programStart);
  const interviewOk = saved.interviewDate === '' || !!parseDate(saved.interviewDate);
  const list = useMemo(
    () => (startOk ? buildDeadlines({ programStart: saved.programStart, interviewDate: interviewOk ? saved.interviewDate || null : null, completed: saved.completed }) : null),
    [saved, startOk, interviewOk],
  );
  const next = list ? nextDeadline(list) : null;
  const toggle = (id: string) =>
    update({ ...saved, completed: saved.completed.includes(id) ? saved.completed.filter((x) => x !== id) : [...saved.completed, id] });

  const tone = (d: Deadline) =>
    d.status === 'done' ? colors.success : d.status === 'missed' ? colors.danger : d.status === 'today' || d.status === 'soon' ? colors.warning : colors.textSecondary;
  const when = (d: Deadline) =>
    d.status === 'done' ? 'Done' : d.status === 'today' ? 'Today' : d.daysAway < 0 ? `${-d.daysAway} days ago` : `In ${d.daysAway} days`;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[s.header, { paddingTop: insets.top + 8, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))} hitSlop={10} accessibilityRole="button" accessibilityLabel="Go back">
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={[s.title, { color: colors.textPrimary }]}>My deadlines</Text>
        <View style={{ width: 22 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 32, gap: 12 }}>
        <Text style={{ color: colors.textSecondary }}>Enter dates from your I-20 to get a dated checklist. Official rules are marked; everything else is a suggestion.</Text>
        <Field label="Program start date (on your I-20)" value={saved.programStart} onChange={(v) => update({ ...saved, programStart: v.trim() })} error={saved.programStart !== '' && !startOk} colors={colors} disabled={!loaded} />
        <Field label="Visa interview date (optional)" value={saved.interviewDate} onChange={(v) => update({ ...saved, interviewDate: v.trim() })} error={!interviewOk} colors={colors} disabled={!loaded} />

        {next ? (
          <Card>
            <Text style={[s.kicker, { color: colors.primary }]}>NEXT UP</Text>
            <Text style={[s.itemTitle, { color: colors.textPrimary }]}>{next.title}</Text>
            <Text style={{ color: tone(next) }}>{next.date} · {when(next)}</Text>
          </Card>
        ) : null}

        {list?.map((d) => (
          <Card key={d.id}>
            <Pressable onPress={() => toggle(d.id)} style={s.row} accessibilityRole="checkbox" accessibilityState={{ checked: d.status === 'done' }} accessibilityLabel={`${d.title}, ${d.date}`}>
              <Ionicons name={d.status === 'done' ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={tone(d)} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[s.itemTitle, { color: colors.textPrimary }]}>{d.title}</Text>
                <Text style={{ color: tone(d) }}>{d.date} · {when(d)}</Text>
                <Text style={{ color: colors.textSecondary }}>{d.detail}</Text>
                <Pressable onPress={() => openExternal(d.sourceUrl)} accessibilityRole="link">
                  <Text style={{ color: colors.primary }}>{d.kind === 'official' ? 'Official rule · source' : 'Suggestion · learn more'}</Text>
                </Pressable>
              </View>
            </Pressable>
          </Card>
        ))}
        <Text style={{ color: colors.textTertiary, fontSize: 12 }}>Rules change. Always confirm with your school's international office and the official sources linked above.</Text>
      </ScrollView>
    </View>
  );
}

function Field({ label, value, onChange, error, colors, disabled }: { label: string; value: string; onChange: (v: string) => void; error: boolean; colors: ReturnType<typeof useTheme>['colors']; disabled: boolean }) {
  return (
    <View style={{ gap: 4 }}>
      <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        editable={!disabled}
        placeholder="YYYY-MM-DD"
        placeholderTextColor={colors.textTertiary}
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={10}
        accessibilityLabel={label}
        style={[s.input, { color: colors.textPrimary, borderColor: error ? colors.danger : colors.border, backgroundColor: colors.surface }]}
      />
      {error ? <Text style={{ color: colors.danger }}>Use the format YYYY-MM-DD with a real date.</Text> : null}
    </View>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  title: { fontSize: 18, fontWeight: '700' },
  kicker: { fontSize: 12, fontWeight: '700', letterSpacing: 1 },
  itemTitle: { fontSize: 16, fontWeight: '600' },
  row: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16 },
});
