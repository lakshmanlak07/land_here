/**
 * Student toolkit: 13 offline calculators for F-1 students. Pure; checked by lib/studentTools.check.ts.
 * Rules that come from regulation carry `source`; everything else is arithmetic on what the user enters.
 */
import { parseDate } from './deadlines.ts';

const DAY = 864e5;
const iso = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * DAY);
const r2 = (x: number) => Math.round(x * 100) / 100;
const fin = (...xs: number[]) => xs.every((x) => Number.isFinite(x));

export const TOOL_SOURCES = {
  exempt: 'https://www.irs.gov/individuals/international-taxpayers/exempt-individual-who-is-a-student',
  opt: 'https://www.uscis.gov/working-in-the-united-states/students-and-exchange-visitors/optional-practical-training-opt-for-f-1-students',
  unemployment: 'https://studyinthestates.dhs.gov/sevis-help-hub/student-records/fm-student-employment/f-1-optional-practical-training-opt',
  travel: 'https://studyinthestates.dhs.gov/students/traveling-as-an-international-student',
  fullTime: 'https://www.ecfr.gov/current/title-8/chapter-I/subchapter-B/part-214/section-214.2#p-214.2(f)(6)',
  utilization: 'https://www.consumerfinance.gov/ask-cfpb/what-is-a-credit-utilization-rate-en-1997/',
} as const;

// 1. Tax residency (exempt-individual years) --------------------------------
/** F/J/M/Q students are exempt for any part of 5 calendar years (lifetime, counting earlier F/J years). */
export function taxResidency(firstYear: number, priorStudentYears = 0, thisYear = new Date().getUTCFullYear()):
  { lastExemptYear: number; status: 'nonresident' | 'may_be_resident'; exemptYearsLeft: number } | null {
  if (!Number.isInteger(firstYear) || firstYear < 1990 || firstYear > 2100 || !Number.isInteger(priorStudentYears) || priorStudentYears < 0 || priorStudentYears > 5) return null;
  const lastExemptYear = firstYear + 4 - priorStudentYears;
  return { lastExemptYear, status: thisYear <= lastExemptYear ? 'nonresident' : 'may_be_resident', exemptYearsLeft: Math.max(0, lastExemptYear - thisYear + 1) };
}
/** Form 8843 alone (no US income) is due June 15; with wages, 1040-NR + 8843 are due April 15 of the next year. */
export function taxDeadline(taxYear: number, hadWages: boolean): string | null {
  if (!Number.isInteger(taxYear) || taxYear < 1990) return null;
  return `${taxYear + 1}-${hadWages ? '04-15' : '06-15'}`;
}

// 2. OPT filing window + grace period ---------------------------------------
export function optWindow(programEnd: string): { opens: string; closes: string; graceEnds: string } | null {
  const d = parseDate(programEnd); if (!d) return null;
  return { opens: iso(addDays(d, -90)), closes: iso(addDays(d, 60)), graceEnds: iso(addDays(d, 60)) };
}

// 3. OPT unemployment days --------------------------------------------------
export type Gap = { from: string; to: string }; // inclusive dates without a qualifying job
export function unemploymentDays(gaps: Gap[], stem = false): { used: number; limit: number; left: number; status: 'ok' | 'near' | 'over' } | null {
  let used = 0;
  for (const g of gaps) {
    const a = parseDate(g.from); const b = parseDate(g.to); if (!a || !b || b < a) return null;
    used += Math.round((b.getTime() - a.getTime()) / DAY) + 1;
  }
  const limit = stem ? 150 : 90; const left = limit - used;
  return { used, limit, left: Math.max(0, left), status: left < 0 ? 'over' : left <= 15 ? 'near' : 'ok' };
}

// 4. Travel signature ---------------------------------------------------------
export function travelSignature(signedOn: string, returnOn: string, onOpt = false): { validUntil: string; ok: boolean; daysSpare: number } | null {
  const s = parseDate(signedOn); const r = parseDate(returnOn); if (!s || !r) return null;
  const until = new Date(Date.UTC(s.getUTCFullYear(), s.getUTCMonth() + (onOpt ? 6 : 12), s.getUTCDate()));
  const spare = Math.round((until.getTime() - r.getTime()) / DAY);
  return { validUntil: iso(until), ok: spare >= 0, daysSpare: spare };
}

// 5. Full-time enrolment --------------------------------------------------------
export function enrollmentCheck(totalCredits: number, onlineCredits: number, onlineClasses: number, graduate = false):
  { countable: number; needed: number; ok: boolean; note: string } | null {
  if (!fin(totalCredits, onlineCredits, onlineClasses) || totalCredits < 0 || onlineCredits < 0 || onlineCredits > totalCredits || onlineClasses < 0) return null;
  const onlineCountable = onlineClasses <= 1 ? Math.min(onlineCredits, 3) : 3; // at most one class or 3 credits online
  const countable = totalCredits - onlineCredits + Math.min(onlineCredits, onlineCountable);
  const needed = graduate ? 9 : 12;
  const ok = countable >= needed;
  return { countable, needed, ok, note: graduate ? 'Graduate full-time is set by your school; 9 credits is common. Check with your DSO.' : ok ? 'Full-time.' : `Add ${needed - countable} in-person credits, or get a Reduced Course Load approved first.` };
}

// 6. Monthly budget -----------------------------------------------------------
export type Line = { label: string; amount: number };
export function monthlyBudget(income: Line[], expenses: Line[]): { income: number; expenses: number; balance: number; biggest: Line | null; months: number | null } {
  const sum = (xs: Line[]) => r2(xs.filter((x) => fin(x.amount) && x.amount > 0).reduce((a, x) => a + x.amount, 0));
  const inc = sum(income); const exp = sum(expenses);
  const biggest = expenses.filter((x) => fin(x.amount) && x.amount > 0).sort((a, b) => b.amount - a.amount)[0] ?? null;
  return { income: inc, expenses: exp, balance: r2(inc - exp), biggest, months: null };
}
/** How many months savings last at a monthly deficit (null when not running down). */
export function runway(savings: number, monthlyBalance: number): number | null {
  if (!fin(savings, monthlyBalance) || savings <= 0 || monthlyBalance >= 0) return null;
  return Math.floor((savings / -monthlyBalance) * 10) / 10;
}

// 7. Currency (rate entered by the user; no live data) ----------------------
export function convertCurrency(amount: number, ratePerUsd: number, direction: 'toUsd' | 'fromUsd', feePct = 0, flatFee = 0): { out: number; costOfFees: number } | null {
  if (!fin(amount, ratePerUsd, feePct, flatFee) || amount <= 0 || ratePerUsd <= 0 || feePct < 0 || feePct >= 100 || flatFee < 0) return null;
  const afterFees = amount * (1 - feePct / 100) - flatFee; if (afterFees <= 0) return null;
  const out = direction === 'toUsd' ? afterFees / ratePerUsd : afterFees * ratePerUsd;
  const noFee = direction === 'toUsd' ? amount / ratePerUsd : amount * ratePerUsd;
  return { out: r2(out), costOfFees: r2(noFee - out) };
}

// 8. Tip + sales tax ----------------------------------------------------------
export function billTotal(subtotal: number, tipPct: number, taxPct = 6.25, people = 1): { tax: number; tip: number; total: number; each: number } | null {
  if (!fin(subtotal, tipPct, taxPct, people) || subtotal <= 0 || tipPct < 0 || taxPct < 0 || !Number.isInteger(people) || people < 1) return null;
  const tax = r2(subtotal * taxPct / 100); const tip = r2(subtotal * tipPct / 100); // tip on the pre-tax amount
  const total = r2(subtotal + tax + tip);
  return { tax, tip, total, each: r2(total / people) };
}

// 9. Health insurance cost ------------------------------------------------------
export function careCost(bill: number, deductibleLeft: number, coinsurancePct: number, copay = 0, oopLeft = Infinity): { youPay: number; insurerPays: number } | null {
  if (!fin(bill, deductibleLeft, coinsurancePct, copay) || bill < 0 || deductibleLeft < 0 || coinsurancePct < 0 || coinsurancePct > 100 || copay < 0) return null;
  const ded = Math.min(bill, deductibleLeft);
  let you = copay + ded + (bill - ded) * coinsurancePct / 100;
  you = Math.min(you, Number.isFinite(oopLeft) && oopLeft >= 0 ? oopLeft : you, bill + copay);
  return { youPay: r2(you), insurerPays: r2(Math.max(0, bill - you + copay)) };
}

// 10. Credit utilisation --------------------------------------------------------
export function creditUtilization(cards: { balance: number; limit: number }[]): { pct: number; status: 'great' | 'ok' | 'high'; payTo30: number } | null {
  const ok = cards.filter((c) => fin(c.balance, c.limit) && c.limit > 0 && c.balance >= 0);
  if (!ok.length) return null;
  const bal = ok.reduce((a, c) => a + c.balance, 0); const lim = ok.reduce((a, c) => a + c.limit, 0);
  const pct = Math.round((bal / lim) * 1000) / 10;
  return { pct, status: pct < 10 ? 'great' : pct <= 30 ? 'ok' : 'high', payTo30: r2(Math.max(0, bal - 0.3 * lim)) };
}

// 11. Call-home planner -----------------------------------------------------------
/** Hours (0-23, US time) when both sides are awake. offsetHours = home minus US (India vs US Eastern: +10.5 in winter, +9.5 in summer). */
export function callWindows(offsetHours: number, awake: [number, number] = [8, 23], homeAwake: [number, number] = [7, 23]): number[] | null {
  if (!fin(offsetHours) || Math.abs(offsetHours) > 14) return null;
  const inRange = (h: number, [a, b]: [number, number]) => (a <= b ? h >= a && h < b : h >= a || h < b);
  const out: number[] = [];
  for (let h = 0; h < 24; h++) { const home = (((h + offsetHours) % 24) + 24) % 24; if (inRange(h, awake) && inRange(home, homeAwake)) out.push(h); }
  return out;
}

// 12. GPA ---------------------------------------------------------------------------
export const GRADE_POINTS: Record<string, number> = { 'A': 4, 'A-': 3.7, 'B+': 3.3, 'B': 3, 'B-': 2.7, 'C+': 2.3, 'C': 2, 'C-': 1.7, 'D+': 1.3, 'D': 1, 'F': 0 };
export function gpa(courses: { credits: number; grade: string }[], prior?: { gpa: number; credits: number }): { term: number; cumulative: number | null; credits: number } | null {
  const xs = courses.filter((c) => fin(c.credits) && c.credits > 0 && c.grade.toUpperCase() in GRADE_POINTS);
  if (!xs.length) return null;
  const credits = xs.reduce((a, c) => a + c.credits, 0);
  const pts = xs.reduce((a, c) => a + c.credits * GRADE_POINTS[c.grade.toUpperCase()], 0);
  const term = Math.round((pts / credits) * 100) / 100;
  const cumulative = prior && fin(prior.gpa, prior.credits) && prior.credits > 0 ? Math.round(((pts + prior.gpa * prior.credits) / (credits + prior.credits)) * 100) / 100 : null;
  return { term, cumulative, credits };
}
/** GPA needed on the next `credits` to reach `target` cumulative. */
export function gpaNeeded(current: number, currentCredits: number, target: number, credits: number): number | null {
  if (!fin(current, currentCredits, target, credits) || credits <= 0 || currentCredits < 0) return null;
  return Math.round(((target * (currentCredits + credits) - current * currentCredits) / credits) * 100) / 100;
}

// 13. Units ----------------------------------------------------------------------
export type UnitKind = 'temp' | 'distance' | 'weight' | 'height' | 'volume';
export function convertUnit(kind: UnitKind, v: number, toMetric: boolean): { value: number; unit: string } | null {
  if (!fin(v)) return null;
  switch (kind) {
    case 'temp': return toMetric ? { value: Math.round(((v - 32) * 5 / 9) * 10) / 10, unit: '°C' } : { value: Math.round((v * 9 / 5 + 32) * 10) / 10, unit: '°F' };
    case 'distance': return toMetric ? { value: r2(v * 1.609344), unit: 'km' } : { value: r2(v / 1.609344), unit: 'mi' };
    case 'weight': return toMetric ? { value: r2(v * 0.45359237), unit: 'kg' } : { value: r2(v / 0.45359237), unit: 'lb' };
    case 'height': return toMetric ? { value: Math.round(v * 2.54), unit: 'cm' } : { value: r2(v / 2.54), unit: 'in' };
    case 'volume': return toMetric ? { value: Math.round(v * 29.5735), unit: 'ml' } : { value: r2(v / 29.5735), unit: 'fl oz' };
  }
}
