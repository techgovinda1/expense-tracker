const test = require('node:test');
const assert = require('node:assert/strict');
const {report} = require('../src/report');
const entry = (month,paisa,category='Food') => ({date:month+'-10',paisa,category,
  type: category === 'Salary' ? 'income' : 'expense'});

test('six months include gaps and exclude future and older entries', () => {
  const r = report([entry('2026-07',900),entry('2026-08',100),entry('2027-02',500)],'2027-01');
  assert.deepEqual(r.series.map(m=>m.key),['2026-08','2026-09','2026-10','2026-11','2026-12','2027-01']);
  assert.equal(r.peak,100);
  assert.equal(r.current.count,0);
  assert.equal(r.change,null);
});
test('negative savings and balance change across new year', () => {
  const r = report([entry('2026-12',200,'Salary'),entry('2027-01',100,'Salary'),entry('2027-01',125)],'2027-01');
  assert.equal(r.savings,-25);
  assert.equal(r.change,-225);
});
test('no income or prior records does not imply a zero savings rate or comparison', () => {
  const r = report([entry('2027-01',30)],'2027-01');
  assert.equal(r.savings,null);
  assert.equal(r.change,null);
  assert.deepEqual(r.breakdown('income'),[]);
  assert.equal(report([],'2027-01').peak,1);
});
test('category percentages use selected month and type only', () => {
  const r = report([entry('2026-12',40),entry('2027-01',200,'Salary'),entry('2027-01',25),
    entry('2027-01',50,'Rent'),entry('2027-01',25,'Rent')],'2027-01');
  assert.equal(r.savings,50);
  assert.deepEqual(r.breakdown('expense').map(x=>[x.category,x.share]),[['Rent',75],['Food',25]]);
  assert.equal(r.breakdown('income')[0].share,100);
});
