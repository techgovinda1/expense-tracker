const test = require('node:test');
const assert = require('node:assert/strict');
const {loadRecords,insertRecord} = require('../src/storage');
const {monthly} = require('../src/dates');
function adapter(map) {
  return {
    getAllKeys: async () => [...map.keys()],
    multiGet: async keys => keys.map(key => [key,map.get(key)]),
    setItem: async (key,value) => map.set(key,value)
  };
}
const data = { date:'2026-11-30', createdAt:'2026-12-21T10:00:00Z', category:'Food', type:'expense', paisa:12345, note:'Lunch' };
test('fresh session restores multiple months and ignores unrelated keys', async () => {
  const map = new Map([['settings','other']]);
  const store = adapter(map);
  assert.deepEqual(await loadRecords(store),[]);
  const a = await insertRecord(store,data);
  const b = await insertRecord(store,{...data,date:'2026-12-01',type:'income',category:'Salary'});
  const loaded = await loadRecords(adapter(map));
  assert.deepEqual(monthly(loaded,'2026-11'),[a]);
  assert.deepEqual(monthly(loaded,'2026-12'),[b]);
});
test('write failure preserves existing entries and permits retry',async () => {
  const store = adapter(new Map());
  const a = await insertRecord(store,data);
  await assert.rejects(insertRecord({...store,setItem:async()=>{throw Error('full');}},data),/full/);
  assert.deepEqual(await loadRecords(store),[a]);
  await insertRecord(store,data);
  assert.equal((await loadRecords(store)).length,2);
});
test('read errors propagate',async () => {
  await assert.rejects(loadRecords({getAllKeys:async()=>{throw Error('unavailable');}}),/unavailable/);
});
test('corrupt records are never silently reset',async () => {
  const map = new Map();
  await insertRecord(adapter(map),data);
  const key = [...map.keys()][0];
  for (const value of ['{','{}','null']) {
    map.set(key,value);
    await assert.rejects(loadRecords(adapter(map)));
    assert.equal(map.get(key),value);
  }
});
