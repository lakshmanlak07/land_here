/**
 * Search across every checklist, guide, tool and screen. Pure; checked by lib/timeline.check.ts.
 * Offline and local: the query never leaves the device.
 */
import { CHECKLISTS } from './checklists.ts';
import { LIFE_KIT } from './lifeKit.ts';

export type SearchHit = { title: string; where: string; route: string };
type Entry = SearchHit & { text: string };

/** Screens that are not a checklist or a Life kit tool. lib/timeline.check.ts fails if a route has no file. */
export const SCREENS: { title: string; words: string; route: string }[] = [
  { title: 'My path', words: 'checklist progress xp streak badges', route: '/quest' },
  { title: 'My timeline', words: 'dates calendar deadlines export ics', route: '/timeline' },
  { title: 'Visa deadlines', words: 'sevis fee interview program start', route: '/deadlines' },
  { title: 'Visa interview practice', words: 'f-1 questions readiness', route: '/visa-practice' },
  { title: 'Job interview practice', words: 'behavioural questions career', route: '/visa-practice?kind=jobs' },
  { title: 'Document expiry', words: 'passport visa i-20 ead dates', route: '/documents' },
  { title: 'Document vault', words: 'scans photos passport copies', route: '/move-in-log?kind=vault' },
  { title: 'Move-in photo log', words: 'deposit landlord photos lease', route: '/move-in-log' },
  { title: 'Import syllabus dates', words: 'assignments exams reminders', route: '/syllabus-import' },
  { title: 'Work hours', words: 'on-campus 20 hours rules', route: '/work-hours' },
  { title: 'Hours log', words: 'shifts weekly hours', route: '/hours-log' },
  { title: 'Money', words: 'budget cost currency', route: '/money' },
  { title: 'Scholarships', words: 'funding awards', route: '/scholarships' },
  { title: 'My scholarships', words: 'tracker deadlines', route: '/scholarship-tracker' },
  { title: 'My job applications', words: 'tracker internships e-verify', route: '/scholarship-tracker?kind=jobs' },
  { title: 'My network', words: 'contacts follow up networking', route: '/scholarship-tracker?kind=contacts' },
  { title: 'Visa slot hunt', words: 'appointment consulate interview date', route: '/scholarship-tracker?kind=slots' },
  { title: 'Student toolkit', words: 'tax opt budget gpa calculators', route: '/student-tools' },
  { title: 'Campus toolkit', words: 'final grade study plan applications', route: '/campus' },
  { title: 'Necessities', words: 'bank sim housing transport', route: '/necessities' },
  { title: 'My campus', words: 'university local resources links', route: '/my-campus' },
  { title: 'Backup and restore', words: 'export import new phone data', route: '/backup' },
];

const INDEX: Entry[] = [
  ...SCREENS.map((s) => ({ title: s.title, where: 'Screen', route: s.route, text: `${s.title} ${s.words}`.toLowerCase() })),
  ...CHECKLISTS.map((c) => ({ title: c.title, where: c.info ? 'Guide' : 'Checklist', route: `/checklist/${c.id}`, text: `${c.title} ${c.subtitle}`.toLowerCase() })),
  ...LIFE_KIT.map((t) => ({ title: t.title, where: `Tool · ${t.group}`, route: `/life-kit?tool=${t.id}`, text: `${t.title} ${t.group} ${t.note ?? ''}`.toLowerCase() })),
  ...CHECKLISTS.flatMap((c) => c.items.map((i) => ({ title: i.title, where: c.title, route: `/checklist/${c.id}`, text: `${i.title} ${i.detail}`.toLowerCase() }))),
];

/** Every word of the query must appear. Title matches rank first; otherwise screens, lists, tools, then single tasks. */
export function search(query: string, limit = 40): SearchHit[] {
  const words = query.toLowerCase().split(/\s+/).filter((w) => w.length > 1).slice(0, 6);
  if (!words.length) return [];
  const hits = INDEX.filter((e) => words.every((w) => e.text.includes(w)));
  const inTitle = (e: Entry) => (words.every((w) => e.title.toLowerCase().includes(w)) ? 0 : 1);
  return hits.map((e, n) => ({ e, n })).sort((a, b) => inTitle(a.e) - inTitle(b.e) || a.n - b.n).slice(0, limit).map(({ e }) => ({ title: e.title, where: e.where, route: e.route }));
}
