import React from 'react';
import { View, Text, Pressable, StyleSheet, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTheme } from '../context/ThemeContext';
import { PressableScale } from '../components/PressableScale';
import {
  getNecessities, NECESSITIES_BY_COUNTRY, UNVERIFIED_NECESSITIES,
  type NecessityItem, type NecessitySection,
} from '../constants/necessities';
import { openExternal } from '../lib/openExternal';

const COUNTRY_NAMES: Record<string, string> = {
  US: 'the United States',
  UK: 'the United Kingdom',
  CA: 'Canada',
  AU: 'Australia',
  DE: 'Germany',
};

const DISCLAIMER_TEXT =
  'This is general guidance compiled from public sources — not legal or ' +
  'immigration advice. Requirements vary by institution and visa type, and ' +
  'change over time. Always confirm the details with your university\'s ' +
  'international office and the official sources linked here.';

const NEC_COUNTRIES: { code: string; name: string }[] = [
  { code: 'US', name: 'United States' },
  { code: 'UK', name: 'United Kingdom' },
  { code: 'CA', name: 'Canada' },
  { code: 'AU', name: 'Australia' },
  { code: 'DE', name: 'Germany' },
  { code: 'IE', name: 'Ireland' },
];

/** Crimson gradient hero shared by both views. */
function Hero({
  title, sub, onBack, children,
}: {
  title: string; sub?: string; onBack: () => void; children?: React.ReactNode;
}) {
  const { colors, spacing, isDark, toggleTheme } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <LinearGradient
      colors={(isDark ? ['#A4133C', '#5E0C26', colors.bg] : ['#A4133C', '#981236', colors.bg]) as [string, string, string]}
      locations={[0, 0.6, 1]}
      style={{ paddingHorizontal: spacing.lg, paddingTop: insets.top + 12, paddingBottom: 26 }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Pressable onPress={onBack} hitSlop={10} style={h.glassBtn} accessibilityRole="button" accessibilityLabel="Go back">
          <Ionicons name="chevron-back" size={18} color="#fff" />
        </Pressable>
        <Pressable onPress={toggleTheme} hitSlop={10} style={h.glassBtn} accessibilityRole="button" accessibilityLabel={isDark ? 'Switch to light theme' : 'Switch to dark theme'}>
          <Ionicons name={isDark ? 'sunny' : 'moon'} size={18} color="#fff" />
        </Pressable>
      </View>
      <Text style={h.title}>{title}</Text>
      {sub && <Text style={h.sub}>{sub}</Text>}
      {children}
    </LinearGradient>
  );
}

const h = StyleSheet.create({
  glassBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.2)' },
  title: { fontSize: 28, fontWeight: '800', color: '#fff', letterSpacing: -0.5, marginTop: 14 },
  sub: { fontSize: 13, color: 'rgba(255,255,255,0.92)', marginTop: 3 },
});

export default function NecessitiesScreen() {
  const { code } = useLocalSearchParams<{ code?: string }>();
  return code ? <NecessitiesDetail code={code} /> : <NecessitiesList />;
}

function NecessitiesList() {
  const { colors, spacing } = useTheme();
  const router = useRouter();

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Hero title="Necessities" sub="Choose your destination" onBack={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))} />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl }} showsVerticalScrollIndicator={false}>
        {NEC_COUNTRIES.map((country) => {
          const ready = !!NECESSITIES_BY_COUNTRY[country.code];
          return (
            <PressableScale
              key={country.code}
              onPress={ready
                ? () => router.push({ pathname: '/necessities', params: { code: country.code } })
                : undefined}
              style={[s.pickRow, { backgroundColor: colors.surface, borderColor: colors.border }, !ready && { opacity: 0.75 }]}
              accessibilityRole="button"
              accessibilityLabel={ready ? `${country.name} necessities` : `${country.name}, coming soon`}
            >
              <View style={[s.codeTile, { backgroundColor: ready ? colors.primary : colors.surfaceAlt }]}>
                <Text style={[s.codeText, { color: ready ? '#fff' : colors.textTertiary }]}>{country.code}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[s.rowName, { color: colors.textPrimary }]}>{country.name}</Text>
                <Text style={[s.rowSub, { color: colors.textSecondary }]}>{ready ? 'Mandatories & necessities' : 'Guide in progress'}</Text>
              </View>
              {ready
                ? <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
                : <View style={[s.soonBadge, { backgroundColor: colors.primarySubtle ?? colors.surfaceAlt }]}><Text style={[s.soonText, { color: colors.primary }]}>Soon</Text></View>}
            </PressableScale>
          );
        })}
      </ScrollView>
    </View>
  );
}

function NecessitiesDetail({ code }: { code: string }) {
  const { colors, spacing } = useTheme();
  const router = useRouter();

  const { countryCode, sections } = getNecessities(code);
  const country = NEC_COUNTRIES.find((c) => c.code === countryCode);
  const countryName = country?.name ?? COUNTRY_NAMES[countryCode] ?? countryCode;
  const where = COUNTRY_NAMES[countryCode] ?? countryName;
  const hasContent = sections.length > 0;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Hero
        title="Necessities"
        sub={hasContent ? `After you arrive in ${where}` : countryName}
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}
      />
      {hasContent ? (
        <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl }} showsVerticalScrollIndicator={false}>
          {UNVERIFIED_NECESSITIES.has(countryCode) ? (
            <View style={[s.disclaimer, { backgroundColor: colors.surfaceAlt, flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginBottom: spacing.md }]} accessibilityRole="alert">
              <Ionicons name="alert-circle-outline" size={16} color={colors.warning} style={{ marginTop: 1 }} />
              <Text style={[s.disclaimerText, { color: colors.textPrimary, flex: 1 }]}>Not yet checked against official sources. Use this {countryName} guide as a starting point and confirm each step on the linked official site or with your university.</Text>
            </View>
          ) : null}
          {sections.map((section) => <Section key={section.key} section={section} />)}
          <View style={[s.disclaimer, { backgroundColor: colors.surfaceAlt, flexDirection: 'row', alignItems: 'flex-start', gap: 8 }]}>
            <Ionicons name="information-circle-outline" size={14} color={colors.textSecondary} style={{ marginTop: 2 }} />
            <Text style={[s.disclaimerText, { color: colors.textSecondary, flex: 1 }]}>{DISCLAIMER_TEXT}</Text>
          </View>
        </ScrollView>
      ) : (
        <View style={s.centered}>
          <Ionicons name="time-outline" size={44} color={colors.primary} style={{ marginBottom: 12 }} />
          <Text style={[s.emptyTitle, { color: colors.textPrimary }]}>Coming soon</Text>
          <Text style={[s.emptyBody, { color: colors.textSecondary }]}>
            We're working on the {countryName} guide now. Check back in the next update — it'll cover SIM cards, banking, transport, and registration.
          </Text>
        </View>
      )}
    </View>
  );
}

function Section({ section }: { section: NecessitySection }) {
  const { colors, spacing } = useTheme();
  const accent = section.ordered ? colors.primary : colors.primarySoft;
  return (
    <View style={{ marginBottom: spacing.xl }}>
      <View style={[s.sectionHead, { borderLeftColor: accent }]}>
        <Text style={[s.sectionTitle, { color: colors.textPrimary }]}>{section.title}</Text>
        <Text style={[s.sectionTagline, { color: colors.textSecondary }]}>{section.tagline}</Text>
      </View>
      {section.items.map((item, idx) => (
        <ItemCard key={item.id} item={item} accent={accent} order={section.ordered ? idx + 1 : null} />
      ))}
    </View>
  );
}

function ItemCard({ item, accent, order }: { item: NecessityItem; accent: string; order: number | null }) {
  const { colors } = useTheme();
  return (
    <View style={[s.card, { backgroundColor: colors.surface, borderColor: colors.border, borderLeftColor: accent, borderLeftWidth: 4 }]}>
      <View style={[s.badge, { backgroundColor: accent }]}>
        <Text style={s.badgeText}>{order ?? '•'}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[s.itemTitle, { color: colors.textPrimary }]}>{item.title}</Text>
        {item.note && (
          <View style={[s.note, { backgroundColor: colors.surfaceAlt }]}>
            <Text style={[s.noteText, { color: colors.textSecondary }]}>{item.note}</Text>
          </View>
        )}
        <Text style={[s.explanation, { color: colors.textSecondary }]}>{item.explanation}</Text>
        {item.source && (
          <Pressable style={[s.sourceBtn, { borderColor: colors.border }]} onPress={() => openExternal(item.source!.url)} accessibilityRole="link" accessibilityLabel={`Open ${item.source!.name}`}>
            <Ionicons name="open-outline" size={13} color={accent} />
            <Text style={[s.sourceBtnText, { color: accent }]}>{item.source.name}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  emptyTitle: { fontSize: 17, fontWeight: '700', marginBottom: 8 },
  emptyBody: { fontSize: 14, textAlign: 'center', lineHeight: 20 },

  pickRow: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 12, padding: 15, borderRadius: 16, borderWidth: 1 },
  codeTile: { width: 46, height: 46, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  codeText: { fontSize: 15, fontWeight: '800', letterSpacing: 0.5 },
  rowName: { fontSize: 16, fontWeight: '700', marginBottom: 2 },
  rowSub: { fontSize: 13 },
  soonBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  soonText: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },

  sectionHead: { borderLeftWidth: 4, paddingLeft: 12, marginBottom: 14 },
  sectionTitle: { fontSize: 18, fontWeight: '800', letterSpacing: -0.3 },
  sectionTagline: { fontSize: 13, lineHeight: 19, marginTop: 4 },

  card: { flexDirection: 'row', gap: 14, marginBottom: 12, padding: 16, borderRadius: 18, borderWidth: 1 },
  badge: { width: 28, height: 28, borderRadius: 14, justifyContent: 'center', alignItems: 'center', flexShrink: 0, marginTop: 2 },
  badgeText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  itemTitle: { fontSize: 15, fontWeight: '800', marginBottom: 8, lineHeight: 20, letterSpacing: -0.2 },
  note: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 8, marginBottom: 10 },
  noteText: { fontSize: 12, lineHeight: 17, fontStyle: 'italic' },
  explanation: { fontSize: 14, lineHeight: 22, marginBottom: 12 },
  sourceBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1 },
  sourceBtnText: { fontSize: 13, fontWeight: '700' },

  disclaimer: { padding: 14, borderRadius: 16, marginTop: 4 },
  disclaimerText: { fontSize: 12, lineHeight: 18 },
});
