const { test } = require('node:test');
const assert = require('node:assert/strict');
const { parseAmount, byCategory } = require('../src/transactions');
test('NPR to paisa', () => {
  assert.deepEqual(['12', ' 1.2 ', '0.01', '1.15'].map(parseAmount), [1200,120,1,115]);
});
test('invalid amounts', () => {
  for (const input of ['', '0.00', '-1', '1e5', '1.111', 'abc', '1,000'])
    assert.equal(parseAmount(input), null);
});
test('expense report excludes income even in shared categories', () => {
  const rows = ['income','expense','expense'].map(type => ({type,category:'Other',paisa:150}));
  assert.deepEqual(byCategory(rows,'expense'), [{category:'Other',paisa:300}]);
});
