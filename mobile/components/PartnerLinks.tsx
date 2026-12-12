import React from 'react';
import { View, Text, Pressable, StyleSheet, Linking } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import api, { API_URL } from '../lib/api';
import { useTheme } from '../context/ThemeContext';

type Partner = { id: string; name: string; blurb: string };

/**
 * Partner (affiliate) cards for one place in the app, from GET /partners (app/core/partners.py).
 * Shows nothing until a partner link is configured on the server, and nothing when offline.
 * Taps go through /partners/{id}/go, which counts the tap (no user data) and redirects.
 */
export function PartnerLinks({ placement }: { placement: string }) {
  const { colors } = useTheme();
  const { data } = useQuery({
    queryKey: ['partners', placement],
    queryFn: async () => (await api.get<Partner[]>('/partners', { params: { placement } })).data,
    staleTime: 60 * 60 * 1000,
    retry: false,
  });
  if (!data?.length || !API_URL) return null;
  return (
    <View style={{ gap: 8 }}>
      <Text style={[s.kicker, { color: colors.textTertiary }]}>PARTNERS · LANDHERE MAY EARN A FEE</Text>
      {data.map((p) => (
        <Pressable key={p.id} accessibilityRole="link" accessibilityLabel={`${p.name}, partner link. LandHere may earn a fee.`}
          onPress={() => Linking.openURL(`${API_URL}/partners/${encodeURIComponent(p.id)}/go?placement=${encodeURIComponent(placement)}`).catch(() => {})}
          style={[s.card, { borderColor: colors.border, backgroundColor: colors.surface }]}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.textPrimary, fontWeight: '700', fontSize: 15 }}>{p.name}</Text>
            <Text style={{ color: colors.textSecondary, marginTop: 2 }}>{p.blurb}</Text>
          </View>
          <Ionicons name="open-outline" size={18} color={colors.textTertiary} />
        </Pressable>
      ))}
      <Text style={{ color: colors.textTertiary, fontSize: 12 }}>Partners do not pay to appear in official steps. Compare options before you choose.</Text>
    </View>
  );
}

const s = StyleSheet.create({
  kicker: { fontSize: 11, fontWeight: '700', letterSpacing: 1 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 12, padding: 12 },
});
