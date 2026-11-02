/** node --experimental-strip-types lib/checklists.check.ts */
import assert from 'node:assert/strict';
import { CHECKLISTS, CHECKLIST_BY_ID, grouped, progress } from './checklists.ts';
import { practiceOrder, QUESTIONS } from './visaPractice.ts';

let failures = 0;
const check = (n: string, f: () => void) => { try { f(); console.log(`  ok  ${n}`); } catch (e) { failures++; console.error(`FAIL  ${n}\n      ${(e as Error).message.split('\n')[0]}`); } };
console.log('\nChecklists + visa practice');
check('ids are unique and official items carry an https source', () => {
  for (const c of CHECKLISTS) {
    const ids = c.items.map((i) => i.id);
    assert.equal(new Set(ids).size, ids.length, `duplicate id in ${c.id}`);
    for (const i of c.items) if (i.kind === 'official') assert.match(i.sourceUrl ?? '', /^https:\/\//, `${c.id}/${i.id} lacks a source`);
  }
});
check('progress ignores unknown and duplicate ticks', () => {
  const c = CHECKLIST_BY_ID['first-30-days'];
  assert.deepEqual(progress(c, []), { done: 0, total: c.items.length, pct: 0 });
  assert.equal(progress(c, ['i94', 'i94', 'gone']).done, 1);
  assert.equal(progress(c, c.items.map((i) => i.id)).pct, 100);
});
check('grouping keeps order and covers every item', () => {
  const g = grouped(CHECKLIST_BY_ID.packing);
  assert.equal(g[0].group, 'Carry-on (never check these)');
  assert.equal(g.reduce((a, b) => a + b.items.length, 0), CHECKLIST_BY_ID.packing.items.length);
});
check('practice order is a deterministic permutation', () => {
  const a = practiceOrder(42); const b = practiceOrder(42); const c = practiceOrder(7);
  assert.deepEqual(a.map((q) => q.id), b.map((q) => q.id));
  assert.deepEqual([...a.map((q) => q.id)].sort(), [...QUESTIONS.map((q) => q.id)].sort());
  assert.notDeepEqual(a.map((q) => q.id), c.map((q) => q.id));
});
if (failures) { console.error(`\n${failures} check(s) failed`); process.exit(1); }
console.log('\nAll checklist checks passed.\n');
