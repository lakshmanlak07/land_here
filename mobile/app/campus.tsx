import React, { useState } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, type Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { Card } from '../components/Card';
import { Chips, Hint, In, Out, money, num, useSaved, type Colors } from '../components/ToolUI';
import {
  applicationSummary, attendance, comparePlans, creditPlan, diningValue, finalNeeded, loanEmi, luggageCheck, moratoriumInterest, outreachNext,
  settleUp, studyPlan, transferReadiness, type Application, type AppStatus, type Exam, type GradeItem, type Outreach,
} from '../lib/campusTools';

/**
 * Campus toolkit: 10 calculators, 2 trackers and 8 guides for university life.
 * All maths is in lib/campusTools.ts (checked by lib/campusTools.check.ts). Inputs are saved per account.
 */
const TOOLS = [
  ['final', 'Final grade'], ['study', 'Study planner'], ['attend', 'Attendance'], ['split', 'Split costs'], ['loan', 'Loan EMI'],
  ['bags', 'Luggage'], ['phone', 'Phone plans'], ['dining', 'Dining plan'], ['credits', 'Graduate on time'], ['transfer', 'Transfer check'],
  ['apps', 'Applications'], ['outreach', 'Professor outreach'],
] as const;
type ToolId = (typeof TOOLS)[number][0];
const GUIDES: [string, string][] = [
  ['medical-care', 'Getting medical care'], ['renting', 'Renting an apartment'], ['winter', 'Getting ready for winter'], ['campus-job', 'Starting an on-campus job'],
  ['registration', 'Registering for classes'], ['finals', 'Finals week'], ['end-of-year', 'End of the year'], ['safety', 'Safety and emergencies'],
];
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const isArr = <T,>(x: unknown): x is T[] => Array.isArray(x);

export default function CampusScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [tool, setTool] = useSaved<ToolId>('campus:last', 'final', TOOLS.map((t) => t[0]));
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[s.header, { paddingTop: insets.top + 8, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))} hitSlop={10} accessibilityRole="button" accessibilityLabel="Go back">
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={[s.title, { color: colors.textPrimary }]}>Campus toolkit</Text>
        <View style={{ width: 22 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 32, gap: 12 }} keyboardShouldPersistTaps="handled">
        <Text style={{ color: colors.textSecondary }}>Grades, money, time and applications. Everything works offline and is saved to your account on this device.</Text>
        <Chips colors={colors} opts={TOOLS} value={tool} onChange={setTool} />
        <Panel id={tool} colors={colors} />
        <Text style={[s.kicker, { color: colors.textTertiary, marginTop: 8 }]}>GUIDES</Text>
        {GUIDES.map(([id, label]) => (
          <Card key={id} onPress={() => router.push(`/checklist/${id}` as Href)}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={[s.itemTitle, { color: colors.textPrimary }]}>{label}</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
            </View>
          </Card>
        ))}
      </ScrollView>
    </View>
  );
}

function Panel({ id, colors }: { id: ToolId; colors: Colors }) {
  const P = { colors };
  switch (id) {
    case 'final': return <Final {...P} />;
    case 'study': return <Study {...P} />;
    case 'attend': return <Attend {...P} />;
    case 'split': return <Split {...P} />;
    case 'loan': return <Loan {...P} />;
    case 'bags': return <Bags {...P} />;
    case 'phone': return <Phone {...P} />;
    case 'dining': return <Dining {...P} />;
    case 'credits': return <Credits {...P} />;
    case 'transfer': return <Transfer {...P} />;
    case 'apps': return <Apps {...P} />;
    case 'outreach': return <OutreachTool {...P} />;
  }
}
function Row({ colors, children }: { colors: Colors; children: React.ReactNode }) {
  return <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end', borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border, paddingBottom: 8 }}>{children}</View>;
}
const Flex = ({ children, w = 1 }: { children: React.ReactNode; w?: number }) => <View style={{ flex: w }}>{children}</View>;
function Small({ colors, label, onPress }: { colors: Colors; label: string; onPress: () => void }) {
  return <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={[s.small, { borderColor: colors.border }]}><Text style={{ color: colors.primary, fontWeight: '600' }}>{label}</Text></Pressable>;
}

type GRow = { name: string; weight: string; score: string };
const str = (x: unknown) => (typeof x === 'string' ? x : '');
function Final({ colors }: { colors: Colors }) {
  const [rows, setRows] = useSaved<GRow[]>('campus:grades', [{ name: 'Homework', weight: '20', score: '' }, { name: 'Midterm', weight: '30', score: '' }, { name: 'Final', weight: '50', score: '' }]);
  const [target, setTarget] = useSaved('campus:grades:target', '80');
  const safe = isArr<GRow>(rows) ? rows.map((r) => ({ name: str(r?.name), weight: str(r?.weight), score: str(r?.score) })) : [];
  const set = (i: number, k: keyof GRow) => (v: string) => setRows(safe.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  const items: GradeItem[] = safe.map((r) => ({ name: r.name, weight: num(r.weight), score: r.score.trim() === '' ? null : num(r.score) }));
  const res = finalNeeded(items, num(target));
  const total = items.reduce((a, i) => a + (Number.isFinite(i.weight) ? i.weight : 0), 0);
  return (<>
    <Text style={{ color: colors.textSecondary }}>Copy the weights from your syllabus. Leave the score blank for anything not graded yet.</Text>
    {safe.map((r, i) => (<Row key={i} colors={colors}><Flex w={2}><In colors={colors} label="Category" value={r.name} onChange={set(i, 'name')} numeric={false} /></Flex>
      <Flex><In colors={colors} label="Weight %" value={r.weight} onChange={set(i, 'weight')} /></Flex><Flex><In colors={colors} label="Score %" value={r.score} onChange={set(i, 'score')} /></Flex>
      <Small colors={colors} label="Remove" onPress={() => setRows(safe.filter((_, j) => j !== i))} /></Row>))}
    <Small colors={colors} label="Add category" onPress={() => setRows([...safe, { name: '', weight: '', score: '' }])} />
    <In colors={colors} label="Target overall % (e.g. 90 for an A-)" value={target} onChange={setTarget} />
    {total !== 100 && total > 0 ? <Hint colors={colors} text={`Weights add up to ${total}%; they normally add to 100.`} /> : null}
    {res ? <Out colors={colors} title="What you need" tone={res.needed === null ? (res.possible ? 'good' : 'bad') : res.possible ? (res.needed > 90 ? 'warn' : 'good') : 'bad'}
      big={res.needed === null ? (res.possible ? 'Target reached' : 'Target missed') : res.possible ? `${Math.max(0, res.needed)}% on the rest` : `${res.needed}% needed: not possible`}
      lines={[res.current !== null ? `Current average on graded work: ${res.current}%` : 'Nothing graded yet.', `Ungraded weight left: ${res.remainingWeight}%`]} /> : null}
  </>);
}
type ERow = { name: string; date: string; weight: string; conf: string };
function Study({ colors }: { colors: Colors }) {
  const [rows, setRows] = useSaved<ERow[]>('campus:exams', [{ name: '', date: '', weight: '', conf: '3' }]);
  const [hours, setHours] = useSaved('campus:exams:hours', '2');
  const safe = isArr<ERow>(rows) ? rows.map((r) => ({ name: str(r?.name), date: str(r?.date), weight: str(r?.weight), conf: str(r?.conf) || '3' })) : [];
  const set = (i: number, k: keyof ERow) => (v: string) => setRows(safe.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  const exams: Exam[] = safe.filter((r) => r.name && r.date).map((r) => ({ name: r.name, date: r.date.trim(), weightPct: Number.isFinite(num(r.weight)) ? num(r.weight) : 10, confidence: Math.min(5, Math.max(1, Math.round(num(r.conf) || 3))) as Exam['confidence'] }));
  const plan = studyPlan(exams, num(hours), today());
  return (<>
    {safe.map((r, i) => (<Card key={i}><In colors={colors} label="Exam" value={r.name} onChange={set(i, 'name')} numeric={false} />
      <In colors={colors} label="Date (YYYY-MM-DD)" value={r.date} onChange={set(i, 'date')} numeric={false} />
      <In colors={colors} label="Worth % of the course grade" value={r.weight} onChange={set(i, 'weight')} />
      <In colors={colors} label="How confident are you? (1 = not at all, 5 = very)" value={r.conf} onChange={set(i, 'conf')} />
      <Small colors={colors} label="Remove exam" onPress={() => setRows(safe.filter((_, j) => j !== i))} /></Card>))}
    <Small colors={colors} label="Add exam" onPress={() => setRows([...safe, { name: '', date: '', weight: '', conf: '3' }])} />
    <In colors={colors} label="Study hours a day you can give" value={hours} onChange={setHours} />
    {plan && plan.length ? <Out colors={colors} title="Hours until the last exam" big={`${plan[0].name} first`} lines={plan.map((p) => `${p.name}: ~${p.hours} h (${p.daysLeft} days left)`)} />
      : <Hint colors={colors} text="Add upcoming exams with a date to get a plan." />}
  </>);
}
function Attend({ colors }: { colors: Colors }) {
  const [held, setHeld] = useSaved('campus:att:held', ''); const [missed, setMissed] = useSaved('campus:att:missed', '0');
  const [free, setFree] = useSaved('campus:att:free', '4'); const [zero, setZero] = useSaved('campus:att:zero', '8');
  const r = attendance(num(held), num(missed), num(free), zero.trim() === '' ? null : num(zero));
  return (<>
    <In colors={colors} label="Classes held so far" value={held} onChange={setHeld} /><In colors={colors} label="Classes you missed" value={missed} onChange={setMissed} />
    <In colors={colors} label="Free absences in the syllabus" value={free} onChange={setFree} /><In colors={colors} label="Absences that zero the attendance grade (blank if none)" value={zero} onChange={setZero} />
    {r ? <Out colors={colors} title="Attendance" tone={r.status === 'ok' ? 'good' : r.status === 'warn' ? 'warn' : 'bad'} big={r.status === 'zero' ? 'Attendance grade lost' : `${r.left} free absences left`} lines={[`${r.pct}% attended.`]} /> : null}
  </>);
}
type XRow = { paidBy: string; amount: string; split: string };
function Split({ colors }: { colors: Colors }) {
  const [rows, setRows] = useSaved<XRow[]>('campus:split', [{ paidBy: '', amount: '', split: '' }]);
  const safe = isArr<XRow>(rows) ? rows.map((r) => ({ paidBy: str(r?.paidBy), amount: str(r?.amount), split: str(r?.split) })) : [];
  const set = (i: number, k: keyof XRow) => (v: string) => setRows(safe.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  const res = settleUp(safe.map((r) => ({ paidBy: r.paidBy.trim(), amount: num(r.amount), split: r.split.split(',').map((x) => x.trim()) })));
  return (<>
    {safe.map((r, i) => (<Card key={i}><In colors={colors} label="Who paid" value={r.paidBy} onChange={set(i, 'paidBy')} numeric={false} />
      <In colors={colors} label="Amount ($)" value={r.amount} onChange={set(i, 'amount')} />
      <In colors={colors} label="Split between (names, comma separated)" value={r.split} onChange={set(i, 'split')} numeric={false} />
      <Small colors={colors} label="Remove" onPress={() => setRows(safe.filter((_, j) => j !== i))} /></Card>))}
    <Small colors={colors} label="Add expense" onPress={() => setRows([...safe, { paidBy: '', amount: '', split: '' }])} />
    {res.length ? <Out colors={colors} title="Settle up" big={`${res.length} payment${res.length === 1 ? '' : 's'}`} lines={res.map((x) => `${x.from} pays ${x.to} ${money(x.amount)}`)} /> : <Hint colors={colors} text="Everyone is even." />}
  </>);
}
function Loan({ colors }: { colors: Colors }) {
  const [p, setP] = useSaved('campus:loan:p', ''); const [rate, setRate] = useSaved('campus:loan:rate', ''); const [yrs, setYrs] = useSaved('campus:loan:yrs', '10'); const [mor, setMor] = useSaved('campus:loan:mor', '0');
  const e = loanEmi(num(p), num(rate), Math.round(num(yrs) * 12)); const m = moratoriumInterest(num(p), num(rate), num(mor) || 0);
  const fmt = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 0 });
  return (<>
    <In colors={colors} label="Loan amount (any currency)" value={p} onChange={setP} /><In colors={colors} label="Interest rate % a year" value={rate} onChange={setRate} />
    <In colors={colors} label="Repayment years" value={yrs} onChange={setYrs} /><In colors={colors} label="Months of study before repayment starts (moratorium)" value={mor} onChange={setMor} />
    {e ? <Out colors={colors} title="Monthly payment (EMI)" big={fmt(e.emi)} lines={[`Total interest: ${fmt(e.totalInterest)}`, `Total repaid: ${fmt(e.total)}`, ...(m ? [`Simple interest during the moratorium: about ${fmt(m)} (many lenders add this to the loan; paying it while studying saves money).`] : [])]} /> : null}
  </>);
}
type BagRow = { name: string; limit: string; items: string };
function Bags({ colors }: { colors: Colors }) {
  const [rows, setRows] = useSaved<BagRow[]>('campus:bags', [{ name: 'Checked bag 1', limit: '23', items: '' }, { name: 'Checked bag 2', limit: '23', items: '' }, { name: 'Cabin bag', limit: '7', items: '' }]);
  const safe = isArr<BagRow>(rows) ? rows.map((r) => ({ name: str(r?.name), limit: str(r?.limit), items: str(r?.items) })) : [];
  const set = (i: number, k: keyof BagRow) => (v: string) => setRows(safe.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  const res = luggageCheck(safe.map((r) => ({ name: r.name, limitKg: num(r.limit), itemsKg: r.items.split(/[,\s]+/).map(Number) })));
  return (<>
    {safe.map((r, i) => (<Card key={i}><In colors={colors} label="Bag" value={r.name} onChange={set(i, 'name')} numeric={false} />
      <In colors={colors} label="Airline limit (kg)" value={r.limit} onChange={set(i, 'limit')} />
      <In colors={colors} label="Item weights in kg, comma separated (include the empty bag)" value={r.items} onChange={set(i, 'items')} numeric={false} /></Card>))}
    {res.length ? <Out colors={colors} title="Weights" tone={res.some((b) => b.over > 0) ? 'bad' : 'good'} big={res.some((b) => b.over > 0) ? 'Over the limit' : 'All within limits'}
      lines={res.map((b) => `${b.name}: ${b.total} / ${b.limit} kg${b.over ? ` (${b.over} kg over)` : ''}`)} /> : null}
    <Hint colors={colors} text="Check your airline's exact allowance; weigh bags at home with a luggage scale." />
  </>);
}
type PRow = { name: string; monthly: string; upfront: string };
function Phone({ colors }: { colors: Colors }) {
  const [rows, setRows] = useSaved<PRow[]>('campus:phone', [{ name: 'Plan A', monthly: '', upfront: '0' }, { name: 'Plan B', monthly: '', upfront: '0' }]);
  const safe = isArr<PRow>(rows) ? rows.map((r) => ({ name: str(r?.name), monthly: str(r?.monthly), upfront: str(r?.upfront) })) : [];
  const set = (i: number, k: keyof PRow) => (v: string) => setRows(safe.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  const res = comparePlans(safe.map((r) => ({ name: r.name, monthly: num(r.monthly), upfront: num(r.upfront) || 0 })));
  return (<>
    {safe.map((r, i) => (<Row key={i} colors={colors}><Flex w={2}><In colors={colors} label="Plan" value={r.name} onChange={set(i, 'name')} numeric={false} /></Flex>
      <Flex><In colors={colors} label="Monthly cost $ (incl. taxes)" value={r.monthly} onChange={set(i, 'monthly')} /></Flex><Flex><In colors={colors} label="Upfront $" value={r.upfront} onChange={set(i, 'upfront')} /></Flex></Row>))}
    <Small colors={colors} label="Add plan" onPress={() => setRows([...safe, { name: '', monthly: '', upfront: '0' }])} />
    {res.length ? <Out colors={colors} title="Cheapest over 12 months" big={`${res[0].name}: ${money(res[0].total)}`} lines={res.map((p) => `${p.name}: ${money(p.total)} (${money(p.perMonth)} a month)`)} /> : null}
  </>);
}
function Dining({ colors }: { colors: Colors }) {
  const [cost, setCost] = useSaved('campus:dine:cost', ''); const [meals, setMeals] = useSaved('campus:dine:meals', '14');
  const [weeks, setWeeks] = useSaved('campus:dine:weeks', '15'); const [cook, setCook] = useSaved('campus:dine:cook', '6');
  const r = diningValue(num(cost), num(meals), num(weeks), num(cook));
  return (<>
    <In colors={colors} label="Dining plan cost for the semester ($)" value={cost} onChange={setCost} /><In colors={colors} label="Meals you actually eat on it per week" value={meals} onChange={setMeals} />
    <In colors={colors} label="Weeks in the semester" value={weeks} onChange={setWeeks} /><In colors={colors} label="What a home-cooked meal costs you ($)" value={cook} onChange={setCook} />
    {r ? <Out colors={colors} title="Per meal" big={money(r.perMeal)} lines={[r.cheaper === 'plan' ? 'The plan is cheaper than cooking.' : r.cheaper === 'cook' ? 'Cooking is cheaper, if you have the time and a kitchen.' : 'About the same: pick on convenience.']} /> : null}
  </>);
}
function Credits({ colors }: { colors: Colors }) {
  const [req, setReq] = useSaved('campus:cr:req', '120'); const [earned, setEarned] = useSaved('campus:cr:earned', '0');
  const [prog, setProg] = useSaved('campus:cr:prog', ''); const [terms, setTerms] = useSaved('campus:cr:terms', '7');
  const r = creditPlan(num(req), num(earned), num(prog) || 0, Math.round(num(terms)));
  return (<>
    <In colors={colors} label="Credits needed to graduate" value={req} onChange={setReq} /><In colors={colors} label="Credits already earned (incl. transfer/AP)" value={earned} onChange={setEarned} />
    <In colors={colors} label="Credits you're taking now" value={prog} onChange={setProg} /><In colors={colors} label="Fall/spring terms left after this one" value={terms} onChange={setTerms} />
    {r ? <Out colors={colors} title="Per term" tone={r.ok ? 'good' : 'bad'} big={`${r.perTerm} credits`} lines={[`${r.remaining} credits to go.`, r.note, 'F-1 undergrads must take at least 12 credits each fall and spring.']} /> : null}
  </>);
}
function Transfer({ colors }: { colors: Colors }) {
  const [v, setV] = useSaved<Record<string, string>>('campus:transfer', { gpa: '', min: '3.3', comp: '3.78', credits: '', minCredits: '30', done: '', total: '' });
  const g = (k: string) => (typeof v[k] === 'string' ? v[k] : '');
  const set = (k: string) => (x: string) => setV({ ...v, [k]: x });
  const r = transferReadiness({ gpa: num(g('gpa')), minGpa: num(g('min')), competitiveGpa: num(g('comp')), credits: num(g('credits')), minCredits: num(g('minCredits')), requiredDone: num(g('done')), requiredTotal: num(g('total')) });
  return (<>
    <Text style={{ color: colors.textSecondary }}>Fill in the target school's published numbers. Defaults are Georgia Tech CS transfer figures (minimum 3.3, admitted average about 3.78, 30+ credits); check their current page.</Text>
    <In colors={colors} label="Your GPA" value={g('gpa')} onChange={set('gpa')} /><In colors={colors} label="Minimum GPA" value={g('min')} onChange={set('min')} />
    <In colors={colors} label="Competitive GPA (admitted average)" value={g('comp')} onChange={set('comp')} />
    <In colors={colors} label="Credits by the time you apply" value={g('credits')} onChange={set('credits')} /><In colors={colors} label="Minimum credits" value={g('minCredits')} onChange={set('minCredits')} />
    <In colors={colors} label="Required courses done" value={g('done')} onChange={set('done')} /><In colors={colors} label="Required courses total" value={g('total')} onChange={set('total')} />
    {r ? <Out colors={colors} title="Readiness" tone={r.score === 100 ? 'good' : r.score >= 50 ? 'warn' : 'bad'} big={`${r.score}%`} lines={r.checks.map((c) => `${c.ok ? '✓' : '✗'} ${c.label}`)} /> : null}
  </>);
}
const STATUSES = [['saved', 'Saved'], ['applied', 'Applied'], ['interview', 'Interview'], ['offer', 'Offer'], ['rejected', 'Rejected']] as const;
function Apps({ colors }: { colors: Colors }) {
  const [list, setList] = useSaved<Application[]>('campus:apps', []);
  const [draft, setDraft] = useState({ title: '', org: '', deadline: '' });
  const safe = isArr<Application>(list) ? list.filter((a) => a && typeof a.id === 'string').map((a) => ({ ...a, title: str(a.title), org: str(a.org), deadline: str(a.deadline), appliedOn: str(a.appliedOn), status: (STATUSES.some(([k]) => k === a.status) ? a.status : 'saved') as AppStatus })) : [];
  const sum = applicationSummary(safe, today());
  const setStatus = (id: string, st: AppStatus) => setList(safe.map((a) => (a.id === id ? { ...a, status: st, appliedOn: st === 'applied' && !a.appliedOn ? today() : a.appliedOn } : a)));
  return (<>
    <In colors={colors} label="Role or program" value={draft.title} onChange={(x) => setDraft({ ...draft, title: x })} numeric={false} />
    <In colors={colors} label="Organisation" value={draft.org} onChange={(x) => setDraft({ ...draft, org: x })} numeric={false} />
    <In colors={colors} label="Deadline (YYYY-MM-DD, optional)" value={draft.deadline} onChange={(x) => setDraft({ ...draft, deadline: x })} numeric={false} />
    <Small colors={colors} label="Add application" onPress={() => { if (!draft.title.trim()) return; setList([...safe, { id: uid(), title: draft.title.trim(), org: draft.org.trim(), deadline: draft.deadline.trim(), appliedOn: '', status: 'saved' }]); setDraft({ title: '', org: '', deadline: '' }); }} />
    <Out colors={colors} title="Pipeline" big={`${safe.length} tracked`} lines={[STATUSES.map(([k, l]) => `${l} ${sum.counts[k]}`).join(' · '), ...sum.dueSoon.map((a) => `Due soon: ${a.title} (${a.deadline})`), ...sum.followUp.map((a) => `Follow up: ${a.title}, applied ${a.appliedOn}`)]} />
    {safe.map((a) => (<Card key={a.id}><Text style={[s.itemTitle, { color: colors.textPrimary }]}>{a.title}</Text>
      <Text style={{ color: colors.textSecondary }}>{[a.org, a.deadline && `due ${a.deadline}`, a.appliedOn && `applied ${a.appliedOn}`].filter(Boolean).join(' · ')}</Text>
      <Chips colors={colors} opts={STATUSES} value={a.status} onChange={(st) => setStatus(a.id, st)} />
      <Small colors={colors} label="Delete" onPress={() => setList(safe.filter((x) => x.id !== a.id))} /></Card>))}
  </>);
}
function OutreachTool({ colors }: { colors: Colors }) {
  const [list, setList] = useSaved<Outreach[]>('campus:outreach', []);
  const [draft, setDraft] = useState({ name: '', topic: '', sentOn: today() });
  const safe = isArr<Outreach>(list) ? list.filter((o) => o && typeof o.id === 'string').map((o) => ({ ...o, name: str(o.name), topic: str(o.topic), sentOn: str(o.sentOn), followedUpOn: str(o.followedUpOn), replied: o.replied === true })) : [];
  const upd = (id: string, patch: Partial<Outreach>) => setList(safe.map((o) => (o.id === id ? { ...o, ...patch } : o)));
  const label = { wait: 'Wait until', follow_up: 'Send your one follow-up', office_hours: 'Go to office hours or email a PhD student', done: 'Replied' } as const;
  return (<>
    <In colors={colors} label="Professor or lab" value={draft.name} onChange={(x) => setDraft({ ...draft, name: x })} numeric={false} />
    <In colors={colors} label="Topic" value={draft.topic} onChange={(x) => setDraft({ ...draft, topic: x })} numeric={false} />
    <In colors={colors} label="Date sent (YYYY-MM-DD)" value={draft.sentOn} onChange={(x) => setDraft({ ...draft, sentOn: x })} numeric={false} />
    <Small colors={colors} label="Add" onPress={() => { if (!draft.name.trim()) return; setList([...safe, { id: uid(), name: draft.name.trim(), topic: draft.topic.trim(), sentOn: draft.sentOn.trim(), followedUpOn: '', replied: false }]); setDraft({ name: '', topic: '', sentOn: today() }); }} />
    <Hint colors={colors} text="Rule: one follow-up after 7 days; if still no reply 10 days later, go in person." />
    {safe.map((o) => { const n = outreachNext(o, today()); return (<Card key={o.id}>
      <Text style={[s.itemTitle, { color: colors.textPrimary }]}>{o.name}</Text>
      <Text style={{ color: colors.textSecondary }}>{[o.topic, `sent ${o.sentOn}`, o.followedUpOn && `followed up ${o.followedUpOn}`].filter(Boolean).join(' · ')}</Text>
      {n ? <Text style={{ color: n.action === 'wait' ? colors.textSecondary : n.action === 'done' ? colors.success : colors.warning, fontWeight: '700', marginTop: 4 }}>{label[n.action]}{n.action === 'wait' && n.on ? ` ${n.on}` : ''}</Text> : <Text style={{ color: colors.danger }}>Fix the date (YYYY-MM-DD).</Text>}
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
        {!o.followedUpOn && !o.replied ? <Small colors={colors} label="Followed up today" onPress={() => upd(o.id, { followedUpOn: today() })} /> : null}
        <Small colors={colors} label={o.replied ? 'Mark no reply' : 'They replied'} onPress={() => upd(o.id, { replied: !o.replied })} />
        <Small colors={colors} label="Delete" onPress={() => setList(safe.filter((x) => x.id !== o.id))} />
      </View></Card>); })}
  </>);
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  title: { fontSize: 18, fontWeight: '700' },
  kicker: { fontSize: 12, fontWeight: '700', letterSpacing: 1 },
  itemTitle: { fontSize: 16, fontWeight: '600' },
  small: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8, alignSelf: 'flex-start' },
});
