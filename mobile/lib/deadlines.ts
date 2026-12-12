/**
 * I-20 deadline engine (F-1, new students). Pure: no React, no storage, so it is checked by
 * `node --experimental-strip-types lib/deadlines.check.ts`.
 *
 * Official rules (US State Dept / DHS, May 2023 guidance):
 *   - F-1 visas for new students can be issued up to 365 days before the I-20 program start date.
 *   - You may not enter the US in F-1 status more than 30 days before the program start date.
 *   - Arrive no later than the program start date on the I-20.
 * Widely published guidance (schools, ICE FAQ):
 *   - Pay the I-901 SEVIS fee at least 3 business days before the visa interview.
 * Everything else is labelled 'suggestion'.
 */

export type DeadlineKind = 'official' | 'suggestion';
export type DeadlineStatus = 'done' | 'today' | 'soon' | 'upcoming' | 'missed';

export type Deadline = {
  id: string;
  title: string;
  detail: string;
  date: string; // YYYY-MM-DD
  kind: DeadlineKind;
  sourceUrl: string;
  status: DeadlineStatus;
  daysAway: number; // negative = in the past
};

export const DEADLINE_SOURCES = {
  dhs: 'https://studyinthestates.dhs.gov/2023/05/what-to-know-about-new-student-visa-guidance',
  sevis: 'https://www.fmjfee.com/',
  stateDept: 'https://travel.state.gov/content/travel/en/us-visas/study/student-visa.html',
} as const;

const DAY = 86_400_000;
const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** Parse YYYY-MM-DD as a UTC calendar date. Null for anything malformed or impossible (e.g. 2026-02-30). */
export function parseDate(s: string): Date | null {
  if (!ISO.test(s)) return null;
  const d = new Date(`${s}T00:00:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== s ? null : d;
}
const fmt = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * DAY);

/** n business days (Mon–Fri) before `d`. US federal holidays are ignored, so this is a conservative-enough minimum. */
export function businessDaysBefore(d: Date, n: number): Date {
  let out = d;
  let left = n;
  while (left > 0) {
    out = addDays(out, -1);
    const wd = out.getUTCDay();
    if (wd !== 0 && wd !== 6) left -= 1;
  }
  return out;
}

function statusOf(date: Date, today: Date, done: boolean, isWindowOpen = false): { status: DeadlineStatus; daysAway: number } {
  const daysAway = Math.round((date.getTime() - today.getTime()) / DAY);
  if (done) return { status: 'done', daysAway };
  if (daysAway === 0) return { status: 'today', daysAway };
  if (daysAway < 0) return { status: isWindowOpen ? 'done' : 'missed', daysAway };
  return { status: daysAway <= 14 ? 'soon' : 'upcoming', daysAway };
}

export type DeadlineInput = {
  programStart: string; // I-20 program start date, YYYY-MM-DD
  interviewDate?: string | null; // visa interview, if booked
  completed?: string[]; // ids the user ticked
  today?: string; // YYYY-MM-DD; defaults to now (UTC)
};

/** Dated checklist from the I-20 start date. Null when the start date is invalid. Sorted by date. */
export function buildDeadlines(i: DeadlineInput): Deadline[] | null {
  const start = parseDate(i.programStart);
  if (!start) return null;
  const today = i.today ? parseDate(i.today) : parseDate(new Date().toISOString().slice(0, 10));
  if (!today) return null;
  const done = new Set(i.completed ?? []);
  const interview = i.interviewDate ? parseDate(i.interviewDate) : null;

  const items: Omit<Deadline, 'status' | 'daysAway'>[] = [
    { id: 'visa_window', title: 'Visa issuance window opens', detail: 'Your F-1 visa can be issued from this date (up to 365 days before your program start date). Book your interview early: slots fill up.', date: fmt(addDays(start, -365)), kind: 'official', sourceUrl: DEADLINE_SOURCES.dhs },
    interview
      ? { id: 'sevis_fee', title: 'Pay the I-901 SEVIS fee', detail: 'Pay at least 3 business days before your visa interview and bring the receipt.', date: fmt(businessDaysBefore(interview, 3)), kind: 'official', sourceUrl: DEADLINE_SOURCES.sevis }
      : { id: 'sevis_fee', title: 'Pay the I-901 SEVIS fee', detail: 'Pay it before you book your visa interview; schools advise at least 3 business days before the interview. Add your interview date to get an exact deadline.', date: fmt(addDays(start, -120)), kind: 'suggestion', sourceUrl: DEADLINE_SOURCES.sevis },
    ...(interview ? [{ id: 'interview', title: 'Visa interview', detail: 'Bring passport, I-20, SEVIS fee receipt, DS-160 confirmation, and financial documents.', date: fmt(interview), kind: 'official' as const, sourceUrl: DEADLINE_SOURCES.stateDept }] : []),
    { id: 'book_flight', title: 'Book your flight', detail: 'Suggested: book once your visa is approved, landing within your entry window below.', date: fmt(addDays(start, -60)), kind: 'suggestion', sourceUrl: DEADLINE_SOURCES.stateDept },
    { id: 'earliest_entry', title: 'Earliest date you can enter the US', detail: 'You cannot enter in F-1 status more than 30 days before your program start date.', date: fmt(addDays(start, -30)), kind: 'official', sourceUrl: DEADLINE_SOURCES.dhs },
    { id: 'arrive_by', title: 'Latest arrival: program start date', detail: 'Arrive no later than the program start date on your I-20. Plan to land a week early for orientation if your school runs one.', date: fmt(start), kind: 'official', sourceUrl: DEADLINE_SOURCES.dhs },
  ];

  return items
    .map((x) => ({ ...x, ...statusOf(parseDate(x.date)!, today, done.has(x.id), x.id === 'visa_window' || x.id === 'earliest_entry') }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

/** The next thing to do (first item that isn't done), or null. */
export function nextDeadline(list: Deadline[]): Deadline | null {
  return list.find((d) => d.status !== 'done') ?? null;
}
