/**
 * Life kit: 50 offline tools for money, study, daily life and travel, in one typed registry.
 * Pure; checked by lib/lifeKit.check.ts (written first, ECC TDD). app/life-kit.tsx renders any tool generically.
 */
import { parseDate } from './deadlines.ts';

export type LifeGroup = 'Money' | 'Study' | 'Life' | 'Travel';
export type LifeField = { key: string; label: string; kind: 'num' | 'text' | 'choice' | 'date'; options?: [string, string][]; default?: string };
export type LifeOut = { big: string; lines: string[]; value: number; tone?: 'good' | 'warn' | 'bad' };
export type LifeTool = { id: string; group: LifeGroup; title: string; fields: LifeField[]; note?: string; source?: string; run: (v: Record<string, string>, ctx: { today: string }) => LifeOut | null };

const n = (x: string | undefined) => { if (x === undefined || x.trim() === '') return NaN; const y = Number(x.replace(/[,$\s]/g, '')); return Number.isFinite(y) ? y : NaN; };
const list = (x: string | undefined) => (x ?? '').split(/[,;\s]+/).map((s) => n(s)).filter((y) => Number.isFinite(y));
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
  { id: 'subscriptions', group: 'Money', title: 'Subscriptions per year', fields: [{ key: 'list', label: 'Monthly prices, comma separated', kind: 'text' }],
    run: (v) => { const xs = list(v.list).filter((x) => x >= 0); if (!xs.length) return null; const y = r2(xs.reduce((a, b) => a + b, 0) * 12); return out(y, `${$(y)} a year`, ['Many services have student pricing; check before renewing.']); } },
  { id: 'unitPrice', group: 'Money', title: 'Which pack is cheaper', fields: [num('priceA', 'Pack A price ($)'), num('sizeA', 'Pack A size (g or ml)'), num('priceB', 'Pack B price ($)'), num('sizeB', 'Pack B size (g or ml)')],
    run: (v) => { const pa = n(v.priceA), sa = n(v.sizeA), pb = n(v.priceB), sb = n(v.sizeB); if (!pos(pa, sa, pb, sb)) return null; const a = r2((pa / sa) * 100), b = r2((pb / sb) * 100); return out(Math.min(a, b), a <= b ? 'Pack A is cheaper' : 'Pack B is cheaper', [`A: ${$(a)} per 100, B: ${$(b)} per 100.`]); } },
  { id: 'rentBySize', group: 'Money', title: 'Fair rent by room size', fields: [num('rent', 'Total rent ($)'), num('mine', 'Your room size (sq ft)'), { key: 'others', label: 'Other rooms’ sizes, comma separated', kind: 'text' }],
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
  { id: 'categoryAvg', group: 'Study', title: 'Category average (drop lowest)', fields: [{ key: 'scores', label: 'Scores, comma separated', kind: 'text' }, num('drop', 'Lowest scores dropped', '0')],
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
  { id: 'dropLowest', group: 'Study', title: 'Effect of dropping your lowest', fields: [{ key: 'scores', label: 'Scores, comma separated', kind: 'text' }],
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
  { id: 'cashDeclare', group: 'Travel', title: 'Do I need to declare cash?', fields: [{ key: 'amounts', label: 'Cash and cheques in USD, comma separated (everyone in your family travelling together)', kind: 'text' }], source: 'https://www.cbp.gov/travel/international-visitors/money-and-other-instruments',
    run: (v) => { const xs = list(v.amounts).filter((x) => x >= 0); if (!xs.length) return null; const t = Math.round(xs.reduce((a, b) => a + b, 0)); return out(t, t > 10000 ? 'Yes, declare it' : 'No declaration needed', [`Total ${$(t)}. Over $10,000 must be reported to CBP; carrying it is legal, not reporting it is not.`], t > 10000 ? 'warn' : 'good'); } },
  { id: 'bagFee', group: 'Travel', title: 'Overweight fee or extra bag?', fields: [num('overweight', 'Overweight fee ($)'), num('extraBag', 'Extra-bag fee ($)')],
    run: (v) => { const o = n(v.overweight), e = n(v.extraBag); if (!nonneg(o, e)) return null; return out(Math.min(o, e), o <= e ? 'Pay the overweight fee' : 'Take an extra bag', [`Saves ${$(Math.abs(o - e))}.`]); } },
  { id: 'leaveBy', group: 'Travel', title: 'When to leave for the airport', fields: [{ key: 'flight', label: 'Departure time (e.g. 21:00)', kind: 'text', default: '21:00' }, num('travel', 'Travel time to the airport (min)', '60'), { key: 'intl', label: 'International flight?', kind: 'choice', options: YN, default: 'yes' }],
    note: 'Airlines commonly advise arriving 3 hours before international and 2 hours before domestic flights.',
    run: (v) => { const f = hm(v.flight), t = n(v.travel); if (!Number.isFinite(f) || !nonneg(t)) return null; const l = (((f - t / 60 - (v.intl === 'yes' ? 3 : 2)) % 24) + 24) % 24; return out(r2(l), `Leave by ${clock(l)}`); } },
  { id: 'tripPerDay', group: 'Travel', title: 'Trip cost per day', fields: [num('total', 'Total trip cost ($)'), num('days', 'Days')],
    run: (v) => { const t = n(v.total), d = n(v.days); if (!pos(t, d)) return null; const p = r2(t / d); return out(p, `${$(p)} a day`); } },
];

export const LIFE_KIT: LifeTool[] = [...MONEY, ...STUDY, ...LIFE, ...TRAVEL];
export const LIFE_GROUPS: LifeGroup[] = ['Money', 'Study', 'Life', 'Travel'];
const BY_ID: Record<string, LifeTool> = Object.fromEntries(LIFE_KIT.map((t) => [t.id, t]));
/** Runs a tool by id. Unknown ids, bad input or an internal error all return null, never throw. */
export function runLife(id: string, values: Record<string, string>, ctx: { today: string }): LifeOut | null {
  const t = BY_ID[id]; if (!t) return null;
  try { const r = t.run(values, ctx); return r && Number.isFinite(r.value) ? r : null; } catch { return null; }
}
