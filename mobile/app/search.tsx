import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, type Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { search } from '../lib/search';

/** Search every checklist, guide, tool and screen (lib/search.ts). Runs on the device; nothing is sent anywhere. */
export default function SearchScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [q, setQ] = useState('');
  const hits = search(q);
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[s.header, { paddingTop: insets.top + 8, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))} hitSlop={10} accessibilityRole="button" accessibilityLabel="Go back"><Ionicons name="chevron-back" size={22} color={colors.textPrimary} /></Pressable>
        <TextInput value={q} onChangeText={setQ} autoFocus placeholder="Search: OPT, bank, roommate, tax…" placeholderTextColor={colors.textTertiary} accessibilityLabel="Search" autoCapitalize="none" autoCorrect={false} returnKeyType="search" maxLength={60}
          style={[s.input, { color: colors.textPrimary, borderColor: colors.border, backgroundColor: colors.surface }]} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 32 }} keyboardShouldPersistTaps="handled">
        {q.trim().length > 1 && !hits.length ? <Text style={{ color: colors.textSecondary }}>Nothing matches "{q.trim()}". Try one shorter word.</Text> : null}
        {!q.trim() ? <Text style={{ color: colors.textSecondary }}>Searches every checklist, task, guide and tool in the app. Works offline.</Text> : null}
        {hits.map((h, n) => (
          <Pressable key={`${h.route}-${n}`} onPress={() => router.push(h.route as Href)} accessibilityRole="button" style={[s.hit, { borderBottomColor: colors.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.textPrimary, fontSize: 16, fontWeight: '600' }} numberOfLines={2}>{h.title}</Text>
              <Text style={{ color: colors.textSecondary }} numberOfLines={1}>{h.where}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  input: { flex: 1, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, fontSize: 16 },
  hit: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
});
