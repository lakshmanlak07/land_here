/**
 * Static, source-linked checklists (US / F-1). Pure data + progress helper; checked by lib/checklists.check.ts.
 * Every item is either an official rule (with an official source) or a labelled suggestion.
 */
import { CORRIDOR_CHECKLISTS } from './checklistsCorridors.ts';
import { MORE_CHECKLISTS } from './checklistsMore.ts';

export type ChecklistItem = {
  id: string; title: string; detail: string; kind: 'official' | 'suggestion'; sourceUrl?: string; group?: string;
  /** Step-by-step guide, shown when the task is opened. */
  steps?: string[];
  /** Documents to have ready for this task. */
  docs?: string[];
  /** Phone number to dial (opens the dialer, never calls by itself). */
  tel?: string;
};
/** `info` lists (FAQ, contacts) are read, not ticked: no checkbox, no XP. */
export type Checklist = { id: string; title: string; subtitle: string; items: ChecklistItem[]; info?: boolean };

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
  {
    id: 'staying-in-status',
    title: 'Staying in status',
    subtitle: 'The rules that keep your F-1 valid',
    items: [
      { id: 'full-time', title: 'Enrol full-time every fall and spring', detail: 'Undergraduates need at least 12 credit hours a term (graduate rules are set by your school). Dropping below without approval is a status violation.', kind: 'official', sourceUrl: 'https://www.ecfr.gov/current/title-8/chapter-I/subchapter-B/part-214/section-214.2#p-214.2(f)(6)' },
      { id: 'online', title: 'Only one online class counts toward full-time', detail: 'At most one class or 3 credits per term taken online count toward your full-time load.', kind: 'official', sourceUrl: 'https://www.ecfr.gov/current/title-8/chapter-I/subchapter-B/part-214/section-214.2#p-214.2(f)(6)(i)(G)' },
      { id: 'rcl', title: 'Need fewer credits? Get a Reduced Course Load first', detail: 'Medical or academic reasons can qualify, but your DSO must approve it before you drop.', kind: 'official', sourceUrl: 'https://studyinthestates.dhs.gov/students/maintaining-status' },
      { id: 'address10', title: 'Report a new address within 10 days', detail: 'Update it in your school portal so your SEVIS record is correct.', kind: 'official', sourceUrl: 'https://studyinthestates.dhs.gov/students/maintaining-status' },
      { id: 'i20-date', title: 'Watch your I-20 end date', detail: 'If you need more time, ask your DSO for an extension before the date on your I-20 passes.', kind: 'official', sourceUrl: 'https://studyinthestates.dhs.gov/students/maintaining-status' },
      { id: 'passport6', title: 'Keep your passport valid', detail: 'Renew early through your country’s embassy or consulate; you need a valid passport to travel and for most applications.', kind: 'suggestion' },
      { id: 'no-unauth-work', title: 'Never work without authorization', detail: 'Unauthorized work (including freelancing or paid gigs for US clients) can end your status and is very hard to fix.', kind: 'official', sourceUrl: 'https://www.uscis.gov/working-in-the-united-states/students-and-exchange-visitors/students-and-employment' },
    ],
  },
  {
    id: 'taxes',
    title: 'Taxes (F-1, nonresident)',
    subtitle: 'Form 8843, 1040-NR and the treaty',
    items: [
      { id: '8843', group: 'Everyone', title: 'File Form 8843 every year, even with zero income', detail: 'It tells the IRS you are an exempt student so your days don’t count toward tax residency. With no US income it is due June 15.', kind: 'official', sourceUrl: 'https://www.irs.gov/forms-pubs/about-form-8843' },
      { id: 'exempt5', group: 'Everyone', title: 'You are a nonresident for tax for 5 calendar years', detail: 'F-1 students are "exempt individuals" for any part of 5 calendar years; the Tax tool below works out yours.', kind: 'official', sourceUrl: 'https://www.irs.gov/individuals/international-taxpayers/exempt-individual-who-is-a-student' },
      { id: '1040nr', group: 'If you earned money', title: 'File Form 1040-NR by April 15', detail: 'Nonresidents with US income (an on-campus job, a taxable scholarship) file 1040-NR, not 1040. Do not use regular resident tax software.', kind: 'official', sourceUrl: 'https://www.irs.gov/forms-pubs/about-form-1040-nr' },
      { id: 'w2', group: 'If you earned money', title: 'Collect your W-2 / 1042-S', detail: 'Employers send these by early February. Keep them with your 8843.', kind: 'suggestion' },
      { id: 'fica', group: 'If you earned money', title: 'Check FICA wasn’t taken', detail: 'Nonresident F-1 students are generally exempt from Social Security and Medicare tax. If your payslip shows it, ask payroll for a refund.', kind: 'official', sourceUrl: 'https://www.irs.gov/individuals/international-taxpayers/foreign-student-liability-for-social-security-and-medicare-taxes' },
      { id: 'india', group: 'Students from India', title: 'Claim the standard deduction (US–India treaty)', detail: 'Students from India can take the standard deduction on 1040-NR, which most nonresidents cannot. See IRS Publication 519.', kind: 'official', sourceUrl: 'https://www.irs.gov/publications/p519' },
      { id: 'state', group: 'If you earned money', title: 'File your state return too', detail: 'Most states (including Massachusetts) tax wages earned there. Your school often provides free nonresident tax software.', kind: 'suggestion' },
    ],
  },
  {
    id: 'travel-reentry',
    title: 'Travelling abroad & coming back',
    subtitle: 'Breaks, trips home, re-entry',
    items: [
      { id: 'signature', title: 'Get a travel signature on your I-20', detail: 'It is valid for 12 months while studying (6 months on OPT). Ask your international office a few weeks before you leave.', kind: 'official', sourceUrl: 'https://studyinthestates.dhs.gov/students/traveling-as-an-international-student' },
      { id: 'visa-valid', title: 'Check your visa stamp is still valid on return', detail: 'An expired visa stamp means a new visa appointment abroad before you can re-enter. Your status can be valid while the stamp is expired.', kind: 'official', sourceUrl: 'https://studyinthestates.dhs.gov/students/traveling-as-an-international-student' },
      { id: 'canada-trv', title: 'Visiting Canada? Check if you need a visa', detail: 'Many nationalities (including India) need a Canadian visitor visa even with a US visa. Apply weeks ahead; biometrics may be required.', kind: 'official', sourceUrl: 'https://ircc.canada.ca/english/visit/visas.asp' },
      { id: 'carry', title: 'Carry: passport, visa, signed I-20, enrolment letter', detail: 'Also keep proof of funds handy. Never pack these in checked luggage.', kind: 'official', sourceUrl: 'https://studyinthestates.dhs.gov/students/traveling-as-an-international-student' },
      { id: '5month', title: 'Away 5+ months? Talk to your DSO first', detail: 'A long absence can end your SEVIS record and require a new I-20.', kind: 'official', sourceUrl: 'https://studyinthestates.dhs.gov/students/traveling-as-an-international-student' },
      { id: 'i94-after', title: 'Check your new I-94 after you land', detail: 'Every entry creates a new record; make sure it says F-1 and D/S.', kind: 'official', sourceUrl: 'https://i94.cbp.dhs.gov' },
    ],
  },
  {
    id: 'ssn',
    title: 'Getting a Social Security number',
    subtitle: 'Only once you have a job',
    items: [
      { id: 'offer', title: 'Get an on-campus job offer (or work authorization)', detail: 'F-1 students without work can’t get an SSN; you need an offer letter or an EAD.', kind: 'official', sourceUrl: 'https://www.ssa.gov/ssnumber/' },
      { id: 'dso-letter', title: 'Ask your international office for an SSN letter', detail: 'Most schools issue a letter confirming your status and the job.', kind: 'suggestion' },
      { id: 'wait', title: 'Wait about 10 days after arriving', detail: 'Applying before your SEVIS record is active can delay the application.', kind: 'suggestion' },
      { id: 'apply', title: 'Apply online, then visit the Social Security office', detail: 'Bring passport, I-94, I-20, the offer letter and the school letter.', kind: 'official', sourceUrl: 'https://www.ssa.gov/ssnumber/' },
      { id: 'protect', title: 'Keep the card at home', detail: 'Don’t carry it in your wallet; give the number only to employers, banks and the tax office.', kind: 'suggestion' },
    ],
  },
  {
    id: 'bank-credit',
    title: 'Banking & building credit',
    subtitle: 'Start your US credit history early',
    items: [
      { id: 'account', title: 'Open a checking account', detail: 'Many banks open student accounts with passport, I-20 and a US address; an SSN is not always required.', kind: 'suggestion' },
      { id: 'card', title: 'Get a secured or student credit card', detail: 'A small limit is fine. Credit history matters later for apartments, phone plans and car loans.', kind: 'suggestion' },
      { id: 'util', title: 'Keep utilization under 30%', detail: 'Use less than about 30% of your limit and pay the full statement balance every month. The calculator in Student toolkit shows your number.', kind: 'official', sourceUrl: 'https://www.consumerfinance.gov/ask-cfpb/what-is-a-credit-utilization-rate-en-1997/' },
      { id: 'autopay', title: 'Turn on autopay', detail: 'One missed payment can hurt your score for years.', kind: 'suggestion' },
      { id: 'transfers', title: 'Compare money-transfer costs from home', detail: 'Check the exchange rate and fees together; the cheapest "fee" is often not the cheapest transfer.', kind: 'official', sourceUrl: 'https://www.consumerfinance.gov/consumer-tools/money-transfers/' },
      { id: 'scams', title: 'Ignore "IRS/police" calls demanding payment', detail: 'Government agencies don’t demand gift cards, crypto or wire transfers by phone.', kind: 'official', sourceUrl: 'https://consumer.ftc.gov/articles/government-imposter-scams' },
    ],
  },
  {
    id: 'lost-documents',
    title: 'Lost passport, I-20 or I-94',
    subtitle: 'What to do, in order',
    items: [
      { id: 'police', title: 'File a police report for a lost or stolen passport', detail: 'Most consulates ask for one before issuing a replacement.', kind: 'suggestion' },
      { id: 'consulate', title: 'Contact your country’s embassy or consulate', detail: 'Only your own government can replace your passport. Indian citizens apply through the Indian embassy/consulate service provider.', kind: 'official', sourceUrl: 'https://www.indianembassyusa.gov.in/' },
      { id: 'i20-new', title: 'Ask your DSO to reprint your I-20', detail: 'Your school can issue a new copy of your I-20 from SEVIS.', kind: 'official', sourceUrl: 'https://studyinthestates.dhs.gov/students/maintaining-status' },
      { id: 'i94-print', title: 'Reprint your I-94 online', detail: 'Your most recent I-94 can be downloaded any time.', kind: 'official', sourceUrl: 'https://i94.cbp.dhs.gov' },
      { id: 'visa-stamp', title: 'A lost visa stamp is replaced only abroad', detail: 'You can stay in the US in status without it; you need a new visa before your next re-entry.', kind: 'official', sourceUrl: 'https://travel.state.gov/content/travel/en/us-visas/study/student-visa.html' },
    ],
  },
  {
    id: 'before-graduating',
    title: 'Before you graduate',
    subtitle: 'OPT timing and the grace period',
    items: [
      { id: 'opt-window', title: 'File OPT in the window', detail: 'Post-completion OPT can be filed up to 90 days before your program end date and no later than 60 days after. The OPT tool below gives your dates.', kind: 'official', sourceUrl: 'https://www.uscis.gov/working-in-the-united-states/students-and-exchange-visitors/optional-practical-training-opt-for-f-1-students' },
      { id: 'dso-rec', title: 'Get your DSO’s OPT recommendation first', detail: 'Your school enters it in SEVIS and gives you an updated I-20; file within 30 days of that recommendation.', kind: 'official', sourceUrl: 'https://www.uscis.gov/working-in-the-united-states/students-and-exchange-visitors/optional-practical-training-opt-for-f-1-students' },
      { id: 'unemployment', title: 'Track unemployment days on OPT', detail: 'Up to 90 days of unemployment on post-completion OPT, plus 60 more on STEM OPT (150 total).', kind: 'official', sourceUrl: 'https://studyinthestates.dhs.gov/sevis-help-hub/student-records/fm-student-employment/f-1-optional-practical-training-opt' },
      { id: 'grace', title: 'Know your 60-day grace period', detail: 'After your program (or OPT) ends you have 60 days to leave, transfer or change status.', kind: 'official', sourceUrl: 'https://studyinthestates.dhs.gov/students/maintaining-status' },
      { id: 'report', title: 'Report your employer within 10 days', detail: 'On OPT, report employer and address changes in the SEVP portal within 10 days.', kind: 'official', sourceUrl: 'https://studyinthestates.dhs.gov/sevp-portal-help' },
    ],
  },
  {
    id: 'medical-care',
    title: 'Getting medical care in the US',
    subtitle: 'Where to go, and what it costs',
    items: [
      { id: 'card', title: 'Carry your insurance card (or a photo of it)', detail: 'Clinics ask for it first. Know your plan’s deductible, copay and which providers are in-network.', kind: 'suggestion' },
      { id: 'campus', title: 'Start with campus health services', detail: 'Usually the cheapest option for students, and often covered by the student health plan.', kind: 'suggestion' },
      { id: 'urgent', title: 'Urgent care for non-emergencies after hours', detail: 'Sprains, fevers, infections. Far cheaper than the emergency room.', kind: 'suggestion' },
      { id: 'er', title: 'Emergency room or 911 for emergencies', detail: 'Chest pain, trouble breathing, serious injury. Emergencies come first; sort out cost later.', kind: 'suggestion' },
      { id: 'eob', title: 'Read the "Explanation of Benefits" before paying a bill', detail: 'It shows what insurance covered. Call the provider about anything that looks wrong; bills are often negotiable.', kind: 'suggestion' },
      { id: 'meds', title: 'Bring enough prescription medicine and the prescription', detail: 'Keep medicines in original packaging; check that they are legal in the US before you travel.', kind: 'official', sourceUrl: 'https://www.cbp.gov/travel/international-visitors/kbyg/prohibited-restricted' },
      { id: 'note', title: 'Missed class because you were sick? Get a note', detail: 'Many professors only excuse absences with a dated note from a clinic. Ask for one at the visit.', kind: 'suggestion' },
    ],
  },
  {
    id: 'renting',
    title: 'Renting an apartment',
    subtitle: 'Avoid scams, know your deposit rights',
    items: [
      { id: 'scam', title: 'Never wire money or pay before seeing the place', detail: 'Rental scams ask for deposits by wire, gift card or crypto for places you haven’t seen or that are priced far below market.', kind: 'official', sourceUrl: 'https://www.ftc.gov/news-events/data-visualizations/data-spotlight/2025/12/rental-scams-hit-home-65-million-reported-losses' },
      { id: 'deposit-ma', title: 'Massachusetts: deposit is capped at one month’s rent', detail: 'The landlord must give you a receipt, keep it in a separate account, and return it (with interest) within 30 days after you move out, minus documented damage.', kind: 'official', sourceUrl: 'https://www.mass.gov/info-details/massachusetts-law-about-tenants-security-deposits' },
      { id: 'condition', title: 'Photograph every room on move-in day', detail: 'Date-stamped photos are your best evidence when the deposit is returned.', kind: 'suggestion' },
      { id: 'lease', title: 'Read the whole lease before signing', detail: 'Check the length, who pays utilities, subletting rules, and what happens if you leave early.', kind: 'suggestion' },
      { id: 'cosign', title: 'No US credit history? Ask about alternatives', detail: 'Some landlords accept a larger upfront payment, a guarantor service or proof of funds instead of a credit check.', kind: 'suggestion' },
      { id: 'insurance', title: 'Get renter’s insurance', detail: 'Usually inexpensive; covers your belongings and liability.', kind: 'suggestion' },
      { id: 'sevis-addr', title: 'Report your new address within 10 days', detail: 'Update it with your school so your SEVIS record is correct.', kind: 'official', sourceUrl: 'https://studyinthestates.dhs.gov/students/maintaining-status' },
    ],
  },
  {
    id: 'winter',
    title: 'Getting ready for winter',
    subtitle: 'Your first cold season',
    items: [
      { id: 'layers', title: 'Dress in layers, plus hat, gloves and a warm coat', detail: 'Cover exposed skin in very cold or windy weather; wet clothing loses its warmth.', kind: 'official', sourceUrl: 'https://www.cdc.gov/winter-weather/site.html' },
      { id: 'boots', title: 'Buy waterproof boots with good grip', detail: 'Ice and slush are the main hazard on campus paths.', kind: 'suggestion' },
      { id: 'frostbite', title: 'Know the signs of frostbite and hypothermia', detail: 'Numb, white or greyish skin, or shivering, confusion and drowsiness: get indoors and get help.', kind: 'official', sourceUrl: 'https://www.cdc.gov/winter-weather/site.html' },
      { id: 'alerts', title: 'Sign up for campus emergency and closure alerts', detail: 'Snow days and delays are announced by text and email.', kind: 'suggestion' },
      { id: 'vitd', title: 'Get daylight and keep a routine', detail: 'Short days can affect mood and sleep. Campus counselling is there if winter feels hard.', kind: 'suggestion' },
      { id: 'heat', title: 'Never use a stove or oven to heat a room', detail: 'It is a carbon monoxide risk. Report heating problems to housing.', kind: 'official', sourceUrl: 'https://www.cdc.gov/winter-weather/site.html' },
    ],
  },
  {
    id: 'campus-job',
    title: 'Starting an on-campus job',
    subtitle: 'Paperwork for F-1 students',
    items: [
      { id: 'hours', title: 'Up to 20 hours a week while classes are in session', detail: 'Full-time is allowed during official breaks if you’re continuing next term. The Hours log in LandHere tracks this.', kind: 'official', sourceUrl: 'https://www.uscis.gov/i-9-central/form-i-9-resources/handbook-for-employers-m-274/70-evidence-of-employment-authorization-for-certain-categories/74-exchange-visitors-and-students/742-f-1-and-m-1-nonimmigrant-students' },
      { id: 'i9', title: 'Complete Form I-9 by your third day of work', detail: 'Your employer must check your documents within 3 business days of your start date. F-1 students usually show passport + I-94 (+ I-20).', kind: 'official', sourceUrl: 'https://www.uscis.gov/i-9-central/completing-form-i-9/completing-section-2-employer-review-and-attestation' },
      { id: 'ssn-job', title: 'Apply for your Social Security number', detail: 'You can apply once you have the job offer. See the SSN guide.', kind: 'official', sourceUrl: 'https://www.ssa.gov/ssnumber/' },
      { id: 'w4', title: 'Fill in Form W-4 as a nonresident', detail: 'Nonresidents follow special W-4 instructions (IRS Notice 1392): no "exempt", single filing status.', kind: 'official', sourceUrl: 'https://www.irs.gov/forms-pubs/about-notice-1392' },
      { id: 'treaty', title: 'Ask payroll about tax-treaty benefits', detail: 'Some countries’ students get treaty benefits on wages (Form 8233). Payroll can tell you if yours applies.', kind: 'official', sourceUrl: 'https://www.irs.gov/forms-pubs/about-form-8233' },
      { id: 'payslip', title: 'Check your first payslip', detail: 'Nonresident F-1 students are usually exempt from Social Security and Medicare (FICA) tax.', kind: 'official', sourceUrl: 'https://www.irs.gov/individuals/international-taxpayers/foreign-student-liability-for-social-security-and-medicare-taxes' },
    ],
  },
  {
    id: 'registration',
    title: 'Registering for next semester',
    subtitle: 'Get the classes you need',
    items: [
      { id: 'holds', title: 'Clear every hold on your account first', detail: 'Orientation modules, health forms or unpaid bills can block registration. Holds can take days to clear.', kind: 'suggestion' },
      { id: 'time', title: 'Find your enrollment appointment time', detail: 'Be online the minute it opens; popular sections fill fast.', kind: 'suggestion' },
      { id: 'advisor', title: 'Meet your advisor and check prerequisites', detail: 'Plan the next 2–3 semesters so prerequisites line up.', kind: 'suggestion' },
      { id: 'backup', title: 'Pick backup sections and use the waitlist', detail: 'Have a second choice for each class.', kind: 'suggestion' },
      { id: 'ft', title: 'Stay full-time (12+ credits for undergrads)', detail: 'Only one online class (3 credits) counts toward full-time.', kind: 'official', sourceUrl: 'https://www.ecfr.gov/current/title-8/chapter-I/subchapter-B/part-214/section-214.2#p-214.2(f)(6)' },
      { id: 'transfer', title: 'Planning to transfer? Match the target school’s requirements', detail: 'Check which of your courses transfer and which ones the target major requires before applying.', kind: 'suggestion' },
    ],
  },
  {
    id: 'finals',
    title: 'Finals week',
    subtitle: 'Finish the semester strong',
    items: [
      { id: 'schedule', title: 'Check the official final exam schedule', detail: 'Final exam times differ from class times. Put every exam in your calendar with its room.', kind: 'suggestion' },
      { id: 'conflict', title: 'Exam conflict? Tell your instructor early', detail: 'Most courses require you to request a make-up well before the exam.', kind: 'suggestion' },
      { id: 'grades', title: 'Work out what you need on each final', detail: 'Use the Final grade tool in Campus toolkit to see where your effort matters most.', kind: 'suggestion' },
      { id: 'sleep', title: 'Sleep 7+ hours, especially the night before', detail: 'Sleep consolidates memory; all-nighters usually cost more than they gain.', kind: 'suggestion' },
      { id: 'travel', title: 'Don’t book flights before your last exam', detail: 'Exams are rarely moved for travel.', kind: 'suggestion' },
    ],
  },
  {
    id: 'end-of-year',
    title: 'End of the academic year',
    subtitle: 'Summer plans as an F-1 student',
    items: [
      { id: 'summer-work', title: 'On-campus work can be full-time in summer', detail: 'Allowed during official breaks if you will enrol in the next term. Off-campus work still needs authorization.', kind: 'official', sourceUrl: 'https://www.uscis.gov/i-9-central/form-i-9-resources/handbook-for-employers-m-274/70-evidence-of-employment-authorization-for-certain-categories/74-exchange-visitors-and-students/742-f-1-and-m-1-nonimmigrant-students' },
      { id: 'signature', title: 'Travelling home? Check your I-20 travel signature', detail: 'Valid for 12 months while studying. See the Travel signature tool.', kind: 'official', sourceUrl: 'https://studyinthestates.dhs.gov/students/traveling-as-an-international-student' },
      { id: 'storage', title: 'Book summer storage and move-out', detail: 'Move-out dates are strict; storage fills up near the end of term.', kind: 'suggestion' },
      { id: 'housing', title: 'Confirm next year’s housing', detail: 'Leases and housing selection often close in spring.', kind: 'suggestion' },
      { id: 'abroad-work', title: 'Working abroad (for example at home) this summer?', detail: 'Work done entirely outside the US doesn’t need US work authorization, but your school may have its own approval form. Ask your international office.', kind: 'suggestion' },
    ],
  },
  {
    id: 'safety',
    title: 'Safety and emergencies',
    subtitle: 'Numbers and steps to know',
    items: [
      { id: '911', title: 'Call 911 for police, fire or medical emergencies', detail: 'Free from any phone in the US, including without a SIM in many cases.', kind: 'official', sourceUrl: 'https://www.911.gov/' },
      { id: 'campus-police', title: 'Save your campus police number', detail: 'Faster for on-campus incidents; many campuses also offer safety escorts at night.', kind: 'suggestion' },
      { id: 'contacts', title: 'Save emergency contacts on your phone and on paper', detail: 'A family member, a friend nearby, and your international office.', kind: 'suggestion' },
      { id: 'step', title: 'Register with your country’s embassy if it offers it', detail: 'Helps them reach you in an emergency. India runs a portal for Indian students abroad.', kind: 'suggestion' },
      { id: 'scam-call', title: 'Hang up on "immigration" or "police" calls demanding money', detail: 'Government agencies don’t demand payment by phone, gift card or crypto.', kind: 'official', sourceUrl: 'https://consumer.ftc.gov/articles/government-imposter-scams' },
      { id: 'counsel', title: 'Free counselling is available on campus', detail: 'Homesickness and stress are common in the first year; reaching out early helps.', kind: 'suggestion' },
    ],
  },
  {
    id: 'visa-f1',
    title: 'F-1 visa checklist',
    subtitle: 'From I-20 to interview',
    items: [
      { id: 'i20', title: 'Receive and check your I-20', detail: 'Check your name, date of birth, program and dates match your passport. Ask your school to fix errors before you pay any fee.', kind: 'official', sourceUrl: SITS, docs: ['Passport', 'Admission letter'] },
      { id: 'sevis-fee', title: 'Pay the I-901 SEVIS fee', detail: 'Pay at least 3 business days before your interview and keep the receipt. The current amount is on the official payment site.', kind: 'official', sourceUrl: 'https://www.fmjfee.com/', docs: ['I-20 (for your SEVIS ID)', 'Passport'], steps: ['Open the official I-901 site', 'Enter your SEVIS ID and school code from the I-20', 'Pay, then save and print the receipt'] },
      { id: 'ds160', title: 'Complete the DS-160 form', detail: 'The online nonimmigrant visa application. Save your application ID as you go; the form times out.', kind: 'official', sourceUrl: 'https://ceac.state.gov/genniv/', docs: ['Passport', 'I-20', 'Digital photo', 'Travel and education history'], steps: ['Pick the embassy or consulate where you will interview', 'Fill in each section and save often', 'Upload your photo', 'Submit and print the confirmation page with the barcode'] },
      { id: 'appointment', title: 'Pay the visa fee and book the interview', detail: 'An F-1 visa can be issued up to 365 days before your program start date. Fees and booking steps are on the State Department page.', kind: 'official', sourceUrl: 'https://travel.state.gov/content/travel/en/us-visas/study/student-visa.html', docs: ['DS-160 confirmation', 'Passport'] },
      { id: 'documents', title: 'Put your interview documents in one folder', detail: 'Bring originals. The officer may not ask for all of them, but have them ready.', kind: 'official', sourceUrl: 'https://travel.state.gov/content/travel/en/us-visas/study/student-visa.html', docs: ['Passport', 'DS-160 confirmation page', 'Fee payment receipt', 'Photo', 'I-20', 'SEVIS fee receipt', 'Transcripts and test scores', 'Proof of funds'] },
      { id: 'practice', title: 'Practise the interview', detail: 'Short, honest answers about your school, your funding and your plans. Use Interview practice in LandHere.', kind: 'suggestion' },
      { id: 'after', title: 'After approval: check the visa stamp', detail: 'When your passport comes back, check the name, visa class (F-1) and dates on the stamp.', kind: 'suggestion' },
    ],
  },
  {
    id: 'housing',
    title: 'Housing before you arrive',
    subtitle: 'Have a bed sorted before the flight',
    items: [
      { id: 'on-off', title: 'Decide: on campus or off campus', detail: 'Campus housing is simpler for a first year (no credit check, furniture included). Check your school’s housing page for what it offers international students.', kind: 'suggestion' },
      { id: 'apply', title: 'Apply for campus housing by your school’s date', detail: 'Housing forms often open right after you accept your offer and can fill up. The date is on your school’s housing page.', kind: 'suggestion', docs: ['Student ID number', 'Admission letter'] },
      { id: 'scam', title: 'Renting off campus? Never pay before seeing the place', detail: 'Rental scams ask for deposits by wire, gift card or crypto for places you haven’t seen. Ask a friend or your school’s off-campus housing office to view it for you.', kind: 'official', sourceUrl: 'https://www.ftc.gov/news-events/data-visualizations/data-spotlight/2025/12/rental-scams-hit-home-65-million-reported-losses' },
      { id: 'temp', title: 'Book temporary housing for the first nights if needed', detail: 'If your room is not ready on the day you land, book a few nights near campus and ask your international office about early arrival options.', kind: 'suggestion' },
      { id: 'address', title: 'Write down your US address', detail: 'You need it on arrival forms and must give it to your school after you arrive.', kind: 'official', sourceUrl: SITS },
      { id: 'movein', title: 'Check the move-in date and what is provided', detail: 'Ask whether bedding, kitchen items and internet are included so you know what to buy in the first week.', kind: 'suggestion' },
    ],
  },
  {
    id: 'health-insurance',
    title: 'Health insurance',
    subtitle: 'Sort cover before classes start',
    items: [
      { id: 'school-plan', title: 'Read your school’s insurance requirement', detail: 'Most universities require health insurance and enrol you in the student plan automatically. The rule and the price are on your school’s student health page.', kind: 'suggestion' },
      { id: 'waiver', title: 'Decide: school plan or waiver', detail: 'If you have other cover you may be able to waive the school plan, but only if it meets the school’s minimums and you apply by the waiver date.', kind: 'suggestion', docs: ['Policy document of your other plan'] },
      { id: 'immunization', title: 'Submit your immunization records', detail: 'Schools ask for vaccine records before registration; missing forms can put a hold on your account. Get them signed by a doctor at home.', kind: 'suggestion', docs: ['Vaccination record in English', 'School health form'] },
      { id: 'terms', title: 'Learn four words: premium, deductible, copay, in-network', detail: 'They decide what a visit really costs you. The Doctor bill tool in Student toolkit works through an example.', kind: 'suggestion' },
      { id: 'card', title: 'Save your insurance card on your phone', detail: 'Clinics ask for it first. Note the member ID and the phone number on the back.', kind: 'suggestion' },
      { id: 'meds', title: 'Bring prescriptions for medicine you take', detail: 'Keep medicines in original packaging with a copy of the prescription, and check they are allowed in the US.', kind: 'suggestion' },
    ],
  },
  {
    id: 'enrollment',
    title: 'University enrollment',
    subtitle: 'From offer to first class',
    items: [
      { id: 'accept', title: 'Accept your offer and pay the deposit', detail: 'The deadline and amount are in your admission letter or portal.', kind: 'suggestion' },
      { id: 'portal', title: 'Activate your student account and .edu email', detail: 'Everything after this (housing, registration, bills) arrives at the school email. Check it daily.', kind: 'suggestion' },
      { id: 'i20-request', title: 'Request your I-20', detail: 'Your school issues the I-20 after you show proof of funding and a passport copy.', kind: 'official', sourceUrl: SITS, docs: ['Passport copy', 'Bank statements or sponsor letter', 'Scholarship letter if any'] },
      { id: 'transcripts', title: 'Send final transcripts and test scores', detail: 'Schools usually need official final documents before your first term; missing ones can block registration.', kind: 'suggestion', docs: ['Final transcripts', 'Degree or leaving certificate', 'Test score reports'] },
      { id: 'orientation', title: 'Sign up for international student orientation', detail: 'Often mandatory, and where your SEVIS check-in happens.', kind: 'suggestion' },
      { id: 'checkin', title: 'Complete immigration check-in after you land', detail: 'Your school must register you in SEVIS after arrival so your record becomes active.', kind: 'official', sourceUrl: SITS, docs: ['Passport', 'Visa', 'I-20', 'I-94 record'] },
      { id: 'register', title: 'Register for a full-time course load', detail: 'F-1 students must enrol full-time each fall and spring. See the Staying in status checklist.', kind: 'official', sourceUrl: 'https://studyinthestates.dhs.gov/students/maintaining-status' },
      { id: 'bill', title: 'Pay your term bill or set up a payment plan', detail: 'Due dates and plans are on your school’s bursar or student accounts page.', kind: 'suggestion' },
    ],
  },
  {
    id: 'first-week',
    title: 'First week at university',
    subtitle: 'Seven days, the essentials',
    items: [
      { id: 'checkin', group: 'Day 1–2', title: 'Check in with the international student office', detail: 'Bring your documents. This activates your SEVIS record.', kind: 'official', sourceUrl: SITS, docs: ['Passport', 'Visa', 'I-20', 'I-94 record'] },
      { id: 'id', group: 'Day 1–2', title: 'Collect your campus ID card', detail: 'It opens buildings and is often your bus pass and library card.', kind: 'suggestion' },
      { id: 'sim', group: 'Day 1–2', title: 'Get a US phone number', detail: 'See the Phone and SIM checklist.', kind: 'suggestion' },
      { id: 'wifi', group: 'Day 1–2', title: 'Connect to campus Wi-Fi and set up two-factor login', detail: 'You need it for email, the course site and registration.', kind: 'suggestion' },
      { id: 'orientation', group: 'Day 3–5', title: 'Go to orientation', detail: 'You meet advisors and other new students, and learn the rules that apply to you.', kind: 'suggestion' },
      { id: 'tour', group: 'Day 3–5', title: 'Walk to each of your classrooms', detail: 'Find the buildings before the first day, plus the library, health centre and dining hall.', kind: 'suggestion' },
      { id: 'bank', group: 'Day 3–5', title: 'Open a bank account', detail: 'See the Banking checklist.', kind: 'suggestion' },
      { id: 'basics', group: 'Day 6–7', title: 'Buy bedding, kitchen basics and groceries', detail: 'Ask older students where the cheap stores are and whether there is a free shuttle.', kind: 'suggestion' },
      { id: 'advisor', group: 'Day 6–7', title: 'Meet your academic advisor', detail: 'Confirm your classes count toward your degree and that you are full-time.', kind: 'suggestion' },
      { id: 'clubs', group: 'Day 6–7', title: 'Join one club or student group', detail: 'The fastest way to make friends in a new country.', kind: 'suggestion' },
    ],
  },
  {
    id: 'phone-sim',
    title: 'Phone and SIM setup',
    subtitle: 'Get a US number that works',
    items: [
      { id: 'unlock', group: 'Before you fly', title: 'Check your phone is unlocked', detail: 'A phone locked to your home carrier will not accept a US SIM. Ask your carrier to unlock it before you leave.', kind: 'suggestion' },
      { id: 'esim', group: 'Before you fly', title: 'Check if your phone supports eSIM', detail: 'With eSIM you can set up a US plan before landing and keep your home SIM in the phone.', kind: 'suggestion' },
      { id: 'home-otp', group: 'Before you fly', title: 'Keep your home number alive for bank codes', detail: 'Banks at home send one-time codes by SMS. Switch your home plan to the cheapest one that still receives SMS abroad.', kind: 'suggestion' },
      { id: 'choose', group: 'After you land', title: 'Choose prepaid first', detail: 'Prepaid plans need no credit check and no Social Security number. Compare data, coverage near campus and international calling.', kind: 'suggestion', docs: ['Passport', 'US address', 'Payment card'] },
      { id: 'activate', group: 'After you land', title: 'Activate and test calls, SMS and data', detail: 'Do it in the store or on Wi-Fi so you are not stuck without a connection.', kind: 'suggestion', steps: ['Insert the SIM or scan the eSIM code', 'Restart the phone', 'Make a call and send a text', 'Turn off Wi-Fi and load a page'] },
      { id: 'update', group: 'After you land', title: 'Give your new number to your school and bank', detail: 'Update the student portal so emergency alerts and two-factor codes reach you.', kind: 'suggestion' },
      { id: 'wifi-call', group: 'After you land', title: 'Use Wi-Fi calling apps to call home', detail: 'Internet calls are free on campus Wi-Fi; regular international calls are not.', kind: 'suggestion' },
    ],
  },
  {
    id: 'public-transport',
    title: 'Public transportation',
    subtitle: 'Getting around without a car',
    items: [
      { id: 'student-pass', title: 'Check if your student ID is a transit pass', detail: 'Many universities include free or discounted local buses in your fees. Look on your school’s transportation page.', kind: 'suggestion' },
      { id: 'app', title: 'Install your city’s transit app and a maps app', detail: 'Live arrival times matter: buses outside big cities may run only once or twice an hour.', kind: 'suggestion' },
      { id: 'shuttle', title: 'Learn the campus shuttle routes', detail: 'Includes late-night and grocery shuttles on many campuses.', kind: 'suggestion' },
      { id: 'pay', title: 'Know how to pay before you board', detail: 'Some buses take exact cash only; most cities use a reloadable card or phone tap.', kind: 'suggestion' },
      { id: 'night', title: 'Plan your way home at night', detail: 'Check the time of the last bus and whether campus offers a safe-ride service.', kind: 'suggestion' },
      { id: 'intercity', title: 'For other cities: bus and train first', detail: 'Intercity buses and Amtrak trains are usually cheaper than flying for short trips. Book early.', kind: 'suggestion' },
      { id: 'drive', title: 'Want to drive? Check your state’s licence rules', detail: 'Rules for foreign licences differ by state. Your state’s motor vehicle agency (DMV/RMV) site has them; expect to need your passport, I-20 and I-94.', kind: 'suggestion', sourceUrl: 'https://www.usa.gov/state-motor-vehicle-services' },
    ],
  },
  {
    id: 'emergency',
    title: 'Emergency contacts',
    subtitle: 'Numbers to save today',
    info: true,
    items: [
      { id: '911', title: '911 — police, fire, ambulance', detail: 'For any life-threatening emergency. Free from any phone. Say where you are first.', kind: 'official', sourceUrl: 'https://www.911.gov/', tel: '911' },
      { id: '988', title: '988 — Suicide & Crisis Lifeline', detail: 'Call or text 988 any time for free, confidential support for you or a friend.', kind: 'official', sourceUrl: 'https://988lifeline.org/', tel: '988' },
      { id: 'poison', title: '1-800-222-1222 — Poison Help', detail: 'Free, 24 hours, for swallowed chemicals, medicine mistakes and bites.', kind: 'official', sourceUrl: 'https://poisonhelp.hrsa.gov/', tel: '18002221222' },
      { id: 'campus-police', title: 'Campus police', detail: 'The number is on your school’s public safety page and often on the back of your ID card. Add it below.', kind: 'suggestion' },
      { id: 'iso', title: 'International student office', detail: 'For anything about your visa or status. Many offices have an after-hours emergency line. Add it below.', kind: 'suggestion' },
      { id: 'embassy', title: 'Your country’s embassy or consulate', detail: 'For a lost passport or serious trouble. Indian citizens: the Embassy of India lists consulates and emergency numbers.', kind: 'official', sourceUrl: 'https://www.indianembassyusa.gov.in/' },
      { id: 'family', title: 'Family and one friend nearby', detail: 'Add them below, and keep the numbers on paper in your wallet too.', kind: 'suggestion' },
    ],
  },
  {
    id: 'edu-email',
    title: '.edu email perks',
    subtitle: 'What your student email unlocks',
    items: [
      { id: 'secure', title: 'Set up your .edu email and turn on two-factor login', detail: 'The school sends bills, registration times and immigration notices here.', kind: 'suggestion' },
      { id: 'forward', title: 'Check it daily (or add it to your phone’s mail app)', detail: 'Missing a school email is the most common reason students miss a deadline.', kind: 'suggestion' },
      { id: 'github', title: 'GitHub Student Developer Pack', detail: 'Free developer tools and cloud credits for verified students.', kind: 'official', sourceUrl: 'https://education.github.com/pack' },
      { id: 'software', title: 'Free software from your school', detail: 'Most universities give students office software, cloud storage and licensed tools. Search your school’s IT page before buying anything.', kind: 'suggestion' },
      { id: 'library', title: 'Library access: journals, news and textbooks', detail: 'Your login opens paid databases and newspapers, and many libraries lend course textbooks.', kind: 'suggestion' },
      { id: 'discounts', title: 'Student discounts', detail: 'Laptops, music, streaming, transit and museums often have student prices. Ask “do you have a student discount?” and show your ID or .edu email.', kind: 'suggestion' },
      { id: 'after', title: 'Before you graduate: check when the account closes', detail: 'Move personal files and update logins that use the .edu address.', kind: 'suggestion' },
    ],
  },
  {
    id: 'faq',
    title: 'International student FAQ',
    subtitle: 'Short answers, official sources',
    info: true,
    items: [
      { id: 'work', title: 'Can I work while studying?', detail: 'On campus: up to 20 hours a week while classes are in session, full-time in official breaks. Off campus needs authorization (CPT or OPT) before you start.', kind: 'official', sourceUrl: WORK_SRC },
      { id: 'early', title: 'How early can I enter the US?', detail: 'No more than 30 days before the program start date on your I-20.', kind: 'official', sourceUrl: 'https://studyinthestates.dhs.gov/2023/05/what-to-know-about-new-student-visa-guidance' },
      { id: 'visa-expired', title: 'My visa stamp expired. Do I have to leave?', detail: 'No. You can stay while you maintain status and your I-20 is valid. You need a new visa only to re-enter after travelling abroad.', kind: 'official', sourceUrl: 'https://studyinthestates.dhs.gov/students/traveling-as-an-international-student' },
      { id: 'ssn', title: 'Do I need a Social Security number?', detail: 'Only to work. F-1 students can generally get one only with a job offer or work authorization. Banks and phone plans do not always need it.', kind: 'official', sourceUrl: 'https://www.ssa.gov/ssnumber/' },
      { id: 'fulltime', title: 'Can I drop a class?', detail: 'Not if it takes you below full-time, unless your international office approves a Reduced Course Load first.', kind: 'official', sourceUrl: 'https://studyinthestates.dhs.gov/students/maintaining-status' },
      { id: 'move', title: 'I moved. Who do I tell?', detail: 'Report your new address to your school within 10 days.', kind: 'official', sourceUrl: 'https://studyinthestates.dhs.gov/students/maintaining-status' },
      { id: 'tax', title: 'Do I file taxes with no income?', detail: 'Yes: Form 8843 every year, even with zero income. See the Taxes checklist.', kind: 'suggestion' },
      { id: 'after-grad', title: 'How long can I stay after graduating?', detail: '60 days to leave, transfer or change status, unless you have applied for OPT.', kind: 'official', sourceUrl: 'https://studyinthestates.dhs.gov/students/maintaining-status' },
      { id: 'who', title: 'Who do I ask about my own case?', detail: 'Your school’s international student office (your DSO). LandHere gives general information, not legal advice.', kind: 'suggestion' },
    ],
  },
  ...MORE_CHECKLISTS,
  ...CORRIDOR_CHECKLISTS,
  { id: 'my-tasks', title: 'My tasks', subtitle: 'Your own to-dos', items: [] },
];

/**
 * Step-by-step guides and document lists for the tasks on the main path, keyed list → task.
 * These are practical how-to steps (suggestions), not rules: the rule and its source stay on the task itself.
 * Merged into CHECKLISTS below; lib/checklists.check.ts fails if a path task has no steps.
 */
type Guide = { steps: string[]; docs?: string[] };
const PASS_DOCS = ['Passport', 'F-1 visa', 'I-20'];
const GUIDES: Record<string, Record<string, Guide>> = {
  'visa-f1': {
    i20: { steps: ['Open the I-20 your school sent', 'Compare every line with your passport', 'Email your school about any error', 'Sign and date the student line on page 1'] },
    appointment: { steps: ['Open the State Department student visa page', 'Follow its link to your embassy or consulate', 'Pay the visa fee the way that site says', 'Book the earliest interview that leaves time before your start date'] },
    documents: { steps: ['Print the DS-160 confirmation and fee receipts', 'Put originals in one folder in the order listed', 'Add copies of everything behind the originals', 'Check your passport is valid well past your program start'] },
    practice: { steps: ['Open Interview practice in LandHere', 'Answer each question out loud in under 30 seconds', 'Practise with a friend the day before'] },
    after: { steps: ['Open the passport to the visa page', 'Check name, date of birth, visa class and dates', 'Report any error to the embassy before you travel', 'Scan the visa page and keep it with your I-20 scan'], docs: ['Passport with visa'] },
  },
  enrollment: {
    accept: { steps: ['Log in to your admission portal', 'Accept the offer', 'Pay the deposit and save the receipt'], docs: ['Admission letter', 'Payment card'] },
    portal: { steps: ['Follow the activation link from admissions', 'Set a strong password and two-factor login', 'Add the email account to your phone'], docs: ['Student ID number'] },
    'i20-request': { steps: ['Find the I-20 request form on your international office page', 'Upload your passport copy and proof of funds', 'Submit and note the processing time', 'Check your school email for the I-20'] },
    transcripts: { steps: ['Ask your current school for official final transcripts', 'Send them the way your new school requires (sealed or electronic)', 'Ask the testing agency to send score reports', 'Confirm in the portal that they arrived'] },
    orientation: { steps: ['Find the orientation dates on the international office page', 'Register in the portal', 'Book travel so you arrive before it starts'] },
    checkin: { steps: ['Download your I-94 after you land', 'Complete the check-in form or visit the office', 'Give your US address and phone number', 'Ask how you will know your record is active'] },
    register: { steps: ['Clear any holds on your account', 'Meet or email your advisor about first-term classes', 'Register at your enrollment time', 'Check the total is full-time'] },
    bill: { steps: ['Open your student account in the portal', 'Check the amount and the due date', 'Pay, or enrol in the payment plan before the due date', 'Save the confirmation'] },
  },
  housing: {
    'on-off': { steps: ['Read your school’s housing page for first-year and graduate options', 'Compare cost, distance and what is included', 'Ask current students which they chose and why'] },
    apply: { steps: ['Open the housing application in your portal', 'Rank your room choices', 'Pay any housing deposit and save the receipt', 'Watch your school email for the assignment'] },
    scam: { steps: ['Search the address and the landlord’s name online', 'Ask for a live video tour or a friend’s visit', 'Read the lease before paying anything', 'Pay only by a method you can trace'] },
    temp: { steps: ['Check your move-in date against your flight', 'Ask the international office about early arrival', 'If needed, book a few nights near campus'] },
    address: { steps: ['Copy the full address with ZIP code from your housing assignment or lease', 'Save it in your phone and on paper in your carry-on'] },
    movein: { steps: ['Read the move-in email from housing', 'Note the date, time slot and check-in place', 'List what is provided and what you must buy'] },
  },
  'health-insurance': {
    'school-plan': { steps: ['Open your school’s student health insurance page', 'Read what the plan covers and when cover starts', 'Check whether you are enrolled automatically'] },
    waiver: { steps: ['Compare your other plan with the school’s minimum requirements', 'Submit the waiver form before the school’s date', 'Keep the approval email'] },
    immunization: { steps: ['Download the school’s health form', 'Take it to your doctor with your vaccine record', 'Upload the signed form to the health portal', 'Check the portal shows it as received'] },
    terms: { steps: ['Find these four numbers in your plan summary', 'Write them in the notes field of this task', 'Try the Doctor bill tool with them'] },
    card: { steps: ['Download the card from the insurer’s site or app', 'Save a photo in your phone', 'Write the member ID in your notes'] },
    meds: { steps: ['Ask your doctor for a prescription letter in English', 'Pack enough medicine for the first months in your carry-on', 'Keep everything in original packaging'], docs: ['Prescription letter', 'Medicines in original packaging'] },
  },
  packing: {
    passport: { steps: ['Check the expiry date', 'Check the visa stamp is inside', 'Put it in the bag that stays with you'] },
    i20: { steps: ['Check page 1 is signed by you', 'Put it with your passport, not in checked luggage'] },
    'sevis-receipt': { steps: ['Print each document', 'Put them in one folder with your passport', 'Save scans on your phone'], docs: ['SEVIS fee receipt', 'Admission letter', 'Financial documents'] },
    meds: { steps: ['Get a prescription letter in English', 'Keep medicines in original boxes', 'Pack them in your carry-on'] },
    adapter: { steps: ['Read the input voltage printed on each charger', 'Buy a Type A/B plug adapter', 'Pack one in your carry-on for the airport'] },
    laptop: { steps: ['Back up your files before you fly', 'Pack laptop and charger in your carry-on'] },
    winter: { steps: ['Check the winter temperatures where you will study', 'Pack layers you already own', 'Plan to buy the heavy coat and boots after you arrive'] },
    formal: { steps: ['Pick one outfit you would wear to an interview', 'Pack it so it does not crease'] },
    cash: { steps: ['Get a small amount of US dollars before you fly', 'Tell your home bank you are travelling', 'Keep cash and cards in separate places'] },
    food: { steps: ['Read the customs page for what is allowed', 'Leave fresh fruit, vegetables and meat at home', 'List the food you pack so you can declare it'] },
  },
  'arrival-day': {
    window: { steps: ['Find the program start date on your I-20', 'Count back 30 days: that is the earliest you can land', 'Book a flight that lands inside that window'], docs: PASS_DOCS },
    pickup: { steps: ['Check the international office page for airport pickup', 'Book it if offered', 'Save the bus or train route as a backup, offline'] },
    cbp: { steps: ['Fill in any arrival form on the plane', 'Join the visitors line', 'Hand over passport and I-20 when asked', 'Answer questions briefly and truthfully'], docs: [...PASS_DOCS, 'Admission letter', 'Financial documents'] },
    cash: { steps: ['Add up all cash and travellers cheques your family is carrying', 'If the total is over the limit, tell the officer and fill in the form'] },
    food: { steps: ['Tick “yes” for food on the customs form if you carry any', 'Show the list of what you packed if asked'] },
    connect: { steps: ['Join the airport Wi-Fi', 'Message your family', 'Tell your school or pickup that you landed'] },
    'i94-check': { steps: ['Open the official I-94 site', 'Choose “Get most recent I-94”', 'Enter your passport details', 'Check class F-1 and “D/S”, then save the PDF'], docs: ['Passport'] },
  },
  'first-week': {
    checkin: { steps: ['Find the check-in instructions in your school email', 'Bring your documents to the office or upload them', 'Ask when your record will be active'] },
    id: { steps: ['Find the ID card office and its hours', 'Bring a photo ID', 'Ask what the card works for (bus, library, gym)'], docs: ['Passport', 'Student ID number'] },
    sim: { steps: ['Open the Phone and SIM checklist', 'Pick a prepaid plan', 'Activate and test it'] },
    wifi: { steps: ['Connect to the campus network with your school login', 'Install the two-factor app your school uses', 'Save the backup codes somewhere safe'] },
    orientation: { steps: ['Check the schedule and room', 'Bring your documents and a pen', 'Write down the name of your international student advisor'] },
    tour: { steps: ['Open your class schedule', 'Walk to each building at the time of day you will go', 'Note how long each walk takes'] },
    bank: { steps: ['Open the Banking checklist', 'Pick a bank near campus', 'Bring your documents'] },
    basics: { steps: ['List what your room is missing', 'Ask about a store shuttle', 'Buy the essentials first, the rest later'] },
    advisor: { steps: ['Book a slot by email or in the portal', 'Bring your course list and questions', 'Confirm you are registered full-time'] },
    clubs: { steps: ['Go to the student activities fair or site', 'Pick one group that fits your interests', 'Go to its first meeting'] },
  },
  'phone-sim': {
    unlock: { steps: ['Call your carrier or use its app to request an unlock', 'Confirm the phone shows as unlocked', 'Test with a friend’s SIM from another carrier if you can'] },
    esim: { steps: ['Open your phone settings and look for “Add eSIM”', 'If it is there, you can buy a US plan before you land'] },
    'home-otp': { steps: ['Ask your home carrier for its cheapest plan with international roaming SMS', 'Switch to it before you fly', 'Test that you still receive a bank code'] },
    choose: { steps: ['Ask students which network works on campus', 'Compare two or three prepaid plans', 'Buy in store or online'] },
    update: { steps: ['Update your number in the student portal', 'Update it with your bank', 'Send it to your family'] },
    'wifi-call': { steps: ['Install the calling app your family already uses', 'Test a call on campus Wi-Fi'] },
  },
  'bank-credit': {
    account: { steps: ['Ask the international office which banks know F-1 students', 'Book or walk in to a branch near campus', 'Open a checking account and set up online banking', 'Order a debit card'], docs: [...PASS_DOCS, 'Proof of US address', 'Proof of enrollment'] },
    card: { steps: ['Ask your bank about a student or secured card', 'Start with a low limit', 'Use it for one small regular purchase'], docs: ['Passport', 'Proof of address', 'SSN if you have one'] },
    util: { steps: ['Find your credit limit in the banking app', 'Keep your balance under about a third of it', 'Check your number in the Credit use tool'] },
    autopay: { steps: ['Open the card’s payment settings', 'Turn on automatic payment of the full statement balance', 'Check the first payment went through'] },
    transfers: { steps: ['Get a quote from two or three transfer services for the same amount', 'Compare the amount that arrives, not only the fee', 'Send a small test transfer first'] },
    scams: { steps: ['Hang up', 'Do not pay or share personal details', 'Tell your international office about the call'] },
  },
  'public-transport': {
    'student-pass': { steps: ['Search your school’s transportation page for “bus pass”', 'Activate the pass if a step is needed', 'Carry your student ID when you ride'] },
    app: { steps: ['Find the local transit agency’s name on your school’s transportation page', 'Install its app', 'Save the stops nearest home and campus'] },
    shuttle: { steps: ['Download the shuttle map', 'Note the first and last trip of the day', 'Ride one loop in your first week'] },
    pay: { steps: ['Check the agency’s fares page for how to pay', 'Get the card or app set up before your first ride'] },
    night: { steps: ['Look up the last bus from campus to your home', 'Save the campus safe-ride number in your phone'] },
    intercity: { steps: ['Compare bus and train times for the trip', 'Book ahead for holiday weekends', 'Check how to get from the station to your address'] },
    drive: { steps: ['Open your state’s motor vehicle agency site', 'Read the rules for foreign licences and international students', 'Ask your international office before you book a test'], docs: [...PASS_DOCS, 'I-94 record', 'Proof of address'] },
  },
  'first-30-days': {
    i94: { steps: ['Open the official I-94 site', 'Choose “Get most recent I-94”', 'Check every field', 'Save the PDF with your other scans'], docs: ['Passport'] },
    checkin: { steps: ['Follow your school’s check-in instructions', 'Submit your documents', 'Confirm your record is active'], docs: [...PASS_DOCS, 'I-94 record'] },
    address: { steps: ['Open the address section of your student portal', 'Enter your US address', 'Update it again within 10 days of any move'] },
    docs: { steps: ['Scan passport, visa, I-20 and I-94', 'Store the scans somewhere secure that you can reach from any device', 'Keep the originals in one safe place at home'] },
    insurance: { steps: ['Check your student account shows the plan or the waiver', 'Download your insurance card', 'Find the nearest urgent care that takes it'] },
    sim: { steps: ['Open the Phone and SIM checklist and follow it'] },
    bank: { steps: ['Open the Banking checklist and follow it'], docs: [...PASS_DOCS, 'Proof of address'] },
    'campus-id': { steps: ['Visit the ID card office', 'Ask what the card includes'], docs: ['Passport', 'Student ID number'] },
    'work-rules': { steps: ['Read the CPT & OPT checklist', 'Ask your international office before accepting any job'] },
    ssn: { steps: ['Skip this until you have a job offer', 'Then open the SSN checklist'] },
  },
};
for (const c of CHECKLISTS) for (const i of c.items) { const g = GUIDES[c.id]?.[i.id]; if (g) { i.steps ??= g.steps; i.docs ??= g.docs; } }

export const CHECKLIST_BY_ID: Record<string, Checklist> = Object.fromEntries(CHECKLISTS.map((c) => [c.id, c]));

/** The main path, in the order a new student meets it. Everything else is a side guide. */
export const PATH: { stage: 'before' | 'after'; label: string; ids: string[] }[] = [
  { stage: 'before', label: 'Before arrival', ids: ['visa-f1', 'enrollment', 'housing', 'health-insurance', 'packing', 'arrival-day'] },
  { stage: 'after', label: 'After arrival', ids: ['first-week', 'phone-sim', 'bank-credit', 'public-transport', 'first-30-days'] },
];

/** What the student adds to a list: own tasks, and own notes per task. Saved per account and list. */
export type TaskMeta = { due?: string; cost?: string; time?: string; docs?: string };
export type Extra = { custom: { id: string; title: string }[]; meta: Record<string, TaskMeta> };
export const NO_EXTRA: Extra = { custom: [], meta: {} };
const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.slice(0, 200) : undefined);

export function sanitizeExtra(raw: unknown): Extra {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return NO_EXTRA;
  const r = raw as { custom?: unknown; meta?: unknown };
  const custom = Array.isArray(r.custom)
    ? r.custom.flatMap((c) => (c && typeof c.id === 'string' && c.id.startsWith('c-') && str(c.title) ? [{ id: c.id as string, title: str(c.title)! }] : []))
    : [];
  const meta: Record<string, TaskMeta> = {};
  if (r.meta && typeof r.meta === 'object' && !Array.isArray(r.meta)) {
    for (const [k, v] of Object.entries(r.meta as Record<string, Record<string, unknown> | null>)) {
      if (!v || typeof v !== 'object') continue;
      const m: TaskMeta = { due: str(v.due), cost: str(v.cost), time: str(v.time), docs: str(v.docs) };
      if (Object.values(m).some(Boolean)) meta[k] = m;
    }
  }
  return { custom, meta };
}

/** The list as the student sees it: built-in items followed by their own. */
export function withCustom(list: Checklist, extra: Extra): Checklist {
  return extra.custom.length
    ? { ...list, items: [...list.items, ...extra.custom.map((c) => ({ id: c.id, title: c.title, detail: '', kind: 'suggestion' as const, group: list.items.some((i) => i.group) ? 'My tasks' : undefined }))] }
    : list;
}

export type Saved = Record<string, { done: string[]; extra: Extra }>;
const listsOf = (ids: string[], saved: Saved) => ids.flatMap((id) => (CHECKLIST_BY_ID[id] ? [withCustom(CHECKLIST_BY_ID[id], saved[id]?.extra ?? NO_EXTRA)] : []));

/** Done/total across several lists. */
export function overall(ids: string[], saved: Saved): { done: number; total: number; pct: number } {
  let done = 0; let total = 0;
  for (const l of listsOf(ids, saved)) { const p = progress(l, saved[l.id]?.done ?? []); done += p.done; total += p.total; }
  return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
}

/**
 * The one task to do next: the unticked task with the earliest due date the student set (ISO dates sort as text);
 * otherwise the first unticked task walking `ids` in order.
 */
export function nextTask(ids: string[], saved: Saved): { listId: string; listTitle: string; item: ChecklistItem; due?: string } | null {
  const open = listsOf(ids, saved).flatMap((l) => l.items
    .filter((i) => !(saved[l.id]?.done ?? []).includes(i.id))
    .map((item) => ({ listId: l.id, listTitle: l.title, item, due: saved[l.id]?.extra.meta[item.id]?.due })));
  const dated = open.filter((o) => o.due && /^\d{4}-\d{2}-\d{2}$/.test(o.due)).sort((a, b) => a.due!.localeCompare(b.due!));
  return dated[0] ?? open[0] ?? null;
}

/** A labelled group of lists. An empty label prints no stage heading (used to share or print a single list). */
export type Stage = { label: string; ids: string[] };

/** Plain-text progress report, for sharing with family or saving offline. Defaults to the whole path. */
export function shareText(name: string, saved: Saved, stages: Stage[] = PATH): string {
  const out = [`${name || 'My'} study-abroad checklist (LandHere)`];
  for (const stage of stages) {
    const o = overall(stage.ids, saved);
    if (stage.label) out.push('', `${stage.label.toUpperCase()}: ${o.done}/${o.total} done`);
    for (const l of listsOf(stage.ids, saved)) {
      const done = saved[l.id]?.done ?? [];
      out.push('', `${l.title} (${progress(l, done).done}/${l.items.length})`);
      for (const i of l.items) {
        const due = saved[l.id]?.extra.meta[i.id]?.due;
        out.push(`${done.includes(i.id) ? '[x]' : '[ ]'} ${i.title}${due ? ` (due ${due})` : ''}`);
      }
    }
  }
  return out.join('\n');
}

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

/** Sum of the student's own cost estimates (first number in each, e.g. "$350" or "about 1,200"), over tasks not yet done. */
export function costLeft(ids: string[], saved: Saved): { total: number; tasks: number } {
  let total = 0; let tasks = 0;
  for (const l of listsOf(ids, saved)) {
    for (const i of l.items) {
      if ((saved[l.id]?.done ?? []).includes(i.id)) continue;
      const m = /\d[\d,]*(\.\d+)?/.exec(saved[l.id]?.extra.meta[i.id]?.cost ?? '');
      if (m) { total += Number(m[0].replace(/,/g, '')); tasks += 1; }
    }
  }
  return { total: Math.round(total * 100) / 100, tasks };
}

const esc = (t: string) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** The whole path as a printable HTML page (for the PDF download). Everything the student typed is escaped. */
export function checklistHtml(name: string, saved: Saved, stages: Stage[] = PATH): string {
  const body = stages.map((stage) => (stage.label ? `<h2>${esc(stage.label)}</h2>` : '') + listsOf(stage.ids, saved).map((l) => {
    const done = saved[l.id]?.done ?? [];
    const rows = l.items.map((i) => {
      const m = saved[l.id]?.extra.meta[i.id] ?? {};
      const notes = [m.due && `Due ${m.due}`, m.cost && `Cost ${m.cost}`, m.time && `Time ${m.time}`, m.docs].filter(Boolean).join(' · ');
      const docs = i.docs?.length ? `<div class="s">Documents: ${esc(i.docs.join(', '))}</div>` : '';
      return `<li>${done.includes(i.id) ? '&#9745;' : '&#9744;'} <b>${esc(i.title)}</b>${i.detail ? `<div class="s">${esc(i.detail)}</div>` : ''}${docs}${notes ? `<div class="n">${esc(notes)}</div>` : ''}${i.sourceUrl ? `<div class="s">${esc(i.sourceUrl)}</div>` : ''}</li>`;
    }).join('');
    return `<h3>${esc(l.title)} (${progress(l, done).done}/${l.items.length})</h3><ul>${rows}</ul>`;
  }).join('')).join('');
  return `<html><head><meta charset="utf-8"><style>body{font-family:sans-serif;font-size:12px;margin:24px}h1{font-size:20px}h2{font-size:16px;margin-top:20px}h3{font-size:13px;margin-bottom:4px}ul{list-style:none;padding:0;margin:0}li{margin:6px 0}.s{color:#555;font-size:11px}.n{color:#A4133C;font-size:11px}</style></head><body><h1>${esc(name || 'My')} study-abroad checklist</h1><div class="s">Made with LandHere. General information, not legal advice.</div>${body}</body></html>`;
}
