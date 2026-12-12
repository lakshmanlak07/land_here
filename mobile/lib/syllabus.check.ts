/** node --experimental-strip-types lib/syllabus.check.ts */
import assert from 'node:assert/strict';
import { parseSyllabus } from './syllabus.ts';

let failures = 0;
const check = (n: string, f: () => void) => { try { f(); console.log(`  ok  ${n}`); } catch (e) { failures++; console.error(`FAIL  ${n}\n      ${(e as Error).message.split('\n')[0]}`); } };
console.log('\nSyllabus importer');
check('reads the common date styles and keeps the rest of the line as the title', () => {
  const r = parseSyllabus(['HW1 due Sep 12', '2027-01-15 - Project proposal', '10/3: Midterm 1', 'Final exam 14 December 2026', 'Quiz 2 (Oct. 21st, 2026)'].join('\n'), '2026-08-20');
  assert.deepEqual(r, [
    { title: 'HW1 due', due: '2026-09-12' }, { title: 'Midterm 1', due: '2026-10-03' }, { title: 'Quiz 2', due: '2026-10-21' },
    { title: 'Final exam', due: '2026-12-14' }, { title: 'Project proposal', due: '2027-01-15' },
  ]);
});
check('a date with no year rolls to next year when it is long past', () => {
  assert.equal(parseSyllabus('Jan 15 Quiz', '2026-12-08')[0].due, '2027-01-15');
  assert.equal(parseSyllabus('Dec 1 Essay', '2026-12-08')[0].due, '2026-12-01');
});
check('impossible dates, undated lines and duplicates are dropped; a bare date still gets a title', () => {
  assert.deepEqual(parseSyllabus('Feb 30 nothing\nRead chapter 3\n13/45 pages\n\nMay submit late', '2026-08-20'), []);
  assert.deepEqual(parseSyllabus('Sep 12\nSep 12', '2026-08-20'), [{ title: 'Deadline', due: '2026-09-12' }]);
  assert.deepEqual(parseSyllabus('x', 'not-a-date'), []);
});
check('long input is capped', () => {
  assert.equal(parseSyllabus(Array.from({ length: 500 }, (_, i) => `Task ${i} 2027-03-0${(i % 9) + 1}`).join('\n'), '2026-08-20').length, 60);
});
if (failures) { console.error(`\n${failures} check(s) failed`); process.exit(1); }
console.log('\nAll syllabus checks passed.\n');
