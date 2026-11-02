import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet, Linking } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, type Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { Card } from '../components/Card';
import { useSavedState } from '../lib/useSavedState';
import {
  TOOL_SOURCES, billTotal, callWindows, careCost, convertCurrency, convertUnit, creditUtilization, enrollmentCheck, gpa, gpaNeeded,
  monthlyBudget, optWindow, runway, taxDeadline, taxResidency, travelSignature, unemploymentDays, type UnitKind,
} from '../lib/studentTools';

/**
 * Student toolkit: 13 offline calculators + links to the status/tax/travel guides.
 * All maths is in lib/studentTools.ts (checked by lib/studentTools.check.ts). Inputs are saved per account.
 */
const TOOLS = [
  ['tax', 'Tax status'], ['opt', 'OPT dates'], ['unemp', 'OPT unemployment'], ['travel', 'Travel signature'], ['credits', 'Full-time check'],
  ['budget', 'Budget'], ['fx', 'Currency'], ['bill', 'Tip & tax'], ['care', 'Doctor bill'], ['credit', 'Credit use'],
  ['call', 'Call home'], ['gpa', 'GPA'], ['units', 'Units'],
] as const;
type ToolId = (typeof TOOLS)[number][0];
const GUIDES: [string, string][] = [
  ['staying-in-status', 'Staying in status'], ['taxes', 'Taxes (8843, 1040-NR)'], ['travel-reentry', 'Travel & re-entry'],
  ['ssn', 'Getting an SSN'], ['bank-credit', 'Banking & credit'], ['lost-documents', 'Lost documents'], ['before-graduating', 'Before you graduate'],
];

type Colors = ReturnType<typeof useTheme>['colors'];
/** Saved per account; anything stored with the wrong shape (or not in `allowed`) falls back to `initial`. */
function useSaved<T>(name: string, initial: T, allowed?: readonly T[]): [T, (v: T) => void] {
  const [v, set] = useSavedState<T>(name, initial, (raw) =>
    allowed ? (allowed.includes(raw as T) ? (raw as T) : initial)
      : raw !== null && typeof raw === typeof initial && Array.isArray(raw) === Array.isArray(initial) ? (raw as T) : initial);
  return [v, set];
}
const num = (v: string) => { const n = Number(v.replace(/[,\s]/g, '')); return v.trim() === '' || !Number.isFinite(n) ? NaN : n; };
const money = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const hour = (h: number) => `${h % 12 === 0 ? 12 : h % 12}${h < 12 ? 'am' : 'pm'}`;
const YN = ['no', 'yes'] as const;

export default function StudentToolsScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [tool, setTool] = useSaved<ToolId>('student-tools:last', 'tax', TOOLS.map((t) => t[0]));
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[s.header, { paddingTop: insets.top + 8, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))} hitSlop={10} accessibilityRole="button" accessibilityLabel="Go back">
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={[s.title, { color: colors.textPrimary }]}>Student toolkit</Text>
        <View style={{ width: 22 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 32, gap: 12 }} keyboardShouldPersistTaps="handled">
        <Text style={{ color: colors.textSecondary }}>Calculators work offline. Rules from regulations link to the official source. This is not legal or tax advice; confirm with your international office.</Text>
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
    case 'tax': return <Tax {...P} />;
    case 'opt': return <Opt {...P} />;
    case 'unemp': return <Unemp {...P} />;
    case 'travel': return <Travel {...P} />;
    case 'credits': return <Credits {...P} />;
    case 'budget': return <Budget {...P} />;
    case 'fx': return <Fx {...P} />;
    case 'bill': return <Bill {...P} />;
    case 'care': return <Care {...P} />;
    case 'credit': return <Credit {...P} />;
    case 'call': return <Call {...P} />;
    case 'gpa': return <Gpa {...P} />;
    case 'units': return <Units {...P} />;
  }
}

function Chips<V extends string>({ colors, opts, value, onChange }: { colors: Colors; opts: readonly (readonly [V, string])[]; value: V; onChange: (v: V) => void }) {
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
function In({ colors, label, value, onChange, placeholder, numeric = true }: { colors: Colors; label: string; value: string; onChange: (v: string) => void; placeholder?: string; numeric?: boolean }) {
  return (
    <View style={{ gap: 4 }}>
      <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>{label}</Text>
      <TextInput value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={colors.textTertiary} keyboardType={numeric ? 'decimal-pad' : 'default'}
        multiline={!numeric && !!placeholder?.includes('\n')} autoCapitalize="none" autoCorrect={false} accessibilityLabel={label}
        style={[s.input, { color: colors.textPrimary, borderColor: colors.border, backgroundColor: colors.surface }]} />
    </View>
  );
}
function Out({ colors, title, big, lines = [], tone, source }: { colors: Colors; title: string; big: string; lines?: string[]; tone?: 'good' | 'warn' | 'bad'; source?: string }) {
  const c = tone === 'good' ? colors.success : tone === 'warn' ? colors.warning : tone === 'bad' ? colors.danger : colors.textPrimary;
  return (
    <Card>
      <Text style={[s.kicker, { color: colors.textTertiary }]}>{title.toUpperCase()}</Text>
      <Text style={{ color: c, fontSize: 22, fontWeight: '800', marginTop: 4 }}>{big}</Text>
      {lines.map((l) => <Text key={l} style={{ color: colors.textSecondary, marginTop: 4 }}>{l}</Text>)}
      {source ? <Text onPress={() => Linking.openURL(source).catch(() => {})} style={{ color: colors.primary, marginTop: 8 }} accessibilityRole="link">Official source</Text> : null}
    </Card>
  );
}
const Hint = ({ colors, text }: { colors: Colors; text: string }) => <Text style={{ color: colors.textTertiary }}>{text}</Text>;
const DATE = 'YYYY-MM-DD';

function Tax({ colors }: { colors: Colors }) {
  const [first, setFirst] = useSaved('tools:tax:first', String(new Date().getFullYear()));
  const [prior, setPrior] = useSaved('tools:tax:prior', '0');
  const [wages, setWages] = useSaved<'no' | 'yes'>('tools:tax:wages', 'no', YN);
  const r = taxResidency(num(first), num(prior));
  const year = new Date().getFullYear();
  const due = taxDeadline(year, wages === 'yes');
  return (<>
    <In colors={colors} label="First year you were in the US on F-1" value={first} onChange={setFirst} />
    <In colors={colors} label="Earlier calendar years on F or J (before that)" value={prior} onChange={setPrior} />
    <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>{`US income in ${year}?`}</Text>
    <Chips colors={colors} opts={[['no', 'None'], ['yes', 'Yes (job, taxable stipend)']] as const} value={wages} onChange={setWages} />
    {r ? <Out colors={colors} title="Tax status" tone={r.status === 'nonresident' ? 'good' : 'warn'}
      big={r.status === 'nonresident' ? 'Nonresident alien' : 'May be a resident'}
      lines={[r.status === 'nonresident' ? `Exempt through ${r.lastExemptYear} (${r.exemptYearsLeft} calendar year${r.exemptYearsLeft === 1 ? '' : 's'} left, counting this one).` : `Your exempt years ended in ${r.lastExemptYear}; your days now count toward the substantial presence test.`,
        `For ${year}: ${wages === 'yes' ? 'file 1040-NR + Form 8843' : 'file Form 8843'} by ${due}.`]} source={TOOL_SOURCES.exempt} />
      : <Hint colors={colors} text="Enter a year like 2026 and 0–5 earlier years." />}
  </>);
}
function Opt({ colors }: { colors: Colors }) {
  const [end, setEnd] = useSaved('tools:opt:end', '');
  const r = optWindow(end.trim());
  return (<>
    <In colors={colors} label="Program end date (on your I-20)" value={end} onChange={setEnd} placeholder={DATE} numeric={false} />
    {r ? <Out colors={colors} title="Post-completion OPT" big={`File ${r.opens} → ${r.closes}`} lines={['Earliest: 90 days before your end date. Latest: 60 days after, and within 30 days of your DSO recommendation.', `Without OPT, your 60-day grace period ends ${r.graceEnds}.`]} source={TOOL_SOURCES.opt} />
      : <Hint colors={colors} text={`Use ${DATE}.`} />}
  </>);
}
function Unemp({ colors }: { colors: Colors }) {
  const [text, setText] = useSaved('tools:unemp:gaps', '');
  const [stem, setStem] = useSaved<'no' | 'yes'>('tools:unemp:stem', 'no', YN);
  const gaps = text.split('\n').map((l) => l.match(/\d{4}-\d{2}-\d{2}/g) ?? []).filter((m) => m.length).map((m) => ({ from: m[0] ?? '', to: m[1] ?? '' }));
  const r = unemploymentDays(gaps, stem === 'yes');
  return (<>
    <In colors={colors} label="Days without a job, one range per line" value={text} onChange={setText} placeholder={'2030-07-01 to 2030-07-31\n2030-09-01 to 2030-09-15'} numeric={false} />
    <Chips colors={colors} opts={[['no', 'OPT'], ['yes', 'STEM OPT too']] as const} value={stem} onChange={setStem} />
    {r && gaps.length ? <Out colors={colors} title="Unemployment days" tone={r.status === 'ok' ? 'good' : r.status === 'near' ? 'warn' : 'bad'} big={`${r.used} of ${r.limit} used`}
      lines={[r.status === 'over' ? 'Over the limit: talk to your DSO today.' : `${r.left} days left.`]} source={TOOL_SOURCES.unemployment} />
      : <Hint colors={colors} text={`Write each range as ${DATE} to ${DATE}.`} />}
  </>);
}
function Travel({ colors }: { colors: Colors }) {
  const [signed, setSigned] = useSaved('tools:travel:signed', '');
  const [ret, setRet] = useSaved('tools:travel:return', '');
  const [opt, setOpt] = useSaved<'no' | 'yes'>('tools:travel:opt', 'no', YN);
  const r = travelSignature(signed.trim(), ret.trim(), opt === 'yes');
  return (<>
    <In colors={colors} label="Date of the travel signature on your I-20" value={signed} onChange={setSigned} placeholder={DATE} numeric={false} />
    <In colors={colors} label="Date you come back to the US" value={ret} onChange={setRet} placeholder={DATE} numeric={false} />
    <Chips colors={colors} opts={[['no', 'Studying'], ['yes', 'On OPT']] as const} value={opt} onChange={setOpt} />
    {r ? <Out colors={colors} title="Travel signature" tone={r.ok ? 'good' : 'bad'} big={r.ok ? 'Valid for your return' : 'Expired by then'}
      lines={[`Valid until ${r.validUntil}.`, r.ok ? `${r.daysSpare} days to spare.` : 'Get a new signature before you leave.']} source={TOOL_SOURCES.travel} />
      : <Hint colors={colors} text={`Use ${DATE} for both dates.`} />}
  </>);
}
function Credits({ colors }: { colors: Colors }) {
  const [total, setTotal] = useSaved('tools:cr:total', '');
  const [online, setOnline] = useSaved('tools:cr:online', '0');
  const [classes, setClasses] = useSaved('tools:cr:classes', '0');
  const [level, setLevel] = useSaved<'ug' | 'grad'>('tools:cr:level', 'ug', ['ug', 'grad']);
  const r = enrollmentCheck(num(total), num(online), num(classes), level === 'grad');
  return (<>
    <Chips colors={colors} opts={[['ug', 'Undergraduate'], ['grad', 'Graduate']] as const} value={level} onChange={setLevel} />
    <In colors={colors} label="Total credits this term" value={total} onChange={setTotal} />
    <In colors={colors} label="Of those, online credits" value={online} onChange={setOnline} />
    <In colors={colors} label="Number of online classes" value={classes} onChange={setClasses} />
    {r ? <Out colors={colors} title="Full-time check" tone={r.ok ? 'good' : 'bad'} big={`${r.countable} of ${r.needed} credits count`} lines={[r.note]} source={TOOL_SOURCES.fullTime} />
      : <Hint colors={colors} text="Online credits can’t be more than the total." />}
  </>);
}
const BUDGET_F = ['income', 'family', 'rent', 'food', 'phone', 'transport', 'books', 'other', 'savings'] as const;
const BUDGET_L: Record<(typeof BUDGET_F)[number], string> = { income: 'Job income / month', family: 'Money from home / month', rent: 'Rent + utilities', food: 'Food + groceries', phone: 'Phone + internet', transport: 'Transport', books: 'Books + supplies (monthly share)', other: 'Everything else', savings: 'Savings you have now' };
function Budget({ colors }: { colors: Colors }) {
  const [v, setV] = useSaved<Record<string, string>>('tools:budget', {});
  const a = (k: string) => num(typeof v[k] === 'string' ? v[k] : '');
  const b = monthlyBudget([{ label: 'Job', amount: a('income') }, { label: 'Home', amount: a('family') }],
    (['rent', 'food', 'phone', 'transport', 'books', 'other'] as const).map((k) => ({ label: BUDGET_L[k], amount: a(k) })));
  const run = runway(a('savings'), b.balance);
  return (<>
    {BUDGET_F.map((k) => <In key={k} colors={colors} label={BUDGET_L[k]} value={typeof v[k] === 'string' ? v[k] : ''} onChange={(x) => setV({ ...v, [k]: x })} />)}
    {b.income || b.expenses ? <Out colors={colors} title="Each month" tone={b.balance >= 0 ? 'good' : 'bad'} big={`${b.balance >= 0 ? '+' : '−'}${money(Math.abs(b.balance))}`}
      lines={[`In ${money(b.income)} · out ${money(b.expenses)}`, ...(b.biggest ? [`Biggest cost: ${b.biggest.label}`] : []), ...(run !== null ? [`Your savings last about ${run} months at this rate.`] : [])]} /> : null}
  </>);
}
function Fx({ colors }: { colors: Colors }) {
  const [amt, setAmt] = useSaved('tools:fx:amt', '');
  const [rate, setRate] = useSaved('tools:fx:rate', '');
  const [dir, setDir] = useSaved<'toUsd' | 'fromUsd'>('tools:fx:dir', 'toUsd', ['toUsd', 'fromUsd']);
  const [fee, setFee] = useSaved('tools:fx:fee', '0');
  const [flat, setFlat] = useSaved('tools:fx:flat', '0');
  const r = convertCurrency(num(amt), num(rate), dir, num(fee) || 0, num(flat) || 0);
  const fmt = (n: number) => (dir === 'toUsd' ? money(n) : n.toLocaleString('en-US'));
  return (<>
    <Chips colors={colors} opts={[['toUsd', 'Home → USD'], ['fromUsd', 'USD → home']] as const} value={dir} onChange={setDir} />
    <In colors={colors} label={dir === 'toUsd' ? 'Amount in your currency' : 'Amount in USD'} value={amt} onChange={setAmt} />
    <In colors={colors} label="Rate: your currency per 1 USD (check today’s rate)" value={rate} onChange={setRate} placeholder="e.g. 88" />
    <In colors={colors} label="Fee % (provider margin)" value={fee} onChange={setFee} />
    <In colors={colors} label={`Flat fee (in ${dir === 'toUsd' ? 'your currency' : 'USD'})`} value={flat} onChange={setFlat} />
    {r ? <Out colors={colors} title="You receive" big={fmt(r.out)} lines={[`Fees cost you ${fmt(r.costOfFees)}.`, 'Rates change daily; this uses the rate you typed.']} />
      : <Hint colors={colors} text="Enter an amount and today’s rate." />}
  </>);
}
function Bill({ colors }: { colors: Colors }) {
  const [sub, setSub] = useSaved('tools:bill:sub', '');
  const [tip, setTip] = useSaved('tools:bill:tip', '18');
  const [tax, setTax] = useSaved('tools:bill:tax', '6.25');
  const [ppl, setPpl] = useSaved('tools:bill:ppl', '1');
  const r = billTotal(num(sub), num(tip), num(tax), num(ppl));
  return (<>
    <In colors={colors} label="Bill before tax ($)" value={sub} onChange={setSub} />
    <In colors={colors} label="Tip % (15–20% is usual at sit-down restaurants)" value={tip} onChange={setTip} />
    <In colors={colors} label="Sales/meals tax % (Massachusetts: 6.25%; some towns add 0.75%)" value={tax} onChange={setTax} />
    <In colors={colors} label="People splitting" value={ppl} onChange={setPpl} />
    {r ? <Out colors={colors} title="Total" big={money(r.total)} lines={[`Tax ${money(r.tax)} · tip ${money(r.tip)}`, ...(num(ppl) > 1 ? [`${money(r.each)} each`] : [])]} /> : null}
  </>);
}
function Care({ colors }: { colors: Colors }) {
  const [bill, setBill] = useSaved('tools:care:bill', '');
  const [ded, setDed] = useSaved('tools:care:ded', '');
  const [co, setCo] = useSaved('tools:care:co', '20');
  const [copay, setCopay] = useSaved('tools:care:copay', '0');
  const [oop, setOop] = useSaved('tools:care:oop', '');
  const r = careCost(num(bill), num(ded) || 0, num(co), num(copay) || 0, oop.trim() === '' ? Infinity : num(oop));
  return (<>
    <In colors={colors} label="Allowed cost of the visit or procedure ($)" value={bill} onChange={setBill} />
    <In colors={colors} label="Deductible you still have to meet ($)" value={ded} onChange={setDed} />
    <In colors={colors} label="Coinsurance % (your share after the deductible)" value={co} onChange={setCo} />
    <In colors={colors} label="Copay ($)" value={copay} onChange={setCopay} />
    <In colors={colors} label="Out-of-pocket max left ($, optional)" value={oop} onChange={setOop} />
    {r ? <Out colors={colors} title="You likely pay" big={money(r.youPay)} lines={['Estimate only: in-network prices and plan rules vary. Your plan’s Summary of Benefits has the real numbers.']} /> : null}
  </>);
}
function Credit({ colors }: { colors: Colors }) {
  const [v, setV] = useSaved<string[]>('tools:credit', ['', '', '', '']);
  const at = (i: number) => (typeof v[i] === 'string' ? v[i] : '');
  const r = creditUtilization([0, 2].map((i) => ({ balance: num(at(i)), limit: num(at(i + 1)) })));
  const set = (i: number) => (x: string) => { const n = [at(0), at(1), at(2), at(3)]; n[i] = x; setV(n); };
  return (<>
    <In colors={colors} label="Card 1 balance ($)" value={at(0)} onChange={set(0)} />
    <In colors={colors} label="Card 1 limit ($)" value={at(1)} onChange={set(1)} />
    <In colors={colors} label="Card 2 balance ($, optional)" value={at(2)} onChange={set(2)} />
    <In colors={colors} label="Card 2 limit ($, optional)" value={at(3)} onChange={set(3)} />
    {r ? <Out colors={colors} title="Utilization" tone={r.status === 'high' ? 'bad' : 'good'} big={`${r.pct}%`}
      lines={[r.status === 'high' ? `Pay ${money(r.payTo30)} before the statement date to get under 30%.` : 'Under 30%. Keep paying the full statement balance.']} source={TOOL_SOURCES.utilization} /> : null}
  </>);
}
function Call({ colors }: { colors: Colors }) {
  const [season, setSeason] = useSaved<'winter' | 'summer'>('tools:call:season', 'winter', ['winter', 'summer']);
  const [offset, setOffset] = useSaved('tools:call:offset', '');
  const preset = season === 'winter' ? 10.5 : 9.5;
  const w = callWindows(offset.trim() === '' ? preset : num(offset));
  const runs = (w ?? []).reduce<[number, number][]>((acc, h) => { const last = acc[acc.length - 1]; if (last && last[1] === h) last[1] = h + 1; else acc.push([h, h + 1]); return acc; }, []);
  return (<>
    <Chips colors={colors} opts={[['winter', 'Nov–Mar (EST)'], ['summer', 'Mar–Nov (EDT)']] as const} value={season} onChange={setSeason} />
    <In colors={colors} label={`Hours home is ahead of you (blank = India vs US Eastern: ${preset})`} value={offset} onChange={setOffset} />
    {w ? <Out colors={colors} title="Good times to call (your time)" big={runs.length ? runs.map(([a, b]) => `${hour(a)}–${hour(b % 24)}`).join(', ') : 'No overlap'}
      lines={['When you are both awake (you 8am–11pm, home 7am–11pm). Daylight-saving dates differ by country.']} /> : <Hint colors={colors} text="Use a number between -14 and 14." />}
  </>);
}
function Gpa({ colors }: { colors: Colors }) {
  const [text, setText] = useSaved('tools:gpa:courses', '');
  const [prior, setPrior] = useSaved('tools:gpa:prior', '');
  const [priorCr, setPriorCr] = useSaved('tools:gpa:priorCr', '');
  const [target, setTarget] = useSaved('tools:gpa:target', '');
  const courses = text.split('\n').map((l) => l.trim().split(/\s+/)).filter((p) => p.length >= 2).map((p) => ({ credits: num(p[0]), grade: p[1] }));
  const hasPrior = !Number.isNaN(num(prior)) && !Number.isNaN(num(priorCr));
  const r = gpa(courses, hasPrior ? { gpa: num(prior), credits: num(priorCr) } : undefined);
  const need = r && !Number.isNaN(num(target)) ? gpaNeeded(r.cumulative ?? r.term, (hasPrior ? num(priorCr) : 0) + r.credits, num(target), 15) : null;
  return (<>
    <In colors={colors} label="Courses: credits and grade, one per line" value={text} onChange={setText} placeholder={'4 A\n4 B+\n3 A-'} numeric={false} />
    <In colors={colors} label="Earlier GPA (optional)" value={prior} onChange={setPrior} />
    <In colors={colors} label="Earlier credits (optional)" value={priorCr} onChange={setPriorCr} />
    <In colors={colors} label="Target GPA (optional)" value={target} onChange={setTarget} />
    {r ? <Out colors={colors} title="GPA" big={`${r.term.toFixed(2)} this term`}
      lines={[...(r.cumulative !== null ? [`Cumulative: ${r.cumulative.toFixed(2)}`] : []), ...(need !== null ? [need > 4 ? `Your target needs more than 4.0 next term (${need}); plan it over 2+ terms.` : `You need ${Math.max(0, need).toFixed(2)} over your next 15 credits to reach ${num(target)}.`] : []), '4.0 scale (A = 4, A− = 3.7, B+ = 3.3 …). Check your school’s scale.']} />
      : <Hint colors={colors} text="Example line: 4 A-" />}
  </>);
}
const UNIT_KINDS = ['temp', 'distance', 'weight', 'height', 'volume'] as const;
const UNIT_FROM: Record<UnitKind, [string, string]> = { temp: ['°F', '°C'], distance: ['mi', 'km'], weight: ['lb', 'kg'], height: ['in', 'cm'], volume: ['fl oz', 'ml'] };
function Units({ colors }: { colors: Colors }) {
  const [kind, setKind] = useSaved<UnitKind>('tools:units:kind', 'temp', UNIT_KINDS);
  const [dir, setDir] = useSaved<'us' | 'metric'>('tools:units:dir', 'us', ['us', 'metric']);
  const [v, setV] = useState('');
  const r = convertUnit(kind, num(v), dir === 'us');
  const [a, b] = UNIT_FROM[kind];
  return (<>
    <Chips colors={colors} opts={[['temp', 'Temperature'], ['distance', 'Distance'], ['weight', 'Weight'], ['height', 'Height'], ['volume', 'Volume']] as const} value={kind} onChange={setKind} />
    <Chips colors={colors} opts={[['us', `${a} → ${b}`], ['metric', `${b} → ${a}`]] as const} value={dir} onChange={setDir} />
    <In colors={colors} label={`Value in ${dir === 'us' ? a : b}`} value={v} onChange={setV} />
    {r ? <Out colors={colors} title="Converted" big={`${r.value} ${r.unit}`} /> : null}
  </>);
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  title: { fontSize: 18, fontWeight: '700' },
  kicker: { fontSize: 12, fontWeight: '700', letterSpacing: 1 },
  itemTitle: { fontSize: 16, fontWeight: '600' },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 },
});
