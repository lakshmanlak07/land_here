/** Scholarship tracker: the user's own list of scholarships with deadlines and status. Pure; checked by lib/docExpiry.check.ts. */
export type ScholarshipStage = 'researching' | 'drafting' | 'submitted' | 'won' | 'rejected';
export type TrackedScholarship = { id: string; name: string; deadline: string; amount?: string; url?: string; stage: ScholarshipStage };

export const STAGES: { value: ScholarshipStage; label: string }[] = [
  { value: 'researching', label: 'Researching' }, { value: 'drafting', label: 'Drafting' }, { value: 'submitted', label: 'Submitted' },
  { value: 'won', label: 'Won' }, { value: 'rejected', label: 'Not this time' },
];

/** The same tracker doubles as a job-application tracker: same stages, job wording. */
export const JOB_STAGES: { value: ScholarshipStage; label: string }[] = [
  { value: 'researching', label: 'Saved' }, { value: 'drafting', label: 'Applying' }, { value: 'submitted', label: 'Applied' },
  { value: 'won', label: 'Offer' }, { value: 'rejected', label: 'Not this time' },
];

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

/** Only http(s) links are opened. */
export const safeUrl = (u?: string) => (u && /^https?:\/\/[^\s]+$/i.test(u.trim()) ? u.trim() : null);
