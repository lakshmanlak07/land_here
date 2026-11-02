/**
 * F-1 on-campus work-hours tracker. Pure; checked by lib/workHours.check.ts.
 *
 * Official rule (8 CFR 214.2(f)(9)(i); USCIS employer handbook M-274 §7.4.2): on-campus employment is limited to
 * 20 hours per week while school is in session; full-time is allowed during official school breaks
 * if you are eligible and intend to register for the next term. Off-campus work needs separate
 * authorization (CPT/OPT) and is NOT covered by this tracker.
 */
export const WORK_RULE_SOURCE = 'https://www.uscis.gov/i-9-central/form-i-9-resources/handbook-for-employers-m-274/70-evidence-of-employment-authorization-for-certain-categories/74-exchange-visitors-and-students/742-f-1-and-m-1-nonimmigrant-students';
export const WEEKLY_LIMIT_IN_SESSION = 20;

export type Shift = { date: string; hours: number }; // YYYY-MM-DD
export type WeekSummary = {
  weekStart: string; // Monday, YYYY-MM-DD
  hours: number;
  limit: number | null; // null = break week (full-time allowed)
  status: 'ok' | 'near' | 'over' | 'break';
  remaining: number | null;
};

const DAY = 86_400_000;
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const parse = (s: string) => { if (!ISO.test(s)) return null; const d = new Date(`${s}T00:00:00Z`); return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== s ? null : d; };

/** Monday of the week containing `date` (UTC calendar). */
export function weekStartOf(date: string): string | null {
  const d = parse(date);
  if (!d) return null;
  const back = (d.getUTCDay() + 6) % 7; // Mon=0 ... Sun=6
  return new Date(d.getTime() - back * DAY).toISOString().slice(0, 10);
}

/**
 * Weekly totals, newest week first. `breakWeeks`: Monday dates of official school breaks
 * (full-time allowed). Invalid shifts (bad date, hours not in (0, 24]) are ignored.
 */
export function summarizeWeeks(shifts: Shift[], breakWeeks: string[] = []): WeekSummary[] {
  const totals = new Map<string, number>();
  for (const s of shifts) {
    const w = weekStartOf(s.date);
    if (!w || !Number.isFinite(s.hours) || s.hours <= 0 || s.hours > 24) continue;
    totals.set(w, Math.round(((totals.get(w) ?? 0) + s.hours) * 100) / 100);
  }
  const breaks = new Set(breakWeeks.map((b) => weekStartOf(b)).filter(Boolean) as string[]);
  return [...totals.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([weekStart, hours]) => {
      if (breaks.has(weekStart)) return { weekStart, hours, limit: null, status: 'break' as const, remaining: null };
      const limit = WEEKLY_LIMIT_IN_SESSION;
      const status = hours > limit ? 'over' : hours >= limit - 2 ? 'near' : 'ok';
      return { weekStart, hours, limit, status, remaining: Math.max(0, Math.round((limit - hours) * 100) / 100) };
    });
}
