/** node --experimental-strip-types lib/lifeKit.check.ts  — ECC TDD: written before lifeKit.ts */
import assert from 'node:assert/strict';
import { LIFE_KIT, runLife } from './lifeKit.ts';

let failures = 0;
const check = (n: string, f: () => void) => { try { f(); console.log(`  ok  ${n}`); } catch (e) { failures++; console.error(`FAIL  ${n}\n      ${(e as Error).message.split('\n')[0]}`); } };
const ctx = { today: '2026-11-03' };
const v = (id: string, x: Record<string, string>) => runLife(id, x, ctx)?.value;
const near = (a: number | undefined, b: number, tol = 0.01) => assert.ok(a !== undefined && Math.abs(a - b) <= tol, `${a} != ${b}`);
console.log('\nLife kit (50 tools)');

check('registry: 50 tools, unique ids, labelled fields, garbage rejected, defaults never throw', () => {
  assert.equal(LIFE_KIT.length, 50);
  assert.equal(new Set(LIFE_KIT.map((t) => t.id)).size, 50);
  for (const t of LIFE_KIT) {
    assert.ok(t.title && t.group && t.fields.length, t.id);
    assert.doesNotThrow(() => runLife(t.id, Object.fromEntries(t.fields.map((f) => [f.key, f.default ?? ''])), ctx), t.id);
    if (t.fields.some((f) => f.kind === 'num')) assert.equal(runLife(t.id, Object.fromEntries(t.fields.map((f) => [f.key, 'abc'])), ctx), null, `${t.id} garbage`);
  }
  assert.equal(runLife('nope', {}, ctx), null);
});
check('money', () => {
  near(v('coa', { tuition: '30000', housing: '10000', meals: '6000', insurance: '3000', other: '2000' }), 51000);
  near(v('fundsGap', { have: '50000', need: '60000' }), -10000);
  near(v('fxMove', { usd: '1000', oldRate: '83', newRate: '88' }), 5000);
  near(v('savingsGoal', { goal: '1200', saved: '0', months: '6' }), 200);
  near(v('emergencyFund', { monthly: '1500', months: '3' }), 4500);
  near(v('cardPayoff', { balance: '1000', apr: '24', payment: '100' }), 12);
  near(v('paycheck', { hours: '15', wage: '16' }), 1040);
  near(v('salary', { wage: '20', hours: '40' }), 41600);
  near(v('buyVsRent', { buy: '120', resale: '40', rent: '50' }), 30);
  near(v('subscriptions', { list: '10, 12.99, 5' }), 335.88);
  near(v('unitPrice', { priceA: '4', sizeA: '500', priceB: '6', sizeB: '1000' }), 0.6);
  near(v('rentBySize', { rent: '3000', mine: '150', others: '150, 200' }), 900);
  near(v('utilitySplit', { bill: '120', myDays: '30', allDays: '90' }), 40);
  near(v('discount', { price: '15', pct: '10', uses: '20' }), 30);
});
check('study', () => {
  near(v('categoryAvg', { scores: '80, 90, 70, 100', drop: '1' }), 90);
  near(v('studyPerDay', { hours: '20', days: '10' }), 2);
  near(v('pomodoro', { hours: '2' }), 4);
  near(v('reading', { pages: '30', wordsPerPage: '300', wpm: '250' }), 36);
  near(v('essayPace', { words: '2000', written: '500', days: '5' }), 300);
  near(v('studyHours', { credits: '16' }), 32);
  near(v('letter', { pct: '88' }), 3.3);
  near(v('latePenalty', { score: '90', perDay: '10', days: '2' }), 72);
  near(v('zscore', { score: '75', mean: '65', sd: '10' }), 84.1, 0.1);
  near(v('dropLowest', { scores: '60, 80, 90' }), 85);
});
check('life', () => {
  near(v('wakeFor', { classTime: '8:00', commute: '20', ready: '40' }), 7);
  near(v('walkTime', { km: '1.5' }), 18);
  near(v('busVsWalk', { walk: '20', wait: '8', ride: '6' }), 6);
  near(v('laundry', { loads: '1', price: '3.5', weeks: '15' }), 52.5);
  near(v('groceryWeek', { monthly: '300' }), 69.23);
  near(v('coffee', { cups: '2', price: '4.5' }), 3285);
  near(v('etToHome', { time: '9:00', offset: '10.5' }), 19.5);
  near(v('countdown', { date: '2026-12-23' }), 50);
  near(v('windChill', { temp: '20', wind: '15' }), 6.2, 0.2);
  near(v('frostbite', { chill: '-20' }), 30);
  near(v('shoeSize', { uk: '9', sex: 'male' }), 10);
  near(v('cupsToGrams', { cups: '2', item: 'rice' }), 370);
  near(v('recipeScale', { qty: '200', from: '4', to: '6' }), 300);
  near(v('dataUse', { hours: '2', quality: 'hd' }), 180);
  near(v('rideSplit', { fare: '30', tip: '15', people: '3' }), 11.5);
  near(v('pizza', { people: '20', slices: '3', perPie: '8' }), 8);
});
check('visa and travel', () => {
  near(v('daysAbroad', { leave: '2026-12-23', back: '2027-01-04' }), 12);
  near(v('passportLeft', { expiry: '2027-06-01' }), 6);
  near(v('visaStamp', { expiry: '2027-01-01', back: '2027-01-04' }), -3);
  near(v('bagSize', { l: '70', w: '45', h: '30' }), 145);
  near(v('layover', { minutes: '90', kind: 'intl_dom' }), -30);
  near(v('jetLagDays', { zones: '10.5', direction: 'east' }), 11);
  near(v('cashDeclare', { amounts: '6000, 5000' }), 11000);
  near(v('bagFee', { overweight: '100', extraBag: '150' }), 100);
  near(v('leaveBy', { flight: '21:00', travel: '120', intl: 'yes' }), 16);
  near(v('tripPerDay', { total: '1200', days: '12' }), 100);
});
if (failures) { console.error(`\n${failures} check(s) failed`); process.exit(1); }
console.log('\nAll life kit checks passed.\n');
