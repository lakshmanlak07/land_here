/** node --experimental-strip-types lib/checklists.check.ts */
import assert from 'node:assert/strict';
import { checklistHtml, costLeft, CHECKLISTS, CHECKLIST_BY_ID, grouped, nextTask, NO_EXTRA, overall, PATH, progress, sanitizeExtra, shareText, withCustom, type Saved } from './checklists.ts';
import { JOB_QUESTIONS, practiceOrder, QUESTIONS, readiness, sanitizeRatings } from './visaPractice.ts';
import { trackerOf } from './scholarshipTracker.ts';
import { localLinks, NATIONAL, siteHost, universityLinks } from './resources.ts';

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
check('added side lists are merged in; screens that link to a list by id find it', () => {
  for (const id of ['policy-updates', 'h1b-capgap', 'scam-scripts', 'lease-check', 'credit-start', 'driving-id', 'wellbeing']) assert.ok(CHECKLIST_BY_ID[id]?.items.length, id);
  assert.equal(CHECKLISTS.at(-1)!.id, 'my-tasks');
  for (const c of CHECKLISTS) for (const i of c.items) if (i.tel) assert.match(i.tel, /^[0-9]{3,11}$/, c.id + '/' + i.id);
});
check('UK and Canada lists come from the verified seed; one list can be shared or printed alone', () => {
  assert.equal(CHECKLIST_BY_ID['uk-student'].items.length, 14);
  assert.equal(CHECKLIST_BY_ID['ca-student'].items.length, 12);
  for (const id of ['uk-student', 'ca-student']) for (const i of CHECKLIST_BY_ID[id].items) assert.equal(i.kind, 'official');
  const saved: Saved = { 'roommate-agreement': { done: ['rent'], extra: { custom: [{ id: 'c-1', title: 'No shoes inside' }], meta: {} } } };
  const only = [{ label: '', ids: ['roommate-agreement'] }];
  const t = shareText('Asha', saved, only);
  assert.ok(t.includes('Roommate agreement (1/9)') && t.includes('[x] Who pays what rent, and when') && t.includes('[ ] No shoes inside'));
  assert.ok(!t.includes('BEFORE ARRIVAL'));
  const h = checklistHtml('Asha', saved, only);
  assert.ok(h.includes('Roommate agreement (1/9)') && !h.includes('<h2>'));
});
check('practice readiness counts unrated questions against you; trackers fall back safely', () => {
  assert.equal(new Set(JOB_QUESTIONS.map((q) => q.id)).size, JOB_QUESTIONS.length);
  const r = readiness(QUESTIONS, sanitizeRatings({ [QUESTIONS[0].id]: 'ok', [QUESTIONS[1].id]: 'work', [QUESTIONS[2].id]: 'junk', x: 1 }));
  assert.deepEqual([r.rated, r.ok, r.weak.length], [2, 1, 1]);
  assert.equal(r.pct, Math.round(100 / QUESTIONS.length));
  assert.deepEqual(sanitizeRatings('junk'), {});
  assert.equal(trackerOf('slots').key, 'visa-slots');
  assert.equal(trackerOf('__proto__').key, 'scholarships');
  assert.equal(trackerOf(undefined).key, 'scholarships');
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
check('every task on the main path has a step-by-step guide', () => {
  for (const st of PATH) for (const id of st.ids) for (const i of CHECKLIST_BY_ID[id].items) assert.ok(i.steps?.length, `${id}/${i.id} has no steps`);
});
check('cost left sums the student estimates of open tasks only', () => {
  const saved: Saved = { packing: { done: ['laptop'], extra: { custom: [], meta: { laptop: { cost: '$900' }, adapter: { cost: 'about 1,200.50 rupees' }, winter: { cost: 'cheap' }, formal: { cost: '$40' } } } } };
  assert.deepEqual(costLeft(['packing'], saved), { total: 1240.5, tasks: 2 });
  assert.deepEqual(costLeft(['packing'], {}), { total: 0, tasks: 0 });
});
check('PDF page escapes what the student typed', () => {
  const html = checklistHtml('<b>A&B</b>', { packing: { done: ['laptop'], extra: { custom: [{ id: 'c-1', title: '<script>x</script>' }], meta: { adapter: { docs: '"quoted"' } } } } });
  assert.ok(!html.includes('<script>') && !html.includes('<b>A&B'));
  assert.ok(html.includes('&#60;script&#62;') && html.includes('&#34;quoted&#34;'));
  assert.ok(html.includes('&#9745; <b>Laptop and charger</b>'));
});
check('resource links: site-limited when a valid website is given, never built from junk', () => {
  assert.equal(siteHost('https://www.UMass.edu/housing?x=1'), 'umass.edu');
  assert.equal(siteHost('umass.edu'), 'umass.edu');
  for (const bad of ['', 'umass', 'my uni.edu', 'javascript:alert(1)', 'a..b.edu', '-x.edu']) assert.equal(siteHost(bad), null, bad);
  assert.deepEqual(universityLinks('', ''), []);
  const bySite = universityLinks('UMass', 'umass.edu');
  assert.ok(bySite.length > 10 && bySite.every((l) => l.url.startsWith('https://duckduckgo.com/?q=site%3Aumass.edu%20')));
  assert.ok(universityLinks('A "B" & C', 'not a site')[0].url.includes(encodeURIComponent('"A B & C" ')));
  assert.deepEqual(localLinks('  '), []);
  assert.ok(localLinks('Amherst MA').every((l) => l.url.startsWith('https://www.google.com/maps/search/?api=1&query=') && l.url.endsWith('near%20Amherst%20MA')));
  assert.ok(NATIONAL.every((l) => l.url.startsWith('https://')));
});
check('practice order is a deterministic permutation', () => {
  const a = practiceOrder(42); const b = practiceOrder(42); const c = practiceOrder(7);
  assert.deepEqual(a.map((q) => q.id), b.map((q) => q.id));
  assert.deepEqual([...a.map((q) => q.id)].sort(), [...QUESTIONS.map((q) => q.id)].sort());
  assert.notDeepEqual(a.map((q) => q.id), c.map((q) => q.id));
});
if (failures) { console.error(`\n${failures} check(s) failed`); process.exit(1); }
console.log('\nAll checklist checks passed.\n');
