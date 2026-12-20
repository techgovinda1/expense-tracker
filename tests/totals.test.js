const { test } = require('node:test');
const assert = require('node:assert/strict');
const { totals } = require('../src/totals');
test('empty account', () => assert.deepEqual(totals([]), {income:0,expense:0,balance:0}));
test('expenses can exceed income', () => assert.deepEqual(totals([
  {type:'income',paisa:1050}, {type:'expense',paisa:1200}
]), {income:1050,expense:1200,balance:-150}));
test('reject fractional paisa', () => assert.throws(() => totals([{type:'income',paisa:1.5}])));
