import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, type Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { Card } from '../components/Card';
import { useSavedState } from '../lib/useSavedState';
import { dayOf } from '../lib/gamify';
import { remindDue } from '../lib/reminders';
import { NO_EXTRA, sanitizeExtra } from '../lib/checklists';
import { parseSyllabus } from '../lib/syllabus';

/**
 * Paste a syllabus, review the dated lines it finds (lib/syllabus.ts), and add the ones you want to My tasks
 * with their due dates. Nothing leaves the device; the text itself is not saved.
 */
export default function SyllabusImportScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [extra, setExtra, loaded] = useSavedState('checklist-extra:my-tasks', NO_EXTRA, sanitizeExtra);
  const [text, setText] = useState('');
  const [skip, setSkip] = useState<string[]>([]);
  const found = parseSyllabus(text, dayOf(new Date()));
  const rowKey = (f: { title: string; due: string }) => `${f.due}|${f.title}`;
  const chosen = found.filter((f) => !skip.includes(rowKey(f)));

  const add = () => {
    const stamp = Date.now();
    const tasks = chosen.map((f, n) => ({ id: `c-${stamp}-${n}`, title: f.title, due: f.due }));
    setExtra({
      custom: [...extra.custom, ...tasks.map(({ id, title }) => ({ id, title }))],
      meta: { ...extra.meta, ...Object.fromEntries(tasks.map((t) => [t.id, { due: t.due }])) },
    });
    for (const t of tasks) remindDue(`my-tasks:${t.id}`, t.title, t.due);
    router.replace('/checklist/my-tasks' as Href);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[s.header, { paddingTop: insets.top + 8, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))} hitSlop={10} accessibilityRole="button" accessibilityLabel="Go back"><Ionicons name="chevron-back" size={22} color={colors.textPrimary} /></Pressable>
        <Text style={[s.title, { color: colors.textPrimary }]}>Import syllabus dates</Text>
        <View style={{ width: 22 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 32, gap: 12 }} keyboardShouldPersistTaps="handled">
        <Text style={{ color: colors.textSecondary }}>Copy the schedule from your syllabus and paste it here. Lines with a date become tasks with a reminder. Dates like 10/3 are read as month/day.</Text>
        <TextInput value={text} onChangeText={setText} multiline placeholder={'HW1 due Sep 12\nMidterm 10/3\nFinal exam 14 December 2026'} placeholderTextColor={colors.textTertiary}
          accessibilityLabel="Syllabus text" autoCapitalize="none" textAlignVertical="top"
          style={[s.input, { color: colors.textPrimary, borderColor: colors.border, backgroundColor: colors.surface }]} />
        {text.trim() && !found.length ? <Text style={{ color: colors.textSecondary }}>No dates found yet. Each deadline needs its date on the same line.</Text> : null}
        {found.map((f) => {
          const on = !skip.includes(rowKey(f));
          return (
            <Card key={rowKey(f)}>
              <Pressable onPress={() => setSkip(on ? [...skip, rowKey(f)] : skip.filter((k) => k !== rowKey(f)))} style={s.row}
                accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={`${f.title}, due ${f.due}`}>
                <Ionicons name={on ? 'checkbox' : 'square-outline'} size={24} color={on ? colors.primary : colors.textTertiary} />
                <View style={{ flex: 1 }}>
                  <Text style={[s.item, { color: colors.textPrimary }]}>{f.title}</Text>
                  <Text style={{ color: colors.textSecondary }}>{f.due}</Text>
                </View>
              </Pressable>
            </Card>
          );
        })}
        {found.length ? (
          <Pressable onPress={add} disabled={!loaded || !chosen.length} accessibilityRole="button"
            style={[s.btn, { backgroundColor: loaded && chosen.length ? colors.primary : colors.surfaceAlt }]}>
            <Text style={{ color: loaded && chosen.length ? '#fff' : colors.textTertiary, fontWeight: '700' }}>Add {chosen.length} to My tasks</Text>
          </Pressable>
        ) : null}
        <Text style={{ color: colors.textTertiary, fontSize: 12 }}>Check each date against the syllabus: your instructor’s dates are the real ones. Reminders fire only if you turned them on in My path.</Text>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  title: { fontSize: 18, fontWeight: '700' },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, minHeight: 140 },
  row: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  item: { fontSize: 16, fontWeight: '600' },
  btn: { borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
});
