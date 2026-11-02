/** node --experimental-strip-types lib/docExpiry.check.ts */
import assert from 'node:assert/strict';
import { docStatuses, isValidDate } from './docExpiry.ts';
import { safeUrl, sortScholarships } from './scholarshipTracker.ts';

let failures = 0;
const check = (n: string, f: () => void) => { try { f(); console.log(`  ok  ${n}`); } catch (e) { failures++; console.error(`FAIL  ${n}\n      ${(e as Error).message.split('\n')[0]}`); } };
console.log('\nDocument expiry + scholarship tracker');
check('statuses and order', () => {
  const r = docStatuses([
    { id: '1', type: 'passport', label: 'Passport', expires: '2027-03-01' }, // 119 days -> soon (180 window)
    { id: '2', type: 'i20', label: 'I-20', expires: '2026-11-20' }, // 18 -> urgent
    { id: '3', type: 'visa', label: 'Visa', expires: '2026-10-01' }, // expired
    { id: '4', type: 'license', label: 'ID', expires: '2027-03-01' }, // 119 -> ok (90 window)
    { id: '5', type: 'other', label: 'bad', expires: '2026-02-30' }, // skipped
  ], '2026-11-02');
  assert.deepEqual(r.map((x) => [x.doc.id, x.status]), [['3', 'expired'], ['2', 'urgent'], ['1', 'soon'], ['4', 'ok']]);
  assert.equal(r[1].daysLeft, 18);
  assert.ok(isValidDate('2026-11-02') && !isValidDate('2026-13-01'));
  assert.deepEqual(docStatuses([], 'nope'), []);
});
check('scholarships: open by deadline first, overdue flagged, closed after', () => {
  const r = sortScholarships([
    { id: 'a', name: 'A', deadline: '2026-12-01', stage: 'drafting' },
    { id: 'b', name: 'B', deadline: '2026-11-10', stage: 'researching' },
    { id: 'c', name: 'C', deadline: '2026-10-01', stage: 'drafting' },
    { id: 'd', name: 'D', deadline: '2026-11-05', stage: 'submitted' },
  ], '2026-11-02');
  assert.deepEqual(r.map((x) => x.item.id), ['c', 'b', 'a', 'd']);
  assert.equal(r[0].overdue, true); assert.equal(r[3].open, false);
});
check('only http(s) links', () => {
  assert.equal(safeUrl('https://x.org/a'), 'https://x.org/a');
  assert.equal(safeUrl('javascript:alert(1)'), null);
  assert.equal(safeUrl(' '), null);
});
if (failures) { console.error(`\n${failures} check(s) failed`); process.exit(1); }
console.log('\nAll document/scholarship checks passed.\n');
