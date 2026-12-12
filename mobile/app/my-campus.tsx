import React from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { Card } from '../components/Card';
import { In, useSaved } from '../components/ToolUI';
import { localLinks, NATIONAL, siteHost, universityLinks, type ResLink } from '../lib/resources';
import { openExternal } from '../lib/openExternal';

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

/**
 * My university and city: resource links built from what the student types (lib/resources.ts).
 * LandHere has no per-university data, so each row opens a search limited to the student's own
 * university website or city, or a national official finder.
 */
export default function MyCampusScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [name, setName] = useSaved<string>('campus:name', '');
  const [site, setSite] = useSaved<string>('campus:site', '');
  const [city, setCity] = useSaved<string>('campus:city', '');
  const uni = universityLinks(name, site);
  const local = localLinks(city);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)'));

  const rows = (links: ResLink[]) => links.map((l) => (
    <Card key={l.id} onPress={() => { openExternal(l.url); }}>
      <View style={s.row} accessible accessibilityRole="link" accessibilityLabel={`${l.title}. ${l.sub}. Opens in your browser.`}>
        <Ionicons name={l.icon as IoniconName} size={22} color={colors.primary} />
        <View style={{ flex: 1 }}>
          <Text style={[s.item, { color: colors.textPrimary }]}>{l.title}</Text>
          <Text style={{ color: colors.textSecondary }}>{l.sub}</Text>
        </View>
        <Ionicons name="open-outline" size={18} color={colors.textTertiary} />
      </View>
    </Card>
  ));

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[s.header, { paddingTop: insets.top + 8, borderBottomColor: colors.border }]}>
        <Pressable onPress={back} hitSlop={10} accessibilityRole="button" accessibilityLabel="Go back"><Ionicons name="chevron-back" size={22} color={colors.textPrimary} /></Pressable>
        <Text style={[s.title, { color: colors.textPrimary }]}>My university and city</Text>
        <View style={{ width: 22 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 32, gap: 12 }} keyboardShouldPersistTaps="handled">
        <Card>
          <View style={{ gap: 10 }}>
            <In colors={colors} label="University" placeholder="e.g. UMass Amherst" numeric={false} value={name} onChange={setName} />
            <In colors={colors} label="University website (best results)" placeholder="e.g. umass.edu" numeric={false} value={site} onChange={setSite} />
            {site.trim() && !siteHost(site) ? <Text style={{ color: colors.danger }}>Enter just the website, for example umass.edu.</Text> : null}
            <In colors={colors} label="City" placeholder="e.g. Amherst MA" numeric={false} value={city} onChange={setCity} />
            <Text style={{ color: colors.textTertiary, fontSize: 12 }}>Saved only on this phone. Each link opens a search in your browser; with the website filled in, results come only from your university's own site.</Text>
          </View>
        </Card>

        <Text style={[s.section, { color: colors.textPrimary }]}>University resources</Text>
        {uni.length ? rows(uni) : <Text style={{ color: colors.textSecondary }}>Add your university above to see its international office, housing, health, billing and more.</Text>}

        <Text style={[s.section, { color: colors.textPrimary }]}>Around {city.trim() || 'your city'}</Text>
        {local.length ? rows(local) : <Text style={{ color: colors.textSecondary }}>Add your city above to find groceries, pharmacies, banks and more on the map.</Text>}

        <Text style={[s.section, { color: colors.textPrimary }]}>Official finders (US)</Text>
        {rows(NATIONAL)}
        <Text style={{ color: colors.textTertiary, fontSize: 12 }}>LandHere does not run these sites. Check that a page belongs to your university or a government agency before you trust it.</Text>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth, gap: 12 },
  title: { fontSize: 18, fontWeight: '700', flex: 1, textAlign: 'center' },
  section: { fontSize: 17, fontWeight: '800', marginTop: 6 },
  row: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  item: { fontSize: 16, fontWeight: '600' },
});
