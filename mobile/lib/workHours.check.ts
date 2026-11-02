/** node --experimental-strip-types lib/workHours.check.ts */
import assert from 'node:assert/strict';
import { summarizeWeeks, weekStartOf } from './workHours.ts';

let failures = 0;
const check = (n: string, f: () => void) => { try { f(); console.log(`  ok  ${n}`); } catch (e) { failures++; console.error(`FAIL  ${n}\n      ${(e as Error).message.split('\n')[0]}`); } };
console.log('\nWork-hours tracker');
check('week starts on Monday', () => {
  assert.equal(weekStartOf('2026-11-04'), '2026-11-02'); // Wed -> Mon
  assert.equal(weekStartOf('2026-11-08'), '2026-11-02'); // Sun -> Mon
  assert.equal(weekStartOf('2026-11-02'), '2026-11-02');
  assert.equal(weekStartOf('2026-02-30'), null);
});
check('20 h/week limit in session: ok, near, over', () => {
  const w = summarizeWeeks([{ date: '2026-11-02', hours: 10 }, { date: '2026-11-05', hours: 9 }, { date: '2026-11-10', hours: 21 }, { date: '2026-11-16', hours: 5 }]);
  assert.deepEqual(w.map((x) => [x.weekStart, x.hours, x.status]), [['2026-11-16', 5, 'ok'], ['2026-11-09', 21, 'over'], ['2026-11-02', 19, 'near']]);
  assert.equal(w[2].remaining, 1);
});
check('break weeks allow full-time', () => {
  const w = summarizeWeeks(['2026-12-28','2026-12-29','2026-12-30','2026-12-31','2027-01-01'].map((date) => ({ date, hours: 8 })), ['2026-12-30']);
  assert.equal(w[0].hours, 40);
  assert.equal(w[0].status, 'break'); assert.equal(w[0].limit, null);
});
check('ignores invalid shifts', () => {
  assert.deepEqual(summarizeWeeks([{ date: 'x', hours: 5 }, { date: '2026-11-02', hours: -3 }, { date: '2026-11-02', hours: 30 }, { date: '2026-11-02', hours: Number.NaN }]), []);
});
if (failures) { console.error(`\n${failures} check(s) failed`); process.exit(1); }
console.log('\nAll work-hours checks passed.\n');
