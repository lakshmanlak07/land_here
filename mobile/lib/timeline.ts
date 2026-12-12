/**
 * My timeline: every date the student has saved anywhere in the app, in one sorted list, plus a calendar (.ics) export.
 * Pure; checked by lib/timeline.check.ts. app/timeline.tsx reads the saved values and passes them in.
 */
import { CHECKLISTS } from './checklists.ts';
import { buildDeadlines } from './deadlines.ts';
import { TRACKERS } from './scholarshipTracker.ts';

export type TimelineEvent = { date: string; title: string; from: string; route: string };
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const arr = (x: unknown): Record<string, unknown>[] => (Array.isArray(x) ? x.filter((i) => !!i && typeof i === 'object') : []);
const str = (x: unknown) => (typeof x === 'string' ? x : '');

/** The saved-state names the timeline reads (each is stored under `${name}:${userId}`). */
export const TIMELINE_KEYS: string[] = ['docexpiry', 'deadlines', ...Object.values(TRACKERS).map((t) => t.key), ...CHECKLISTS.flatMap((c) => [`checklist-extra:${c.id}`, `checklist:${c.id}`])];

/**
 * `store` maps a saved-state name to its parsed JSON (missing or corrupt entries are skipped, never thrown on).
 * Finished things are left out: ticked tasks, closed tracker rows, completed visa deadlines.
 */
export function collectEvents(store: Record<string, unknown>, today: string): TimelineEvent[] {
  const out: TimelineEvent[] = [];
  const add = (date: unknown, title: string, from: string, route: string) => { if (typeof date === 'string' && ISO.test(date) && title) out.push({ date, title, from, route }); };

  for (const d of arr(store.docexpiry)) add(d.expires, `${str(d.label) || 'Document'} expires`, 'Document expiry', '/documents');

  for (const [kind, t] of Object.entries(TRACKERS)) {
    for (const i of arr(store[t.key])) if (i.stage === 'researching' || i.stage === 'drafting') add(i.deadline, str(i.name), t.title, `/scholarship-tracker?kind=${kind}`);
  }

  const dl = store.deadlines as { programStart?: unknown; interviewDate?: unknown; completed?: unknown } | undefined;
  if (dl && typeof dl === 'object' && typeof dl.programStart === 'string') {
    const built = buildDeadlines({ programStart: dl.programStart, interviewDate: str(dl.interviewDate) || null, completed: Array.isArray(dl.completed) ? dl.completed.filter((x): x is string => typeof x === 'string') : [], today });
    for (const d of built ?? []) if (d.status !== 'done') add(d.date, d.title, 'Visa deadlines', '/deadlines');
  }

  for (const c of CHECKLISTS) {
    const extra = store[`checklist-extra:${c.id}`] as { custom?: unknown; meta?: unknown } | undefined;
    if (!extra || typeof extra !== 'object' || !extra.meta || typeof extra.meta !== 'object') continue;
    const done = new Set(Array.isArray(store[`checklist:${c.id}`]) ? (store[`checklist:${c.id}`] as unknown[]) : []);
    const titles = new Map<string, string>([...c.items.map((i) => [i.id, i.title] as [string, string]), ...arr(extra.custom).map((x) => [str(x.id), str(x.title)] as [string, string])]);
    for (const [id, m] of Object.entries(extra.meta as Record<string, { due?: unknown } | null>)) {
      if (m && !done.has(id) && titles.get(id)) add(m.due, titles.get(id)!, c.title, `/checklist/${c.id}`);
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));
}

const BS = String.fromCharCode(92);
const icsText = (t: string) => t.replace(/[\r\n]+/g, ' ').split(BS).join(BS + BS).replace(/[;,]/g, (c) => BS + c).slice(0, 200);
const compact = (iso: string) => iso.replace(/-/g, '');
const nextDay = (iso: string) => new Date(new Date(`${iso}T00:00:00Z`).getTime() + 864e5).toISOString().slice(0, 10);

/** All-day events in iCalendar format, importable by Apple, Google and Outlook calendars. `stamp` is an ISO datetime. */
export function toIcs(events: TimelineEvent[], stamp: string): string {
  const dtstamp = `${stamp.replace(/[-:]/g, '').slice(0, 15)}Z`;
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//LandHere//Timeline//EN', 'CALSCALE:GREGORIAN'];
  events.forEach((e, n) => {
    lines.push('BEGIN:VEVENT', `UID:${compact(e.date)}-${n}@landhere.app`, `DTSTAMP:${dtstamp}`, `DTSTART;VALUE=DATE:${compact(e.date)}`, `DTEND;VALUE=DATE:${compact(nextDay(e.date))}`,
      `SUMMARY:${icsText(e.title)}`, `DESCRIPTION:${icsText(`From LandHere: ${e.from}`)}`, 'END:VEVENT');
  });
  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}
