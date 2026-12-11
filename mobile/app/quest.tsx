import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet, Share, Switch } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { useTheme } from '../context/ThemeContext';
import { Card } from '../components/Card';
import { Mascot, type Mood } from '../components/Mascot';
import { Chips, In, useSaved } from '../components/ToolUI';
import { useAuthStore } from '../lib/store';
import { loadSaved, useGameStore } from '../lib/gameStore';
import { BADGES, dayOf, daysUntil, earned, GOALS, level, streak } from '../lib/gamify';
import { checklistHtml, costLeft, CHECKLISTS, CHECKLIST_BY_ID, nextTask, overall, PATH, progress, shareText, withCustom, NO_EXTRA, type Saved } from '../lib/checklists';
import { disableReminders, enableReminders, remindersOn } from '../lib/reminders';
import { getCountryName } from '../constants/countries';
import { useProGate } from '../lib/pro';

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];
/** Destinations with their own verified step list (lib/checklistsCorridors.ts); everyone else gets the US path. */
const CORRIDOR: Record<string, { label: string; id: string }> = { UK: { label: 'Your UK Student visa steps', id: 'uk-student' }, GB: { label: 'Your UK Student visa steps', id: 'uk-student' }, CA: { label: 'Your Canada study permit steps', id: 'ca-student' } };
const GOAL_OPTS = GOALS.map((g) => [String(g), `${g} a day`] as const);
const ZIGZAG = [0, 44, 88, 44];

/**
 * My path: the game layer over the checklists. Streak, XP, level, daily goal, arrival countdown,
 * the one recommended next task, the path of lists, badges, sharing and reminders.
 */
export default function QuestScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const userId = user?.id ?? 'guest';
  const game = useGameStore((s) => s.game);
  const setGoal = useGameStore((s) => s.setGoal);
  const [saved, setSaved] = useState<Saved>({});
  const [arrival, setArrival] = useSaved<string>('arrival-date', '');
  const [campus, setCampus] = useState('');
  const [reminders, setReminders] = useState(false);
  const [note, setNote] = useState('');

  // Ticks live in each checklist screen's storage: re-read whenever this screen comes back into focus.
  useFocusEffect(useCallback(() => {
    let alive = true;
    loadSaved(userId).then((sv) => { if (alive) setSaved(sv); });
    // Typed on the My university screen; re-read on focus so the heading is current after coming back.
    AsyncStorage.getItem(`campus:name:${userId}`).then((raw) => { if (!alive) return; try { const v = raw ? JSON.parse(raw) : ''; setCampus(typeof v === 'string' ? v : ''); } catch { setCampus(''); } }).catch(() => {});
    return () => { alive = false; };
  }, [userId]));
  useEffect(() => { remindersOn().then(setReminders); }, []);

  const today = dayOf(new Date());
  const todayCount = game.log[today] ?? 0;
  const run = streak(game.log, today);
  const lvl = level(game.xp);
  const have = earned(game, today);
  const landIn = arrival ? daysUntil(arrival, today) : null;
  const landed = landIn !== null && landIn <= 0;
  const corridor = Object.hasOwn(CORRIDOR, user?.destination_country_code ?? '') ? CORRIDOR[user!.destination_country_code!] : null;
  const stages: { stage: string; label: string; ids: string[] }[] = corridor ? [{ stage: 'corridor', label: corridor.label, ids: [corridor.id] }] : landed ? [PATH[1], PATH[0]] : PATH;
  const order = [...stages.flatMap((p) => p.ids), 'my-tasks'];
  const side = CHECKLISTS.filter((c) => !order.includes(c.id));
  const next = nextTask(order, saved);
  const all = overall(order, saved);

  const mood: Mood = todayCount >= game.goal ? 'cheer' : run === 0 && todayCount === 0 ? 'sleepy' : 'happy';
  const firstName = user?.full_name?.trim().split(' ')[0] ?? '';
  const speech = todayCount >= game.goal ? `Daily goal done${firstName ? `, ${firstName}` : ''}! See you tomorrow.`
    : run > 0 && todayCount === 0 ? `${run}-day streak. One task today keeps it alive.`
    : todayCount > 0 ? `${game.goal - todayCount} more to hit today's goal.`
    : `Hi${firstName ? ` ${firstName}` : ''}, I'm Lando. Tick one task to start your streak.`;

  const open = (id: string) => router.push(`/checklist/${id}` as Href);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)'));
  const share = () => { Share.share({ message: shareText(firstName, saved, corridor ? stages : PATH) }).catch(() => {}); };
  const cost = costLeft(order, saved);
  const destName = user?.destination_country_code ? getCountryName(user.destination_country_code) : '';
  const heading = [destName && `To ${destName}`, campus.trim()].filter(Boolean).join(' · ');
  const pro = useProGate('path-pdf');
  const download = async () => {
    setNote('');
    try {
      const { uri } = await Print.printToFileAsync({ html: checklistHtml(firstName, saved, corridor ? stages : PATH) });
      if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: 'Save your checklist' });
      else setNote('Saving files is not available on this device. Use Share with family instead.');
    } catch { setNote('Could not create the PDF. Use Share with family instead.'); }
  };
  const toggleReminders = async (on: boolean) => {
    setNote('');
    try {
      if (on) { const ok = await enableReminders(); setReminders(ok); if (!ok) setNote('Notifications are blocked. Allow them for LandHere in your phone settings.'); }
      else { await disableReminders(); setReminders(false); }
    } catch { setReminders(false); setNote('Reminders are not available on this device.'); }
  };

  const stat = (icon: IoniconName, tint: string, big: string, label: string) => (
    <View style={[s.stat, { backgroundColor: colors.surface, borderColor: colors.border }]} accessible accessibilityLabel={`${label}: ${big}`}>
      <Ionicons name={icon} size={20} color={tint} />
      <Text style={[s.statBig, { color: colors.textPrimary }]}>{big}</Text>
      <Text style={{ color: colors.textSecondary, fontSize: 12 }}>{label}</Text>
    </View>
  );
  const row = (icon: IoniconName, title: string, sub: string, onPress: () => void) => (
    <Card key={title} onPress={onPress}>
      <View style={s.row}>
        <Ionicons name={icon} size={22} color={colors.primary} />
        <View style={{ flex: 1 }}>
          <Text style={[s.item, { color: colors.textPrimary }]}>{title}</Text>
          <Text style={{ color: colors.textSecondary }}>{sub}</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
      </View>
    </Card>
  );
  const node = (id: string, n: number) => {
    const base = CHECKLIST_BY_ID[id];
    if (!base) return null;
    const p = progress(withCustom(base, saved[id]?.extra ?? NO_EXTRA), saved[id]?.done ?? []);
    const complete = p.total > 0 && p.pct === 100;
    const current = next?.listId === id;
    return (
      <Pressable key={id} onPress={() => open(id)} style={[s.node, { marginLeft: ZIGZAG[n % ZIGZAG.length] }]} accessibilityRole="button"
        accessibilityLabel={`${base.title}. ${p.done} of ${p.total} done${current ? '. Up next' : ''}`}>
        <View style={[s.bubble, { backgroundColor: complete ? colors.success : current ? colors.primary : colors.surfaceAlt, borderColor: complete ? colors.success : current ? colors.primary : colors.border }]}>
          {complete ? <Ionicons name="checkmark" size={30} color="#fff" />
            : <Text style={{ fontWeight: '800', fontSize: 15, color: current ? '#fff' : colors.textSecondary }}>{p.pct}%</Text>}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[s.item, { color: colors.textPrimary }]} numberOfLines={2}>{base.title}</Text>
          <Text style={{ color: current ? colors.primary : colors.textSecondary, fontWeight: current ? '700' : '400' }}>{current ? 'Up next · ' : ''}{p.done}/{p.total}</Text>
        </View>
      </Pressable>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[s.header, { paddingTop: insets.top + 8, borderBottomColor: colors.border }]}>
        <Pressable onPress={back} hitSlop={10} accessibilityRole="button" accessibilityLabel="Go back"><Ionicons name="chevron-back" size={22} color={colors.textPrimary} /></Pressable>
        <Text style={[s.title, { color: colors.textPrimary }]}>My path</Text>
        <Pressable onPress={share} hitSlop={10} accessibilityRole="button" accessibilityLabel="Share my checklist"><Ionicons name="share-outline" size={22} color={colors.textPrimary} /></Pressable>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 32, gap: 14 }} keyboardShouldPersistTaps="handled">
        {heading ? <Text style={[s.section, { color: colors.textPrimary, marginTop: 0 }]}>{heading}</Text> : null}
        <View style={s.row}>
          <Mascot size={92} mood={mood} />
          <View style={[s.speech, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={{ color: colors.textPrimary, fontSize: 15, fontWeight: '600' }}>{speech}</Text>
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          {stat('flame', colors.warning, String(run), run === 1 ? 'day streak' : 'days streak')}
          {stat('flash', colors.primary, String(game.xp), 'XP')}
          {stat('school', colors.success, String(lvl.level), 'level')}
        </View>
        <View accessible accessibilityLabel={`${lvl.into} of ${lvl.span} XP to level ${lvl.level + 1}`}>
          <View style={[s.bar, { backgroundColor: colors.surfaceAlt }]}><View style={{ width: `${lvl.pct}%`, height: '100%', backgroundColor: colors.primary, borderRadius: 6 }} /></View>
          <Text style={{ color: colors.textSecondary, marginTop: 4, fontSize: 12 }}>{lvl.span - lvl.into} XP to level {lvl.level + 1} · best streak {Math.max(game.best, run)} days</Text>
        </View>

        <Card>
          <Text style={[s.kicker, { color: colors.textTertiary }]}>DAILY GOAL</Text>
          <Text style={[s.big, { color: todayCount >= game.goal ? colors.success : colors.textPrimary }]}>{Math.min(todayCount, game.goal)} / {game.goal} tasks today</Text>
          <View style={[s.bar, { backgroundColor: colors.surfaceAlt, marginVertical: 10 }]}><View style={{ width: `${Math.min(100, (todayCount / game.goal) * 100)}%`, height: '100%', backgroundColor: colors.success, borderRadius: 6 }} /></View>
          <Chips colors={colors} opts={GOAL_OPTS} value={String(game.goal)} onChange={(v) => setGoal(Number(v))} />
        </Card>

        <Card>
          <Text style={[s.kicker, { color: colors.textTertiary }]}>ARRIVAL COUNTDOWN</Text>
          {landIn === null ? <Text style={{ color: colors.textSecondary, marginVertical: 6 }}>{arrival ? 'Use the format YYYY-MM-DD, for example 2027-01-15.' : 'Add the day you land to start the countdown.'}</Text>
            : <Text style={[s.big, { color: colors.textPrimary, marginBottom: 6 }]}>{landIn > 0 ? `${landIn} day${landIn === 1 ? '' : 's'} until you land` : landIn === 0 ? 'You land today!' : `Day ${-landIn + 1} in ${getCountryName(user?.destination_country_code ?? 'US')}`}</Text>}
          <In colors={colors} label="Arrival date" placeholder="YYYY-MM-DD" numeric={false} value={arrival} onChange={setArrival} />
        </Card>

        <Card accent={colors.primary} onPress={next ? () => open(next.listId) : undefined}>
          <Text style={[s.kicker, { color: colors.textTertiary }]}>RECOMMENDED NEXT</Text>
          {next ? (
            <>
              <Text style={[s.big, { color: colors.textPrimary }]}>{next.item.title}</Text>
              <Text style={{ color: colors.textSecondary, marginTop: 2 }}>{next.listTitle}{next.due ? ` · due ${next.due}` : ''}</Text>
            </>
          ) : <Text style={[s.big, { color: colors.success }]}>Everything on your path is done.</Text>}
        </Card>

        <Text style={{ color: colors.textSecondary }}>Overall: {all.done} of {all.total} tasks ({all.pct}%)</Text>
        {cost.tasks ? <Text style={{ color: colors.textSecondary }}>Your cost estimates still to pay: {cost.total.toLocaleString('en-US')} across {cost.tasks} task{cost.tasks === 1 ? '' : 's'} (your own numbers, in the currency you typed).</Text> : null}
        {row('business-outline', campus.trim() || 'My university and city', campus.trim() ? 'International office, housing, health, local places' : 'Add your university for its resources and local places', () => router.push('/my-campus' as Href))}
        {stages.map((stage) => {
          const o = overall(stage.ids, saved);
          return (
            <View key={stage.stage} style={{ gap: 12 }}>
              <Text style={[s.section, { color: colors.textPrimary }]}>{stage.label} · {o.done}/{o.total}</Text>
              {stage.ids.map(node)}
            </View>
          );
        })}
        {row('create-outline', 'My tasks', 'Your own to-dos, with deadlines', () => open('my-tasks'))}
        {corridor ? <Text style={{ color: colors.textSecondary }}>Your path follows the official steps for {destName}. The US (F-1) lists are still under the guides below; skip the ones that do not apply.</Text> : null}
        {user?.destination_country_code && user.destination_country_code !== 'US' && !corridor
          ? <Text style={{ color: colors.textSecondary }}>These lists are written for the US (F-1). Your steps for {getCountryName(user.destination_country_code)} are under Visa steps below.</Text> : null}
        {row('compass-outline', 'Visa steps for your country', 'Official steps for your route; ticks earn XP too', () => router.push('/(tabs)/journey'))}

        <Text style={[s.section, { color: colors.textPrimary }]}>Badges · {have.length}/{BADGES.length}</Text>
        <View style={s.badges}>
          {BADGES.map((b) => {
            const got = have.includes(b.id);
            return (
              <View key={b.id} style={s.badge} accessible accessibilityLabel={`${b.title}. ${got ? 'Earned' : `Locked: ${b.hint}`}`}>
                <View style={[s.badgeIcon, { backgroundColor: got ? colors.warning : colors.surfaceAlt }]}>
                  <Ionicons name={(got ? b.icon : 'lock-closed') as IoniconName} size={24} color={got ? '#fff' : colors.textTertiary} />
                </View>
                <Text style={{ color: got ? colors.textPrimary : colors.textTertiary, fontSize: 12, fontWeight: '700', textAlign: 'center' }} numberOfLines={1}>{b.title}</Text>
                <Text style={{ color: colors.textTertiary, fontSize: 11, textAlign: 'center' }} numberOfLines={2}>{b.hint}</Text>
              </View>
            );
          })}
        </View>

        <Card>
          <View style={[s.row, { alignItems: 'center' }]}>
            <View style={{ flex: 1 }}>
              <Text style={[s.item, { color: colors.textPrimary }]}>Reminders</Text>
              <Text style={{ color: colors.textSecondary }}>A nudge at 7 pm, and at 9 am on any deadline you set on a task.</Text>
            </View>
            <Switch value={reminders} onValueChange={toggleReminders} accessibilityLabel="Reminders" />
          </View>
          {note ? <Text style={{ color: colors.danger, marginTop: 8 }}>{note}</Text> : null}
        </Card>
        {row('people-outline', 'Share with family', 'Send your progress as a text message', share)}
        {row('download-outline', pro.label('Download as PDF'), 'Every task, document list and your notes, to keep offline or print', pro.gate(download))}

        <Text style={[s.section, { color: colors.textPrimary }]}>Guides and tools</Text>
        {row('wallet-outline', 'Budget planner', 'Income, costs and how long your money lasts', () => router.push('/student-tools' as Href))}
        {row('calendar-outline', 'I-20 deadlines', 'Official dates worked out from your program start', () => router.push('/deadlines' as Href))}
        {row('trophy-outline', 'Find your university', 'Scores, costs and the official site', () => router.push('/(tabs)/rankings'))}
        {side.map((c) => row(c.info ? 'information-circle-outline' : 'list-outline', c.title, c.subtitle, () => open(c.id)))}
        <Text style={{ color: colors.textTertiary, fontSize: 12 }}>Checklists are stored on this phone and work offline. General information, not legal advice.</Text>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth, gap: 12 },
  title: { fontSize: 18, fontWeight: '700', flex: 1, textAlign: 'center' },
  row: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  speech: { flex: 1, borderWidth: 1, borderRadius: 16, padding: 14, alignSelf: 'center' },
  stat: { flex: 1, borderWidth: 1, borderRadius: 14, paddingVertical: 12, alignItems: 'center', gap: 2 },
  statBig: { fontSize: 22, fontWeight: '800' },
  bar: { height: 10, borderRadius: 6, overflow: 'hidden' },
  kicker: { fontSize: 12, fontWeight: '700', letterSpacing: 1 },
  big: { fontSize: 20, fontWeight: '800', marginTop: 4 },
  section: { fontSize: 17, fontWeight: '800', marginTop: 6 },
  item: { fontSize: 16, fontWeight: '600' },
  node: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  bubble: { width: 68, height: 68, borderRadius: 34, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  badges: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 14 },
  badge: { width: '25%', alignItems: 'center', gap: 4, paddingHorizontal: 2 },
  badgeIcon: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
});
