import React from 'react';
import { View, Text, TextInput, Pressable, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { Card } from './Card';
import { useSavedState } from '../lib/useSavedState';
import { openExternal } from '../lib/openExternal';

/** Shared building blocks for the calculator screens (Student toolkit, Campus toolkit). */
export type Colors = ReturnType<typeof useTheme>['colors'];
/** Saved per account; anything stored with the wrong shape (or not in `allowed`) falls back to `initial`. */
export function useSaved<T>(name: string, initial: T, allowed?: readonly T[]): [T, (v: T) => void] {
  const [v, set] = useSavedState<T>(name, initial, (raw) =>
    allowed ? (allowed.includes(raw as T) ? (raw as T) : initial)
      : raw !== null && typeof raw === typeof initial && Array.isArray(raw) === Array.isArray(initial) ? (raw as T) : initial);
  return [v, set];
}
export const num = (v: string) => { const n = Number(v.replace(/[,\s]/g, '')); return v.trim() === '' || !Number.isFinite(n) ? NaN : n; };
export const money = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const hour = (h: number) => `${h % 12 === 0 ? 12 : h % 12}${h < 12 ? 'am' : 'pm'}`;
export function Chips<V extends string>({ colors, opts, value, onChange }: { colors: Colors; opts: readonly (readonly [V, string])[]; value: V; onChange: (v: V) => void }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {opts.map(([k, l]) => {
        const on = k === value;
        return (
          <Pressable key={k} onPress={() => onChange(k)} accessibilityRole="button" accessibilityState={{ selected: on }}
            style={[s.chip, { borderColor: on ? colors.primary : colors.border, backgroundColor: on ? colors.primary : colors.surface }]}>
            <Text style={{ color: on ? '#fff' : colors.textPrimary, fontWeight: '600', fontSize: 13 }}>{l}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
export function In({ colors, label, value, onChange, placeholder, numeric = true }: { colors: Colors; label: string; value: string; onChange: (v: string) => void; placeholder?: string; numeric?: boolean }) {
  return (
    <View style={{ gap: 4 }}>
      <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>{label}</Text>
      <TextInput value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={colors.textTertiary} keyboardType={numeric ? 'decimal-pad' : 'default'}
        multiline={!numeric && !!placeholder?.includes('\n')} autoCapitalize="none" autoCorrect={false} accessibilityLabel={label}
        style={[s.input, { color: colors.textPrimary, borderColor: colors.border, backgroundColor: colors.surface }]} />
    </View>
  );
}
export function Out({ colors, title, big, lines = [], tone, source }: { colors: Colors; title: string; big: string; lines?: string[]; tone?: 'good' | 'warn' | 'bad'; source?: string }) {
  const c = tone === 'good' ? colors.success : tone === 'warn' ? colors.warning : tone === 'bad' ? colors.danger : colors.textPrimary;
  return (
    <Card>
      <Text style={[s.kicker, { color: colors.textTertiary }]}>{title.toUpperCase()}</Text>
      <Text style={{ color: c, fontSize: 22, fontWeight: '800', marginTop: 4 }}>{big}</Text>
      {lines.map((l) => <Text key={l} style={{ color: colors.textSecondary, marginTop: 4 }}>{l}</Text>)}
      {source ? <Text onPress={() => openExternal(source)} style={{ color: colors.primary, marginTop: 8 }} accessibilityRole="link">Official source</Text> : null}
    </Card>
  );
}
export const Hint = ({ colors, text }: { colors: Colors; text: string }) => <Text style={{ color: colors.textTertiary }}>{text}</Text>;

const s = StyleSheet.create({
  kicker: { fontSize: 12, fontWeight: '700', letterSpacing: 1 },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 },
});
