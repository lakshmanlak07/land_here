/**
 * More side lists (US / F-1): policy updates, housing, money, safety, career, classroom, daily life.
 * Same rules as lib/checklists.ts: an `official` item carries an official https source; everything else is a labelled suggestion.
 * Merged into CHECKLISTS there, so lib/checklists.check.ts covers these too.
 * Dated items say when they were last reviewed; re-check them before each release.
 */
import type { Checklist } from './checklists.ts';

const TRAVEL = 'https://studyinthestates.dhs.gov/students/traveling-as-an-international-student';
const H1B = 'https://www.uscis.gov/working-in-the-united-states/temporary-workers/h-1b-specialty-occupations/h-1b-cap-season';
const CAP_GAP = 'https://www.uscis.gov/working-in-the-united-states/temporary-workers/h-1b-specialty-occupations/extension-of-post-completion-optional-practical-training-opt-and-f-1-status-for-eligible-students';
const FTC_GOV = 'https://consumer.ftc.gov/articles/how-avoid-government-impersonation-scam';
const GLOSSARY = 'https://www.healthcare.gov/glossary/';
const DRIVING = 'https://studyinthestates.dhs.gov/students/study/driving-in-the-united-states';
const VISA = 'https://travel.state.gov/content/travel/en/us-visas/study/student-visa.html';
const H1B_WEIGHTED = 'https://www.uscis.gov/newsroom/news-releases/dhs-changes-process-for-awarding-h-1b-work-visas-to-better-protect-american-workers';
const OPT_FEES = 'https://studyinthestates.dhs.gov/2026/10/dhs-publishes-proposed-rule-establishing-fees-for-optional-practical-training';
const HANDLES_FAQ = 'https://travel.state.gov/content/dam/visas/Enhanced%20Vetting/CA%20-%20FAQs%20on%20Social%20Media%20Collection%20-%206-4-2019%20(v.2).pdf';
const VETTING = 'https://www.state.gov/releases/office-of-the-spokesperson/2025/06/announcement-of-expanded-screening-and-vetting-for-visa-applicants/';
/** Date the rule-change list was last reviewed. Bump it with every edit to that list: the home tile shows “new” until the student opens it. */
export const POLICY_REVIEWED = '2026-12-10';
const CREDIT = 'https://www.consumerfinance.gov/consumer-tools/credit-reports-and-scores/';

export const MORE_CHECKLISTS: Checklist[] = [
  {
    id: 'policy-updates', title: 'Rule changes to know', subtitle: 'Last reviewed 10 Dec 2026', info: true,
    items: [
      { id: 'ds', title: 'Duration of status (D/S) still applies', detail: 'A DHS rule to replace D/S with a fixed end date was due to start on 15 Sep 2026. A federal court in Massachusetts paused it on 14 Sep and struck it down on 16 Nov 2026. The government can appeal. Your I-94 should still show D/S. Reported by university international offices; reviewed 8 Dec 2026.', kind: 'suggestion', sourceUrl: 'https://internationaloffice.berkeley.edu/immigration/end-of-ds-students' },
      { id: 'cpt', title: 'CPT narrowed in Aug 2026', detail: 'SEVP guidance limits CPT to training required of all students in a program, and a lawsuit challenges it. Ask your international office before accepting an off-campus offer.', kind: 'official', sourceUrl: 'https://www.umass.edu/news/federal-actions/cpt-update' },
      { id: 'h1b-fee', title: 'H-1B $100,000 payment: in court', detail: 'A Sep 2025 proclamation added a $100,000 payment for some new H-1B petitions. USCIS reports a Jun 2026 court decision against its guidance. Check the USCIS page before you or an employer rely on any figure.', kind: 'official', sourceUrl: H1B },
      { id: 'h1b-weighted', title: 'H-1B selection now favours higher pay', detail: 'From the FY 2027 season, USCIS no longer picks registrations purely at random. Each one is entered by the wage level of the offer: level IV four times, level III three, level II two, level I once. Entry-level offers have lower odds. Ask an employer which wage level your offer is.', kind: 'official', sourceUrl: H1B_WEIGHTED },
      { id: 'opt-fee', title: 'Proposed: fees for OPT (not in force)', detail: 'An Oct 2026 DHS proposal would make schools pay $70,000 for a student’s first OPT and $30,000 for each later period, including STEM OPT. It is only a proposal: nothing is charged today. Check the page for whether it became final.', kind: 'official', sourceUrl: OPT_FEES },
      { id: 'imposters', title: 'Callers are posing as DHS and ICE officers', detail: 'Universities reported spoofed calls through 2026. Real officers do not demand payment by phone. See “Scam calls: what to say”.', kind: 'official', sourceUrl: FTC_GOV },
      { id: 'how', title: 'How to read this list', detail: 'These rules are changing in court. Check the review date above and confirm anything that affects you with your international office.', kind: 'suggestion' },
    ],
  },
  {
    id: 'h1b-capgap', title: 'H-1B season and cap-gap', subtitle: 'After OPT: the basics', info: true,
    items: [
      { id: 'employer', title: 'An employer files for you', detail: 'You cannot apply for H-1B yourself. The employer registers you, and files a petition if you are selected.', kind: 'official', sourceUrl: H1B },
      { id: 'dates', title: 'Registration dates are announced each year', detail: 'USCIS publishes the registration window, the selection process and the fees for each cap season on its H-1B page. They changed in 2025–26, so read the current page.', kind: 'official', sourceUrl: H1B },
      { id: 'cap-gap', title: 'Cap-gap can bridge OPT to H-1B', detail: 'If your employer files a cap-subject H-1B petition asking for a change of status while your OPT is still valid, your status and work authorization are extended until April 1 of the fiscal year requested, or the H-1B start date if that is earlier.', kind: 'official', sourceUrl: CAP_GAP },
      { id: 'i20', title: 'Get a cap-gap I-20 from your DSO', detail: 'It is your proof of continued work authorization for your employer.', kind: 'official', sourceUrl: CAP_GAP },
      { id: 'travel', title: 'Ask before travelling during cap-gap', detail: 'Leaving the US while a change of status is pending can cause problems. Ask your DSO and the employer’s lawyer first.', kind: 'suggestion' },
      { id: 'early', title: 'Raise sponsorship early', detail: 'Ask employers about H-1B and E-Verify before you accept. See “Talking about sponsorship”.', kind: 'suggestion' },
    ],
  },
  {
    id: 'reentry-pack', title: 'Re-entry document pack', subtitle: 'What to carry when you fly back',
    items: [
      { id: 'passport', group: 'Everyone', title: 'Passport, valid on the day you return', detail: 'Renew early if it is close to expiring.', kind: 'official', sourceUrl: TRAVEL },
      { id: 'visa', group: 'Everyone', title: 'Unexpired F-1 visa stamp', detail: 'If it has expired you need a new visa appointment abroad first. Try the Visa stamp tool.', kind: 'official', sourceUrl: TRAVEL },
      { id: 'i20', group: 'Everyone', title: 'I-20 with a travel signature under a year old', detail: 'Try the travel signature tool in Life kit.', kind: 'official', sourceUrl: TRAVEL },
      { id: 'proof', group: 'Everyone', title: 'Proof of enrolment and funds', detail: 'A transcript or enrolment letter, and a recent bank statement or funding letter.', kind: 'suggestion' },
      { id: 'ead', group: 'On OPT', title: 'EAD card', detail: 'Carry the card itself, not a photo.', kind: 'suggestion' },
      { id: 'job', group: 'On OPT', title: 'Job offer or employment letter', detail: 'A recent letter from your employer confirming your role.', kind: 'suggestion' },
      { id: 'i94', group: 'After you land', title: 'Download your new I-94', detail: 'Every entry creates a new record. Check it says F-1 and D/S.', kind: 'official', sourceUrl: 'https://i94.cbp.dhs.gov' },
    ],
  },
  {
    id: 'lease-check', title: 'Before you sign a lease', subtitle: 'Red flags and words to know',
    items: [
      { id: 'read', title: 'Read every page before you pay anything', detail: 'A lease is a contract. Ask for time to read it; a real landlord will give it.', kind: 'suggestion' },
      { id: 'dates', title: 'Check the dates against your program', detail: 'Many leases run 12 months. Ask what happens if you leave for the summer or graduate early.', kind: 'suggestion' },
      { id: 'deposit', title: 'Security deposit: how much, and how you get it back', detail: 'Get the amount and the return conditions in writing. Rules differ by state.', kind: 'suggestion' },
      { id: 'utilities', title: 'Which utilities are included', detail: 'Heat, electricity, water, internet and trash can add a lot to the rent.', kind: 'suggestion' },
      { id: 'joint', title: '“Joint and several” means you can owe a roommate’s share', detail: 'If one person stops paying, the landlord can ask the rest for the full rent.', kind: 'suggestion' },
      { id: 'guarantor', title: 'Co-signer or guarantor', detail: 'Landlords often ask students without US credit for one. Ask about alternatives: a larger deposit or a guarantor service.', kind: 'suggestion' },
      { id: 'sublet', title: 'Subletting and breaking the lease', detail: 'Find the clause before you sign. Subletting without permission can cost you the deposit.', kind: 'suggestion' },
      { id: 'fees', title: 'Late fees and other charges', detail: 'Look for application, move-in, pet and late fees.', kind: 'suggestion' },
      { id: 'scam', title: 'Run the listing through the scam check', detail: 'Life kit → Safety → Is this rental listing a scam?', kind: 'official', sourceUrl: 'https://consumer.ftc.gov/articles/rental-listing-scams' },
      { id: 'complaint', title: 'Problems with a landlord', detail: 'USA.gov explains where to complain and how to find your state’s tenant rules. Many universities also have free student legal services.', kind: 'official', sourceUrl: 'https://www.usa.gov/tenant-rights' },
    ],
  },
  {
    id: 'roommate-agreement', title: 'Roommate agreement', subtitle: 'Agree these before you move in',
    items: [
      { id: 'rent', title: 'Who pays what rent, and when', detail: 'Try the rent tools in Life kit. Decide who sends the payment to the landlord.', kind: 'suggestion' },
      { id: 'bills', title: 'Utilities and internet', detail: 'Whose name is on each bill, and how you split them.', kind: 'suggestion' },
      { id: 'food', title: 'Kitchen and food', detail: 'Shared or separate groceries, shared cookware, and any vegetarian or other kitchen rules.', kind: 'suggestion' },
      { id: 'cleaning', title: 'Cleaning', detail: 'A weekly rota for kitchen, bathroom and trash.', kind: 'suggestion' },
      { id: 'guests', title: 'Guests and overnight stays', detail: 'How much notice, and how many nights.', kind: 'suggestion' },
      { id: 'quiet', title: 'Quiet hours', detail: 'Especially during exams.', kind: 'suggestion' },
      { id: 'leaving', title: 'Moving out', detail: 'How much notice, and who finds the replacement.', kind: 'suggestion' },
      { id: 'write', title: 'Write it down and all sign', detail: 'A shared document is enough. Add your own points below as tasks.', kind: 'suggestion' },
    ],
  },
  {
    id: 'move-in-log', title: 'Move-in condition log', subtitle: 'Protect your deposit',
    items: [
      { id: 'photos', title: 'Photograph every room before you unpack', detail: 'Walls, floors, windows, inside the oven and fridge. Your phone stores the date.', kind: 'suggestion' },
      { id: 'test', title: 'Test taps, lights, locks, heating and appliances', detail: 'Check the smoke detector too.', kind: 'suggestion' },
      { id: 'form', title: 'Fill in the landlord’s inspection form', detail: 'List every mark and fault. If there is no form, write your own list.', kind: 'suggestion' },
      { id: 'email', title: 'Email the photos and list to the landlord the same day', detail: 'The email is your dated record. Keep a copy in your own account.', kind: 'suggestion' },
      { id: 'repairs', title: 'Ask for repairs in writing', detail: 'Email, not only a phone call.', kind: 'suggestion' },
      { id: 'move-out', title: 'Repeat the photos when you move out', detail: 'After cleaning, before you hand back the keys.', kind: 'suggestion' },
    ],
  },
  {
    id: 'temp-stay', title: 'First nights: temporary stay', subtitle: 'If your room is not ready when you land',
    items: [
      { id: 'gap', title: 'Compare your move-in date with your flight', detail: 'Count the nights you need to cover.', kind: 'suggestion' },
      { id: 'early', title: 'Ask about early arrival or temporary housing', detail: 'Housing and the international office often have a few rooms or a list of options.', kind: 'suggestion' },
      { id: 'association', title: 'Ask the student association', detail: 'Many international and country associations host new students for a few nights. Use the contact on the university’s own site.', kind: 'suggestion' },
      { id: 'book', title: 'Book refundable nights near campus', detail: 'Check the cancellation terms before paying.', kind: 'suggestion' },
      { id: 'address', title: 'Save the address offline', detail: 'You may be asked where you are staying when you enter the US.', kind: 'suggestion' },
      { id: 'luggage', title: 'Plan where your bags go', detail: 'Ask whether you can store luggage before check-in.', kind: 'suggestion' },
    ],
  },
  {
    id: 'furniture', title: 'Room starter list', subtitle: 'Add your own cost to each item',
    items: [
      { id: 'bed', group: 'Sleep', title: 'Mattress, pillow, sheets, blanket', detail: 'Check the bed size your room uses (dorms are often Twin XL).', kind: 'suggestion' },
      { id: 'desk', group: 'Study', title: 'Desk, chair, lamp', detail: 'Ask what the room already includes.', kind: 'suggestion' },
      { id: 'kitchen', group: 'Kitchen', title: 'One pot, one pan, knife, plate, bowl, cup, cutlery', detail: 'A pressure cooker or rice cooker if you cook at home.', kind: 'suggestion' },
      { id: 'laundry', group: 'Everyday', title: 'Laundry bag, hangers, towels', detail: '', kind: 'suggestion' },
      { id: 'power', group: 'Everyday', title: 'Power strip and plug adapters', detail: 'The US uses 120 V, Type A/B plugs.', kind: 'suggestion' },
      { id: 'free', group: 'Save money', title: 'Look for free and used items first', detail: 'Campus reuse programs, move-out sales in May and August, and student groups.', kind: 'suggestion' },
      { id: 'inspect', group: 'Save money', title: 'Inspect used mattresses and sofas', detail: 'Check seams for bed bugs before bringing anything home.', kind: 'suggestion' },
      { id: 'measure', group: 'Save money', title: 'Measure doors and stairs before buying big items', detail: '', kind: 'suggestion' },
    ],
  },
  {
    id: 'credit-start', title: 'Start your US credit history', subtitle: 'From no score to a first score',
    items: [
      { id: 'why', title: 'You start with no US credit history', detail: 'Credit from home does not transfer. Landlords, phone carriers and lenders look at your US record.', kind: 'official', sourceUrl: CREDIT },
      { id: 'account', title: 'Open a bank account first', detail: 'See the Banking checklist.', kind: 'suggestion' },
      { id: 'card', title: 'Get a student or secured card', detail: 'A secured card uses your own deposit as the limit. Some banks accept a passport instead of an SSN.', kind: 'official', sourceUrl: 'https://www.consumerfinance.gov/consumer-tools/credit-cards/' },
      { id: 'small', title: 'Put one small regular purchase on it', detail: 'A phone bill or a streaming plan is enough.', kind: 'suggestion' },
      { id: 'full', title: 'Pay the full statement every month', detail: 'Turn on automatic payment. Paying in full means no interest.', kind: 'suggestion' },
      { id: 'low', title: 'Use a small part of your limit', detail: 'Under about a third is a common guide. Try the Credit use tool.', kind: 'suggestion' },
      { id: 'report', title: 'Check your credit reports', detail: 'You can get them free. Look for accounts you do not recognise.', kind: 'official', sourceUrl: CREDIT },
    ],
  },
  {
    id: 'scam-scripts', title: 'Scam calls: what to say', subtitle: 'Scripts and where to report', info: true,
    items: [
      { id: 'gov', group: 'What to say', title: 'Caller says they are DHS, ICE, USCIS or police', detail: 'Say: “I will contact my international student office.” Then hang up. Do not confirm your name, address, passport or SEVIS number.', kind: 'suggestion' },
      { id: 'never', group: 'What to say', title: 'No government agency demands payment by phone', detail: 'No government agency will demand you wire money or pay with gift cards, cryptocurrency or a payment app.', kind: 'official', sourceUrl: FTC_GOV },
      { id: 'spoof', group: 'What to say', title: 'Caller ID can be faked', detail: 'A real-looking number proves nothing. Call back on the number from the agency’s official website.', kind: 'suggestion' },
      { id: 'landlord', group: 'What to say', title: '“Send the deposit to hold the room”', detail: 'Say: “I pay after I see the room and sign the lease.”', kind: 'official', sourceUrl: 'https://consumer.ftc.gov/articles/rental-listing-scams' },
      { id: 'job', group: 'What to say', title: '“Pay a fee to start the job” or “deposit this cheque”', detail: 'Say no. Check any offer with your career centre, and check you are authorized to do the work.', kind: 'official', sourceUrl: 'https://consumer.ftc.gov/articles/job-scams' },
      { id: 'paid', group: 'If it happened', title: 'Already paid or shared details?', detail: 'Call your bank or card company now, change your passwords, and tell your international office.', kind: 'suggestion' },
      { id: 'ftc', group: 'Report it', title: 'Report fraud to the FTC', detail: 'Online, free.', kind: 'official', sourceUrl: 'https://reportfraud.ftc.gov/' },
      { id: 'ice', group: 'Report it', title: 'ICE Tip Line: 866-347-2423', detail: 'For callers pretending to be immigration officers.', kind: 'official', sourceUrl: 'https://www.ice.gov/tipline', tel: '18663472423' },
      { id: 'oig', group: 'Report it', title: 'DHS Office of Inspector General hotline', detail: 'For people impersonating DHS staff.', kind: 'official', sourceUrl: 'https://www.oig.dhs.gov/hotline' },
      { id: 'campus', group: 'Report it', title: 'Tell your international office and campus police', detail: 'They warn other students.', kind: 'suggestion' },
    ],
  },
  {
    id: 'rights-card', title: 'Documents and officers', subtitle: 'General information, not legal advice', info: true,
    items: [
      { id: 'carry', title: 'Carry proof of your status', detail: 'Adults on a visa must carry their registration document; for most F-1 students that is the I-94 record. Keep a printed I-94 and copies of your passport, visa and I-20 with you, and the originals when you travel.', kind: 'official', sourceUrl: 'https://www.uscis.gov/alienregistration' },
      { id: 'truth', title: 'Never give false information or documents', detail: 'It can cause far bigger problems than the original question.', kind: 'suggestion' },
      { id: 'dso', title: 'Your international office is your first call', detail: 'Save its emergency number and the campus police number in your phone.', kind: 'suggestion' },
      { id: 'lawyer', title: 'Questions about your rights? Ask a lawyer', detail: 'Many universities offer free consultations with an immigration lawyer through student legal services.', kind: 'suggestion' },
      { id: 'scam', title: 'Phone “officers” asking for money are scammers', detail: 'See “Scam calls: what to say”.', kind: 'official', sourceUrl: FTC_GOV },
    ],
  },
  {
    id: 'emergency-card', title: 'Emergency info on your phone', subtitle: 'So helpers can reach your family',
    items: [
      { id: 'medical-id', title: 'Set up emergency info on your lock screen', detail: 'Phones can show medical details and contacts without unlocking.', kind: 'suggestion', steps: ['iPhone: open Health, tap your picture, then Medical ID', 'Turn on “Show When Locked”', 'Android: open Settings, then Safety & emergency', 'Fill in medical information and emergency contacts'] },
      { id: 'contacts', title: 'Add one contact in the US and one at home', detail: 'Write numbers with the country code (+91 …).', kind: 'suggestion' },
      { id: 'health', title: 'List allergies, conditions and medicines in English', detail: '', kind: 'suggestion' },
      { id: 'insurance', title: 'Save your insurance card', detail: 'Photo of both sides, and the member ID in your notes.', kind: 'suggestion' },
      { id: 'paper', title: 'Keep a paper card in your wallet', detail: 'Name, school, emergency contact, international office number.', kind: 'suggestion' },
    ],
  },
  {
    id: 'sponsorship-script', title: 'Talking about sponsorship', subtitle: 'Honest answers for interviews', info: true,
    items: [
      { id: 'truth', title: 'Always answer truthfully', detail: 'A false answer about work authorization can cost you the job later, and your status.', kind: 'suggestion' },
      { id: 'now', title: '“Are you authorized to work in the US?”', detail: 'On OPT with an EAD: “Yes. I am authorized to work on F-1 OPT.” Before OPT is approved, say when you expect it.', kind: 'suggestion' },
      { id: 'future', title: '“Will you need sponsorship now or in the future?”', detail: 'For example: “I can work on OPT for 12 months without sponsorship, and my STEM degree allows a 24-month extension. After that I would need sponsorship.” Leave out the STEM part if it does not apply to you.', kind: 'suggestion' },
      { id: 'everify', title: 'STEM OPT needs an E-Verify employer', detail: 'Ask: “Is the company enrolled in E-Verify?”', kind: 'official', sourceUrl: 'https://www.e-verify.gov/' },
      { id: 'ask', title: 'Questions to ask them', detail: '“Have you hired students on OPT before?” “Do you sponsor H-1B for this role?”', kind: 'suggestion' },
      { id: 'dates', title: 'Know your own dates', detail: 'Program end date, OPT start and end, STEM eligibility. The Status tools in Life kit work them out.', kind: 'suggestion' },
    ],
  },
  {
    id: 'career-fair', title: 'Career fair prep', subtitle: 'The week before and the day',
    items: [
      { id: 'list', title: 'Pick 5–8 employers from the fair list', detail: 'Read what each one does and which roles are open.', kind: 'suggestion' },
      { id: 'resume', title: 'Fix and print your resume', detail: 'Life kit → Career → US resume check. Ask the career centre to review it.', kind: 'suggestion' },
      { id: 'pitch', title: 'Practise your introduction', detail: 'Life kit → Career → Career fair introduction.', kind: 'suggestion' },
      { id: 'questions', title: 'Prepare two questions per employer', detail: 'About the work, not things on their website.', kind: 'suggestion' },
      { id: 'dress', title: 'Dress one step smarter than the job', detail: 'Business casual is usual; check your school’s guidance.', kind: 'suggestion' },
      { id: 'notes', title: 'Write down names right after each talk', detail: '', kind: 'suggestion' },
      { id: 'follow', title: 'Send a short thank-you within two days', detail: 'Mention one thing you discussed.', kind: 'suggestion' },
    ],
  },
  {
    id: 'email-templates', title: 'Emails to professors', subtitle: 'Short templates you can adapt', info: true,
    items: [
      { id: 'basics', title: 'The basics', detail: 'Use your school email. Subject: course number and the request. Start “Dear Professor [Last name],”. Keep it under six sentences.', kind: 'suggestion' },
      { id: 'extension', title: 'Asking for an extension', detail: '“I am in [course, section]. I am writing to ask for an extension on [assignment], due [date], because [brief reason]. I could submit it by [new date]. I understand if this is not possible. Thank you, [Name, student ID]”', kind: 'suggestion' },
      { id: 'hours', title: 'Asking for a meeting', detail: '“I am in [course]. I would like to talk about [topic]. I cannot attend office hours because [reason]. Could we meet at one of these times: [two options]?”', kind: 'suggestion' },
      { id: 'recommendation', title: 'Asking for a recommendation letter', detail: '“I took [course] with you in [term] and earned [grade]. I am applying to [program], due [date]. Would you be able to write a strong letter for me? I have attached my resume and statement.” Ask at least three weeks ahead.', kind: 'suggestion' },
      { id: 'absence', title: 'Missing a class', detail: '“I will miss class on [date] because [reason]. I will get the notes from a classmate. Is there anything else I should do?”', kind: 'suggestion' },
      { id: 'rcl', title: 'Dropping a class? Email your DSO first', detail: '“I am an F-1 student considering dropping [course], which would leave me with [n] credits. Can we discuss whether I qualify for a Reduced Course Load before I do anything?”', kind: 'official', sourceUrl: 'https://studyinthestates.dhs.gov/students/maintaining-status' },
    ],
  },
  {
    id: 'us-classroom', title: 'US classroom rules', subtitle: 'Integrity, grades and what is expected', info: true,
    items: [
      { id: 'syllabus', title: 'The syllabus is the rulebook', detail: 'Deadlines, grading weights, late policy and what counts as cheating are all in it.', kind: 'suggestion' },
      { id: 'cite', title: 'Cite every source, including code', detail: 'Using someone’s words, ideas or code without credit is plagiarism, even by accident.', kind: 'suggestion' },
      { id: 'together', title: 'Ask before working together', detail: 'Group study is usually fine; shared answers on individual work usually are not.', kind: 'suggestion' },
      { id: 'ai', title: 'AI tools: allowed only if the instructor says so', detail: 'Rules differ course by course.', kind: 'suggestion' },
      { id: 'reuse', title: 'Do not reuse your own old work without permission', detail: '', kind: 'suggestion' },
      { id: 'status', title: 'A suspension can affect your F-1 status', detail: 'If you are accused, talk to your international office as well as the academic office.', kind: 'suggestion' },
      { id: 'participate', title: 'Speaking in class is often graded', detail: 'Questions and disagreement, politely put, are welcome.', kind: 'suggestion' },
      { id: 'gpa', title: 'There is no official 10-point to 4.0 conversion', detail: 'Give your GPA on its original scale (for example 8.2/10) unless a school or an evaluation service converts it for you.', kind: 'suggestion' },
    ],
  },
  {
    id: 'wellbeing', title: 'Homesick? A weekly check-in', subtitle: 'Small things that help',
    items: [
      { id: 'normal', title: 'Know that it is common', detail: 'Most students feel it, often a few weeks after the first excitement fades.', kind: 'suggestion' },
      { id: 'call', title: 'Fix a regular call home', detail: 'Same day and time each week. The time-zone tool helps.', kind: 'suggestion' },
      { id: 'one', title: 'Join one group and go twice', detail: 'A club, a team, a faith or cultural group.', kind: 'suggestion' },
      { id: 'body', title: 'Sleep, daylight, movement', detail: 'Short winter days hit harder than people expect.', kind: 'suggestion' },
      { id: 'cook', title: 'Cook one meal from home this week', detail: '', kind: 'suggestion' },
      { id: 'events', title: 'Go to your international office’s events', detail: 'Orientation, coffee hours and trips are full of people in the same position.', kind: 'suggestion' },
      { id: 'peer', title: 'Ask about a peer mentor or buddy programme', detail: 'Many universities pair new international students with a current student.', kind: 'suggestion' },
      { id: 'class', title: 'Ask one classmate to study or eat after class', detail: 'Most friendships start with repeated small plans, not one big one.', kind: 'suggestion' },
      { id: 'counselling', title: 'Find your campus counselling centre', detail: 'Usually included in your fees, and confidential.', kind: 'suggestion' },
      { id: '988', title: '988 — if it feels too heavy', detail: 'Call or text 988 any time for free, confidential support.', kind: 'official', sourceUrl: 'https://988lifeline.org/', tel: '988' },
    ],
  },
  {
    id: 'culture', title: 'Everyday US customs', subtitle: 'Things nobody explains', info: true,
    items: [
      { id: 'tip', title: 'Tipping', detail: 'About 15–20% at sit-down restaurants and for taxis and haircuts. Not expected at counters, though the screen may ask.', kind: 'suggestion' },
      { id: 'tax', title: 'Sales tax is added at the till', detail: 'The shelf price is usually before tax.', kind: 'suggestion' },
      { id: 'hello', title: '“How are you?” is a greeting', detail: '“Good, thanks, you?” is the whole answer.', kind: 'suggestion' },
      { id: 'time', title: 'Be on time', detail: 'Five minutes early for classes, meetings and interviews.', kind: 'suggestion' },
      { id: 'names', title: 'Ask how to address professors', detail: '“Professor [Last name]” is safe until they say otherwise.', kind: 'suggestion' },
      { id: 'no', title: 'A direct “no” is polite', detail: 'So is asking for help, in class and at work.', kind: 'suggestion' },
      { id: 'split', title: 'Bills are usually split', detail: 'Friends pay for what they ordered unless someone offers.', kind: 'suggestion' },
      { id: 'age', title: 'The drinking age is 21', detail: 'Carry ID. An alcohol offence can affect your visa.', kind: 'suggestion' },
    ],
  },
  {
    id: 'insurance-terms', title: 'Health insurance words', subtitle: 'What your plan summary means', info: true,
    items: [
      { id: 'premium', title: 'Premium', detail: 'What you pay for the plan itself, whether or not you use it.', kind: 'official', sourceUrl: GLOSSARY },
      { id: 'deductible', title: 'Deductible', detail: 'What you pay for covered care each year before the plan starts to pay.', kind: 'official', sourceUrl: GLOSSARY },
      { id: 'copay', title: 'Copayment', detail: 'A fixed amount for a covered service, such as $25 for a visit.', kind: 'official', sourceUrl: GLOSSARY },
      { id: 'coinsurance', title: 'Coinsurance', detail: 'Your share of a covered bill as a percentage, after the deductible.', kind: 'official', sourceUrl: GLOSSARY },
      { id: 'max', title: 'Out-of-pocket maximum', detail: 'The most you pay for covered care in a year. After that the plan pays 100%.', kind: 'official', sourceUrl: GLOSSARY },
      { id: 'network', title: 'In-network', detail: 'Doctors and hospitals with a contract with your plan. Going outside the network usually costs much more.', kind: 'official', sourceUrl: GLOSSARY },
      { id: 'example', title: 'Worked example', detail: 'A $1,000 bill with a $500 deductible and 20% coinsurance: you pay $500, then 20% of the other $500 ($100). Total $600. The Doctor bill tool does this with your numbers.', kind: 'suggestion' },
    ],
  },
  {
    id: 'driving-id', title: 'Driver’s licence or state ID', subtitle: 'Rules differ by state',
    items: [
      { id: 'read', title: 'Read the official guide for F-1 students', detail: 'Study in the States explains the steps and the documents.', kind: 'official', sourceUrl: DRIVING },
      { id: 'active', title: 'Wait until your SEVIS record is active', detail: 'Check in with your school first and ask your DSO to confirm your record is Active before you apply.', kind: 'official', sourceUrl: DRIVING },
      { id: 'agency', title: 'Find your state’s motor vehicle agency', detail: 'Its site lists the tests, fees and exact documents.', kind: 'official', sourceUrl: 'https://www.usa.gov/state-motor-vehicle-services' },
      { id: 'docs', title: 'Gather your documents', detail: 'Usually passport, visa, I-20, I-94 and proof of address; some states ask for an SSN or a letter saying you are not eligible for one.', kind: 'suggestion', docs: ['Passport', 'F-1 visa', 'I-20', 'I-94 record', 'Proof of address'] },
      { id: 'state-id', title: 'Not driving? Get a state ID card', detail: 'It lets you leave your passport at home.', kind: 'suggestion' },
      { id: 'tests', title: 'Book the knowledge and road tests', detail: 'Ask whether your home licence lets you skip any step.', kind: 'suggestion' },
      { id: 'insurance', title: 'Car insurance before you drive', detail: 'Nearly every state requires it.', kind: 'suggestion' },
    ],
  },
  {
    id: 'community', title: 'Find your people and your food', subtitle: 'Associations, groceries, festivals',
    items: [
      { id: 'directory', title: 'Search your school’s student organisation directory', detail: 'Look for the international, Indian or regional student association.', kind: 'suggestion' },
      { id: 'official', title: 'Join groups through the association’s official page', detail: 'Unofficial chat groups are where housing and ticket scams spread.', kind: 'suggestion' },
      { id: 'seniors', title: 'Ask a senior three questions', detail: 'Where to buy groceries from home, which phone network works on campus, and what they wish they had known.', kind: 'suggestion' },
      { id: 'grocery', title: 'Find your nearest home-food grocery', detail: 'Add the stores you find below as your own tasks so they are saved.', kind: 'suggestion' },
      { id: 'festival', title: 'Put one festival event in your calendar', detail: 'Associations run Diwali, Eid, Lunar New Year and other events.', kind: 'suggestion' },
      { id: 'worship', title: 'Place of worship, if you want one', detail: 'The campus interfaith office keeps a list.', kind: 'suggestion' },
    ],
  },
  {
    id: 'festivals-2027', title: 'Festival dates 2027', subtitle: 'For calls home and campus events', info: true,
    items: [
      { id: 'eid-fitr', title: 'Eid al-Fitr: around 9–10 March', detail: 'Depends on the moon sighting; confirm locally.', kind: 'suggestion' },
      { id: 'holi', title: 'Holi: 22 March', detail: 'Holika Dahan is the night before.', kind: 'suggestion' },
      { id: 'eid-adha', title: 'Eid al-Adha: around 16–17 May', detail: 'Depends on the moon sighting; confirm locally.', kind: 'suggestion' },
      { id: 'rakhi', title: 'Raksha Bandhan: 17 August', detail: 'Post a rakhi two to three weeks ahead.', kind: 'suggestion' },
      { id: 'navratri', title: 'Navratri begins: 30 September', detail: '', kind: 'suggestion' },
      { id: 'diwali', title: 'Diwali: 29 October', detail: 'A Friday. Student associations usually hold the campus event on a nearby weekend.', kind: 'suggestion' },
      { id: 'note', title: 'Dates can differ by a day', detail: 'Calendars vary by region and time zone. Check with family or your student association. Reviewed 8 Dec 2026.', kind: 'suggestion' },
    ],
  },
  {
    id: 'refusal-plan', title: 'If your visa was refused', subtitle: 'What to do before you apply again',
    items: [
      { id: 'letter', title: 'Keep the refusal letter', detail: 'It names the section of law. For students it is usually 214(b): the officer was not convinced you qualify for the visa or that you will return home after your studies.', kind: 'suggestion', sourceUrl: VISA },
      { id: 'notes', title: 'Write down every question and your answer, today', detail: 'You will forget the details within a week, and they show what to fix.', kind: 'suggestion' },
      { id: 'weak', title: 'Find what was weak', detail: 'Usually one of: unclear study plan, funding that was hard to follow, weak ties to home, or nervous, memorised answers.', kind: 'suggestion' },
      { id: 'change', title: 'Change the evidence, never the facts', detail: 'Clearer documents and clearer answers help. A different story from last time does not: officers see your earlier application.', kind: 'suggestion' },
      { id: 'school', title: 'Tell your university', detail: 'Ask about the latest arrival date and about deferring. See “Visa running late”.', kind: 'suggestion' },
      { id: 'reapply', title: 'Apply again when something has changed', detail: 'A new application means a new form, a new fee and a new interview. Check your embassy’s site for its process.', kind: 'suggestion', sourceUrl: VISA },
      { id: 'practice', title: 'Practise out loud', detail: 'Interview practice → mark each answer, then repeat the ones marked “needs work”.', kind: 'suggestion' },
    ],
  },
  {
    id: 'social-vetting', title: 'Social media and your visa', subtitle: 'What applicants are told to do',
    items: [
      { id: 'public', title: 'Set your social media profiles to public', detail: 'The State Department says all applicants for F, M and J visas will be instructed to adjust the privacy settings on all of their social media profiles to “public”. (Media note, 18 June 2025.)', kind: 'official', sourceUrl: VETTING },
      { id: 'embassy', title: 'Check your embassy’s site for appointments', detail: 'The same notice tells applicants to check the relevant embassy or consulate website for appointment availability.', kind: 'official', sourceUrl: VETTING },
      { id: 'handles', title: 'List every username you have used in the last five years', detail: 'If you used any platform the form lists in the last five years, you must give the username, including accounts you no longer use. Officers do not ask for passwords.', kind: 'official', sourceUrl: HANDLES_FAQ },
      { id: 'inventory', title: 'Write each username here as your own task', detail: 'Use “Add your own task” below: one line per platform and username, so you can copy them into the DS-160 and keep them for your next visa.', kind: 'suggestion' },
      { id: 'match', title: 'Check your profiles match your application', detail: 'School, degree, employer and dates should agree with your DS-160 and documents.', kind: 'suggestion' },
      { id: 'truth', title: 'Answer truthfully; do not hide accounts', detail: 'Leaving an account off the form is a bigger problem than anything ordinary on it.', kind: 'suggestion' },
    ],
  },
  {
    id: 'late-visa', title: 'Visa running late', subtitle: 'If you may miss your start date',
    items: [
      { id: 'window', title: 'Know your entry window', detail: 'You may enter the US up to 30 days before the program start date on your I-20.', kind: 'official', sourceUrl: 'https://studyinthestates.dhs.gov/students/prepare/students-and-the-form-i-20' },
      { id: 'tell', title: 'Tell your international office now', detail: 'Do not wait for the interview date. They decide how late you may arrive.', kind: 'suggestion' },
      { id: 'latest', title: 'Ask for the latest arrival date in writing', detail: 'Some schools allow a week or two after classes start; many do not.', kind: 'suggestion' },
      { id: 'email', title: 'Email template', detail: '“My visa interview is on [date] / I have not been able to book an interview. My program starts on [date]. What is the latest date I can arrive, and what are my options to defer to [next term]? My SEVIS ID is [N00…].”', kind: 'suggestion' },
      { id: 'defer', title: 'Ask how deferral works', detail: 'A deferral needs an updated I-20 with new dates before you travel. Ask whether your scholarship and deposit carry over.', kind: 'suggestion' },
      { id: 'expedite', title: 'Check whether you can ask for an earlier appointment', detail: 'Your embassy’s site explains its rules for urgent requests. A letter from your school with the start date helps.', kind: 'suggestion' },
      { id: 'refunds', title: 'Note the refund deadlines', detail: 'Housing deposit, tuition, flights and insurance each have their own.', kind: 'suggestion' },
      { id: 'visitor', title: 'Do not enter on a visitor visa to start your course', detail: 'Ask your international office before any plan that is not “arrive on F-1 with a valid I-20”.', kind: 'suggestion' },
    ],
  },
  {
    id: 'ds160-prep', title: 'DS-160 dry run', subtitle: 'Gather these, then the real form is quick',
    items: [
      { id: 'form', title: 'The form is online only', detail: 'You fill in the DS-160 on the State Department’s CEAC site. Write your answers in the notes on each line here first.', kind: 'official', sourceUrl: 'https://ceac.state.gov/genniv/' },
      { id: 'passport', title: 'Passport details', detail: 'Number, issue and expiry dates, place of issue, exactly as printed.', kind: 'suggestion' },
      { id: 'school', title: 'SEVIS ID and school address from your I-20', detail: 'The SEVIS ID starts with N. Copy the school name and address exactly.', kind: 'suggestion', docs: ['I-20'] },
      { id: 'travel', title: 'Travel plan and US address', detail: 'Intended arrival date and where you will stay (dorm or first address).', kind: 'suggestion' },
      { id: 'history', title: 'Earlier US travel, visas and refusals', detail: 'Dates of past visits, old visa numbers, and any refusal, including for other visa types.', kind: 'suggestion' },
      { id: 'family', title: 'Family details', detail: 'Parents’ full names and dates of birth, and any close relatives in the US.', kind: 'suggestion' },
      { id: 'study-work', title: 'Education and work history', detail: 'Every school after age 11 or so and every employer, with addresses, dates and a contact number.', kind: 'suggestion' },
      { id: 'social', title: 'Social media usernames for the last five years', detail: 'See “Social media and your visa”.', kind: 'suggestion' },
      { id: 'funds', title: 'Who is paying', detail: 'Sponsor names, relationship and address. Try the Financial proof tool.', kind: 'suggestion' },
      { id: 'photo', title: 'A recent photo that meets the rules', detail: 'The embassy’s site lists the size and background requirements.', kind: 'suggestion' },
      { id: 'save', title: 'Save your Application ID and save often', detail: 'The form logs you out when idle. Note the Application ID and your security answer as soon as you start.', kind: 'suggestion' },
      { id: 'truth', title: 'Check every answer against your documents', detail: 'A mismatch between the form and what you say at the interview is the most avoidable problem.', kind: 'suggestion' },
    ],
  },
  {
    id: 'plan-b', title: 'Plan B: work routes elsewhere', subtitle: 'Official pages only', info: true,
    items: [
      { id: 'how', title: 'What this list is', detail: 'Two post-study work routes LandHere has checked, each for people who studied in that country. Read the government page itself: rules and lengths change.', kind: 'suggestion' },
      { id: 'uk', title: 'United Kingdom: Graduate visa', detail: 'Lets you stay and work after completing an eligible UK course. The length changes for applications made from 1 January 2027; the page gives both.', kind: 'official', sourceUrl: 'https://www.gov.uk/graduate-visa' },
      { id: 'canada', title: 'Canada: post-graduation work permit', detail: 'An open work permit for graduates of eligible Canadian programs. The page lists who qualifies and the fee.', kind: 'official', sourceUrl: 'https://www.canada.ca/en/immigration-refugees-citizenship/services/study-canada/work/after-graduation.html' },
      { id: 'others', title: 'Other countries', detail: 'LandHere has not reviewed them. Use only the government’s own immigration site, not an agent’s summary.', kind: 'suggestion' },
      { id: 'us-first', title: 'Still in the US?', detail: 'See “H-1B season and cap-gap” and the Status tools before you decide.', kind: 'suggestion' },
    ],
  },
  {
    id: 'tax-packet', title: 'Form 8843 packet', subtitle: 'Collect, sign, post',
    items: [
      { id: 'form', title: 'Download this year’s Form 8843', detail: 'One form for each person, including family members on F-2.', kind: 'official', sourceUrl: 'https://www.irs.gov/forms-pubs/about-form-8843' },
      { id: 'you', title: 'Your details', detail: 'Passport number, visa type, the dates you entered the US, and the days you were present in each of the last three years. Write them in the notes here.', kind: 'suggestion', docs: ['Passport', 'I-94 travel history', 'I-20'] },
      { id: 'school', title: 'School details', detail: 'Name, address and phone of your university, and of the director of your program (usually your international office).', kind: 'suggestion' },
      { id: 'sign', title: 'Sign and date it', detail: 'An unsigned form does not count.', kind: 'suggestion' },
      { id: 'attach', title: 'Filing a 1040-NR? Attach the 8843 to it', detail: 'Send both to the address in your tax return instructions.', kind: 'official', sourceUrl: 'https://www.irs.gov/pub/irs-pdf/f8843.pdf' },
      { id: 'mail', title: 'No tax return? Post the 8843 by itself', detail: 'Department of the Treasury, Internal Revenue Service Center, Austin, TX 73301-0215. Confirm the address on this year’s form before you post. (Checked 8 Dec 2026.)', kind: 'official', sourceUrl: 'https://www.irs.gov/pub/irs-pdf/f8843.pdf' },
      { id: 'copy', title: 'Keep a copy and proof of posting', detail: 'Scan the signed form. You may need it for future visa or tax questions.', kind: 'suggestion' },
    ],
  },
  {
    id: 'senior-questions', title: 'Questions for seniors', subtitle: 'Write their answers in the notes',
    items: [
      { id: 'pack', group: 'Before you fly', title: 'What did you bring that you did not need, and what did you miss?', detail: '', kind: 'suggestion' },
      { id: 'area', group: 'Before you fly', title: 'Which areas near campus are good to live in, and which to avoid?', detail: '', kind: 'suggestion' },
      { id: 'phone', group: 'Before you fly', title: 'Which phone network works on campus?', detail: '', kind: 'suggestion' },
      { id: 'bank', group: 'First month', title: 'Which bank was easiest for a new student?', detail: '', kind: 'suggestion' },
      { id: 'food', group: 'First month', title: 'Where do you buy groceries from home?', detail: '', kind: 'suggestion' },
      { id: 'cost', group: 'First month', title: 'What does a normal month really cost you?', detail: '', kind: 'suggestion' },
      { id: 'courses', group: 'Courses', title: 'Which first-term courses are heavier than they look?', detail: '', kind: 'suggestion' },
      { id: 'prof', group: 'Courses', title: 'Which professors take on students for research or assistantships?', detail: '', kind: 'suggestion' },
      { id: 'job', group: 'Jobs', title: 'How did you find your on-campus job?', detail: '', kind: 'suggestion' },
      { id: 'intern', group: 'Jobs', title: 'When did you start applying for internships, and what would you do earlier?', detail: '', kind: 'suggestion' },
    ],
  },
  {
    id: 'arrival-sheet', title: 'Arrival sheet for family', subtitle: 'Fill the notes, then tap PDF to send it',
    items: [
      { id: 'flights', title: 'Flight numbers and times', detail: 'Every leg, with the local landing time.', kind: 'suggestion' },
      { id: 'pickup', title: 'How you get from the airport', detail: 'Shuttle, pickup name and number, or the bus and train route.', kind: 'suggestion' },
      { id: 'address', title: 'Where you sleep the first night', detail: 'Full address with ZIP code.', kind: 'suggestion' },
      { id: 'numbers', title: 'How to reach you', detail: 'Your home number while roaming, messaging app, and your US number once you have it.', kind: 'suggestion' },
      { id: 'school', title: 'University emergency contact', detail: 'International office and campus police numbers.', kind: 'suggestion' },
      { id: 'checkin', title: 'When you will message', detail: 'For example: on landing, after immigration, and on reaching your room. Agree what family does if they hear nothing.', kind: 'suggestion' },
    ],
  },
];
