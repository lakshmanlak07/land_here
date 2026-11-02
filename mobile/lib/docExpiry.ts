/**
 * Document expiry tracker. Stores only document TYPES and DATES (never images or numbers).
 * Pure; checked by lib/docExpiry.check.ts.
 */
export type DocType = 'passport' | 'visa' | 'i20' | 'ead' | 'license' | 'other';
export type TrackedDoc = { id: string; type: DocType; label: string; expires: string }; // YYYY-MM-DD
export type DocStatus = { doc: TrackedDoc; daysLeft: number; status: 'expired' | 'urgent' | 'soon' | 'ok'; advice: string };

export const DOC_TYPES: { value: DocType; label: string }[] = [
  { value: 'passport', label: 'Passport' }, { value: 'visa', label: 'F-1 visa stamp' }, { value: 'i20', label: 'I-20 program end date' },
  { value: 'ead', label: 'EAD (OPT card)' }, { value: 'license', label: "Driver's licence / state ID" }, { value: 'other', label: 'Other' },
];

// What to do as each document nears its date. Statements below are general rules; schools add their own deadlines.
export const ADVICE: Record<DocType, string> = {
  passport: 'Renew early: many entries and visa applications expect months of remaining validity. Renewal through your consulate can take weeks.',
  visa: 'An expired visa stamp does not end your F-1 status while you stay in the US, but you need a valid visa to re-enter after travel.',
  i20: 'If you need more time, ask your international office for an extension BEFORE the program end date.',
  ead: 'You cannot work on OPT after the end date unless an extension (e.g. STEM OPT) is properly filed. Talk to your school early.',
  license: 'Check your state DMV renewal rules; some tie expiry to your I-20 or I-94 dates.',
  other: 'Set a reminder well before the date.',
};

const DAY = 86_400_000;
const parse = (s: string) => { if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null; const d = new Date(`${s}T00:00:00Z`); return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== s ? null : d; };
export const isValidDate = (s: string) => parse(s) !== null;

/** Statuses, soonest first. Invalid dates are skipped. urgent <= 30 days, soon <= 180 days (passport/visa) or 90 days (others). */
export function docStatuses(docs: TrackedDoc[], today: string): DocStatus[] {
  const t = parse(today);
  if (!t) return [];
  return docs
    .map((doc) => ({ doc, d: parse(doc.expires) }))
    .filter((x): x is { doc: TrackedDoc; d: Date } => x.d !== null)
    .map(({ doc, d }) => {
      const daysLeft = Math.round((d.getTime() - t.getTime()) / DAY);
      const soonWindow = doc.type === 'passport' || doc.type === 'visa' ? 180 : 90;
      const status = daysLeft < 0 ? 'expired' : daysLeft <= 30 ? 'urgent' : daysLeft <= soonWindow ? 'soon' : 'ok';
      return { doc, daysLeft, status, advice: ADVICE[doc.type] } as DocStatus;
    })
    .sort((a, b) => a.daysLeft - b.daysLeft);
}
