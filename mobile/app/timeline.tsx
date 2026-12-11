import React, { useCallback, useState } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { useTheme } from '../context/ThemeContext';
import { Card } from '../components/Card';
import { useAuthStore } from '../lib/store';
import { dayOf, daysUntil } from '../lib/gamify';
import { useProGate } from '../lib/pro';
import { collectEvents, TIMELINE_KEYS, toIcs, type TimelineEvent } from '../lib/timeline';

/** My timeline: every open date saved anywhere in the app (lib/timeline.ts), re-read each time the screen is shown. */
export default function TimelineScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const userId = useAuthStore((s) => s.user?.id ?? 'guest');
  const [events, setEvents] = useState<TimelineEvent[] | null>(null);
  const [note, setNote] = useState('');
  const today = dayOf(new Date());
  const pro = useProGate('calendar');

  useFocusEffect(useCallback(() => {
    let alive = true;
    AsyncStorage.multiGet(TIMELINE_KEYS.map((k) => `${k}:${userId}`)).then((pairs) => {
      const store: Record<string, unknown> = {};
      pairs.forEach(([, raw], i) => { if (raw) { try { store[TIMELINE_KEYS[i]] = JSON.parse(raw); } catch { /* corrupt entry: skip it */ } } });
      if (alive) setEvents(collectEvents(store, dayOf(new Date())));
    }).catch(() => { if (alive) { setEvents([]); setNote('Could not read your saved dates. Close and reopen this screen.'); } });
    return () => { alive = false; };
  }, [userId]));

  const exportIcs = async () => {
    setNote('');
    try {
      const uri = `${FileSystem.cacheDirectory}landhere-timeline.ics`;
      await FileSystem.writeAsStringAsync(uri, toIcs(events ?? [], new Date().toISOString()));
      if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: 'text/calendar', UTI: 'com.apple.ical.ics', dialogTitle: 'Add to your calendar' });
      else setNote('Sharing files is not available on this device.');
    } catch { setNote('Could not create the calendar file. Please try again.'); }
  };

  const late = (events ?? []).filter((e) => e.date < today);
  const ahead = (events ?? []).filter((e) => e.date >= today);
  const when = (d: string) => { const n = daysUntil(d, today) ?? 0; return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n > 0 ? `In ${n} days` : `${-n} day${n === -1 ? '' : 's'} ago`; };
  const item = (e: TimelineEvent, n: number, overdue: boolean) => (
    <Pressable key={`${e.date}-${e.route}-${n}`} onPress={() => router.push(e.route as Href)} accessibilityRole="button" accessibilityLabel={`${e.title}, ${e.date}, ${e.from}`}>
      <Card>
        <Text style={{ color: overdue ? colors.danger : colors.primary, fontWeight: '700' }}>{e.date} · {when(e.date)}</Text>
        <Text style={[s.item, { color: colors.textPrimary }]}>{e.title}</Text>
        <Text style={{ color: colors.textSecondary }}>{e.from}</Text>
      </Card>
    </Pressable>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[s.header, { paddingTop: insets.top + 8, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))} hitSlop={10} accessibilityRole="button" accessibilityLabel="Go back"><Ionicons name="chevron-back" size={22} color={colors.textPrimary} /></Pressable>
        <Text style={[s.title, { color: colors.textPrimary }]}>My timeline</Text>
        <View style={{ width: 22 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 32, gap: 12 }}>
        <Text style={{ color: colors.textSecondary }}>Every open date you saved: task due dates, document expiry, applications, visa deadlines. Finished items drop off.</Text>
        {events && events.length ? (
          <Pressable onPress={pro.gate(exportIcs)} accessibilityRole="button" style={[s.btn, { borderColor: colors.primary }]}>
            <Ionicons name="calendar-outline" size={18} color={colors.primary} /><Text style={{ color: colors.primary, fontWeight: '700' }}>{pro.label(`Add all ${events.length} to my calendar (.ics)`)}</Text>
          </Pressable>
        ) : null}
        {note ? <Text style={{ color: colors.danger }}>{note}</Text> : null}
        {events && !events.length ? <Text style={{ color: colors.textSecondary }}>Nothing dated yet. Add a due date to any task, a document expiry date, or an application deadline and it shows up here.</Text> : null}
        {late.length ? <Text style={[s.section, { color: colors.danger }]}>Overdue · {late.length}</Text> : null}
        {late.map((e, n) => item(e, n, true))}
        {ahead.length ? <Text style={[s.section, { color: colors.textPrimary }]}>Coming up · {ahead.length}</Text> : null}
        {ahead.map((e, n) => item(e, n, false))}
        {events && events.length ? <Text style={{ color: colors.textTertiary, fontSize: 12 }}>The calendar file is a snapshot: export again after you change dates. Importing twice can duplicate events.</Text> : null}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  title: { fontSize: 18, fontWeight: '700' },
  section: { fontSize: 16, fontWeight: '800', marginTop: 4 },
  item: { fontSize: 16, fontWeight: '600', marginVertical: 2 },
  btn: { flexDirection: 'row', gap: 8, borderRadius: 10, borderWidth: 1, paddingVertical: 12, alignItems: 'center', justifyContent: 'center' },
});
