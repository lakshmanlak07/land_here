/** node --experimental-strip-types lib/checklists.check.ts */
import assert from 'node:assert/strict';
import { CHECKLISTS, CHECKLIST_BY_ID, grouped, nextTask, NO_EXTRA, overall, PATH, progress, sanitizeExtra, shareText, withCustom, type Saved } from './checklists.ts';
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
check('path lists exist; list ids are unique', () => {
  const ids = CHECKLISTS.map((c) => c.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const st of PATH) for (const id of st.ids) assert.ok(CHECKLIST_BY_ID[id], `PATH names missing list ${id}`);
});
check('custom tasks count toward progress; bad saved data is dropped', () => {
  const extra = sanitizeExtra({ custom: [{ id: 'c-1', title: 'Buy bedding' }, { id: 'i94', title: 'spoof' }, { id: 'c-2', title: '  ' }, null], meta: { bank: { due: '2026-12-20', cost: 5 }, x: {}, y: null } });
  assert.deepEqual(extra, { custom: [{ id: 'c-1', title: 'Buy bedding' }], meta: { bank: { due: '2026-12-20', cost: undefined, time: undefined, docs: undefined } } });
  assert.equal(sanitizeExtra('junk'), NO_EXTRA);
  const l = withCustom(CHECKLIST_BY_ID['first-30-days'], extra);
  assert.equal(l.items.length, CHECKLIST_BY_ID['first-30-days'].items.length + 1);
  assert.equal(progress(l, ['c-1']).done, 1);
});
check('next task: earliest due date wins, else first unticked in path order', () => {
  const ids = PATH[0].ids; const first = CHECKLIST_BY_ID[ids[0]];
  assert.equal(nextTask(ids, {})!.item.id, first.items[0].id);
  const saved: Saved = { [ids[0]]: { done: [first.items[0].id], extra: NO_EXTRA }, packing: { done: [], extra: { custom: [], meta: { adapter: { due: '2026-12-10' }, laptop: { due: '2026-12-08' } } } } };
  assert.equal(nextTask(ids, saved)!.item.id, 'laptop');
  saved.packing.done = ['laptop', 'adapter'];
  assert.equal(nextTask(ids, saved)!.item.id, first.items[1].id);
  const all: Saved = Object.fromEntries(ids.map((id) => [id, { done: CHECKLIST_BY_ID[id].items.map((i) => i.id), extra: NO_EXTRA }]));
  assert.equal(nextTask(ids, all), null);
  assert.equal(overall(ids, all).pct, 100);
});
check('share text marks done tasks and due dates', () => {
  const t = shareText('Asha', { packing: { done: ['laptop'], extra: { custom: [], meta: { adapter: { due: '2026-12-10' } } } } });
  assert.match(t, /^Asha study-abroad checklist/);
  assert.ok(t.includes('[x] Laptop and charger'));
  assert.ok(t.includes('[ ] US plug adapter (Type A/B) (due 2026-12-10)'));
});
check('practice order is a deterministic permutation', () => {
  const a = practiceOrder(42); const b = practiceOrder(42); const c = practiceOrder(7);
  assert.deepEqual(a.map((q) => q.id), b.map((q) => q.id));
  assert.deepEqual([...a.map((q) => q.id)].sort(), [...QUESTIONS.map((q) => q.id)].sort());
  assert.notDeepEqual(a.map((q) => q.id), c.map((q) => q.id));
});
if (failures) { console.error(`\n${failures} check(s) failed`); process.exit(1); }
console.log('\nAll checklist checks passed.\n');
