import React, { useState } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { Chips, Hint, In, Out, useSaved, type Colors } from '../components/ToolUI';
import { LIFE_GROUPS, LIFE_KIT, runLife, type LifeGroup, type LifeTool } from '../lib/lifeKit';
import { openExternal } from '../lib/openExternal';

/**
 * Life kit: every tool from one typed registry (lib/lifeKit.ts, checked by lib/lifeKit.check.ts).
 * This screen renders any tool generically; each tool's inputs are saved per account on this device.
 */
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

export default function LifeKitScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { tool: want } = useLocalSearchParams<{ tool?: string }>();
  // A link from search (?tool=id) wins over the last-used tool until the student taps a chip.
  const [linked, setLinked] = useState(true);
  const wanted = linked ? LIFE_KIT.find((t) => t.id === want) : undefined;
  const [savedGroup, setGroup] = useSaved<LifeGroup>('lifekit:group', 'Status', LIFE_GROUPS);
  const group = wanted?.group ?? savedGroup;
  const tools = LIFE_KIT.filter((t) => t.group === group);
  const [id, setId] = useSaved<string>('lifekit:tool', tools[0].id, LIFE_KIT.map((t) => t.id));
  const tool = wanted ?? tools.find((t) => t.id === id) ?? tools[0];
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[s.header, { paddingTop: insets.top + 8, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))} hitSlop={10} accessibilityRole="button" accessibilityLabel="Go back">
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={[s.title, { color: colors.textPrimary }]}>Life kit</Text>
        <View style={{ width: 22 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 32, gap: 12 }} keyboardShouldPersistTaps="handled">
        <Text style={{ color: colors.textSecondary }}>{LIFE_KIT.length} quick tools for status, money, study, everyday life, travel, safety and career. Works offline.</Text>
        <Chips colors={colors} opts={LIFE_GROUPS.map((g) => [g, g] as const)} value={group} onChange={(g) => { setLinked(false); setGroup(g); setId(LIFE_KIT.find((t) => t.group === g)!.id); }} />
        <Chips colors={colors} opts={tools.map((t) => [t.id, t.title] as const)} value={tool.id} onChange={(t) => { setLinked(false); setGroup(group); setId(t); }} />
        <ToolForm key={tool.id} tool={tool} colors={colors} />
      </ScrollView>
    </View>
  );
}

function ToolForm({ tool, colors }: { tool: LifeTool; colors: Colors }) {
  const initial = Object.fromEntries(tool.fields.map((f) => [f.key, f.default ?? '']));
  const [saved, setSaved] = useSaved<Record<string, string>>(`lifekit:v:${tool.id}`, initial);
  const vals: Record<string, string> = { ...initial, ...Object.fromEntries(Object.entries(saved ?? {}).filter(([, x]) => typeof x === 'string')) };
  const set = (k: string) => (x: string) => setSaved({ ...vals, [k]: x });
  const res = runLife(tool.id, vals, { today: today() });
  const touched = tool.fields.some((f) => f.kind !== 'choice' && (vals[f.key] ?? '') !== '' && (vals[f.key] ?? '') !== (f.default ?? ''));
  return (<>
    <Text style={[s.toolTitle, { color: colors.textPrimary }]}>{tool.title}</Text>
    {tool.fields.map((f) => f.kind === 'choice' ? (
      <View key={f.key} style={{ gap: 6 }}>
        <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>{f.label}</Text>
        <Chips colors={colors} opts={(f.options ?? []).map(([k, l]) => [k, l] as const)} value={vals[f.key] ?? ''} onChange={set(f.key)} />
      </View>
    ) : (
      <In key={f.key} colors={colors} label={f.label} value={vals[f.key] ?? ''} onChange={set(f.key)} numeric={f.kind === 'num'} placeholder={f.kind === 'date' ? 'YYYY-MM-DD' : undefined} />
    ))}
    {res ? <Out colors={colors} title={tool.title} big={res.big} lines={res.lines} tone={res.tone} source={tool.source} />
      : touched ? <Hint colors={colors} text="Check the inputs: something is missing or out of range." /> : null}
    {tool.note ? <Hint colors={colors} text={tool.note} /> : null}
    {tool.source && !res ? <Text onPress={() => openExternal(tool.source)} style={{ color: colors.primary }} accessibilityRole="link">Official source</Text> : null}
  </>);
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  title: { fontSize: 18, fontWeight: '700' },
  toolTitle: { fontSize: 20, fontWeight: '800' },
});
