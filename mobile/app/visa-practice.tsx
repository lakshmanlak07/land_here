import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { Card } from '../components/Card';
import { useSavedState } from '../lib/useSavedState';
import { JOB_QUESTIONS, practiceOrder, QUESTIONS, readiness, sanitizeRatings, VISA_SOURCE, type Rating } from '../lib/visaPractice';
import { openExternal } from '../lib/openExternal';

/**
 * Interview practice: one question at a time, answer out loud against a timer, reveal what a strong answer covers,
 * then mark it. The marks give a readiness score and a list to repeat. ?kind=jobs swaps in job-interview questions.
 */
export default function VisaPracticeScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const jobs = useLocalSearchParams<{ kind?: string }>().kind === 'jobs';
  const bank = jobs ? JOB_QUESTIONS : QUESTIONS;
  const [ratings, setRatings] = useSavedState(`practice:${jobs ? 'jobs' : 'visa'}`, {}, sanitizeRatings);
  const [seed, setSeed] = useState(() => Date.now() % 100000);
  const qs = useMemo(() => practiceOrder(seed, bank), [seed, bank]);
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(false);
  const [secs, setSecs] = useState(0);
  const q = qs[i];
  const score = readiness(bank, ratings);

  // The clock runs while you answer and stops when you reveal the tips.
  useEffect(() => {
    if (shown) return;
    setSecs(0);
    const t = setInterval(() => setSecs((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, [i, seed, shown]);

  const next = () => { setShown(false); setI((x) => (x + 1) % qs.length); };
  const mark = (r: Rating) => { setRatings({ ...ratings, [q.id]: r }); next(); };
  const restart = () => { setShown(false); setI(0); setSeed((x) => x + 1); };
  const long = secs > (jobs ? 120 : 45);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[s.header, { paddingTop: insets.top + 8, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))} hitSlop={10} accessibilityRole="button" accessibilityLabel="Go back"><Ionicons name="chevron-back" size={22} color={colors.textPrimary} /></Pressable>
        <Text style={[s.title, { color: colors.textPrimary }]}>{jobs ? 'Job interview practice' : 'Visa interview practice'}</Text>
        <View style={{ width: 22 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 32, gap: 12 }}>
        <Text style={{ color: colors.textSecondary }}>{jobs
          ? 'Answer out loud in one to two minutes, then check what a strong answer covers and mark how it went.'
          : 'Answer each question out loud in 2–3 sentences, then check what a strong answer covers and mark how it went. Be truthful: answers must match your documents.'}</Text>
        <Card>
          <Text style={[s.q, { color: colors.textPrimary, marginBottom: 2 }]}>Readiness {score.pct}%</Text>
          <Text style={{ color: colors.textSecondary }}>{score.ok} of {bank.length} marked confident{score.rated < bank.length ? ` · ${bank.length - score.rated} not practised yet` : ''}</Text>
          {score.weak.slice(0, 4).map((w) => <Text key={w.id} style={{ color: colors.warning, marginTop: 4 }}>Repeat: {w.q}</Text>)}
          {score.rated ? <Pressable onPress={() => setRatings({})} accessibilityRole="button"><Text style={{ color: colors.primary, marginTop: 8 }}>Reset my marks</Text></Pressable> : null}
        </Card>
        <Text style={{ color: colors.textTertiary }}>Question {i + 1} of {qs.length}</Text>
        <Card>
          <Text style={[s.q, { color: colors.textPrimary }]}>{q.q}</Text>
          <Text style={{ color: long ? colors.warning : colors.textTertiary }} accessibilityLabel={`Answer time ${secs} seconds`}>
            {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, '0')}{long ? ' · wrap it up' : ''}
          </Text>
          {shown ? q.tips.map((t) => (
            <View key={t} style={s.tipRow}><Ionicons name="checkmark" size={18} color={colors.success} /><Text style={{ color: colors.textSecondary, flex: 1 }}>{t}</Text></View>
          )) : null}
        </Card>
        {!shown ? (
          <Pressable onPress={() => setShown(true)} style={[s.btn, { backgroundColor: colors.primary }]} accessibilityRole="button"><Text style={s.btnText}>Show what to cover</Text></Pressable>
        ) : (
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Pressable onPress={() => mark('work')} style={[s.btn, { flex: 1, borderWidth: 1, borderColor: colors.primary }]} accessibilityRole="button"><Text style={[s.btnText, { color: colors.primary }]}>Needs work</Text></Pressable>
            <Pressable onPress={() => mark('ok')} style={[s.btn, { flex: 1, backgroundColor: colors.primary }]} accessibilityRole="button"><Text style={s.btnText}>Confident</Text></Pressable>
          </View>
        )}
        <Pressable onPress={restart} accessibilityRole="button"><Text style={{ color: colors.primary, textAlign: 'center' }}>Shuffle questions</Text></Pressable>
        {jobs ? null : (
          <Pressable onPress={() => openExternal(VISA_SOURCE)} accessibilityRole="link">
            <Text style={{ color: colors.primary }}>Official: US student visa information</Text>
          </Pressable>
        )}
        <Text style={{ color: colors.textTertiary, fontSize: 12 }}>{jobs
          ? 'Practice only. The score is your own marks, not a prediction.'
          : 'Practice only. The score is your own marks, not a prediction. Not legal advice; the decision is made by the consular officer.'}</Text>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  title: { fontSize: 18, fontWeight: '700' },
  q: { fontSize: 18, fontWeight: '700', marginBottom: 8 },
  tipRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', marginTop: 6 },
  btn: { borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '700' },
});
