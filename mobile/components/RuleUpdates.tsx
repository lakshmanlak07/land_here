import React from 'react';
import { View, Text, Pressable, Linking } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import api from '../lib/api';
import { useTheme } from '../context/ThemeContext';

type Update = { id: string; date: string; title: string; body: string; source: string };

/** Official rule changes from GET /updates (app/data/rule_updates.json). Renders nothing when there are none or offline. */
export function RuleUpdates({ corridor }: { corridor?: string }) {
  const { colors } = useTheme();
  const { data } = useQuery({
    queryKey: ['updates', corridor ?? ''],
    queryFn: async () => (await api.get<Update[]>('/updates', { params: corridor ? { corridor } : {} })).data,
    staleTime: 15 * 60 * 1000,
    retry: false,
  });
  if (!data?.length) return null;
  return (
    <View style={{ gap: 8, marginBottom: 16 }}>
      <Text style={{ color: colors.textTertiary, fontSize: 11, fontWeight: '700', letterSpacing: 1 }}>RULE UPDATES</Text>
      {data.slice(0, 3).map((u) => (
        <Pressable key={u.id} accessibilityRole="link" accessibilityLabel={`${u.title}. Opens the official source.`}
          onPress={() => { if (/^https:\/\//.test(u.source)) Linking.openURL(u.source).catch(() => {}); }}
          style={{ borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, borderRadius: 12, padding: 12 }}>
          <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>{u.title}</Text>
          <Text style={{ color: colors.textSecondary, marginTop: 2 }}>{u.body}</Text>
          <Text style={{ color: colors.primary, marginTop: 6, fontSize: 12 }}>{u.date} · Official source</Text>
        </Pressable>
      ))}
    </View>
  );
}
