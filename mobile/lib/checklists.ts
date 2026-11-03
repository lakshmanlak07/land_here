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
