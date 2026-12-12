/**
 * Game layer for the checklists: XP, levels, streaks, daily goal, badges.
 * Pure (no React, no storage) so it is checked by `node --experimental-strip-types lib/gamify.check.ts`.
 * Dates are local calendar days as YYYY-MM-DD strings, passed in by the caller.
 */
export type GameState = {
  xp: number;
  /** Tasks ticked per local day. */
  log: Record<string, number>;
  /** Ids of checklists finished at least once. */
  lists: string[];
  /** Tasks per day the student aims for. */
  goal: number;
  /** Longest streak ever reached, in days. */
  best: number;
};

export const XP_PER_TASK = 10;
export const XP_PER_LIST = 50;
export const GOALS = [1, 3, 5] as const;
export const EMPTY_GAME: GameState = { xp: 0, log: {}, lists: [], goal: 3, best: 0 };

const DAY = 86_400_000;
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const shift = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);

/** Local calendar day of a Date as YYYY-MM-DD. */
export function dayOf(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Whole days from `today` to `date` (negative = past). Null if either is malformed. */
export function daysUntil(date: string, today: string): number | null {
  if (!ISO.test(date) || !ISO.test(today)) return null;
  const a = Date.parse(`${date}T00:00:00Z`); const b = Date.parse(`${today}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b) || new Date(a).toISOString().slice(0, 10) !== date) return null;
  return Math.round((a - b) / DAY);
}

/** Turn whatever was stored into a safe state. */
export function sanitize(raw: unknown): GameState {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return EMPTY_GAME;
  const r = raw as Record<string, unknown>;
  const n = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : d);
  const log: Record<string, number> = {};
  if (r.log && typeof r.log === 'object' && !Array.isArray(r.log)) {
    for (const [k, v] of Object.entries(r.log as Record<string, unknown>)) if (ISO.test(k) && n(v, 0) > 0) log[k] = n(v, 0);
  }
  const goal = n(r.goal, 3);
  return {
    xp: n(r.xp, 0), log, best: n(r.best, 0),
    lists: Array.isArray(r.lists) ? [...new Set(r.lists.filter((x): x is string => typeof x === 'string'))] : [],
    goal: (GOALS as readonly number[]).includes(goal) ? goal : 3,
  };
}

/** Consecutive days with at least one task, ending today (or yesterday, so the streak survives until midnight). */
export function streak(log: Record<string, number>, today: string): number {
  let day = log[today] ? today : shift(today, -1);
  let n = 0;
  while (log[day]) { n += 1; day = shift(day, -1); }
  return n;
}

/** Level n starts at 50·(n−1)² XP: 0, 50, 200, 450, 800… */
export function level(xp: number): { level: number; into: number; span: number; pct: number } {
  const lvl = Math.floor(Math.sqrt(Math.max(0, xp) / 50)) + 1;
  const start = 50 * (lvl - 1) ** 2; const end = 50 * lvl ** 2;
  return { level: lvl, into: xp - start, span: end - start, pct: Math.round(((xp - start) / (end - start)) * 100) };
}

export const totalTasks = (s: GameState) => Object.values(s.log).reduce((a, b) => a + b, 0);

export type Badge = { id: string; title: string; hint: string; icon: string };
const BADGE_RULES: (Badge & { has: (s: GameState, streakNow: number) => boolean })[] = [
  { id: 'first', title: 'First step', hint: 'Finish 1 task', icon: 'footsteps', has: (s) => totalTasks(s) >= 1 },
  { id: 'ten', title: 'Getting going', hint: 'Finish 10 tasks', icon: 'walk', has: (s) => totalTasks(s) >= 10 },
  { id: 'twentyfive', title: 'On a roll', hint: 'Finish 25 tasks', icon: 'bicycle', has: (s) => totalTasks(s) >= 25 },
  { id: 'fifty', title: 'Half century', hint: 'Finish 50 tasks', icon: 'rocket', has: (s) => totalTasks(s) >= 50 },
  { id: 'hundred', title: 'Centurion', hint: 'Finish 100 tasks', icon: 'trophy', has: (s) => totalTasks(s) >= 100 },
  { id: 'streak3', title: '3-day streak', hint: '3 days in a row', icon: 'flame', has: (s, k) => Math.max(s.best, k) >= 3 },
  { id: 'streak7', title: 'Full week', hint: '7 days in a row', icon: 'bonfire', has: (s, k) => Math.max(s.best, k) >= 7 },
  { id: 'streak30', title: 'Unstoppable', hint: '30 days in a row', icon: 'medal', has: (s, k) => Math.max(s.best, k) >= 30 },
  { id: 'list1', title: 'List cleared', hint: 'Finish a whole checklist', icon: 'checkmark-done', has: (s) => s.lists.length >= 1 },
  { id: 'list5', title: 'Organised', hint: 'Finish 5 checklists', icon: 'ribbon', has: (s) => s.lists.length >= 5 },
  { id: 'goal', title: 'Daily goal', hint: 'Hit your daily goal', icon: 'star', has: (s) => Object.values(s.log).some((c) => c >= s.goal) },
  { id: 'level5', title: 'Level 5', hint: 'Reach level 5', icon: 'school', has: (s) => level(s.xp).level >= 5 },
];
export const BADGES: Badge[] = BADGE_RULES.map((b) => ({ id: b.id, title: b.title, hint: b.hint, icon: b.icon }));

export function earned(s: GameState, today: string): string[] {
  const k = streak(s.log, today);
  return BADGE_RULES.filter((b) => b.has(s, k)).map((b) => b.id);
}

/**
 * Apply one tick (done=true) or un-tick. Un-ticking takes the XP back and lowers today's count,
 * so ticking and un-ticking the same task can't farm XP. `best` remembers the longest streak,
 * so streak badges stay earned.
 */
export function applyTick(s: GameState, done: boolean, today: string): GameState {
  const count = Math.max(0, (s.log[today] ?? 0) + (done ? 1 : -1));
  const log = { ...s.log };
  if (count) log[today] = count; else delete log[today];
  return { ...s, log, xp: Math.max(0, s.xp + (done ? XP_PER_TASK : -XP_PER_TASK)), best: Math.max(s.best, streak(log, today)) };
}

/** Bonus the first time a checklist is fully ticked. Idempotent. */
export function applyListDone(s: GameState, listId: string): GameState {
  return s.lists.includes(listId) ? s : { ...s, lists: [...s.lists, listId], xp: s.xp + XP_PER_LIST };
}

/** What changed between two states that deserves a celebration; null if nothing. */
export function milestone(before: GameState, after: GameState, today: string): string | null {
  if (after.lists.length > before.lists.length) return `Checklist complete! +${XP_PER_LIST} XP`;
  if (level(after.xp).level > level(before.xp).level) return `Level ${level(after.xp).level} reached!`;
  const had = earned(before, today);
  const fresh = earned(after, today).find((b) => !had.includes(b));
  if (fresh) return `Badge earned: ${BADGES.find((b) => b.id === fresh)!.title}`;
  if ((before.log[today] ?? 0) < after.goal && (after.log[today] ?? 0) >= after.goal) return 'Daily goal done!';
  return null;
}
