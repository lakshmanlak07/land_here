import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet, Linking } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../../context/ThemeContext';
import { Card } from '../../components/Card';
import { useAuthStore } from '../../lib/store';
import { CHECKLIST_BY_ID, grouped, progress } from '../../lib/checklists';

/** Generic tickable checklist (data in lib/checklists.ts). Ticks are saved per account. */
export default function ChecklistScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const list = CHECKLIST_BY_ID[String(id)];
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const userId = useAuthStore((s) => s.user?.id ?? 'guest');
  const key = `checklist:${String(id)}:${userId}`;
  const [done, setDone] = useState<string[]>([]);

  useEffect(() => {
    let alive = true;
    AsyncStorage.getItem(key).then((raw) => {
      if (!alive) return;
      try { const p = raw ? JSON.parse(raw) : []; setDone(Array.isArray(p) ? p.filter((x) => typeof x === 'string') : []); } catch { setDone([]); }
    }).catch(() => {});
    return () => { alive = false; };
  }, [key]);

  const toggle = (itemId: string) => {
    const next = done.includes(itemId) ? done.filter((d) => d !== itemId) : [...done, itemId];
    setDone(next);
    AsyncStorage.setItem(key, JSON.stringify(next)).catch(() => {});
  };

  const back = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)'));
  const header = (title: string) => (
    <View style={[s.header, { paddingTop: insets.top + 8, borderBottomColor: colors.border }]}>
      <Pressable onPress={back} hitSlop={10} accessibilityRole="button" accessibilityLabel="Go back"><Ionicons name="chevron-back" size={22} color={colors.textPrimary} /></Pressable>
      <Text style={[s.title, { color: colors.textPrimary }]} numberOfLines={1}>{title}</Text>
      <View style={{ width: 22 }} />
    </View>
  );

  if (!list) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        {header('Checklist')}
        <Text style={{ color: colors.textSecondary, padding: 16 }}>This checklist was not found.</Text>
      </View>
    );
  }
  const p = progress(list, done);
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {header(list.title)}
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 32, gap: 12 }}>
        <Text style={{ color: colors.textSecondary }}>{list.subtitle}</Text>
        <View accessible accessibilityLabel={`${p.done} of ${p.total} done`} style={[s.bar, { backgroundColor: colors.surfaceAlt }]}>
          <View style={{ width: `${p.pct}%`, height: '100%', backgroundColor: colors.primary, borderRadius: 6 }} />
        </View>
        <Text style={{ color: colors.textSecondary }}>{p.done} of {p.total} done</Text>
        {grouped(list).map((g) => (
          <View key={g.group || 'all'} style={{ gap: 8 }}>
            {g.group ? <Text style={[s.group, { color: colors.textPrimary }]}>{g.group}</Text> : null}
            {g.items.map((i) => {
              const on = done.includes(i.id);
              return (
                <Card key={i.id}>
                  <Pressable onPress={() => toggle(i.id)} style={s.row} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={i.title}>
                    <Ionicons name={on ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={on ? colors.success : colors.textTertiary} />
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={[s.item, { color: colors.textPrimary }]}>{i.title}</Text>
                      {i.detail ? <Text style={{ color: colors.textSecondary }}>{i.detail}</Text> : null}
                      {i.sourceUrl ? (
                        <Pressable onPress={() => Linking.openURL(i.sourceUrl!).catch(() => {})} accessibilityRole="link">
                          <Text style={{ color: colors.primary }}>Official source</Text>
                        </Pressable>
                      ) : <Text style={{ color: colors.textTertiary, fontSize: 12 }}>Suggestion</Text>}
                    </View>
                  </Pressable>
                </Card>
              );
            })}
          </View>
        ))}
        <Text style={{ color: colors.textTertiary, fontSize: 12 }}>General information, not legal advice. Rules change; confirm with your school's international office.</Text>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth, gap: 12 },
  title: { fontSize: 18, fontWeight: '700', flex: 1, textAlign: 'center' },
  bar: { height: 10, borderRadius: 6, overflow: 'hidden' },
  group: { fontSize: 15, fontWeight: '700', marginTop: 4 },
  item: { fontSize: 16, fontWeight: '600' },
  row: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
});
