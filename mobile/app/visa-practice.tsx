import React, { useMemo, useState } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet, Linking } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { Card } from '../components/Card';
import { practiceOrder, VISA_SOURCE } from '../lib/visaPractice';

/** F-1 interview practice: one question at a time, answer out loud, then reveal what a strong answer covers. */
export default function VisaPracticeScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [seed, setSeed] = useState(() => Date.now() % 100000);
  const qs = useMemo(() => practiceOrder(seed), [seed]);
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(false);
  const q = qs[i];
  const next = () => { setShown(false); setI((x) => (x + 1) % qs.length); };
  const restart = () => { setShown(false); setI(0); setSeed((x) => x + 1); };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[s.header, { paddingTop: insets.top + 8, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))} hitSlop={10} accessibilityRole="button" accessibilityLabel="Go back"><Ionicons name="chevron-back" size={22} color={colors.textPrimary} /></Pressable>
        <Text style={[s.title, { color: colors.textPrimary }]}>Visa interview practice</Text>
        <View style={{ width: 22 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 32, gap: 12 }}>
        <Text style={{ color: colors.textSecondary }}>Answer each question out loud in 2–3 sentences, then check what a strong answer covers. Be truthful: answers must match your documents.</Text>
        <Text style={{ color: colors.textTertiary }}>Question {i + 1} of {qs.length}</Text>
        <Card>
          <Text style={[s.q, { color: colors.textPrimary }]}>{q.q}</Text>
          {shown ? q.tips.map((t) => (
            <View key={t} style={s.tipRow}><Ionicons name="checkmark" size={18} color={colors.success} /><Text style={{ color: colors.textSecondary, flex: 1 }}>{t}</Text></View>
          )) : null}
        </Card>
        {!shown ? (
          <Pressable onPress={() => setShown(true)} style={[s.btn, { backgroundColor: colors.primary }]} accessibilityRole="button"><Text style={s.btnText}>Show what to cover</Text></Pressable>
        ) : (
          <Pressable onPress={next} style={[s.btn, { backgroundColor: colors.primary }]} accessibilityRole="button"><Text style={s.btnText}>{i + 1 < qs.length ? 'Next question' : 'Start over'}</Text></Pressable>
        )}
        <Pressable onPress={restart} accessibilityRole="button"><Text style={{ color: colors.primary, textAlign: 'center' }}>Shuffle questions</Text></Pressable>
        <Pressable onPress={() => Linking.openURL(VISA_SOURCE).catch(() => {})} accessibilityRole="link">
          <Text style={{ color: colors.primary }}>Official: US student visa information</Text>
        </Pressable>
        <Text style={{ color: colors.textTertiary, fontSize: 12 }}>Practice only. Not legal advice; the decision is made by the consular officer.</Text>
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
