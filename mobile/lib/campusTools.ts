/**
 * Campus toolkit: 10 offline calculators + 2 trackers for life at university. Pure; checked by lib/campusTools.check.ts.
 */
import { parseDate } from './deadlines.ts';

const r2 = (x: number) => Math.round(x * 100) / 100;
const fin = (...xs: number[]) => xs.every((x) => Number.isFinite(x));
const DAY = 864e5;
const iso = (d: Date) => d.toISOString().slice(0, 10);

// 1. What do I need on the final? ----------------------------------------------------------------
export type GradeItem = { name: string; weight: number; score: number | null }; // weight in %, score in % (null = not yet graded)
export function finalNeeded(items: GradeItem[], target: number): { current: number | null; gradedWeight: number; needed: number | null; remainingWeight: number; possible: boolean } | null {
  const xs = items.filter((i) => fin(i.weight) && i.weight > 0);
  const total = xs.reduce((a, i) => a + i.weight, 0);
  if (!xs.length || total <= 0 || !fin(target)) return null;
  const graded = xs.filter((i) => i.score !== null && fin(i.score));
  const gradedWeight = graded.reduce((a, i) => a + i.weight, 0);
  const earned = graded.reduce((a, i) => a + (i.weight * (i.score as number)) / 100, 0);
  const remainingWeight = total - gradedWeight;
  const current = gradedWeight ? r2((earned / gradedWeight) * 100) : null;
  if (remainingWeight <= 0) return { current, gradedWeight, needed: null, remainingWeight: 0, possible: (earned / total) * 100 >= target };
  const needed = r2(((target / 100) * total - earned) / remainingWeight * 100);
  return { current, gradedWeight, needed, remainingWeight, possible: needed <= 100 };
}

// 2. Study planner: split hours across exams by weight and urgency ---------------------------------
export type Exam = { name: string; date: string; weightPct: number; confidence: 1 | 2 | 3 | 4 | 5 }; // 5 = very confident
export function studyPlan(exams: Exam[], hoursPerDay: number, today: string): { name: string; daysLeft: number; hours: number }[] | null {
  const t = parseDate(today); if (!t || !fin(hoursPerDay) || hoursPerDay <= 0) return null;
  const up = exams.map((e) => ({ e, d: parseDate(e.date) })).filter((x) => x.d && x.d.getTime() >= t.getTime()) as { e: Exam; d: Date }[];
  if (!up.length) return [];
  const horizon = Math.max(...up.map((x) => Math.round((x.d.getTime() - t.getTime()) / DAY)), 1);
  const score = (x: { e: Exam; d: Date }) => { const days = Math.max(1, Math.round((x.d.getTime() - t.getTime()) / DAY)); return Math.max(0.1, x.e.weightPct) * (6 - x.e.confidence) / Math.sqrt(days); };
  const totalScore = up.reduce((a, x) => a + score(x), 0); const budget = hoursPerDay * horizon;
  return up.map((x) => ({ name: x.e.name, daysLeft: Math.round((x.d.getTime() - t.getTime()) / DAY), hours: Math.round((score(x) / totalScore) * budget * 2) / 2 }))
    .sort((a, b) => a.daysLeft - b.daysLeft);
}

// 3. Attendance -------------------------------------------------------------------------------------
export function attendance(classesHeld: number, missed: number, freeAbsences: number, zeroAt: number | null): { left: number; status: 'ok' | 'warn' | 'zero'; pct: number } | null {
  if (![classesHeld, missed, freeAbsences].every((x) => Number.isInteger(x) && x >= 0) || missed > classesHeld) return null;
  const pct = classesHeld ? Math.round(((classesHeld - missed) / classesHeld) * 100) : 100;
  const status = zeroAt !== null && missed >= zeroAt ? 'zero' : missed > freeAbsences ? 'warn' : 'ok';
  return { left: Math.max(0, freeAbsences - missed), status, pct };
}

// 4. Settle up shared expenses ------------------------------------------------------------------------
export type Expense = { paidBy: string; amount: number; split: string[] };
export function settleUp(expenses: Expense[]): { from: string; to: string; amount: number }[] {
  const bal = new Map<string, number>();
  for (const e of expenses) {
    const who = [...new Set(e.split.filter(Boolean))]; if (!who.length || !fin(e.amount) || e.amount <= 0 || !e.paidBy) continue;
    bal.set(e.paidBy, (bal.get(e.paidBy) ?? 0) + e.amount);
    for (const p of who) bal.set(p, (bal.get(p) ?? 0) - e.amount / who.length);
  }
  const debt = [...bal].filter(([, v]) => v < -0.005).map(([k, v]) => ({ k, v: -v })).sort((a, b) => b.v - a.v);
  const cred = [...bal].filter(([, v]) => v > 0.005).map(([k, v]) => ({ k, v })).sort((a, b) => b.v - a.v);
  const out: { from: string; to: string; amount: number }[] = [];
  let i = 0, j = 0;
  while (i < debt.length && j < cred.length) {
    const x = Math.min(debt[i].v, cred[j].v);
    out.push({ from: debt[i].k, to: cred[j].k, amount: r2(x) });
    debt[i].v -= x; cred[j].v -= x;
    if (debt[i].v < 0.005) i++; if (cred[j].v < 0.005) j++;
  }
  return out;
}

// 5. Education loan EMI ---------------------------------------------------------------------------------
export function loanEmi(principal: number, annualRatePct: number, months: number): { emi: number; totalInterest: number; total: number } | null {
  if (!fin(principal, annualRatePct, months) || principal <= 0 || annualRatePct < 0 || !Number.isInteger(months) || months < 1) return null;
  const r = annualRatePct / 1200;
  const emi = r === 0 ? principal / months : (principal * r * (1 + r) ** months) / ((1 + r) ** months - 1);
  return { emi: r2(emi), total: r2(emi * months), totalInterest: r2(emi * months - principal) };
}
/** Simple interest that accrues during study before repayment starts (common for Indian education loans). */
export function moratoriumInterest(principal: number, annualRatePct: number, months: number): number | null {
  if (!fin(principal, annualRatePct, months) || principal <= 0 || annualRatePct < 0 || months < 0) return null;
  return r2((principal * annualRatePct * months) / 1200);
}

// 6. Luggage --------------------------------------------------------------------------------------------
export type Bag = { name: string; limitKg: number; itemsKg: number[] };
export function luggageCheck(bags: Bag[]): { name: string; total: number; limit: number; over: number }[] {
  return bags.filter((b) => fin(b.limitKg) && b.limitKg > 0).map((b) => {
    const total = r2(b.itemsKg.filter((w) => fin(w) && w > 0).reduce((a, w) => a + w, 0));
    return { name: b.name, total, limit: b.limitKg, over: r2(Math.max(0, total - b.limitKg)) };
  });
}

// 7. Phone plans over a year ---------------------------------------------------------------------------
export type Plan = { name: string; monthly: number; upfront: number; months?: number };
export function comparePlans(plans: Plan[], months = 12): { name: string; total: number; perMonth: number }[] {
  return plans.filter((p) => p.name && fin(p.monthly, p.upfront) && p.monthly >= 0 && p.upfront >= 0)
    .map((p) => { const total = r2(p.upfront + p.monthly * months); return { name: p.name, total, perMonth: r2(total / months) }; })
    .sort((a, b) => a.total - b.total);
}

// 8. Dining plan value -------------------------------------------------------------------------------------
export function diningValue(planCost: number, mealsPerWeek: number, weeks: number, groceryCostPerMeal: number): { perMeal: number; cheaper: 'plan' | 'cook' | 'same' } | null {
  if (!fin(planCost, mealsPerWeek, weeks, groceryCostPerMeal) || planCost <= 0 || mealsPerWeek <= 0 || weeks <= 0 || groceryCostPerMeal < 0) return null;
  const perMeal = r2(planCost / (mealsPerWeek * weeks));
  return { perMeal, cheaper: Math.abs(perMeal - groceryCostPerMeal) < 0.5 ? 'same' : perMeal < groceryCostPerMeal ? 'plan' : 'cook' };
}

// 9. Credits to graduate on time --------------------------------------------------------------------------
export function creditPlan(required: number, earned: number, inProgress: number, termsLeft: number): { remaining: number; perTerm: number; ok: boolean; note: string } | null {
  if (!fin(required, earned, inProgress, termsLeft) || required <= 0 || earned < 0 || inProgress < 0 || !Number.isInteger(termsLeft) || termsLeft < 0) return null;
  const remaining = Math.max(0, required - earned - inProgress);
  if (termsLeft === 0) return { remaining, perTerm: remaining, ok: remaining === 0, note: remaining ? 'No terms left: talk to your advisor.' : 'On track.' };
  const perTerm = Math.ceil(remaining / termsLeft);
  return { remaining, perTerm, ok: perTerm <= 18, note: perTerm <= 15 ? 'Comfortable.' : perTerm <= 18 ? 'Heavy terms: consider a summer or winter course.' : 'Over a normal load: plan summer courses or check transfer credit.' };
}

// 10. Transfer readiness ------------------------------------------------------------------------------------
export function transferReadiness(i: { gpa: number; minGpa: number; competitiveGpa: number; credits: number; minCredits: number; requiredDone: number; requiredTotal: number }):
  { score: number; checks: { label: string; ok: boolean }[] } | null {
  if (!fin(i.gpa, i.minGpa, i.competitiveGpa, i.credits, i.minCredits, i.requiredDone, i.requiredTotal) || i.requiredTotal < 0 || i.requiredDone < 0) return null;
  const checks = [
    { label: `GPA at least ${i.minGpa} (minimum)`, ok: i.gpa >= i.minGpa },
    { label: `GPA at least ${i.competitiveGpa} (competitive)`, ok: i.gpa >= i.competitiveGpa },
    { label: `${i.minCredits}+ credits`, ok: i.credits >= i.minCredits },
    { label: `Required courses ${i.requiredDone}/${i.requiredTotal}`, ok: i.requiredDone >= i.requiredTotal },
  ];
  return { score: Math.round((checks.filter((c) => c.ok).length / checks.length) * 100), checks };
}

// 11 + 12. Trackers: applications and professor outreach -----------------------------------------------------
export type AppStatus = 'saved' | 'applied' | 'interview' | 'offer' | 'rejected';
export type Application = { id: string; title: string; org: string; status: AppStatus; deadline: string; appliedOn: string };
export function applicationSummary(apps: Application[], today: string): { counts: Record<AppStatus, number>; dueSoon: Application[]; followUp: Application[] } {
  const t = parseDate(today); const counts = { saved: 0, applied: 0, interview: 0, offer: 0, rejected: 0 } as Record<AppStatus, number>;
  for (const a of apps) counts[a.status]++;
  const days = (s: string) => { const d = parseDate(s); return d && t ? Math.round((d.getTime() - t.getTime()) / DAY) : null; };
  const dueSoon = apps.filter((a) => a.status === 'saved' && (days(a.deadline) ?? 999) >= 0 && (days(a.deadline) ?? 999) <= 14).sort((a, b) => a.deadline.localeCompare(b.deadline));
  const followUp = apps.filter((a) => a.status === 'applied' && (days(a.appliedOn) ?? 1) <= -14);
  return { counts, dueSoon, followUp };
}
export type Outreach = { id: string; name: string; topic: string; sentOn: string; followedUpOn: string; replied: boolean };
export type OutreachNext = { id: string; action: 'wait' | 'follow_up' | 'office_hours' | 'done'; on: string | null };
/** One follow-up 7 days after the first email; if still silent 10 days later, go to office hours. */
export function outreachNext(o: Outreach, today: string): OutreachNext | null {
  const sent = parseDate(o.sentOn); const t = parseDate(today); if (!sent || !t) return null;
  if (o.replied) return { id: o.id, action: 'done', on: null };
  const fu = parseDate(o.followedUpOn);
  if (!fu) { const due = new Date(sent.getTime() + 7 * DAY); return { id: o.id, action: t >= due ? 'follow_up' : 'wait', on: iso(due) }; }
  const oh = new Date(fu.getTime() + 10 * DAY);
  return { id: o.id, action: t >= oh ? 'office_hours' : 'wait', on: iso(oh) };
}
