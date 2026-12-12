import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet, Linking, Share } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { useTheme } from '../../context/ThemeContext';
import { Card } from '../../components/Card';
import { In } from '../../components/ToolUI';
import { useAuthStore } from '../../lib/store';
import { useSavedState } from '../../lib/useSavedState';
import { useGameStore } from '../../lib/gameStore';
import { dayOf, daysUntil, XP_PER_TASK } from '../../lib/gamify';
import { remindDue } from '../../lib/reminders';
import { POLICY_REVIEWED } from '../../lib/checklistsMore';
import { useProGate } from '../../lib/pro';
import { PartnerLinks } from '../../components/PartnerLinks';
import { checklistHtml, shareText, CHECKLIST_BY_ID, grouped, NO_EXTRA, progress, sanitizeExtra, withCustom, type TaskMeta } from '../../lib/checklists';
import { openExternal } from '../../lib/openExternal';

/** Lists that show partner cards, and which placement. */
const PARTNER_PLACEMENT: Record<string, string> = {
  taxes: 'tax', 'tax-packet': 'tax', 'bank-credit': 'money', 'credit-start': 'credit',
  housing: 'housing', 'lease-check': 'housing', sim: 'phone', 'phone-sim': 'phone', esim: 'phone',
};

const FIELDS: { key: keyof TaskMeta; label: string; placeholder: string }[] = [
  { key: 'due', label: 'My deadline', placeholder: 'YYYY-MM-DD' },
  { key: 'cost', label: 'My cost estimate', placeholder: 'e.g. $350' },
  { key: 'time', label: 'My time estimate', placeholder: 'e.g. 2 hours' },
  { key: 'docs', label: 'Documents and notes', placeholder: 'What you need to bring' },
];

/**
 * Tickable checklist (data in lib/checklists.ts). Ticks, the student's own tasks and their notes are saved per account.
 * Each tick earns XP (lib/gamify.ts). Costs and times are the student's own estimates: LandHere does not publish fees.
 */
export default function ChecklistScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const base = CHECKLIST_BY_ID[String(id)];
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const userId = useAuthStore((s) => s.user?.id ?? 'guest');
  const firstName = useAuthStore((s) => s.user?.full_name?.trim().split(' ')[0] ?? '');
  const key = `checklist:${String(id)}:${userId}`;
  const [done, setDone] = useState<string[]>([]);
  const [extra, setExtra] = useSavedState(`checklist-extra:${String(id)}`, NO_EXTRA, sanitizeExtra);
  const [open, setOpen] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const tick = useGameStore((s) => s.tick);
  const listDone = useGameStore((s) => s.listDone);

  useEffect(() => {
    let alive = true;
    AsyncStorage.getItem(key).then((raw) => {
      if (!alive) return;
      try { const p = raw ? JSON.parse(raw) : []; setDone(Array.isArray(p) ? p.filter((x) => typeof x === 'string') : []); } catch { setDone([]); }
    }).catch(() => {});
    return () => { alive = false; };
  }, [key]);

  // Clears the home tile's "new" badge for this review of the rule changes.
  useEffect(() => { if (id === 'policy-updates') AsyncStorage.setItem(`policy-seen:${userId}`, JSON.stringify(POLICY_REVIEWED)).catch(() => {}); }, [id, userId]);

  const pro = useProGate('checklist-pdf');
  const back = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)'));
  const header = (title: string) => (
    <View style={[s.header, { paddingTop: insets.top + 8, borderBottomColor: colors.border }]}>
      <Pressable onPress={back} hitSlop={10} accessibilityRole="button" accessibilityLabel="Go back"><Ionicons name="chevron-back" size={22} color={colors.textPrimary} /></Pressable>
      <Text style={[s.title, { color: colors.textPrimary }]} numberOfLines={1}>{title}</Text>
      <View style={{ width: 22 }} />
    </View>
  );

  if (!base) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        {header('Checklist')}
        <Text style={{ color: colors.textSecondary, padding: 16 }}>This checklist was not found.</Text>
      </View>
    );
  }
  const list = withCustom(base, extra);
  const p = progress(list, done);
  const today = dayOf(new Date());
  // Share or print just this list, with the student's own tasks, ticks and notes.
  const one = { [list.id]: { done, extra } };
  const only = [{ label: '', ids: [list.id] }];
  const shareList = () => { Share.share({ message: shareText(firstName, one, only) }).catch(() => {}); };
  const pdfList = async () => {
    try {
      const { uri } = await Print.printToFileAsync({ html: checklistHtml(firstName, one, only) });
      if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: `Save ${list.title}` });
    } catch { /* cancelled or no printer service: nothing to undo */ }
  };

  const saveDone = (next: string[]) => { setDone(next); AsyncStorage.setItem(key, JSON.stringify(next)).catch(() => {}); };
  const toggle = (itemId: string, title: string) => {
    const on = !done.includes(itemId);
    const next = on ? [...done, itemId] : done.filter((d) => d !== itemId);
    saveDone(next);
    tick(on);
    if (on) {
      remindDue(`${list.id}:${itemId}`, title, undefined);
      if (progress(list, next).pct === 100) listDone(list.id);
    }
  };
  const setMeta = (itemId: string, title: string, field: keyof TaskMeta, value: string) => {
    setExtra({ ...extra, meta: { ...extra.meta, [itemId]: { ...extra.meta[itemId], [field]: value } } });
    if (field === 'due') remindDue(`${list.id}:${itemId}`, title, value);
  };
  const addTask = () => {
    const title = draft.trim();
    if (!title) return;
    setExtra({ ...extra, custom: [...extra.custom, { id: `c-${Date.now()}`, title: title.slice(0, 200) }] });
    setDraft('');
  };
  const removeTask = (itemId: string) => {
    const meta = { ...extra.meta }; delete meta[itemId];
    setExtra({ custom: extra.custom.filter((c) => c.id !== itemId), meta });
    if (done.includes(itemId)) { saveDone(done.filter((d) => d !== itemId)); tick(false); }
    remindDue(`${list.id}:${itemId}`, '', undefined);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {header(list.title)}
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 32, gap: 12 }} keyboardShouldPersistTaps="handled">
        <Text style={{ color: colors.textSecondary }}>{list.subtitle}</Text>
        <View style={[s.row, { alignItems: 'center' }]}>
          <Pressable onPress={shareList} accessibilityRole="button" accessibilityLabel="Share this list" style={[s.btn, { borderColor: colors.primary }]}>
            <Ionicons name="share-outline" size={16} color={colors.primary} />
            <Text style={{ color: colors.primary, fontWeight: '700' }}>Share</Text>
          </Pressable>
          <Pressable onPress={pro.gate(pdfList)} accessibilityRole="button" accessibilityLabel={pro.unlocked ? 'Save this list as a PDF' : 'Save as PDF, LandHere Pro'} style={[s.btn, { borderColor: colors.primary }]}>
            <Ionicons name="document-text-outline" size={16} color={colors.primary} />
            <Text style={{ color: colors.primary, fontWeight: '700' }}>{pro.label('PDF')}</Text>
          </Pressable>
        </View>
        {list.info ? null : (
          <>
            <View accessible accessibilityLabel={`${p.done} of ${p.total} done`} style={[s.bar, { backgroundColor: colors.surfaceAlt }]}>
              <View style={{ width: `${p.pct}%`, height: '100%', backgroundColor: colors.primary, borderRadius: 6 }} />
            </View>
            <Text style={{ color: colors.textSecondary }}>{p.done} of {p.total} done · +{XP_PER_TASK} XP per task</Text>
          </>
        )}
        {list.items.length === 0 ? <Text style={{ color: colors.textSecondary }}>Nothing here yet. Add your first task below.</Text> : null}
        {grouped(list).map((g) => (
          <View key={g.group || 'all'} style={{ gap: 8 }}>
            {g.group ? <Text style={[s.group, { color: colors.textPrimary }]}>{g.group}</Text> : null}
            {g.items.map((i) => {
              const on = done.includes(i.id);
              const meta = extra.meta[i.id] ?? {};
              const left = meta.due ? daysUntil(meta.due, today) : null;
              const isOpen = open === i.id;
              const custom = i.id.startsWith('c-');
              return (
                <Card key={i.id}>
                  <View style={s.row}>
                    {list.info ? null : (
                      <Pressable onPress={() => toggle(i.id, i.title)} hitSlop={8} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={i.title}>
                        <Ionicons name={on ? 'checkmark-circle' : 'ellipse-outline'} size={26} color={on ? colors.success : colors.textTertiary} />
                      </Pressable>
                    )}
                    <Pressable style={{ flex: 1, gap: 2 }} onPress={() => setOpen(isOpen ? null : i.id)} accessibilityRole="button" accessibilityState={{ expanded: isOpen }} accessibilityLabel={`${i.title}. ${isOpen ? 'Hide' : 'Show'} details`}>
                      <Text style={[s.item, { color: colors.textPrimary }]}>{i.title}</Text>
                      {i.detail ? <Text style={{ color: colors.textSecondary }}>{i.detail}</Text> : null}
                      {left !== null && !on ? (
                        <Text style={{ color: left < 0 ? colors.danger : left <= 3 ? colors.warning : colors.textSecondary, fontWeight: '600' }}>
                          {left < 0 ? `Overdue by ${-left} day${left === -1 ? '' : 's'}` : left === 0 ? 'Due today' : `Due in ${left} day${left === 1 ? '' : 's'}`}
                        </Text>
                      ) : null}
                      <Text style={{ color: colors.textTertiary, fontSize: 12 }}>{custom ? 'My task' : i.sourceUrl ? 'Official source inside' : 'Suggestion'} · {isOpen ? 'hide' : 'details'}</Text>
                    </Pressable>
                  </View>
                  {isOpen ? (
                    <View style={{ gap: 10, marginTop: 12 }}>
                      {i.steps ? (
                        <View style={{ gap: 4 }}>
                          <Text style={[s.sub, { color: colors.textPrimary }]}>Step by step</Text>
                          {i.steps.map((st, n) => <Text key={st} style={{ color: colors.textSecondary }}>{n + 1}. {st}</Text>)}
                        </View>
                      ) : null}
                      {i.docs ? (
                        <View style={{ gap: 4 }}>
                          <Text style={[s.sub, { color: colors.textPrimary }]}>Documents to have ready</Text>
                          {i.docs.map((d) => <Text key={d} style={{ color: colors.textSecondary }}>• {d}</Text>)}
                        </View>
                      ) : null}
                      {i.tel ? (
                        <Pressable onPress={() => Linking.openURL(`tel:${i.tel}`).catch(() => {})} accessibilityRole="button" style={[s.btn, { borderColor: colors.primary }]}>
                          <Ionicons name="call" size={16} color={colors.primary} />
                          <Text style={{ color: colors.primary, fontWeight: '700' }}>Open dialer</Text>
                        </Pressable>
                      ) : null}
                      {i.sourceUrl ? (
                        <Pressable onPress={() => openExternal(i.sourceUrl)} accessibilityRole="link" style={[s.btn, { borderColor: colors.primary }]}>
                          <Ionicons name="open-outline" size={16} color={colors.primary} />
                          <Text style={{ color: colors.primary, fontWeight: '700' }}>Official source</Text>
                        </Pressable>
                      ) : null}
                      {list.info ? null : (
                        <>
                          {FIELDS.map((f) => (
                            <In key={f.key} colors={colors} label={f.label} placeholder={f.placeholder} numeric={false}
                              value={meta[f.key] ?? ''} onChange={(v) => setMeta(i.id, i.title, f.key, v)} />
                          ))}
                          {meta.due && left === null ? <Text style={{ color: colors.danger }}>Use the format YYYY-MM-DD, for example 2027-01-15.</Text> : null}
                          <Text style={{ color: colors.textTertiary, fontSize: 12 }}>Cost and time are your own estimates. Official fees are on the official source, and they change.</Text>
                        </>
                      )}
                      {custom ? (
                        <Pressable onPress={() => removeTask(i.id)} accessibilityRole="button" style={[s.btn, { borderColor: colors.danger }]}>
                          <Ionicons name="trash-outline" size={16} color={colors.danger} />
                          <Text style={{ color: colors.danger, fontWeight: '700' }}>Delete my task</Text>
                        </Pressable>
                      ) : null}
                    </View>
                  ) : null}
                </Card>
              );
            })}
          </View>
        ))}
        <Card>
          <Text style={[s.sub, { color: colors.textPrimary }]}>{list.info ? 'Add your own contact or note' : 'Add your own task'}</Text>
          <View style={[s.row, { alignItems: 'center', marginTop: 8 }]}>
            <TextInput value={draft} onChangeText={setDraft} onSubmitEditing={addTask} returnKeyType="done" maxLength={200}
              placeholder={list.info ? 'e.g. Campus police 555-0100' : 'e.g. Buy bedding'} placeholderTextColor={colors.textTertiary} accessibilityLabel="New task"
              style={[s.input, { color: colors.textPrimary, borderColor: colors.border, backgroundColor: colors.surface }]} />
            <Pressable onPress={addTask} disabled={!draft.trim()} accessibilityRole="button" accessibilityLabel="Add task"
              style={[s.add, { backgroundColor: draft.trim() ? colors.primary : colors.surfaceAlt }]}>
              <Ionicons name="add" size={22} color={draft.trim() ? '#fff' : colors.textTertiary} />
            </Pressable>
          </View>
        </Card>
        <Text style={{ color: colors.textTertiary, fontSize: 12 }}>General information, not legal advice. Rules change; confirm with your school's international office.</Text>
        {PARTNER_PLACEMENT[String(id)] ? <PartnerLinks placement={PARTNER_PLACEMENT[String(id)]} /> : null}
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
  sub: { fontSize: 14, fontWeight: '700' },
  row: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  btn: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  input: { flex: 1, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16 },
  add: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
