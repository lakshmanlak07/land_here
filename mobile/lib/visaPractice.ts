/**
 * F-1 visa interview practice: commonly asked questions and what a strong answer covers.
 * Pure data + a deterministic shuffle so practice order varies but tests are stable.
 * Not legal advice; the decision is the consular officer's. Source for the main legal test (INA 214(b)):
 */
export const VISA_SOURCE = 'https://travel.state.gov/content/travel/en/us-visas/study/student-visa.html';

export type PracticeQuestion = { id: string; topic: 'study' | 'school' | 'money' | 'plans' | 'background' | 'story' | 'role' | 'status'; q: string; tips: string[] };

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

/** Job and internship interviews: the behavioural questions US employers ask, plus the work-authorization ones. Suggestions, not rules. */
export const JOB_QUESTIONS: PracticeQuestion[] = [
  { id: 'about', topic: 'story', q: 'Tell me about yourself.', tips: ['Present, past, future: what you study now, one thing you did, what you want next.', 'Under a minute. Not your life story.'] },
  { id: 'why-us', topic: 'role', q: 'Why do you want to work here?', tips: ['Name something specific the company does.', 'Link it to work you have done.'] },
  { id: 'why-role', topic: 'role', q: 'Why this role?', tips: ['Match two requirements from the posting to your experience.'] },
  { id: 'project', topic: 'story', q: 'Walk me through a project you are proud of.', tips: ['Situation, task, action, result.', 'Say what you did, not what the team did.', 'End with a number or outcome.'] },
  { id: 'conflict', topic: 'story', q: 'Tell me about a time you disagreed with a teammate.', tips: ['Describe the disagreement fairly.', 'Show how you listened and what you changed.', 'End with the result.'] },
  { id: 'failure', topic: 'story', q: 'Tell me about a time you failed.', tips: ['Pick a real failure.', 'Spend most of the answer on what you changed afterwards.'] },
  { id: 'deadline', topic: 'story', q: 'Describe a time you had too much to do.', tips: ['How you chose what to do first.', 'Who you told, and when.'] },
  { id: 'lead', topic: 'story', q: 'Tell me about a time you led something.', tips: ['Leading without a title counts.', 'What you did to move others.'] },
  { id: 'feedback', topic: 'story', q: 'Tell me about feedback that was hard to hear.', tips: ['What it was, and what you did differently next time.'] },
  { id: 'strength', topic: 'role', q: 'What is your greatest strength?', tips: ['One strength, one short example that proves it.'] },
  { id: 'weakness', topic: 'role', q: 'What is a weakness you are working on?', tips: ['A real one that is not essential to the job.', 'What you are doing about it.'] },
  { id: 'learn', topic: 'role', q: 'How do you learn something new quickly?', tips: ['A recent example with a tool or topic.', 'What you could do at the end.'] },
  { id: 'authorized', topic: 'status', q: 'Are you legally authorized to work in the United States?', tips: ['Answer truthfully and briefly.', 'On CPT or OPT, say so and give the dates.', 'See “Talking about sponsorship”.'] },
  { id: 'sponsor', topic: 'status', q: 'Will you now or in the future require sponsorship?', tips: ['Truthfully: how long you can work on OPT, then that you would need sponsorship.', 'Do not volunteer a long explanation.'] },
  { id: 'salary', topic: 'role', q: 'What salary are you expecting?', tips: ['Give a researched range, or ask for the range for the role.', 'Your career centre has salary data for your degree.'] },
  { id: 'questions', topic: 'role', q: 'Do you have any questions for us?', tips: ['Always yes.', 'Ask about the work, the team, or what success looks like in six months.'] },
];

/** How the student marked each question after answering it out loud. */
export type Rating = 'ok' | 'work';
export const sanitizeRatings = (raw: unknown): Record<string, Rating> =>
  raw && typeof raw === 'object' && !Array.isArray(raw) ? Object.fromEntries(Object.entries(raw as Record<string, unknown>).filter(([, v]) => v === 'ok' || v === 'work')) as Record<string, Rating> : {};
/** Readiness: share of ALL questions marked confident (unrated ones count against you), plus the ones to repeat. */
export function readiness(qs: PracticeQuestion[], ratings: Record<string, Rating>): { rated: number; ok: number; pct: number; weak: PracticeQuestion[] } {
  const ok = qs.filter((q) => ratings[q.id] === 'ok').length;
  const weak = qs.filter((q) => ratings[q.id] === 'work');
  return { rated: ok + weak.length, ok, pct: qs.length ? Math.round((ok / qs.length) * 100) : 0, weak };
}

/** Deterministic Fisher–Yates with a numeric seed (mulberry32). Same seed, same order. */
export function practiceOrder(seed: number, qs: PracticeQuestion[] = QUESTIONS): PracticeQuestion[] {
  let a = seed >>> 0;
  const rand = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const out = [...qs];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
