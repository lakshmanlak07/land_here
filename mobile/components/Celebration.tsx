import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useGameStore } from '../lib/gameStore';
import { Confetti } from './onboarding/Confetti';
import { Mascot } from './Mascot';

/** Full-screen milestone moment (badge, level, list complete, daily goal). Tap anywhere or wait to dismiss. */
export function Celebration() {
  const message = useGameStore((s) => s.celebrate);
  const dismiss = useGameStore((s) => s.dismiss);
  useEffect(() => {
    if (!message) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    const t = setTimeout(dismiss, 3500);
    return () => clearTimeout(t);
  }, [message, dismiss]);
  if (!message) return null;
  return (
    <Pressable style={[StyleSheet.absoluteFill, s.scrim]} onPress={dismiss} accessibilityRole="button" accessibilityLabel={`${message}. Tap to close.`} accessibilityLiveRegion="polite">
      <Confetti key={message} />
      <View style={s.card}>
        <Mascot size={120} mood="cheer" />
        <Text style={s.text}>{message}</Text>
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  scrim: { backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: '#fff', borderRadius: 24, paddingVertical: 24, paddingHorizontal: 28, alignItems: 'center', gap: 12, maxWidth: 300 },
  text: { fontSize: 20, fontWeight: '800', color: '#2B2226', textAlign: 'center' },
});
