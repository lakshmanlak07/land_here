/** node --experimental-strip-types lib/deadlines.check.ts */
import assert from 'node:assert/strict';
import { buildDeadlines, businessDaysBefore, nextDeadline, parseDate } from './deadlines.ts';

let failures = 0;
const check = (name: string, fn: () => void) => { try { fn(); console.log(`  ok  ${name}`); } catch (e) { failures++; console.error(`FAIL  ${name}\n      ${(e as Error).message.split('\n')[0]}`); } };

console.log('\nI-20 deadline engine');
check('rejects malformed and impossible dates', () => {
  assert.equal(parseDate('2026-02-30'), null);
  assert.equal(parseDate('26-1-1'), null);
  assert.equal(buildDeadlines({ programStart: 'nope' }), null);
});
check('365-day visa window and 30-day entry rule', () => {
  const l = buildDeadlines({ programStart: '2027-08-25', today: '2027-01-01' })!;
  const by = (id: string) => l.find((d) => d.id === id)!;
  assert.equal(by('visa_window').date, '2026-08-25');
  assert.equal(by('earliest_entry').date, '2027-07-26');
  assert.equal(by('arrive_by').date, '2027-08-25');
  assert.equal(by('visa_window').kind, 'official');
});
check('SEVIS fee: 3 business days before interview, skipping weekends', () => {
  // Interview Monday 2027-03-15 -> Wed 2027-03-10
  const l = buildDeadlines({ programStart: '2027-08-25', interviewDate: '2027-03-15', today: '2027-01-01' })!;
  assert.equal(l.find((d) => d.id === 'sevis_fee')!.date, '2027-03-10');
  assert.equal(l.find((d) => d.id === 'sevis_fee')!.kind, 'official');
  assert.ok(l.some((d) => d.id === 'interview'));
  assert.equal(businessDaysBefore(parseDate('2027-03-17')!, 3).toISOString().slice(0, 10), '2027-03-12');
});
check('without an interview the SEVIS item is a labelled suggestion', () => {
  const l = buildDeadlines({ programStart: '2027-08-25', today: '2027-01-01' })!;
  assert.equal(l.find((d) => d.id === 'sevis_fee')!.kind, 'suggestion');
  assert.ok(!l.some((d) => d.id === 'interview'));
});
check('sorted by date, statuses, completion, next item', () => {
  const l = buildDeadlines({ programStart: '2027-08-25', today: '2027-07-20', completed: ['sevis_fee'] })!;
  const dates = l.map((d) => d.date); assert.deepEqual(dates, [...dates].sort());
  assert.equal(l.find((d) => d.id === 'sevis_fee')!.status, 'done');
  assert.equal(l.find((d) => d.id === 'earliest_entry')!.status, 'soon'); // 6 days away
  assert.equal(l.find((d) => d.id === 'visa_window')!.status, 'done'); // a window that has opened is not "missed"
  assert.equal(l.find((d) => d.id === 'book_flight')!.status, 'missed');
  assert.equal(nextDeadline(l)!.id, 'book_flight');
  const t = buildDeadlines({ programStart: '2027-08-25', today: '2027-08-25' })!;
  assert.equal(t.find((d) => d.id === 'arrive_by')!.status, 'today');
});

if (failures) { console.error(`\n${failures} check(s) failed`); process.exit(1); }
console.log('\nAll deadline checks passed.\n');
