/** node --experimental-strip-types lib/lifeKit.check.ts  — ECC TDD: written before lifeKit.ts */
import assert from 'node:assert/strict';
import { LIFE_KIT, runLife } from './lifeKit.ts';

let failures = 0;
const check = (n: string, f: () => void) => { try { f(); console.log(`  ok  ${n}`); } catch (e) { failures++; console.error(`FAIL  ${n}\n      ${(e as Error).message.split('\n')[0]}`); } };
const ctx = { today: '2026-11-03' };
const v = (id: string, x: Record<string, string>) => runLife(id, x, ctx)?.value;
const near = (a: number | undefined, b: number, tol = 0.01) => assert.ok(a !== undefined && Math.abs(a - b) <= tol, `${a} != ${b}`);
console.log('\nLife kit (80 tools)');

check('registry: 80 tools, unique ids, labelled fields, garbage rejected, defaults never throw', () => {
  assert.equal(LIFE_KIT.length, 80);
  assert.equal(new Set(LIFE_KIT.map((t) => t.id)).size, 80);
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
  near(v('subscriptions', { list: '10; 12.99; 5' }), 335.88);
  near(v('unitPrice', { priceA: '4', sizeA: '500', priceB: '6', sizeB: '1000' }), 0.6);
  near(v('rentBySize', { rent: '3000', mine: '150', others: '150; 200' }), 900);
  near(v('utilitySplit', { bill: '120', myDays: '30', allDays: '90' }), 40);
  near(v('discount', { price: '15', pct: '10', uses: '20' }), 30);
});
check('study', () => {
  near(v('categoryAvg', { scores: '80; 90; 70; 100', drop: '1' }), 90);
  near(v('studyPerDay', { hours: '20', days: '10' }), 2);
  near(v('pomodoro', { hours: '2' }), 4);
  near(v('reading', { pages: '30', wordsPerPage: '300', wpm: '250' }), 36);
  near(v('essayPace', { words: '2000', written: '500', days: '5' }), 300);
  near(v('studyHours', { credits: '16' }), 32);
  near(v('letter', { pct: '88' }), 3.3);
  near(v('latePenalty', { score: '90', perDay: '10', days: '2' }), 72);
  near(v('zscore', { score: '75', mean: '65', sd: '10' }), 84.1, 0.1);
  near(v('dropLowest', { scores: '60; 80; 90' }), 85);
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
  near(v('cashDeclare', { amounts: '6000; 5000' }), 11000);
  near(v('bagFee', { overweight: '100', extraBag: '150' }), 100);
  near(v('leaveBy', { flight: '21:00', travel: '120', intl: 'yes' }), 16);
  near(v('tripPerDay', { total: '1200', days: '12' }), 100);
});
check('status dates', () => {
  near(v('i20End', { end: '2026-12-03' }), 30);
  near(v('optWindow', { end: '2026-12-18' }), 105);
  assert.equal(runLife('optWindow', { end: '2026-12-18' }, ctx)!.big, 'File 2026-09-19 to 2027-02-16');
  near(v('optUnemployed', { start: '2026-08-05', worked: '60', stem: 'no' }), 60);
  near(v('optUnemployed', { start: '2026-08-05', worked: '60', stem: 'yes' }), 120);
  assert.equal(v('optUnemployed', { start: '2026-08-05', worked: '200', stem: 'no' }), undefined);
  assert.equal(runLife('optUnemployed', { start: '2026-06-01', worked: '0', stem: 'no' }, ctx)!.tone, 'bad');
  near(v('stemReports', { start: '2026-08-31' }), 117);
  assert.equal(runLife('stemReports', { start: '2026-08-31' }, ctx)!.big, 'Next: 2027-02-28');
  near(v('travelSignature', { signed: '2026-01-10', back: '2027-01-05', opt: 'no' }), 5);
  assert.equal(runLife('travelSignature', { signed: '2026-01-10', back: '2027-01-05', opt: 'yes' }, ctx)!.tone, 'bad');
  near(v('addressTimer', { moved: '2026-10-30' }), 6);
  near(v('eadStart', { job: '2026-12-01', ead: '2026-12-05', card: 'yes' }), -4);
  assert.equal(runLife('eadStart', { job: '2026-12-05', ead: '2026-12-05', card: 'no' }, ctx)!.tone, 'bad');
});
check('status, safety and career checks', () => {
  near(v('statusAudit', { fullTime: 'yes', online: 'no', work: 'no', address: 'yes', i20: 'yes' }), 0);
  near(v('statusAudit', { fullTime: 'no', online: 'no', work: 'yes', address: 'yes', i20: 'yes' }), 2);
  near(v('creditGuard', { credits: '15', drop: '4', level: 'ug' }), 11);
  assert.equal(runLife('creditGuard', { credits: '15', drop: '3', level: 'ug' }, ctx)!.tone, 'good');
  assert.equal(runLife('creditGuard', { credits: '9', drop: '3', level: 'grad' }, ctx)!.tone, 'warn');
  near(v('cptCheck', { year: 'yes', required: 'no', authorized: 'no' }), 2);
  near(v('rentScam', { payFirst: 'yes', method: 'yes', cheap: 'no', away: 'no', rush: 'no' }), 2);
  assert.equal(runLife('realOrScam', { pay: 'yes', threat: 'no', secret: 'no', personal: 'no' }, ctx)!.tone, 'bad');
  assert.equal(runLife('realOrScam', { pay: 'no', threat: 'no', secret: 'no', personal: 'no' }, ctx)!.tone, 'good');
  near(v('resumeCheck', { photo: 'no', personal: 'no', long: 'no', numbers: 'yes' }), 0);
  assert.match(runLife('pitch', { name: 'Asha', degree: 'first-year MS student', skill: 'built a bus tracker', want: 'a summer internship' }, ctx)!.big, /^Hi, I’m Asha, a first-year MS student./);
  assert.equal(v('pitch', { name: 'Asha', degree: '', skill: 'x', want: 'y' }), undefined);
  near(v('integrityCheck', { copy: 'no', share: 'no', reuse: 'no', ai: 'yes' }), 1);
});
check('money abroad', () => {
  near(v('remit', { send: '100000', rateA: '85', feeA: '0', rateB: '84', feeB: '1000' }), 1178.57);
  near(v('loanEmi', { amount: '1000000', rate: '0', years: '10', wait: '0' }), 8333);
  near(v('loanEmi', { amount: '100000', rate: '12', years: '1', wait: '0' }), 8885);
  near(v('loanEmi', { amount: '100000', rate: '12', years: '1', wait: '12' }), 9951);
  near(v('tuitionPlan', { bill: '10000', parts: '4', fee: '40' }), 2510);
  near(v('ficaRefund', { wages: '1000' }), 76.5);
  near(v('homeBudget', { spend: '1500', rate: '85', budget: '120000' }), -7500);
  near(v('monthOne', { deposit: '1000', rent: '1000', setup: '0', phone: '0', food: '0', other: '0' }), 2000);
  near(v('evenSplit', { rent: '2000', utilities: '100', people: '3' }), 700);
  near(v('taxForms', { income: 'yes' }), 2);
  near(v('taxForms', { income: 'no' }), 1);
});
check('visa money, loans, roommates, offers', () => {
  near(v('fundsProof', { savings: '20000', loan: '30000', scholarship: '5000', other: '0', need: '60000' }), -5000);
  near(v('loanTranches', { amounts: '10000; 5000', rates: '84; 87' }), 1275000);
  assert.equal(v('loanTranches', { amounts: '10000; 5000', rates: '84' }), undefined);
  near(v('rateLog', { seen: '86; 84.5; 85', target: '85' }), 84.5);
  assert.equal(runLife('rateLog', { seen: '86; 84.5; 85', target: '85' }, ctx)!.big, 'Target reached');
  near(v('settleUp', { paid: '300; 0; 150' }), 150);
  assert.deepEqual(runLife('settleUp', { paid: '300; 0; 150' }, ctx)!.lines, ['Person 1 gets back $150.00.', 'Person 2 pays $150.00.', 'Person 3 is even.']);
  near(v('cashFlow', { start: '5000', income: '800', costs: '1500', tuition: '3000', tuitionMonth: '2', months: '4' }), -800);
  assert.equal(runLife('cashFlow', { start: '5000', income: '800', costs: '1500', tuition: '3000', tuitionMonth: '2', months: '4' }, ctx)!.big, 'You run short in month 3');
  near(v('offerCompare', { salaryA: '90000', costA: '3000', sponsorA: 'no', salaryB: '80000', costB: '2000', sponsorB: 'yes' }), -2000);
  near(v('jobPace', { days: '70', perOffer: '100' }), 20);
});
check('amounts: a comma groups digits, never separates values (CON-01)', () => {
  near(v('cashDeclare', { amounts: '10,500' }), 10500);
  assert.equal(runLife('cashDeclare', { amounts: '10,500' }, ctx)!.big, 'Yes, declare it');
  near(v('cashDeclare', { amounts: '1,00,000' }), 100000);
  near(v('cashDeclare', { amounts: '$6,000\n₹0; 5,000' }), 11000);
  assert.equal(runLife('cashDeclare', { amounts: '10000' }, ctx)!.big, 'No declaration needed');
  assert.equal(runLife('cashDeclare', { amounts: '6000, 5000' }, ctx)!.tone, 'bad');
  assert.equal(runLife('cashDeclare', { amounts: '1,0000' }, ctx)!.tone, 'bad');
  assert.equal(v('subscriptions', { list: '10, 12.99, 5' }), undefined);
  assert.ok(!LIFE_KIT.some((t) => t.fields.some((f) => /comma separated/i.test(f.label))));
});

if (failures) { console.error(`\n${failures} check(s) failed`); process.exit(1); }
console.log('\nAll life kit checks passed.\n');
