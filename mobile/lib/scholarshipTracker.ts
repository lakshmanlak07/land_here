/** Scholarship tracker: the user's own list of scholarships with deadlines and status. Pure; checked by lib/docExpiry.check.ts. */
export type ScholarshipStage = 'researching' | 'drafting' | 'submitted' | 'won' | 'rejected';
export type TrackedScholarship = { id: string; name: string; deadline: string; amount?: string; url?: string; stage: ScholarshipStage; everify?: boolean };

export const STAGES: { value: ScholarshipStage; label: string }[] = [
  { value: 'researching', label: 'Researching' }, { value: 'drafting', label: 'Drafting' }, { value: 'submitted', label: 'Submitted' },
  { value: 'won', label: 'Won' }, { value: 'rejected', label: 'Not this time' },
];

/** The same tracker doubles as a job-application tracker: same stages, job wording. */
export const JOB_STAGES: { value: ScholarshipStage; label: string }[] = [
  { value: 'researching', label: 'Saved' }, { value: 'drafting', label: 'Applying' }, { value: 'submitted', label: 'Applied' },
  { value: 'won', label: 'Offer' }, { value: 'rejected', label: 'Not this time' },
];

const stages = (...labels: [string, string, string, string, string]) => (['researching', 'drafting', 'submitted', 'won', 'rejected'] as const).map((value, i) => ({ value, label: labels[i] }));

/**
 * One tracker screen, four uses (app/scholarship-tracker.tsx?kind=…). Each keeps its own saved list.
 * The first two stages count as open: they show days left and sort to the top.
 */
export const TRACKERS = {
  scholarships: { key: 'scholarships', title: 'My scholarships', intro: 'Track the scholarships you’re applying for, nearest deadline first.', name: 'Scholarship name', date: 'Deadline YYYY-MM-DD', add: 'Add scholarship', stages: STAGES },
  jobs: { key: 'jobs', title: 'My job applications', intro: 'Track the jobs and internships you’re applying for, nearest deadline first. Check your work authorization before you accept an offer.', name: 'Employer and role', date: 'Deadline YYYY-MM-DD', add: 'Add application', stages: JOB_STAGES },
  contacts: { key: 'contacts', title: 'My network', intro: 'People you met at fairs, talks and in class, with the date to follow up.', name: 'Name and where you met', date: 'Follow up on YYYY-MM-DD', add: 'Add contact', stages: stages('To contact', 'Messaged', 'Talked', 'Helped me', 'Closed') },
  slots: { key: 'visa-slots', title: 'Visa slot hunt', intro: 'Log each consulate you are watching and the earliest interview date you have seen. LandHere does not check the booking site for you: look it up yourself on the official site, and never pay anyone for a slot.', name: 'Consulate, e.g. Hyderabad', date: 'Earliest date seen YYYY-MM-DD', add: 'Add consulate', stages: stages('Watching', 'Date seen', 'Booked', 'Attended', 'Dropped') },
} as const;
export type TrackerKind = keyof typeof TRACKERS;
export const trackerOf = (kind: unknown) => TRACKERS[typeof kind === 'string' && Object.hasOwn(TRACKERS, kind) ? (kind as TrackerKind) : 'scholarships'];
export const E_VERIFY_SEARCH = 'https://www.e-verify.gov/e-verify-employer-search';

const DAY = 86_400_000;
const parse = (s: string) => { if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null; const d = new Date(`${s}T00:00:00Z`); return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== s ? null : d; };

/** Open items (not submitted/won/rejected) sorted by deadline, with days left; closed items after, newest deadline first. */
export function sortScholarships(list: TrackedScholarship[], today: string): { item: TrackedScholarship; daysLeft: number | null; open: boolean; overdue: boolean }[] {
  const t = parse(today);
  const rows = list.map((item) => {
    const d = parse(item.deadline);
    const daysLeft = d && t ? Math.round((d.getTime() - t.getTime()) / DAY) : null;
    const open = item.stage === 'researching' || item.stage === 'drafting';
    return { item, daysLeft, open, overdue: open && daysLeft !== null && daysLeft < 0 };
  });
  const open = rows.filter((r) => r.open).sort((a, b) => (a.daysLeft ?? 1e9) - (b.daysLeft ?? 1e9));
  const closed = rows.filter((r) => !r.open).sort((a, b) => (b.daysLeft ?? -1e9) - (a.daysLeft ?? -1e9));
  return [...open, ...closed];
}

/** Only https links are kept (also enforced again when opened, see lib/openExternal). */
export const safeUrl = (u?: string) => (u && /^https:\/\/[^\s]+$/i.test(u.trim()) ? u.trim() : null);
