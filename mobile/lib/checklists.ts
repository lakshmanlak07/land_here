/**
 * Static, source-linked checklists (US / F-1). Pure data + progress helper; checked by lib/checklists.check.ts.
 * Every item is either an official rule (with an official source) or a labelled suggestion.
 */
export type ChecklistItem = { id: string; title: string; detail: string; kind: 'official' | 'suggestion'; sourceUrl?: string; group?: string };
export type Checklist = { id: string; title: string; subtitle: string; items: ChecklistItem[] };

const SITS = 'https://studyinthestates.dhs.gov';
const WORK_SRC = 'https://www.uscis.gov/i-9-central/form-i-9-resources/handbook-for-employers-m-274/70-evidence-of-employment-authorization-for-certain-categories/74-exchange-visitors-and-students/742-f-1-and-m-1-nonimmigrant-students';
const OPT_SRC = 'https://www.uscis.gov/working-in-the-united-states/students-and-exchange-visitors/optional-practical-training-opt-for-f-1-students';
const STEM_SRC = 'https://www.uscis.gov/working-in-the-united-states/students-and-exchange-visitors/optional-practical-training-extension-for-stem-students-stem-opt';
const CPT_UPDATE = 'https://www.umass.edu/news/federal-actions/cpt-update';
export const CHECKLISTS: Checklist[] = [
  {
    id: 'first-30-days',
    title: 'First 30 days in the US',
    subtitle: 'What to do after you land (F-1)',
    items: [
      { id: 'i94', title: 'Download your I-94 record', detail: 'Check your name, date of birth, class "F-1" and "D/S" are correct. Errors cause problems later.', kind: 'official', sourceUrl: 'https://i94.cbp.dhs.gov' },
      { id: 'checkin', title: 'Check in with your international student office', detail: 'Your school must register you in SEVIS after you arrive; complete their check-in so your record becomes active.', kind: 'official', sourceUrl: SITS },
      { id: 'address', title: 'Give your school your US address', detail: 'F-1 students must report a new address to their DSO within 10 days of moving.', kind: 'official', sourceUrl: SITS },
      { id: 'docs', title: 'Keep passport, I-20 and visa safe', detail: 'Store scans in a secure place and the originals somewhere safe; you need them for travel, jobs and benefits.', kind: 'suggestion' },
      { id: 'insurance', title: 'Confirm your health insurance', detail: 'Most universities enrol you in the student plan unless you get a waiver. Know your card and nearest urgent care.', kind: 'suggestion' },
      { id: 'sim', title: 'Get a US phone number', detail: 'Banks, campus systems and two-factor login usually need one.', kind: 'suggestion' },
      { id: 'bank', title: 'Open a bank account', detail: 'Bring passport, I-20 and proof of address/enrollment. Many campus-area banks open student accounts without an SSN.', kind: 'suggestion' },
      { id: 'campus-id', title: 'Get your campus ID card', detail: 'Often free bus travel, library and gym access.', kind: 'suggestion' },
      { id: 'work-rules', title: 'Learn your work rules', detail: 'On campus up to 20 h/week in session; off-campus work needs authorization (CPT/OPT). Working without authorization can end your status.', kind: 'official', sourceUrl: WORK_SRC },
      { id: 'ssn', title: 'SSN only if you have a job', detail: 'F-1 students can generally get a Social Security number only with an on-campus job offer or work authorization.', kind: 'official', sourceUrl: 'https://www.ssa.gov/ssnumber/' },
    ],
  },
  {
    id: 'arrival-day',
    title: 'Arrival day',
    subtitle: 'From the plane to your room',
    items: [
      { id: 'window', group: 'Before you fly', title: 'Land no earlier than 30 days before your program start', detail: 'F-1 students cannot enter more than 30 days before the start date on the I-20.', kind: 'official', sourceUrl: 'https://studyinthestates.dhs.gov/2023/05/what-to-know-about-new-student-visa-guidance' },
      { id: 'pickup', group: 'Before you fly', title: 'Plan the ride from the airport', detail: 'Check your school\u2019s airport shuttle or arrival pickup, and know the bus/train route as a backup.', kind: 'suggestion' },
      { id: 'cbp', group: 'At the airport', title: 'At passport control, keep passport, visa and I-20 in hand', detail: 'The CBP officer may also ask for your admission letter and financial documents. Answer briefly and truthfully.', kind: 'official', sourceUrl: 'https://www.cbp.gov/travel/international-visitors' },
      { id: 'cash', group: 'At the airport', title: 'Declare cash over $10,000', detail: 'Carrying more than $10,000 (total, including family members travelling with you) must be reported to CBP. It is legal; not declaring it is not.', kind: 'official', sourceUrl: 'https://www.cbp.gov/travel/international-visitors/money-and-other-instruments' },
      { id: 'food', group: 'At the airport', title: 'Declare all food', detail: 'Some food is allowed if declared; undeclared items can mean fines.', kind: 'official', sourceUrl: 'https://www.cbp.gov/travel/international-visitors/agricultural-items' },
      { id: 'connect', group: 'First evening', title: 'Tell family you arrived; get online', detail: 'Airport or campus Wi-Fi first, then a US SIM/eSIM.', kind: 'suggestion' },
      { id: 'i94-check', group: 'First evening', title: 'Check your I-94 within a few days', detail: 'Make sure it shows F-1 and D/S; fix errors early.', kind: 'official', sourceUrl: 'https://i94.cbp.dhs.gov' },
    ],
  },
  {
    id: 'work-authorization',
    title: 'Work rules: CPT, OPT, STEM OPT',
    subtitle: 'What you can do, and when (F-1)',
    items: [
      { id: 'on-campus', group: 'While studying', title: 'On-campus jobs: up to 20 h/week in session', detail: 'Full-time is allowed during official breaks if you will register for the next term. No separate authorization needed.', kind: 'official', sourceUrl: WORK_SRC },
      { id: 'cpt', group: 'While studying', title: 'CPT: off-campus work tied to your curriculum', detail: 'Authorized by your school (DSO), usually after one academic year, and only for training that is part of your program. You must have the authorization before you start.', kind: 'official', sourceUrl: WORK_SRC },
      { id: 'cpt-2026', group: 'While studying', title: 'Aug 2026: CPT narrowed', detail: 'New SEVP guidance limits CPT to training required for all students in the program; many schools stopped approving elective-credit internships. A lawsuit challenges it. Ask your international office before accepting an off-campus offer.', kind: 'official', sourceUrl: CPT_UPDATE },
      { id: 'cpt-opt', group: 'While studying', title: '12+ months full-time CPT removes OPT eligibility', detail: 'Part-time CPT does not affect OPT.', kind: 'official', sourceUrl: 'https://www.umass.edu/global-affairs/international-students-scholars/immigration/f1-students/employment/cpt' },
      { id: 'opt', group: 'After graduating', title: 'OPT: up to 12 months of work in your field', detail: 'Get your school’s recommendation, then file Form I-765 with USCIS. Post-completion OPT can be filed up to 90 days before your program ends and no later than 60 days after. Do not work until you hold the EAD card and the start date has arrived.', kind: 'official', sourceUrl: OPT_SRC },
      { id: 'stem-opt', group: 'After graduating', title: 'STEM OPT: 24-month extension', detail: 'For STEM degrees (computer science qualifies) with an E-Verify employer and a training plan (Form I-983). Apply before your OPT ends.', kind: 'official', sourceUrl: STEM_SRC },
      { id: 'self-employ', group: 'Watch out', title: 'Running your own business counts as work', detail: 'Actively building or running a company in the US needs work authorization, even unpaid. Owning shares passively is generally fine. Ask your international office.', kind: 'suggestion' },
    ],
  },
  {
    id: 'packing',
    title: 'Packing list',
    subtitle: 'For a student flying to the US',
    items: [
      { id: 'passport', group: 'Carry-on (never check these)', title: 'Passport with F-1 visa', detail: 'Valid for at least 6 months is a common recommendation.', kind: 'suggestion' },
      { id: 'i20', group: 'Carry-on (never check these)', title: 'Signed I-20', detail: 'You show it at the port of entry.', kind: 'official', sourceUrl: SITS },
      { id: 'sevis-receipt', group: 'Carry-on (never check these)', title: 'SEVIS fee receipt, admission letter, financial documents', detail: 'An officer may ask for them on arrival.', kind: 'suggestion' },
      { id: 'meds', group: 'Carry-on (never check these)', title: 'Medicines with prescriptions', detail: 'Keep them in original packaging with a copy of the prescription.', kind: 'suggestion' },
      { id: 'adapter', group: 'Electronics', title: 'US plug adapter (Type A/B)', detail: 'The US uses 120 V; check your chargers support 100–240 V.', kind: 'suggestion' },
      { id: 'laptop', group: 'Electronics', title: 'Laptop and charger', detail: '', kind: 'suggestion' },
      { id: 'winter', group: 'Clothes', title: 'Winter layers if you study in the north', detail: 'Boston/Amherst winters reach well below freezing. Buy a proper coat and boots locally if luggage space is tight.', kind: 'suggestion' },
      { id: 'formal', group: 'Clothes', title: 'One formal outfit', detail: 'For interviews, career fairs and presentations.', kind: 'suggestion' },
      { id: 'cash', group: 'Money', title: 'Some US dollars and a travel card', detail: 'Enough for the first few days (transport, food) before your bank account is open.', kind: 'suggestion' },
      { id: 'food', group: 'Food', title: 'Check customs rules before packing food', detail: 'Declare all food; some items (fresh produce, meat) are not allowed.', kind: 'official', sourceUrl: 'https://www.cbp.gov/travel/international-visitors/agricultural-items' },
    ],
  },
];

export const CHECKLIST_BY_ID: Record<string, Checklist> = Object.fromEntries(CHECKLISTS.map((c) => [c.id, c]));

/** Done/total for a checklist; ignores ticked ids that aren't in the list (e.g. removed items). */
export function progress(list: Checklist, done: string[]): { done: number; total: number; pct: number } {
  const ids = new Set(list.items.map((i) => i.id));
  const n = new Set(done.filter((d) => ids.has(d))).size;
  return { done: n, total: list.items.length, pct: list.items.length ? Math.round((n / list.items.length) * 100) : 0 };
}

/** Group items for display, keeping first-seen order. Items without a group go under "". */
export function grouped(list: Checklist): { group: string; items: ChecklistItem[] }[] {
  const out: { group: string; items: ChecklistItem[] }[] = [];
  for (const i of list.items) {
    const g = i.group ?? '';
    let bucket = out.find((b) => b.group === g);
    if (!bucket) { bucket = { group: g, items: [] }; out.push(bucket); }
    bucket.items.push(i);
  }
  return out;
}
