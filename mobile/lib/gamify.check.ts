/** node --experimental-strip-types lib/gamify.check.ts */
import assert from 'node:assert/strict';
import { applyListDone, applyTick, daysUntil, earned, EMPTY_GAME, level, milestone, sanitize, streak, totalTasks, XP_PER_LIST, XP_PER_TASK } from './gamify.ts';

let failures = 0;
const check = (n: string, f: () => void) => { try { f(); console.log(`  ok  ${n}`); } catch (e) { failures++; console.error(`FAIL  ${n}\n      ${(e as Error).message.split('\n')[0]}`); } };
console.log('\nGame layer');
check('streak counts consecutive days and survives until midnight', () => {
  const log = { '2026-12-03': 1, '2026-12-04': 2, '2026-12-05': 1 };
  assert.equal(streak(log, '2026-12-05'), 3);
  assert.equal(streak(log, '2026-12-06'), 3); // nothing yet today: still alive
  assert.equal(streak(log, '2026-12-07'), 0); // missed a full day
  assert.equal(streak({ '2026-02-28': 1, '2026-03-01': 1 }, '2026-03-01'), 2); // month boundary
  assert.equal(streak({}, '2026-12-05'), 0);
});
check('levels start at 0, 50, 200, 450 XP', () => {
  assert.equal(level(0).level, 1); assert.equal(level(49).level, 1); assert.equal(level(50).level, 2);
  assert.equal(level(199).level, 2); assert.equal(level(200).level, 3); assert.equal(level(450).level, 4);
  assert.deepEqual(level(125), { level: 2, into: 75, span: 150, pct: 50 });
});
check('tick then un-tick is a no-op on XP and count (no farming)', () => {
  const a = applyTick(EMPTY_GAME, true, '2026-12-05');
  assert.equal(a.xp, XP_PER_TASK); assert.equal(a.log['2026-12-05'], 1); assert.equal(a.best, 1);
  const b = applyTick(a, false, '2026-12-05');
  assert.equal(b.xp, 0); assert.deepEqual(b.log, {}); assert.equal(totalTasks(b), 0);
  assert.equal(applyTick(EMPTY_GAME, false, '2026-12-05').xp, 0); // never negative
});
check('list bonus is paid once', () => {
  const a = applyListDone(EMPTY_GAME, 'packing');
  assert.equal(a.xp, XP_PER_LIST); assert.equal(applyListDone(a, 'packing'), a);
});
check('badges and milestones', () => {
  let s = EMPTY_GAME;
  assert.deepEqual(earned(s, '2026-12-05'), []);
  const one = applyTick(s, true, '2026-12-05');
  assert.equal(milestone(s, one, '2026-12-05'), 'Badge earned: First step');
  s = applyTick(one, true, '2026-12-05');
  const three = applyTick(s, true, '2026-12-05');
  assert.equal(milestone(s, three, '2026-12-05'), 'Badge earned: Daily goal');
  assert.equal(milestone(three, applyTick(three, true, '2026-12-05'), '2026-12-05'), null);
  assert.match(milestone(three, applyListDone(three, 'packing'), '2026-12-05')!, /Checklist complete/);
  // streak badge stays after the streak breaks
  const streaky = { ...EMPTY_GAME, log: { '2026-12-01': 1 }, best: 7 };
  assert.ok(earned(streaky, '2026-12-05').includes('streak7'));
});
check('daysUntil and sanitize reject bad input', () => {
  assert.equal(daysUntil('2026-12-25', '2026-12-05'), 20);
  assert.equal(daysUntil('2026-12-01', '2026-12-05'), -4);
  assert.equal(daysUntil('2026-02-30', '2026-12-05'), null);
  assert.equal(daysUntil('soon', '2026-12-05'), null);
  assert.equal(sanitize(null), EMPTY_GAME);
  assert.deepEqual(sanitize({ xp: -5, log: { bad: 3, '2026-12-05': 2, '2026-12-04': 'x' }, lists: ['a', 'a', 7], goal: 99, best: 2.9 }),
    { xp: 0, log: { '2026-12-05': 2 }, lists: ['a'], goal: 3, best: 2 });
});
if (failures) { console.error(`\n${failures} check(s) failed`); process.exit(1); }
console.log('\nAll game checks passed.\n');
