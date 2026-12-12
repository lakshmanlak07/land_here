/**
 * Life kit: offline tools for status, money, study, daily life, travel, safety and career, in one typed registry.
 * Pure; checked by lib/lifeKit.check.ts (written first, ECC TDD). app/life-kit.tsx renders any tool generically.
 */
import { parseDate } from './deadlines.ts';

export type LifeGroup = 'Status' | 'Money' | 'Study' | 'Life' | 'Travel' | 'Safety' | 'Career';
export type LifeField = { key: string; label: string; kind: 'num' | 'text' | 'choice' | 'date'; options?: [string, string][]; default?: string };
export type LifeOut = { big: string; lines: string[]; value: number; tone?: 'good' | 'warn' | 'bad' };
export type LifeTool = { id: string; group: LifeGroup; title: string; fields: LifeField[]; note?: string; source?: string; run: (v: Record<string, string>, ctx: { today: string }) => LifeOut | null };

/**
 * Amount parsing. A comma is ALWAYS a digit-group separator, never a delimiter
 * between values. It used to be both, so "10,500" parsed as [10, 500] and the
 * cash-declaration tool said "No declaration needed" for $10,500; Indian lakh
 * grouping ("1,00,000") became $1. (Fix ported from release/prod-readiness,
 * CON-01.)
 *
 * One amount: optional minus, optional currency symbol, Western grouping
 * (1,234,567), Indian lakh/crore grouping (12,34,567) or plain digits, optional
 * decimals. Malformed grouping ("1,0000", "10,50") is rejected, not guessed.
 * Several amounts are separated by newline, semicolon or whitespace.
 */
const AMOUNT_RE = /^(?:\d{1,3}(?:,\d{3})*|\d{1,2}(?:,\d{2})+,\d{3}|\d+)(?:\.\d+)?$/;

/** One amount, or NaN when the text is not a well-formed number. */
export const parseAmount = (x: string | undefined): number => {
  if (x === undefined) return NaN;
  let s = x.trim().replace(/\s+/g, '');
  let sign = 1;
  if (s.startsWith('-')) { sign = -1; s = s.slice(1); }
  s = s.replace(/^[$₹£€]/, '');
  if (s === '' || !AMOUNT_RE.test(s)) return NaN;
  return sign * Number(s.replace(/,/g, ''));
};

/** Several amounts, with the unreadable tokens reported rather than dropped. */
export const parseAmountList = (x: string | undefined): { values: number[]; invalid: string[] } => {
  const values: number[] = [];
  const invalid: string[] = [];
  for (const tok of (x ?? '').split(/[;\s]+/)) {
    if (tok === '') continue;
    const y = parseAmount(tok);
    if (Number.isFinite(y)) values.push(y); else invalid.push(tok);
  }
  return { values, invalid };
};

const n = parseAmount;
// Any unreadable token means no result at all: a partial list would give a
// confidently wrong total (e.g. old comma-separated input "10, 12.99, 5").
const list = (x: string | undefined) => { const { values, invalid } = parseAmountList(x); return invalid.length ? [] : values; };
const pos = (...xs: number[]) => xs.every((x) => Number.isFinite(x) && x > 0);
const nonneg = (...xs: number[]) => xs.every((x) => Number.isFinite(x) && x >= 0);
const r1 = (x: number) => Math.round(x * 10) / 10;
const r2 = (x: number) => Math.round(x * 100) / 100;
const $ = (x: number) => `$${x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const out = (value: number, big: string, lines: string[] = [], tone?: LifeOut['tone']): LifeOut => ({ value, big, lines, tone });
const num = (key: string, label: string, def?: string): LifeField => ({ key, label, kind: 'num', default: def });
const date = (key: string, label: string): LifeField => ({ key, label, kind: 'date' });
const DAY = 864e5;
const days = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / DAY);
const hm = (s: string | undefined) => { const m = (s ?? '').trim().match(/^(\d{1,2})(?::(\d{2}))?$/); if (!m) return NaN; const h = Number(m[1]) + Number(m[2] ?? 0) / 60; return h < 24 && Number(m[2] ?? 0) < 60 ? h : NaN; };
const clock = (h: number) => { const t = Math.round((((h % 24) + 24) % 24) * 60); const hh = Math.floor(t / 60) % 24; const mm = t % 60; return `${hh % 12 === 0 ? 12 : hh % 12}:${String(mm).padStart(2, '0')} ${hh < 12 ? 'am' : 'pm'}`; };
const YN: [string, string][] = [['no', 'No'], ['yes', 'Yes']];

const MONEY: LifeTool[] = [
  { id: 'coa', group: 'Money', title: 'Cost of attendance', fields: [num('tuition', 'Tuition + fees ($/year)'), num('housing', 'Housing ($/year)'), num('meals', 'Meals ($/year)'), num('insurance', 'Health insurance ($/year)'), num('other', 'Books, travel, other ($/year)', '0')],
    note: 'Compare with the estimated expenses printed on your I-20.',
    run: (v) => { const xs = ['tuition', 'housing', 'meals', 'insurance'].map((k) => n(v[k])); const o = Number.isFinite(n(v.other)) ? n(v.other) : 0; if (!nonneg(...xs, o) || xs.every((x) => x === 0)) return null; const t = xs.reduce((a, b) => a + b, 0) + o; return out(t, `${$(t)} a year`, [`${$(t / 12)} a month.`]); } },
  { id: 'fundsGap', group: 'Money', title: 'Funds vs I-20 requirement', fields: [num('have', 'Funds you can show ($)'), num('need', 'Amount on your I-20 ($)')],
    run: (v) => { const h = n(v.have), r = n(v.need); if (!nonneg(h) || !pos(r)) return null; const g = h - r; return out(g, g >= 0 ? `${$(g)} above the requirement` : `${$(-g)} short`, [], g >= 0 ? 'good' : 'bad'); } },
  { id: 'fxMove', group: 'Money', title: 'Exchange-rate change impact', fields: [num('usd', 'Amount in USD'), num('oldRate', 'Old rate (home currency per $1)'), num('newRate', 'New rate')],
    run: (v) => { const u = n(v.usd), a = n(v.oldRate), b = n(v.newRate); if (!pos(u, a, b)) return null; const d = Math.round(u * (b - a)); return out(d, `${d >= 0 ? '+' : ''}${d.toLocaleString('en-US')} in home currency`, [`Was ${Math.round(u * a).toLocaleString('en-US')}, now ${Math.round(u * b).toLocaleString('en-US')}.`], d > 0 ? 'warn' : 'good'); } },
  { id: 'savingsGoal', group: 'Money', title: 'Savings goal', fields: [num('goal', 'Goal ($)'), num('saved', 'Saved so far ($)', '0'), num('months', 'Months to reach it')],
    run: (v) => { const g = n(v.goal), s = Number.isFinite(n(v.saved)) ? n(v.saved) : 0, m = n(v.months); if (!pos(g, m) || !nonneg(s)) return null; const per = r2(Math.max(0, g - s) / m); return out(per, `${$(per)} a month`); } },
  { id: 'emergencyFund', group: 'Money', title: 'Emergency fund target', fields: [num('monthly', 'Essential costs per month ($)'), num('months', 'Months to cover', '3')],
    run: (v) => { const m = n(v.monthly), k = n(v.months); if (!pos(m, k)) return null; const t = r2(m * k); return out(t, $(t), ['3–6 months of essentials is the usual guideline.']); } },
  { id: 'cardPayoff', group: 'Money', title: 'Credit card payoff', fields: [num('balance', 'Balance ($)'), num('apr', 'APR %'), num('payment', 'Monthly payment ($)')],
    run: (v) => { const b = n(v.balance), a = n(v.apr), p = n(v.payment); if (!pos(b, p) || !nonneg(a)) return null; const r = a / 1200; if (r && p <= b * r) return out(-1, 'Never', ['The payment doesn’t cover the interest. Pay more each month.'], 'bad');
      const m = r ? Math.ceil(-Math.log(1 - (r * b) / p) / Math.log(1 + r)) : Math.ceil(b / p); return out(m, `${m} months`, [`About ${$(Math.max(0, m * p - b))} in interest (upper bound).`], m > 12 ? 'warn' : 'good'); } },
  { id: 'paycheck', group: 'Money', title: 'On-campus job earnings', fields: [num('hours', 'Hours a week (max 20 in term)', '15'), num('wage', 'Hourly wage ($)')],
    note: 'Nonresident F-1 students are usually exempt from FICA; federal and state income tax may still be withheld.',
    run: (v) => { const h = n(v.hours), w = n(v.wage); if (!pos(h, w) || h > 40) return null; const m = r2((h * w * 52) / 12); return out(m, `${$(m)} a month before tax`, [`${$(h * w)} a week.`, ...(h > 20 ? ['Over 20 h/week is only allowed during official breaks.'] : [])], h > 20 ? 'warn' : undefined); } },
  { id: 'salary', group: 'Money', title: 'Hourly ↔ yearly', fields: [num('wage', 'Hourly wage ($)'), num('hours', 'Hours a week', '40')],
    run: (v) => { const w = n(v.wage), h = n(v.hours); if (!pos(w, h)) return null; const y = Math.round(w * h * 52); return out(y, `${$(y)} a year`); } },
  { id: 'buyVsRent', group: 'Money', title: 'Textbook: buy or rent', fields: [num('buy', 'Buy price ($)'), num('resale', 'Expected resale ($)', '0'), num('rent', 'Rent price ($)')],
    run: (v) => { const b = n(v.buy), s = Number.isFinite(n(v.resale)) ? n(v.resale) : 0, r = n(v.rent); if (!pos(b, r) || !nonneg(s)) return null; const d = r2(b - s - r); return out(d, d > 0 ? `Rent: saves ${$(d)}` : d < 0 ? `Buy: saves ${$(-d)}` : 'Same cost', ['Check the library reserve and older editions too.']); } },
  { id: 'subscriptions', group: 'Money', title: 'Subscriptions per year', fields: [{ key: 'list', label: 'Monthly prices — one per line, or separated by semicolons', kind: 'text' }],
    run: (v) => { const xs = list(v.list).filter((x) => x >= 0); if (!xs.length) return null; const y = r2(xs.reduce((a, b) => a + b, 0) * 12); return out(y, `${$(y)} a year`, ['Many services have student pricing; check before renewing.']); } },
  { id: 'unitPrice', group: 'Money', title: 'Which pack is cheaper', fields: [num('priceA', 'Pack A price ($)'), num('sizeA', 'Pack A size (g or ml)'), num('priceB', 'Pack B price ($)'), num('sizeB', 'Pack B size (g or ml)')],
    run: (v) => { const pa = n(v.priceA), sa = n(v.sizeA), pb = n(v.priceB), sb = n(v.sizeB); if (!pos(pa, sa, pb, sb)) return null; const a = r2((pa / sa) * 100), b = r2((pb / sb) * 100); return out(Math.min(a, b), a <= b ? 'Pack A is cheaper' : 'Pack B is cheaper', [`A: ${$(a)} per 100, B: ${$(b)} per 100.`]); } },
  { id: 'rentBySize', group: 'Money', title: 'Fair rent by room size', fields: [num('rent', 'Total rent ($)'), num('mine', 'Your room size (sq ft)'), { key: 'others', label: 'Other rooms’ sizes — one per line, or separated by semicolons', kind: 'text' }],
    run: (v) => { const r = n(v.rent), m = n(v.mine); const o = list(v.others).filter((x) => x > 0); if (!pos(r, m) || !o.length) return null; const share = r2((r * m) / (m + o.reduce((a, b) => a + b, 0))); return out(share, `${$(share)} for your room`, ['Proportional to bedroom size; adjust for private bathrooms.']); } },
  { id: 'utilitySplit', group: 'Money', title: 'Split a bill by days stayed', fields: [num('bill', 'Bill ($)'), num('myDays', 'Your days in the period'), num('allDays', 'Everyone’s days added up')],
    run: (v) => { const b = n(v.bill), m = n(v.myDays), a = n(v.allDays); if (!pos(b, m, a) || m > a) return null; const s = r2((b * m) / a); return out(s, `${$(s)} your share`); } },
  { id: 'discount', group: 'Money', title: 'Student discount value', fields: [num('price', 'Usual price ($)'), num('pct', 'Discount %'), num('uses', 'Times a year')],
    run: (v) => { const p = n(v.price), d = n(v.pct), u = n(v.uses); if (!pos(p, d, u) || d > 100) return null; const s = r2((p * d / 100) * u); return out(s, `${$(s)} saved a year`); } },
];

const GRADE: [number, string, number][] = [[93, 'A', 4], [90, 'A-', 3.7], [87, 'B+', 3.3], [83, 'B', 3], [80, 'B-', 2.7], [77, 'C+', 2.3], [73, 'C', 2], [70, 'C-', 1.7], [67, 'D+', 1.3], [60, 'D', 1], [0, 'F', 0]];
// Abramowitz–Stegun 7.1.26 approximation (error < 1.5e-7), enough for a percentile.
const erf = (x: number) => { const t = 1 / (1 + 0.3275911 * Math.abs(x)); const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x >= 0 ? y : -y; };
const STUDY: LifeTool[] = [
  { id: 'categoryAvg', group: 'Study', title: 'Category average (drop lowest)', fields: [{ key: 'scores', label: 'Scores — one per line, or separated by semicolons', kind: 'text' }, num('drop', 'Lowest scores dropped', '0')],
    run: (v) => { const s = list(v.scores).filter((x) => x >= 0).sort((a, b) => a - b); const d = Math.round(n(v.drop)); if (!nonneg(d) || s.length <= d) return null; const kept = s.slice(d); const a = r2(kept.reduce((x, y) => x + y, 0) / kept.length); return out(a, `${a}%`, [`${kept.length} scores counted.`]); } },
  { id: 'studyPerDay', group: 'Study', title: 'Study hours per day', fields: [num('hours', 'Total hours you need'), num('days', 'Days left')],
    run: (v) => { const h = n(v.hours), d = n(v.days); if (!pos(h, d)) return null; const p = r1(h / d); return out(p, `${p} h a day`, [], p > 6 ? 'warn' : undefined); } },
  { id: 'pomodoro', group: 'Study', title: 'Pomodoro plan', fields: [num('hours', 'Study time (hours)', '2')],
    run: (v) => { const h = n(v.hours); if (!pos(h)) return null; const p = Math.max(1, Math.round((h * 60) / 30)); return out(p, `${p} × 25 min focus`, ['5-minute breaks, and a longer 15–30 minute break every 4.']); } },
  { id: 'reading', group: 'Study', title: 'Reading time', fields: [num('pages', 'Pages'), num('wordsPerPage', 'Words per page', '300'), num('wpm', 'Reading speed (words/min)', '250')],
    run: (v) => { const p = n(v.pages), w = n(v.wordsPerPage), s = n(v.wpm); if (!pos(p, w, s)) return null; const m = Math.round((p * w) / s); return out(m, `${m} minutes`, ['Dense textbooks take 2–3× longer than this.']); } },
  { id: 'essayPace', group: 'Study', title: 'Essay pace', fields: [num('words', 'Word target'), num('written', 'Written so far', '0'), num('days', 'Days left')],
    run: (v) => { const w = n(v.words), s = Number.isFinite(n(v.written)) ? n(v.written) : 0, d = n(v.days); if (!pos(w, d) || !nonneg(s)) return null; const p = Math.ceil(Math.max(0, w - s) / d); return out(p, `${p} words a day`); } },
  { id: 'studyHours', group: 'Study', title: 'Weekly study hours for your credits', fields: [num('credits', 'Credits this term', '15')],
    note: 'US federal credit-hour definition: about 2 hours of outside work for every hour in class each week.',
    run: (v) => { const c = n(v.credits); if (!pos(c)) return null; return out(c * 2, `${c * 2}–${c * 3} hours outside class a week`, [`Plus about ${c} hours in class.`]); } },
  { id: 'letter', group: 'Study', title: 'Percent → letter grade', fields: [num('pct', 'Course percentage')],
    note: 'A common scale; your syllabus’s cutoffs win.',
    run: (v) => { const p = n(v.pct); if (!nonneg(p) || p > 110) return null; const g = GRADE.find(([c]) => p >= c)!; return out(g[2], g[1], [`${g[2].toFixed(1)} grade points.`]); } },
  { id: 'latePenalty', group: 'Study', title: 'Late penalty', fields: [num('score', 'Score before penalty (%)'), num('perDay', 'Penalty % per day', '10'), num('days', 'Days late')],
    run: (v) => { const s = n(v.score), p = n(v.perDay), d = n(v.days); if (!pos(s) || !nonneg(p, d)) return null; const f = r1(Math.max(0, s * (1 - (p * d) / 100))); return out(f, `${f}%`, [`${r1(s - f)} points lost.`], d > 0 ? 'warn' : undefined); } },
  { id: 'zscore', group: 'Study', title: 'Where you rank on an exam', fields: [num('score', 'Your score'), num('mean', 'Class average'), num('sd', 'Standard deviation')],
    run: (v) => { const s = n(v.score), m = n(v.mean), sd = n(v.sd); if (!nonneg(s, m) || !pos(sd)) return null; const z = (s - m) / sd; const pct = r1(50 * (1 + erf(z / Math.SQRT2))); return out(pct, `Better than ~${pct}% of the class`, [`z = ${r2(z)}, assuming a roughly normal spread.`]); } },
  { id: 'dropLowest', group: 'Study', title: 'Effect of dropping your lowest', fields: [{ key: 'scores', label: 'Scores — one per line, or separated by semicolons', kind: 'text' }],
    run: (v) => { const s = list(v.scores).filter((x) => x >= 0); if (s.length < 2) return null; const all = s.reduce((a, b) => a + b, 0) / s.length; const kept = [...s].sort((a, b) => a - b).slice(1); const d = r2(kept.reduce((a, b) => a + b, 0) / kept.length); return out(d, `${d}% with the lowest dropped`, [`${r2(all)}% without dropping.`]); } },
];

const GRAMS_PER_CUP: Record<string, [string, number]> = { rice: ['Uncooked rice', 185], flour: ['All-purpose flour', 120], sugar: ['Sugar', 200], oats: ['Rolled oats', 90], milk: ['Milk', 240], dal: ['Dry lentils (dal)', 190] };
const LIFE: LifeTool[] = [
  { id: 'wakeFor', group: 'Life', title: 'Wake-up time for class', fields: [{ key: 'classTime', label: 'Class starts (e.g. 8:00)', kind: 'text', default: '8:00' }, num('commute', 'Walk/bus to class (min)', '20'), num('ready', 'Getting ready (min)', '40')],
    run: (v) => { const c = hm(v.classTime), t = n(v.commute), r = n(v.ready); if (!Number.isFinite(c) || !nonneg(t, r)) return null; const w = (((c - (t + r) / 60) % 24) + 24) % 24; return out(r2(w), `Wake at ${clock(w)}`, ['For 8 hours of sleep, be asleep by ' + clock(w - 8) + '.']); } },
  { id: 'walkTime', group: 'Life', title: 'Walking time', fields: [num('km', 'Distance (km)')],
    run: (v) => { const k = n(v.km); if (!pos(k)) return null; const m = Math.round((k / 5) * 60); return out(m, `${m} minutes`, ['At an average 5 km/h. Add time on snow and ice.']); } },
  { id: 'busVsWalk', group: 'Life', title: 'Bus or walk?', fields: [num('walk', 'Walking time (min)'), num('wait', 'Expected bus wait (min)'), num('ride', 'Bus ride (min)')],
    run: (v) => { const w = n(v.walk), a = n(v.wait), r = n(v.ride); if (!pos(w) || !nonneg(a, r)) return null; const s = w - (a + r); return out(s, s > 0 ? `Bus saves ${s} min` : s < 0 ? `Walking is ${-s} min faster` : 'Same time'); } },
  { id: 'laundry', group: 'Life', title: 'Laundry cost per semester', fields: [num('loads', 'Loads a week', '1'), num('price', 'Wash + dry per load ($)'), num('weeks', 'Weeks', '15')],
    run: (v) => { const l = n(v.loads), p = n(v.price), w = n(v.weeks); if (!pos(l, p, w)) return null; const t = r2(l * p * w); return out(t, `${$(t)} a semester`); } },
  { id: 'groceryWeek', group: 'Life', title: 'Weekly grocery budget', fields: [num('monthly', 'Monthly food budget ($)')],
    run: (v) => { const m = n(v.monthly); if (!pos(m)) return null; const w = r2((m * 12) / 52); return out(w, `${$(w)} a week`); } },
  { id: 'coffee', group: 'Life', title: 'Coffee spend per year', fields: [num('cups', 'Bought coffees a day', '1'), num('price', 'Price each ($)')],
    run: (v) => { const c = n(v.cups), p = n(v.price); if (!pos(c, p)) return null; const y = Math.round(c * p * 365); return out(y, `${$(y)} a year`); } },
  { id: 'etToHome', group: 'Life', title: 'What time is it at home?', fields: [{ key: 'time', label: 'Your time (e.g. 9:30)', kind: 'text', default: '9:00' }, num('offset', 'Hours home is ahead (India vs US Eastern: 10.5 in winter, 9.5 in summer)', '10.5')],
    run: (v) => { const t = hm(v.time), o = n(v.offset); if (!Number.isFinite(t) || !Number.isFinite(o) || Math.abs(o) > 14) return null; const h = (((t + o) % 24) + 24) % 24; return out(r2(h), clock(h), [h >= 23 || h < 7 ? 'Late night at home: text instead of calling.' : 'Good time to call.']); } },
  { id: 'countdown', group: 'Life', title: 'Days until…', fields: [date('date', 'Date (YYYY-MM-DD)')],
    run: (v, { today }) => { const t = parseDate(today), d = parseDate(v.date ?? ''); if (!t || !d) return null; const k = days(t, d); return out(k, k >= 0 ? `${k} days` : `${-k} days ago`, [`${r1(k / 7)} weeks.`]); } },
  { id: 'windChill', group: 'Life', title: 'Wind chill', fields: [num('temp', 'Temperature (°F)'), num('wind', 'Wind speed (mph)')], source: 'https://www.weather.gov/safety/cold-wind-chill-chart',
    note: 'US National Weather Service formula; valid at 50°F or colder with wind of 3 mph or more.',
    run: (v) => { const t = n(v.temp), w = n(v.wind); if (!Number.isFinite(t) || !nonneg(w)) return null; if (t > 50 || w < 3) return out(t, `Feels like ${t}°F`, ['Wind chill only applies at 50°F or colder with wind of 3+ mph.']);
      const p = w ** 0.16; const c = r1(35.74 + 0.6215 * t - 35.75 * p + 0.4275 * t * p); return out(c, `Feels like ${c}°F`, [`${r1(((c - 32) * 5) / 9)}°C.`], c <= -18 ? 'bad' : c <= 15 ? 'warn' : undefined); } },
  { id: 'frostbite', group: 'Life', title: 'Frostbite risk', fields: [num('chill', 'Wind chill (°F)')], source: 'https://www.weather.gov/safety/cold-wind-chill-chart',
    note: 'Approximate times from the NWS wind chill chart.',
    run: (v) => { const c = n(v.chill); if (!Number.isFinite(c)) return null; const m = c > -18 ? 0 : c > -33 ? 30 : c > -48 ? 10 : 5; return out(m, m ? `Frostbite in ~${m} minutes` : 'Low frostbite risk', [m ? 'Cover all skin: hat, gloves, face cover.' : 'Still dress in layers.'], m ? 'bad' : 'good'); } },
  { id: 'shoeSize', group: 'Life', title: 'UK/India → US shoe size', fields: [num('uk', 'UK / India size'), { key: 'sex', label: 'Sizing', kind: 'choice', options: [['male', "Men's"], ['female', "Women's"]], default: 'male' }],
    note: 'Approximate; brands differ. Try shoes on when you can.',
    run: (v) => { const u = n(v.uk); if (!pos(u) || u > 20) return null; const us = u + (v.sex === 'female' ? 2 : 1); return out(us, `US ${us}`); } },
  { id: 'cupsToGrams', group: 'Life', title: 'Cups → grams', fields: [num('cups', 'Cups', '1'), { key: 'item', label: 'Ingredient', kind: 'choice', options: Object.entries(GRAMS_PER_CUP).map(([k, [l]]) => [k, l]), default: 'rice' }],
    run: (v) => { const c = n(v.cups); const it = GRAMS_PER_CUP[v.item]; if (!pos(c) || !it) return null; const g = Math.round(c * it[1]); return out(g, `${g} g`, [`About ${it[1]} g per US cup of ${it[0].toLowerCase()}.`]); } },
  { id: 'recipeScale', group: 'Life', title: 'Scale a recipe', fields: [num('qty', 'Amount in the recipe'), num('from', 'Recipe serves'), num('to', 'You want to serve')],
    run: (v) => { const q = n(v.qty), f = n(v.from), t = n(v.to); if (!pos(q, f, t)) return null; const s = r2((q * t) / f); return out(s, `${s}`, ['Use the same unit as the recipe.']); } },
  { id: 'dataUse', group: 'Life', title: 'Phone data for streaming', fields: [num('hours', 'Streaming hours a day', '1'), { key: 'quality', label: 'Quality', kind: 'choice', options: [['sd', 'Standard'], ['hd', 'HD']], default: 'sd' }],
    note: 'Roughly 1 GB an hour in standard definition and 3 GB in HD (typical video-service estimates).',
    run: (v) => { const h = n(v.hours); if (!nonneg(h)) return null; const g = Math.round(h * (v.quality === 'hd' ? 3 : 1) * 30); return out(g, `~${g} GB a month`, ['Download on campus Wi-Fi to save mobile data.']); } },
  { id: 'rideSplit', group: 'Life', title: 'Split a ride', fields: [num('fare', 'Fare ($)'), num('tip', 'Tip %', '15'), num('people', 'People', '2')],
    run: (v) => { const f = n(v.fare), t = n(v.tip), p = Math.round(n(v.people)); if (!pos(f, p) || !nonneg(t)) return null; const e = r2((f * (1 + t / 100)) / p); return out(e, `${$(e)} each`); } },
  { id: 'pizza', group: 'Life', title: 'Pizzas for an event', fields: [num('people', 'People'), num('slices', 'Slices per person', '3'), num('perPie', 'Slices per pizza', '8')],
    run: (v) => { const p = n(v.people), s = n(v.slices), k = n(v.perPie); if (!pos(p, s, k)) return null; const z = Math.ceil((p * s) / k); return out(z, `${z} pizzas`, ['Order one vegetarian pizza for every 3–4.']); } },
];

const TRAVEL: LifeTool[] = [
  { id: 'daysAbroad', group: 'Travel', title: 'Days outside the US', fields: [date('leave', 'Leaving (YYYY-MM-DD)'), date('back', 'Returning (YYYY-MM-DD)')], source: 'https://studyinthestates.dhs.gov/students/traveling-as-an-international-student',
    run: (v) => { const a = parseDate(v.leave ?? ''), b = parseDate(v.back ?? ''); if (!a || !b || b < a) return null; const d = days(a, b); return out(d, `${d} days away`, [d >= 150 ? 'Five months or more abroad can end your F-1 record: talk to your international office first.' : 'Under five months.'], d >= 150 ? 'bad' : 'good'); } },
  { id: 'passportLeft', group: 'Travel', title: 'Passport validity left', fields: [date('expiry', 'Passport expiry (YYYY-MM-DD)')],
    note: 'Renewing a passport abroad can take weeks; start well before it expires.',
    run: (v, { today }) => { const t = parseDate(today), e = parseDate(v.expiry ?? ''); if (!t || !e) return null; const m = (e.getUTCFullYear() - t.getUTCFullYear()) * 12 + (e.getUTCMonth() - t.getUTCMonth()) - (e.getUTCDate() < t.getUTCDate() ? 1 : 0); return out(m, m < 0 ? 'Expired' : `${m} months left`, [m < 12 ? 'Start the renewal soon.' : 'Fine for now.'], m < 6 ? 'bad' : m < 12 ? 'warn' : 'good'); } },
  { id: 'visaStamp', group: 'Travel', title: 'Visa stamp valid on return?', fields: [date('expiry', 'Visa stamp expiry'), date('back', 'Date you re-enter the US')], source: 'https://studyinthestates.dhs.gov/students/traveling-as-an-international-student',
    run: (v) => { const e = parseDate(v.expiry ?? ''), b = parseDate(v.back ?? ''); if (!e || !b) return null; const d = days(b, e); return out(d, d >= 0 ? 'Valid for re-entry' : 'Expired by then', [d >= 0 ? `${d} days to spare.` : 'You need a new visa appointment abroad before you can re-enter.'], d >= 0 ? 'good' : 'bad'); } },
  { id: 'bagSize', group: 'Travel', title: 'Checked bag size', fields: [num('l', 'Length (cm)'), num('w', 'Width (cm)'), num('h', 'Height (cm)')],
    note: 'Most airlines cap checked bags at 158 cm (62 in) length + width + height. Check yours.',
    run: (v) => { const l = n(v.l), w = n(v.w), h = n(v.h); if (!pos(l, w, h)) return null; const s = Math.round(l + w + h); return out(s, `${s} cm total`, [s <= 158 ? 'Within 158 cm.' : `${s - 158} cm over 158.`], s <= 158 ? 'good' : 'bad'); } },
  { id: 'layover', group: 'Travel', title: 'Is my connection long enough?', fields: [num('minutes', 'Layover (minutes)'), { key: 'kind', label: 'Connection', kind: 'choice', options: [['intl_dom', 'Arriving in the US, then domestic'], ['intl_intl', 'International → international'], ['dom_dom', 'Domestic → domestic']], default: 'intl_dom' }],
    note: 'A cautious rule of thumb: first US arrival needs immigration, customs and re-checking bags.',
    run: (v) => { const m = n(v.minutes); const need = ({ intl_dom: 120, intl_intl: 90, dom_dom: 60 } as Record<string, number>)[v.kind]; if (!pos(m) || !need) return null; const d = m - need; return out(d, d >= 0 ? 'Comfortable' : `Tight: ${-d} min short of ${need}`, [], d >= 0 ? 'good' : 'warn'); } },
  { id: 'jetLagDays', group: 'Travel', title: 'Jet-lag recovery', fields: [num('zones', 'Hours of time difference', '10.5'), { key: 'direction', label: 'Direction', kind: 'choice', options: [['east', 'Flying east'], ['west', 'Flying west']], default: 'east' }],
    note: 'The body clock shifts roughly an hour a day going east, a bit faster going west.',
    run: (v) => { const z = n(v.zones); if (!pos(z) || z > 14) return null; const d = Math.ceil(v.direction === 'west' ? z / 1.5 : z); return out(d, `~${d} days to adjust`, ['Get daylight at your destination’s morning; avoid long naps.']); } },
  { id: 'cashDeclare', group: 'Travel', title: 'Do I need to declare cash?', fields: [{ key: 'amounts', label: 'Cash, cheques and money orders in USD — one per line, or separated by semicolons (everyone travelling together)', kind: 'text' }], source: 'https://www.cbp.gov/travel/international-visitors/money-and-other-instruments',
    run: (v) => {
      // Unreadable input must never fall through to a verdict: a wrong "No
      // declaration needed" can cost a student the whole sum at the border.
      // runLife() drops non-finite values, so the error carries a finite 0 and
      // signals itself with tone 'bad' (no success path here uses 'bad').
      const { values, invalid } = parseAmountList(v.amounts);
      if (invalid.length) return out(0, 'Check the amounts', [`Could not read ${invalid.map((t) => `"${t}"`).join(', ')}. Put one amount on each line, or separate them with semicolons. Use commas only inside a number, as in 10,500.`], 'bad');
      if (values.some((x) => x < 0)) return out(0, 'Check the amounts', ['Amounts cannot be negative.'], 'bad');
      if (!values.length) return null;
      const t = Math.round(values.reduce((a, b) => a + b, 0));
      const must = t > 10000;
      return out(t, must ? 'Yes, declare it' : 'No declaration needed', [`Total ${$(t)}. More than $10,000 must be reported to CBP on FinCEN Form 105; carrying it is legal, not reporting it is not.`], must ? 'warn' : 'good');
    } },
  { id: 'bagFee', group: 'Travel', title: 'Overweight fee or extra bag?', fields: [num('overweight', 'Overweight fee ($)'), num('extraBag', 'Extra-bag fee ($)')],
    run: (v) => { const o = n(v.overweight), e = n(v.extraBag); if (!nonneg(o, e)) return null; return out(Math.min(o, e), o <= e ? 'Pay the overweight fee' : 'Take an extra bag', [`Saves ${$(Math.abs(o - e))}.`]); } },
  { id: 'leaveBy', group: 'Travel', title: 'When to leave for the airport', fields: [{ key: 'flight', label: 'Departure time (e.g. 21:00)', kind: 'text', default: '21:00' }, num('travel', 'Travel time to the airport (min)', '60'), { key: 'intl', label: 'International flight?', kind: 'choice', options: YN, default: 'yes' }],
    note: 'Airlines commonly advise arriving 3 hours before international and 2 hours before domestic flights.',
    run: (v) => { const f = hm(v.flight), t = n(v.travel); if (!Number.isFinite(f) || !nonneg(t)) return null; const l = (((f - t / 60 - (v.intl === 'yes' ? 3 : 2)) % 24) + 24) % 24; return out(r2(l), `Leave by ${clock(l)}`); } },
  { id: 'tripPerDay', group: 'Travel', title: 'Trip cost per day', fields: [num('total', 'Total trip cost ($)'), num('days', 'Days')],
    run: (v) => { const t = n(v.total), d = n(v.days); if (!pos(t, d)) return null; const p = r2(t / d); return out(p, `${$(p)} a day`); } },
];

// ---- Added tools: status dates, money abroad, safety, career. Same registry, same checks. ----
const iso = (d: Date) => d.toISOString().slice(0, 10);
const plus = (d: Date, k: number) => new Date(d.getTime() + k * DAY);
/** Calendar months later, clamped to the month's last day (Jan 31 + 1 month = Feb 28). */
const plusMonths = (d: Date, m: number) => { const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + m, 1)); x.setUTCDate(Math.min(d.getUTCDate(), new Date(Date.UTC(x.getUTCFullYear(), x.getUTCMonth() + 1, 0)).getUTCDate())); return x; };
const yn = (key: string, label: string, def = 'no'): LifeField => ({ key, label, kind: 'choice', options: YN, default: def });
const flagged = (v: Record<string, string>, rules: [string, string, string][]) => rules.filter(([k, bad]) => v[k] === bad).map(([, , msg]) => msg);
const plain = (x: number) => Math.round(x).toLocaleString('en-US');
const STATUS_SRC = 'https://studyinthestates.dhs.gov/students/maintaining-status';
const OPT_USCIS = 'https://www.uscis.gov/working-in-the-united-states/students-and-exchange-visitors/optional-practical-training-opt-for-f-1-students';
const ASK_DSO = 'General information, not legal advice. Your international office (DSO) decides your case.';

const STATUS: LifeTool[] = [
  { id: 'i20End', group: 'Status', title: 'I-20 end date', fields: [date('end', 'Program end date on your I-20')], source: STATUS_SRC,
    run: (v, { today }) => { const t = parseDate(today), e = parseDate(v.end ?? ''); if (!t || !e) return null; const d = days(t, e); return out(d, d < 0 ? 'Past your I-20 end date' : `${d} days left`, [d < 0 ? 'Talk to your international office today.' : 'Need more time? Ask your DSO for an extension before this date, not after.'], d < 0 ? 'bad' : d < 60 ? 'warn' : 'good'); } },
  { id: 'optWindow', group: 'Status', title: 'OPT filing window', fields: [date('end', 'Program end date')], source: OPT_USCIS,
    note: 'Post-completion OPT: file Form I-765 up to 90 days before and no later than 60 days after you complete your degree, and within 30 days of your DSO entering the recommendation.',
    run: (v, { today }) => { const t = parseDate(today), e = parseDate(v.end ?? ''); if (!t || !e) return null; const a = plus(e, -90), b = plus(e, 60); const left = days(t, b), opens = days(t, a); return out(left, `File ${iso(a)} to ${iso(b)}`, [left < 0 ? 'The window has closed.' : opens > 0 ? `Opens in ${opens} days.` : `Open now: ${left} days left.`], left < 0 ? 'bad' : left < 30 ? 'warn' : 'good'); } },
  { id: 'optUnemployed', group: 'Status', title: 'OPT unemployment days', fields: [date('start', 'OPT start date on your EAD'), num('worked', 'Days employed since then', '0'), yn('stem', 'On the STEM OPT extension?')], source: 'https://studyinthestates.dhs.gov/sevis-help-hub/student-records/fm-student-employment/f-1-optional-practical-training-opt',
    note: 'Post-completion OPT allows 90 days of unemployment in total; the STEM extension raises the total to 150. Your SEVIS record is the official count.',
    run: (v, { today }) => { const t = parseDate(today), s = parseDate(v.start ?? ''); const w = n(v.worked); if (!t || !s || t < s || !nonneg(w)) return null; const gone = days(s, t); if (w > gone) return null; const cap = v.stem === 'yes' ? 150 : 90; const left = cap - (gone - w); return out(left, left >= 0 ? `${left} of ${cap} days left` : `${-left} days over the limit`, [`${gone - w} unemployment days used.`], left < 0 ? 'bad' : left <= 30 ? 'warn' : 'good'); } },
  { id: 'stemReports', group: 'Status', title: 'STEM OPT report dates', fields: [date('start', 'STEM OPT start date')], source: 'https://studyinthestates.dhs.gov/stem-opt-hub/for-students/students-stem-opt-reporting-requirements',
    note: 'Validate your record with your DSO every six months. Self-evaluations on Form I-983 are due within 10 days of the 12-month point and of the end of training.',
    run: (v, { today }) => { const t = parseDate(today), s = parseDate(v.start ?? ''); if (!t || !s) return null; const due = [6, 12, 18, 24].map((m) => ({ d: plusMonths(s, m), what: m === 12 ? 'validation + first self-evaluation' : m === 24 ? 'final validation + final self-evaluation' : 'validation' })); const next = due.find((x) => x.d >= t); return out(next ? days(t, next.d) : -1, next ? `Next: ${iso(next.d)}` : 'All report dates have passed', due.map((x) => `${iso(x.d)}: ${x.what}`), next && days(t, next.d) <= 14 ? 'warn' : undefined); } },
  { id: 'travelSignature', group: 'Status', title: 'Is my travel signature still valid?', fields: [date('signed', 'Date your DSO signed the I-20'), date('back', 'Date you re-enter the US'), yn('opt', 'On OPT?')], source: 'https://studyinthestates.dhs.gov/students/traveling-as-an-international-student',
    note: 'The signature must be less than a year old when you re-enter. On OPT, schools commonly ask for one less than 6 months old: confirm with your DSO.',
    run: (v) => { const s = parseDate(v.signed ?? ''), b = parseDate(v.back ?? ''); if (!s || !b || b < s) return null; const d = days(b, plusMonths(s, v.opt === 'yes' ? 6 : 12)); return out(d, d >= 0 ? 'Signature still valid' : 'Get a new signature first', [d >= 0 ? `${d} days to spare.` : 'Ask your international office a few weeks before you leave.'], d >= 0 ? 'good' : 'bad'); } },
  { id: 'addressTimer', group: 'Status', title: 'Address change deadline', fields: [date('moved', 'Date you moved')], source: STATUS_SRC,
    run: (v, { today }) => { const t = parseDate(today), m = parseDate(v.moved ?? ''); if (!t || !m) return null; const by = plus(m, 10); const d = days(t, by); return out(d, d >= 0 ? `Report by ${iso(by)}` : `${-d} days late`, [d >= 0 ? `${d} days left. Update it in your school portal.` : 'Update your address in the school portal now and tell your DSO.'], d < 0 ? 'bad' : d <= 3 ? 'warn' : 'good'); } },
  { id: 'statusAudit', group: 'Status', title: 'Status self-check', fields: [yn('fullTime', 'Enrolled full-time this term?', 'yes'), yn('online', 'More than one online class counting toward full-time?'), yn('work', 'Any work without authorization (including freelance)?'), yn('address', 'Address up to date with your school?', 'yes'), yn('i20', 'I-20 end date still in the future?', 'yes')], source: STATUS_SRC, note: ASK_DSO,
    run: (v) => { const f = flagged(v, [['fullTime', 'no', 'Below full-time without an approved Reduced Course Load.'], ['online', 'yes', 'Only one online class (3 credits) counts toward full-time.'], ['work', 'yes', 'Unauthorized work is the hardest problem to fix: stop and get advice.'], ['address', 'no', 'Report a new address within 10 days of moving.'], ['i20', 'no', 'Your I-20 has ended: contact your DSO today.']]); return out(f.length, f.length ? `${f.length} to raise with your DSO` : 'No red flags', f, f.length ? 'bad' : 'good'); } },
  { id: 'creditGuard', group: 'Status', title: 'Can I drop this class?', fields: [num('credits', 'Credits you are registered for'), num('drop', 'Credits you want to drop'), { key: 'level', label: 'Level', kind: 'choice', options: [['ug', 'Undergraduate'], ['grad', 'Graduate']], default: 'ug' }], source: 'https://www.ecfr.gov/current/title-8/chapter-I/subchapter-B/part-214/section-214.2#p-214.2(f)(6)',
    run: (v) => { const c = n(v.credits), d = n(v.drop); if (!pos(c) || !nonneg(d) || d > c) return null; const left = c - d; if (v.level === 'grad') return out(left, `${left} credits left`, ['Graduate full-time load is set by your school: check before you drop.'], 'warn'); return out(left, left >= 12 ? `${left} credits: still full-time` : `${left} credits: below full-time`, [left >= 12 ? 'Undergraduates need at least 12 credit hours a term.' : 'Do not drop until your DSO approves a Reduced Course Load.'], left >= 12 ? 'good' : 'bad'); } },
  { id: 'cptCheck', group: 'Status', title: 'CPT readiness', fields: [yn('year', 'Completed one full academic year?', 'yes'), yn('required', 'Is the training required for every student in your program?'), yn('authorized', 'CPT authorization on your I-20 for these dates?')], source: 'https://www.uscis.gov/working-in-the-united-states/students-and-exchange-visitors/students-and-employment',
    note: 'Aug 2026 SEVP guidance narrowed CPT and is being challenged in court; your school’s current policy decides. ' + ASK_DSO,
    run: (v) => { const f = flagged(v, [['year', 'no', 'CPT usually needs one academic year first (some graduate programs differ).'], ['required', 'no', 'Many schools now approve CPT only for training the program requires.'], ['authorized', 'no', 'You must hold the authorization before your first day of work.']]); return out(f.length, f.length ? 'Not yet' : 'Looks ready', f, f.length ? 'warn' : 'good'); } },
  { id: 'eadStart', group: 'Status', title: 'Can I start work on this date?', fields: [date('job', 'Job start date'), date('ead', 'Start date on your EAD'), yn('card', 'EAD card in your hand?')], source: OPT_USCIS,
    run: (v) => { const j = parseDate(v.job ?? ''), e = parseDate(v.ead ?? ''); if (!j || !e) return null; const d = days(e, j); const ok = d >= 0 && v.card === 'yes'; return out(d, ok ? 'OK to start' : 'Do not start yet', [d < 0 ? `The job starts ${-d} days before your EAD does: ask to move the start date.` : v.card === 'yes' ? 'Report the employer to your DSO within 10 days.' : 'Wait until you hold the card and its start date has arrived.'], ok ? 'good' : 'bad'); } },
];

const MONEY_MORE: LifeTool[] = [
  { id: 'remit', group: 'Money', title: 'Compare two money transfers', fields: [num('send', 'Amount you send (home currency)'), num('rateA', 'Service A rate (home currency per $1)'), num('feeA', 'Service A fee (home currency)', '0'), num('rateB', 'Service B rate'), num('feeB', 'Service B fee', '0')], source: 'https://www.consumerfinance.gov/consumer-tools/money-transfers/',
    run: (v) => { const s = n(v.send), ra = n(v.rateA), fa = n(v.feeA), rb = n(v.rateB), fb = n(v.feeB); if (!pos(s, ra, rb) || !nonneg(fa, fb) || fa >= s || fb >= s) return null; const a = r2((s - fa) / ra), b = r2((s - fb) / rb); return out(Math.max(a, b), a === b ? 'Same amount arrives' : a > b ? `A delivers ${$(a - b)} more` : `B delivers ${$(b - a)} more`, [`A: ${$(a)} arrives. B: ${$(b)} arrives.`]); } },
  // ponytail: simple interest added to the balance during the moratorium; lenders differ (some compound, some bill interest monthly). Use the lender's schedule for real numbers.
  { id: 'loanEmi', group: 'Money', title: 'Education loan EMI', fields: [num('amount', 'Loan amount (home currency)'), num('rate', 'Interest rate % a year'), num('years', 'Repayment years'), num('wait', 'Months before repayment starts', '0')],
    note: 'An estimate: interest during the study period is added to the loan. Your lender’s schedule is the real figure.',
    run: (v) => { const p = n(v.amount), a = n(v.rate), y = n(v.years), w = n(v.wait); if (!pos(p, y) || !nonneg(a, w) || y > 40) return null; const r = a / 1200, k = y * 12; const owed = p * (1 + r * w); const emi = r ? (owed * r) / (1 - Math.pow(1 + r, -k)) : owed / k; return out(Math.round(emi), `${plain(emi)} a month`, [`Owed when repayment starts: ${plain(owed)}.`, `Total interest: ${plain(emi * k - p)}.`]); } },
  { id: 'tuitionPlan', group: 'Money', title: 'Tuition payment plan', fields: [num('bill', 'Term bill ($)'), num('parts', 'Number of payments', '4'), num('fee', 'Plan enrolment fee ($)', '0')],
    run: (v) => { const b = n(v.bill), k = n(v.parts), f = n(v.fee); if (!pos(b, k) || !nonneg(f) || !Number.isInteger(k)) return null; const each = r2((b + f) / k); return out(each, `${$(each)} per payment`, f ? [`The plan costs ${$(f)} more than paying at once.`] : []); } },
  { id: 'ficaRefund', group: 'Money', title: 'FICA taken by mistake', fields: [num('wages', 'Wages FICA was taken from ($)')], source: 'https://www.irs.gov/individuals/international-taxpayers/foreign-student-liability-for-social-security-and-medicare-taxes',
    note: 'Only if you are a nonresident for tax (usually your first 5 calendar years as F-1). Ask your employer for the refund first.',
    run: (v) => { const w = n(v.wages); if (!pos(w)) return null; const x = r2(w * 0.0765); return out(x, `About ${$(x)} to ask back`, ['Social Security 6.2% + Medicare 1.45%.']); } },
  { id: 'homeBudget', group: 'Money', title: 'Monthly spend in home currency', fields: [num('spend', 'Monthly spend ($)'), num('rate', 'Rate (home currency per $1)'), num('budget', 'Monthly budget (home currency)')],
    run: (v) => { const s = n(v.spend), r = n(v.rate), b = n(v.budget); if (!pos(s, r, b)) return null; const d = Math.round(b - s * r); return out(d, d >= 0 ? `${plain(d)} under budget` : `${plain(-d)} over budget`, [`You spend ${plain(s * r)} a month.`], d >= 0 ? 'good' : 'bad'); } },
  { id: 'monthOne', group: 'Money', title: 'First-month cost', fields: [num('deposit', 'Security deposit ($)', '0'), num('rent', 'First month’s rent ($)'), num('setup', 'Bedding, kitchen, furniture ($)', '0'), num('phone', 'Phone plan ($)', '0'), num('food', 'Groceries ($)', '0'), num('other', 'Transport and other ($)', '0')],
    note: 'Use your own quotes: costs differ a lot by city.',
    run: (v) => { const xs = ['deposit', 'rent', 'setup', 'phone', 'food', 'other'].map((k) => n(v[k])); if (!nonneg(...xs) || !pos(xs[1])) return null; const t = r2(xs.reduce((a, b) => a + b, 0)); return out(t, $(t), [`${$(t - xs[1])} of this is one-off or first-month only.`]); } },
  { id: 'evenSplit', group: 'Money', title: 'Split rent and utilities evenly', fields: [num('rent', 'Rent ($)'), num('utilities', 'Utilities ($)', '0'), num('people', 'People', '2')],
    run: (v) => { const r = n(v.rent), u = n(v.utilities), p = n(v.people); if (!pos(r, p) || !nonneg(u) || !Number.isInteger(p)) return null; const s = r2((r + u) / p); return out(s, `${$(s)} each`); } },
  { id: 'taxForms', group: 'Money', title: 'Which tax forms do I file?', fields: [yn('income', 'Any US income last year (job, taxable scholarship)?')], source: 'https://www.irs.gov/individuals/international-taxpayers/taxation-of-nonresident-aliens',
    note: 'Assumes you are a nonresident for tax (usually your first 5 calendar years as F-1). See the Taxes checklist.',
    run: (v) => (v.income === 'yes' ? out(2, 'Form 8843 + Form 1040-NR', ['Due April 15 if you had wages.', 'Most states want a state return too.']) : v.income === 'no' ? out(1, 'Form 8843 only', ['Due June 15, even with zero income.']) : null) },
];

const SAFETY: LifeTool[] = [
  { id: 'rentScam', group: 'Safety', title: 'Is this rental listing a scam?', fields: [yn('payFirst', 'Asked to pay before you see it or sign a lease?'), yn('method', 'Payment by wire, gift card, crypto or payment app?'), yn('cheap', 'Rent far below similar places?'), yn('away', 'Owner says they are abroad and cannot show it?'), yn('rush', 'Pushed to decide today?')], source: 'https://consumer.ftc.gov/articles/rental-listing-scams',
    run: (v) => { const k = ['payFirst', 'method', 'cheap', 'away', 'rush'].filter((x) => v[x] === 'yes').length; return out(k, k === 0 ? 'No warning signs' : k === 1 ? '1 warning sign' : `${k} warning signs: walk away`, [k ? 'Never pay a deposit for a place you (or someone you trust) have not seen.' : 'Still read the lease before paying anything.'], k >= 2 ? 'bad' : k ? 'warn' : 'good'); } },
  { id: 'realOrScam', group: 'Safety', title: 'Is this call or message real?', fields: [yn('pay', 'Demands payment by gift card, wire, crypto or payment app?'), yn('threat', 'Threatens arrest or deportation unless you act now?'), yn('secret', 'Tells you to stay on the line or keep it secret?'), yn('personal', 'Asks for your SSN, passport or bank details?')], source: 'https://consumer.ftc.gov/articles/how-avoid-government-impersonation-scam',
    note: 'No government agency will demand you wire money or pay with gift cards, cryptocurrency or a payment app (FTC).',
    run: (v) => { const k = ['pay', 'threat', 'secret', 'personal'].filter((x) => v[x] === 'yes').length; return out(k, v.pay === 'yes' || k >= 2 ? 'Scam: hang up' : k ? 'Suspicious' : 'No warning signs', [k ? 'Hang up. Call your international office on the number from the school website, not one the caller gives.' : 'Unsure? Contact the agency yourself through its official website.'], v.pay === 'yes' || k >= 2 ? 'bad' : k ? 'warn' : 'good'); } },
];

const CAREER: LifeTool[] = [
  { id: 'resumeCheck', group: 'Career', title: 'US resume check', fields: [yn('photo', 'Has a photo?'), yn('personal', 'Lists age, marital status, religion or passport number?'), yn('long', 'Longer than one page?'), yn('numbers', 'Bullets start with a verb and include results?', 'yes')],
    note: 'Common US convention for students and new graduates; your career centre’s advice wins.',
    run: (v) => { const f = flagged(v, [['photo', 'yes', 'Remove the photo.'], ['personal', 'yes', 'Remove personal details: name, email, phone, city and LinkedIn are enough.'], ['long', 'yes', 'Cut to one page.'], ['numbers', 'no', 'Rewrite bullets as action + result, with a number where you can.']]); return out(f.length, f.length ? `${f.length} to fix` : 'Ready to send', f, f.length ? 'warn' : 'good'); } },
  { id: 'pitch', group: 'Career', title: 'Career fair introduction', fields: [{ key: 'name', label: 'Your name', kind: 'text' }, { key: 'degree', label: 'Degree and year (e.g. second-year MS in Data Science)', kind: 'text' }, { key: 'skill', label: 'One thing you built or did', kind: 'text' }, { key: 'want', label: 'What you are looking for', kind: 'text' }],
    note: 'Say it out loud in under 30 seconds.',
    run: (v) => { const [a, b, c, d] = ['name', 'degree', 'skill', 'want'].map((k) => (v[k] ?? '').trim().slice(0, 120)); if (!a || !b || !c || !d) return null; const text = `Hi, I’m ${a}, a ${b}. I ${c}, and I’m looking for ${d}.`; return out(text.split(/\s+/).length, text, [`${text.split(/\s+/).length} words.`]); } },
];

const STUDY_MORE: LifeTool[] = [
  { id: 'integrityCheck', group: 'Study', title: 'Is this allowed? (academic integrity)', fields: [yn('copy', 'Using someone’s words or code without citing them?'), yn('share', 'Sharing answers for individual work?'), yn('reuse', 'Reusing your own old paper without permission?'), yn('ai', 'Using an AI tool the syllabus does not allow?')],
    note: 'US universities treat each of these as a violation unless the instructor says otherwise. Your syllabus and honor code decide.',
    run: (v) => { const k = ['copy', 'share', 'reuse', 'ai'].filter((x) => v[x] === 'yes').length; return out(k, k ? 'Ask your instructor first' : 'You’re fine', [k ? 'Penalties can include failing the course or suspension, which can affect your status.' : 'When unsure, cite it or ask.'], k ? 'bad' : 'good'); } },
];

const MONEY_PLAN: LifeTool[] = [
  { id: 'fundsProof', group: 'Money', title: 'Financial proof for your visa', fields: [num('savings', 'Family savings ($)', '0'), num('loan', 'Sanctioned education loan ($)', '0'), num('scholarship', 'Scholarship or assistantship ($)', '0'), num('other', 'Other sponsors ($)', '0'), num('need', 'First-year amount on your I-20 ($)')],
    note: 'Carry a document for every line: bank statements, loan sanction letter, award letter, sponsor affidavit.',
    run: (v) => { const xs = ['savings', 'loan', 'scholarship', 'other'].map((k) => n(v[k])); const need = n(v.need); if (!nonneg(...xs) || !pos(need)) return null; const have = xs.reduce((a, b) => a + b, 0); const g = r2(have - need); return out(g, g >= 0 ? `${$(g)} above the I-20 amount` : `${$(-g)} short`, [`You can show ${$(have)} against ${$(need)}.`], g >= 0 ? 'good' : 'bad'); } },
  { id: 'loanTranches', group: 'Money', title: 'Loan disbursements so far', fields: [{ key: 'amounts', label: 'Each disbursement in USD — one per line, or separated by semicolons', kind: 'text' }, { key: 'rates', label: 'Rate on each day (home currency per $1), same order', kind: 'text' }],
    run: (v) => { const a = list(v.amounts).filter((x) => x > 0), r = list(v.rates).filter((x) => x > 0); if (!a.length || a.length !== r.length) return null; const usd = a.reduce((x, y) => x + y, 0); const home = a.reduce((x, y, i) => x + y * r[i], 0); return out(Math.round(home), `${plain(home)} borrowed in home currency`, [`${$(usd)} disbursed at an average rate of ${r2(home / usd)}.`]); } },
  { id: 'rateLog', group: 'Money', title: 'Exchange-rate watch', fields: [{ key: 'seen', label: 'Rates you have seen (home currency per $1) — one per line, or separated by semicolons', kind: 'text' }, num('target', 'Rate you are waiting for')],
    note: 'Lower is better when you are buying dollars. Nobody can predict rates; do not delay a tuition deadline for one.',
    run: (v) => { const s = list(v.seen).filter((x) => x > 0), t = n(v.target); if (!s.length || !pos(t)) return null; const best = Math.min(...s), last = s[s.length - 1]; return out(best, last <= t ? 'Target reached' : `${r2(last - t)} above your target`, [`Best so far ${best}, latest ${last}.`], last <= t ? 'good' : undefined); } },
  { id: 'settleUp', group: 'Money', title: 'Roommates: who owes whom', fields: [{ key: 'paid', label: 'What each person paid this month — one per line, or separated by semicolons', kind: 'text' }],
    note: 'Person 1 is the first number you typed.',
    run: (v) => { const p = list(v.paid).filter((x) => x >= 0); if (p.length < 2) return null; const share = p.reduce((a, b) => a + b, 0) / p.length; return out(r2(share), `${$(share)} each`, p.map((x, i) => { const d = r2(x - share); return `Person ${i + 1} ${d > 0 ? `gets back ${$(d)}` : d < 0 ? `pays ${$(-d)}` : 'is even'}.`; })); } },
  { id: 'cashFlow', group: 'Money', title: 'Semester cash flow', fields: [num('start', 'Money you start with ($)'), num('income', 'Income per month ($)', '0'), num('costs', 'Living costs per month ($)'), num('tuition', 'Tuition bill ($)', '0'), num('tuitionMonth', 'Month the bill is due (1 = first month)', '1'), num('months', 'Months to plan', '5')],
    run: (v) => { const s = n(v.start), i = n(v.income), c = n(v.costs), t = n(v.tuition), tm = n(v.tuitionMonth), m = n(v.months); if (!nonneg(s, i, t) || !pos(c, tm, m) || !Number.isInteger(m) || !Number.isInteger(tm) || m > 24) return null; let bal = s, low = s, lowAt = 0, short = 0; for (let k = 1; k <= m; k++) { bal += i - c - (k === tm ? t : 0); if (bal < low) { low = bal; lowAt = k; } if (bal < 0 && !short) short = k; } return out(r2(bal), short ? `You run short in month ${short}` : `${$(bal)} left after ${m} months`, [`Lowest point: ${low < 0 ? '-' : ''}${$(Math.abs(low))}${lowAt ? ` in month ${lowAt}` : ' at the start'}.`], short ? 'bad' : low < c ? 'warn' : 'good'); } },
];

const CAREER_MORE: LifeTool[] = [
  { id: 'offerCompare', group: 'Career', title: 'Compare two job offers', fields: [num('salaryA', 'Offer A salary ($/year)'), num('costA', 'City A living costs ($/month)'), yn('sponsorA', 'A says it will sponsor a work visa?'), num('salaryB', 'Offer B salary ($/year)'), num('costB', 'City B living costs ($/month)'), yn('sponsorB', 'B says it will sponsor a work visa?')],
    note: 'Before tax, using your own cost estimates. Get any sponsorship promise in writing.',
    run: (v) => { const sa = n(v.salaryA), ca = n(v.costA), sb = n(v.salaryB), cb = n(v.costB); if (!pos(sa, ca, sb, cb)) return null; const a = sa - ca * 12, b = sb - cb * 12; const d = Math.round(a - b); const lines = [`A leaves ${$(a)} a year, B leaves ${$(b)}.`]; if (v.sponsorA !== v.sponsorB) lines.push(`Only ${v.sponsorA === 'yes' ? 'A' : 'B'} offers sponsorship, which can matter more than the money.`); return out(d, d === 0 ? 'Same after costs' : `${d > 0 ? 'A' : 'B'} leaves ${$(Math.abs(d))} more a year`, lines); } },
  { id: 'jobPace', group: 'Career', title: 'Job search pace on OPT', fields: [num('days', 'Unemployment days you have left'), num('perOffer', 'Applications you expect per offer', '100')],
    note: 'Aims for an offer by the halfway point, leaving the rest for interviews and a start date. Your own numbers; nothing here is a prediction.',
    run: (v) => { const d = n(v.days), a = n(v.perOffer); if (!pos(d, a) || d > 150) return null; const weeks = Math.max(1, Math.floor(d / 14)); const per = Math.ceil(a / weeks); return out(per, `${per} applications a week`, [`${weeks} week${weeks === 1 ? '' : 's'} to the halfway point.`], per > 40 ? 'warn' : undefined); } },
];

export const LIFE_KIT: LifeTool[] = [...STATUS, ...MONEY, ...MONEY_MORE, ...MONEY_PLAN, ...STUDY, ...STUDY_MORE, ...LIFE, ...TRAVEL, ...SAFETY, ...CAREER, ...CAREER_MORE];
export const LIFE_GROUPS: LifeGroup[] = ['Status', 'Money', 'Study', 'Life', 'Travel', 'Safety', 'Career'];
const BY_ID: Record<string, LifeTool> = Object.fromEntries(LIFE_KIT.map((t) => [t.id, t]));
/** Runs a tool by id. Unknown ids, bad input or an internal error all return null, never throw. */
export function runLife(id: string, values: Record<string, string>, ctx: { today: string }): LifeOut | null {
  const t = BY_ID[id]; if (!t) return null;
  try { const r = t.run(values, ctx); return r && Number.isFinite(r.value) ? r : null; } catch { return null; }
}
