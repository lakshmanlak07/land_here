/** node --experimental-strip-types lib/timeline.check.ts */
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { collectEvents, TIMELINE_KEYS, toIcs } from './timeline.ts';
import { search, SCREENS } from './search.ts';
import { makeBackup, parseBackup } from './backup.ts';

let failures = 0;
const check = (n: string, f: () => void) => { try { f(); console.log(`  ok  ${n}`); } catch (e) { failures++; console.error(`FAIL  ${n}\n      ${(e as Error).message.split('\n')[0]}`); } };
console.log('\nTimeline, calendar export and search');
const store = {
  docexpiry: [{ id: '1', type: 'passport', label: 'Passport', expires: '2027-06-01' }, { label: 'Bad', expires: 'soon' }, null],
  jobs: [{ id: 'a', name: 'Acme intern', deadline: '2027-01-10', stage: 'researching' }, { id: 'b', name: 'Closed', deadline: '2027-01-05', stage: 'rejected' }],
  'visa-slots': [{ id: 's', name: 'Hyderabad', deadline: '2027-02-01', stage: 'drafting' }],
  'checklist-extra:packing': { custom: [{ id: 'c-1', title: 'Buy bedding' }], meta: { adapter: { due: '2026-12-20' }, laptop: { due: '2026-12-15' }, 'c-1': { due: '2026-12-25' }, gone: { due: '2026-12-01' }, bad: null } },
  'checklist:packing': ['laptop'],
  scholarships: 'corrupt',
};
check('collects open dated things from every feature, sorted, skipping finished and corrupt ones', () => {
  const ev = collectEvents(store, '2026-12-08');
  assert.deepEqual(ev.map((e) => `${e.date} ${e.title}`), ['2026-12-20 US plug adapter (Type A/B)', '2026-12-25 Buy bedding', '2027-01-10 Acme intern', '2027-02-01 Hyderabad', '2027-06-01 Passport expires']);
  assert.equal(ev[0].route, '/checklist/packing');
  assert.equal(ev[3].route, '/scholarship-tracker?kind=slots');
  assert.deepEqual(collectEvents({}, '2026-12-08'), []);
  assert.ok(TIMELINE_KEYS.includes('checklist-extra:my-tasks') && TIMELINE_KEYS.includes('contacts'));
});
check('visa deadlines join the timeline once a program start date is saved', () => {
  const ev = collectEvents({ deadlines: { programStart: '2027-08-25', interviewDate: '', completed: [] } }, '2026-12-08');
  assert.ok(ev.length > 0 && ev.every((e) => e.from === 'Visa deadlines' && e.route === '/deadlines'));
  assert.deepEqual(collectEvents({ deadlines: { programStart: 'nope' } }, '2026-12-08'), []);
});
check('calendar export is valid all-day iCalendar with escaped text', () => {
  const ics = toIcs([{ date: '2026-12-31', title: 'Rent; deposit, keys\nnow', from: 'My tasks', route: '/' }], '2026-12-08T10:00:00.000Z');
  assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n') && ics.endsWith('END:VCALENDAR\r\n'));
  assert.ok(ics.includes('DTSTART;VALUE=DATE:20261231\r\nDTEND;VALUE=DATE:20270101'));
  assert.ok(ics.includes('SUMMARY:Rent' + String.fromCharCode(92) + '; deposit' + String.fromCharCode(92) + ', keys now'));
  assert.ok(ics.includes('DTSTAMP:20261208T100000Z'));
});
check('search finds lists, tasks, tools and screens; every screen route has a file', () => {
  assert.equal(search('opt unemployment')[0].route, '/life-kit?tool=optUnemployed');
  assert.ok(search('roommate').some((h) => h.route === '/checklist/roommate-agreement'));
  assert.ok(search('8843').some((h) => h.route === '/checklist/taxes'));
  assert.equal(search('vault')[0].route, '/move-in-log?kind=vault');
  assert.deepEqual(search(' '), []);
  assert.deepEqual(search('zzzzqqq'), []);
  assert.ok(search('the').length <= 40);
  for (const s of SCREENS) assert.ok(existsSync(`app${s.route.split('?')[0]}.tsx`), s.route);
});
check('backup round-trips, skips photo logs and rejects anything that is not a clean LandHere backup', () => {
  const text = makeBackup([['jobs', '[1]'], ['checklist:packing', '["a"]'], ['move-in-log', '[]'], ['empty', null], ['__proto__', '{}']], '2026-12-08');
  assert.deepEqual(parseBackup(text), { data: [['jobs', '[1]'], ['checklist:packing', '["a"]']] });
  for (const bad of ['', 'nope', '[]', '{"app":"other","version":1,"data":{"a":"1"}}', '{"app":"landhere","version":1,"data":{"a":"{"}}', '{"app":"landhere","version":1,"data":{"a b":"1"}}', '{"app":"landhere","version":1,"data":{"a":1}}', '{"app":"landhere","version":1,"data":{}}'])
    assert.ok('error' in parseBackup(bad), bad);
});
check('backups carry user data, never the device sync switch', () => {
  const data = JSON.parse(makeBackup([['account-sync', '"1"'], ['journey-ticks', '{"a":true}']], '2026-12-12')).data;
  assert.deepEqual(Object.keys(data), ['journey-ticks']);
});
if (failures) { console.error(`\n${failures} check(s) failed`); process.exit(1); }
console.log('\nAll timeline and search checks passed.\n');
