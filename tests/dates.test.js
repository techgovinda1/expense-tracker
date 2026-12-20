const { test } = require('node:test');
const assert = require('node:assert/strict');
const { localDate, shiftMonth, days, monthly } = require('../src/dates');
const { totals } = require('../src/totals');
test('local midnight keeps the local day', () => {
  assert.equal(localDate(new Date(2026,0,1,0,1)), '2026-01-01');
});
test('month arrows cross year boundaries', () => {
  assert.equal(shiftMonth('2026-12',1),'2027-01');
  assert.equal(shiftMonth('2027-01',-1),'2026-12');
});
test('calendar handles leap years', () => {
  assert.equal(days('2024-02').at(-1),'2024-02-29');
  assert.equal(days('2026-02').length,28);
});
test('monthly totals and ordering use transaction dates', () => {
  const records = ['2026-01-01','2025-01-31','2026-02-01','2026-01-31'].map((date,i) =>
    ({ date, type:i ? 'expense':'income', paisa:100*(i+1) }));
  const jan = monthly(records,'2026-01');
  assert.deepEqual(jan.map(r => r.date),['2026-01-31','2026-01-01']);
  assert.deepEqual(totals(jan),{income:100,expense:400,balance:-300});
  assert.deepEqual(monthly(records,'2026-03'),[]);
});
