/** node --experimental-strip-types lib/studentTools.check.ts */
import assert from 'node:assert/strict';
import {
  billTotal, callWindows, careCost, convertCurrency, convertUnit, creditUtilization, enrollmentCheck, gpa, gpaNeeded, monthlyBudget,
  optWindow, runway, taxDeadline, taxResidency, travelSignature, unemploymentDays,
} from './studentTools.ts';

let failures = 0;
const check = (n: string, f: () => void) => { try { f(); console.log(`  ok  ${n}`); } catch (e) { failures++; console.error(`FAIL  ${n}\n      ${(e as Error).message.split('\n')[0]}`); } };
console.log('\nStudent toolkit');
check('tax residency: 5 calendar years, prior years count', () => {
  assert.deepEqual(taxResidency(2026, 0, 2026), { lastExemptYear: 2030, status: 'nonresident', exemptYearsLeft: 5 });
  assert.equal(taxResidency(2026, 0, 2031)?.status, 'may_be_resident');
  assert.equal(taxResidency(2026, 2, 2026)?.lastExemptYear, 2028);
  assert.equal(taxResidency(2026, 9), null);
  assert.equal(taxDeadline(2026, false), '2027-06-15'); assert.equal(taxDeadline(2026, true), '2027-04-15');
});
check('OPT window: -90 / +60 days', () => {
  assert.deepEqual(optWindow('2030-05-15'), { opens: '2030-02-14', closes: '2030-07-14', graceEnds: '2030-07-14' });
  assert.equal(optWindow('2030-02-30'), null);
});
check('OPT unemployment: inclusive days, STEM 150', () => {
  assert.deepEqual(unemploymentDays([{ from: '2030-07-01', to: '2030-07-31' }, { from: '2030-09-01', to: '2030-10-29' }]), { used: 90, limit: 90, left: 0, status: 'near' });
  assert.equal(unemploymentDays([{ from: '2030-07-01', to: '2030-10-01' }])?.status, 'over');
  assert.equal(unemploymentDays([{ from: '2030-07-01', to: '2030-10-01' }], true)?.status, 'ok');
  assert.equal(unemploymentDays([{ from: '2030-07-05', to: '2030-07-01' }]), null);
});
check('travel signature: 12 months, 6 on OPT', () => {
  assert.deepEqual(travelSignature('2026-12-01', '2027-01-04'), { validUntil: '2027-12-01', ok: true, daysSpare: 331 });
  assert.equal(travelSignature('2026-01-10', '2027-01-04', true)?.ok, false);
});
check('full-time: only one online class / 3 credits count', () => {
  assert.equal(enrollmentCheck(12, 4, 1)?.countable, 11);
  assert.equal(enrollmentCheck(12, 4, 1)?.ok, false);
  assert.equal(enrollmentCheck(15, 6, 2)?.countable, 12);
  assert.equal(enrollmentCheck(13, 3, 1)?.ok, true);
  assert.equal(enrollmentCheck(10, 12, 1), null);
});
check('budget and runway', () => {
  const b = monthlyBudget([{ label: 'Job', amount: 800 }], [{ label: 'Rent', amount: 900 }, { label: 'Food', amount: 300 }, { label: 'bad', amount: NaN }]);
  assert.equal(b.balance, -400); assert.equal(b.biggest?.label, 'Rent');
  assert.equal(runway(2000, -400), 5); assert.equal(runway(2000, 100), null);
});
check('currency with fees', () => {
  assert.deepEqual(convertCurrency(100000, 88, 'toUsd'), { out: 1136.36, costOfFees: 0 });
  const f = convertCurrency(100000, 88, 'toUsd', 1, 500)!; assert.equal(f.out, 1119.32); assert.ok(Math.abs(f.costOfFees - 17.05) < 0.02);
  assert.equal(convertCurrency(100, 0, 'toUsd'), null);
});
check('bill: MA 6.25% tax, tip on pre-tax', () => {
  assert.deepEqual(billTotal(40, 18, 6.25, 2), { tax: 2.5, tip: 7.2, total: 49.7, each: 24.85 });
});
check('care cost: deductible, coinsurance, OOP cap', () => {
  assert.deepEqual(careCost(1000, 250, 20), { youPay: 400, insurerPays: 600 });
  assert.equal(careCost(1000, 250, 20, 0, 300)?.youPay, 300);
  assert.equal(careCost(100, 0, 0, 25)?.youPay, 25);
});
check('credit utilization', () => {
  assert.deepEqual(creditUtilization([{ balance: 450, limit: 1000 }, { balance: 50, limit: 500 }]), { pct: 33.3, status: 'high', payTo30: 50 });
  assert.equal(creditUtilization([{ balance: 50, limit: 1000 }])?.status, 'great');
});
check('call windows: US Eastern vs India (+10.5 in winter)', () => {
  const w = callWindows(10.5)!; // US hour h -> India h+10.5
  assert.ok(w.includes(8) && w.includes(12)); // 8am ET = 6:30pm IST
  assert.ok(!w.includes(14)); // 2pm ET = 12:30am IST
  assert.equal(callWindows(20), null);
});
check('GPA term, cumulative, needed', () => {
  assert.deepEqual(gpa([{ credits: 4, grade: 'A' }, { credits: 4, grade: 'B' }, { credits: 3, grade: 'a-' }]), { term: 3.55, cumulative: null, credits: 11 });
  assert.equal(gpa([{ credits: 4, grade: 'B' }], { gpa: 4, credits: 12 })?.cumulative, 3.75);
  assert.equal(gpaNeeded(3.2, 30, 3.5, 15), 4.1);
});
check('units', () => {
  assert.deepEqual(convertUnit('temp', 32, true), { value: 0, unit: '°C' });
  assert.deepEqual(convertUnit('temp', 25, false), { value: 77, unit: '°F' });
  assert.deepEqual(convertUnit('distance', 10, true), { value: 16.09, unit: 'km' });
  assert.deepEqual(convertUnit('height', 70, true), { value: 178, unit: 'cm' });
});
if (failures) { console.error(`\n${failures} check(s) failed`); process.exit(1); }
console.log('\nAll student toolkit checks passed.\n');
