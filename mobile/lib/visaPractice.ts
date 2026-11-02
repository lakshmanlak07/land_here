/**
 * F-1 visa interview practice: commonly asked questions and what a strong answer covers.
 * Pure data + a deterministic shuffle so practice order varies but tests are stable.
 * Not legal advice; the decision is the consular officer's. Source for the main legal test (INA 214(b)):
 */
export const VISA_SOURCE = 'https://travel.state.gov/content/travel/en/us-visas/study/student-visa.html';

export type PracticeQuestion = { id: string; topic: 'study' | 'school' | 'money' | 'plans' | 'background'; q: string; tips: string[] };

export const QUESTIONS: PracticeQuestion[] = [
  { id: 'why-us', topic: 'study', q: 'Why do you want to study in the United States?', tips: ['Name specific things about your program, not "the US is the best".', 'Keep it to 2–3 sentences.'] },
  { id: 'why-school', topic: 'school', q: 'Why did you choose this university?', tips: ['Mention the program, a lab/professor/course, or a concrete strength.', 'Show you researched it.'] },
  { id: 'other-schools', topic: 'school', q: 'Which other universities did you apply to? Where were you admitted?', tips: ['Answer honestly and briefly.', 'Explain why you picked this one.'] },
  { id: 'major', topic: 'study', q: 'What will you study, and why this field?', tips: ['Connect it to your past studies or experience.', 'Be specific about what you want to learn.'] },
  { id: 'funding', topic: 'money', q: 'Who is paying for your education?', tips: ['Be clear: sponsor name, relationship, what they do.', 'Have documents ready that match your I-20 funding.'] },
  { id: 'sponsor-income', topic: 'money', q: 'What does your sponsor do, and what is their income?', tips: ['Know the numbers on your financial documents.', 'Answers must match the paperwork.'] },
  { id: 'scholarship', topic: 'money', q: 'Did you receive any scholarship?', tips: ['State the name and amount if yes.'] },
  { id: 'after-grad', topic: 'plans', q: 'What will you do after you graduate?', tips: ['Show a believable plan.', 'Under INA 214(b), officers assess whether you intend to return home; honest ties to home help.'] },
  { id: 'ties', topic: 'plans', q: 'What ties do you have to your home country?', tips: ['Family, career plans, property or a job offer.', 'Be truthful.'] },
  { id: 'scores', topic: 'background', q: 'What were your test scores / GPA?', tips: ['Know them exactly.'] },
  { id: 'family-us', topic: 'background', q: 'Do you have relatives in the US?', tips: ['Answer honestly; having relatives is not automatically a problem.'] },
  { id: 'work', topic: 'plans', q: 'Do you plan to work while studying?', tips: ['F-1 allows limited on-campus work (20 h/week in session); off-campus work needs authorization.', 'Make clear your funding does not depend on working.'] },
];

/** Deterministic Fisher–Yates with a numeric seed (mulberry32). Same seed, same order. */
export function practiceOrder(seed: number, qs: PracticeQuestion[] = QUESTIONS): PracticeQuestion[] {
  let a = seed >>> 0;
  const rand = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const out = [...qs];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
