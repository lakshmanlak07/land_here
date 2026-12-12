/** node --experimental-strip-types lib/campusTools.check.ts */
import assert from 'node:assert/strict';
import {
  applicationSummary, attendance, comparePlans, creditPlan, diningValue, finalNeeded, loanEmi, luggageCheck, moratoriumInterest, outreachNext,
  settleUp, studyPlan, transferReadiness,
} from './campusTools.ts';

let failures = 0;
const check = (n: string, f: () => void) => { try { f(); console.log(`  ok  ${n}`); } catch (e) { failures++; console.error(`FAIL  ${n}\n      ${(e as Error).message.split('\n')[0]}`); } };
console.log('\nCampus toolkit');
check('final needed: weighted, partial, impossible', () => {
  const items = [{ name: 'HW', weight: 20, score: 90 }, { name: 'Midterm', weight: 30, score: 70 }, { name: 'Final', weight: 50, score: null }];
  const r = finalNeeded(items, 80)!; assert.equal(r.current, 78); assert.equal(r.needed, 82); assert.equal(r.possible, true);
  assert.equal(finalNeeded(items, 99)?.possible, false);
  assert.equal(finalNeeded([{ name: 'A', weight: 100, score: 85 }], 80)?.possible, true);
});
check('study plan: sooner, heavier, less confident get more hours', () => {
  const p = studyPlan([{ name: 'Chem', date: '2026-11-05', weightPct: 15, confidence: 2 }, { name: 'Math', date: '2026-11-18', weightPct: 20, confidence: 4 }, { name: 'Old', date: '2026-10-01', weightPct: 20, confidence: 1 }], 2, '2026-11-02')!;
  assert.deepEqual(p.map((x) => x.name), ['Chem', 'Math']); assert.ok(p[0].hours > p[1].hours);
  assert.ok(Math.abs(p.reduce((a, x) => a + x.hours, 0) - 32) <= 1);
});
check('attendance: CICS 4 free, zero at 8', () => {
  assert.deepEqual(attendance(30, 3, 4, 8), { left: 1, status: 'ok', pct: 90 });
  assert.equal(attendance(30, 5, 4, 8)?.status, 'warn'); assert.equal(attendance(30, 8, 4, 8)?.status, 'zero');
  assert.equal(attendance(3, 5, 4, 8), null);
});
check('settle up: minimal transfers that balance', () => {
  const s = settleUp([{ paidBy: 'A', amount: 90, split: ['A', 'B', 'C'] }, { paidBy: 'B', amount: 30, split: ['A', 'B', 'C'] }]);
  assert.deepEqual(s, [{ from: 'C', to: 'A', amount: 40 }, { from: 'B', to: 'A', amount: 10 }]);
  assert.deepEqual(settleUp([{ paidBy: 'A', amount: -5, split: ['B'] }]), []);
});
check('loan EMI and moratorium interest', () => {
  const e = loanEmi(1000000, 10, 120)!; assert.ok(Math.abs(e.emi - 13215.07) < 0.05, String(e.emi));
  assert.deepEqual(loanEmi(1200, 0, 12), { emi: 100, total: 1200, totalInterest: 0 });
  assert.equal(moratoriumInterest(1000000, 10, 48), 400000);
});
check('luggage, plans, dining', () => {
  assert.deepEqual(luggageCheck([{ name: 'Checked', limitKg: 23, itemsKg: [10, 8, 6.5] }]), [{ name: 'Checked', total: 24.5, limit: 23, over: 1.5 }]);
  assert.deepEqual(comparePlans([{ name: 'A', monthly: 30, upfront: 0 }, { name: 'B', monthly: 25, upfront: 40 }]).map((p) => p.name), ['B', 'A']);
  assert.deepEqual(diningValue(3000, 14, 15, 6), { perMeal: 14.29, cheaper: 'cook' });
});
check('credit plan and transfer readiness', () => {
  assert.deepEqual(creditPlan(120, 0, 16, 7), { remaining: 104, perTerm: 15, ok: true, note: 'Comfortable.' });
  assert.equal(creditPlan(120, 30, 0, 4)?.ok, false);
  const t = transferReadiness({ gpa: 3.5, minGpa: 3.3, competitiveGpa: 3.78, credits: 30, minCredits: 30, requiredDone: 2, requiredTotal: 3 })!;
  assert.equal(t.score, 50);
});
check('application and outreach trackers', () => {
  const s = applicationSummary([
    { id: '1', title: 'FTTP', org: 'Jane Street', status: 'saved', deadline: '2026-11-10', appliedOn: '' },
    { id: '2', title: 'IT', org: 'UMass', status: 'applied', deadline: '', appliedOn: '2026-10-19' },
    { id: '3', title: 'X', org: 'Y', status: 'saved', deadline: '2027-01-31', appliedOn: '' },
  ], '2026-11-02');
  assert.equal(s.counts.saved, 2); assert.deepEqual(s.dueSoon.map((a) => a.id), ['1']); assert.deepEqual(s.followUp.map((a) => a.id), ['2']);
  const base = { id: 'p', name: 'Prof', topic: 't', sentOn: '2026-10-26', followedUpOn: '', replied: false };
  assert.deepEqual(outreachNext(base, '2026-11-02'), { id: 'p', action: 'follow_up', on: '2026-11-02' });
  assert.equal(outreachNext(base, '2026-10-30')?.action, 'wait');
  assert.deepEqual(outreachNext({ ...base, followedUpOn: '2026-11-03' }, '2026-11-14'), { id: 'p', action: 'office_hours', on: '2026-11-13' });
  assert.equal(outreachNext({ ...base, replied: true }, '2026-11-14')?.action, 'done');
});
if (failures) { console.error(`\n${failures} check(s) failed`); process.exit(1); }
console.log('\nAll campus toolkit checks passed.\n');
