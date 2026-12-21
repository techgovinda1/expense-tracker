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

test('edit moves a record between months while preserving identity', async () => {
  const {updateRecord,deleteRecord} = require('../src/storage');
  const map = new Map();
  const store = adapter(map);
  store.removeItem = async key => map.delete(key);
  const a = await insertRecord(store,data);
  const b = await insertRecord(store,data);
  const edited = await updateRecord(store,a,{date:'2027-01-02',paisa:150,createdAt:'ignored',id:'ignored'});
  assert.equal(edited.id,a.id);
  assert.equal(edited.createdAt,a.createdAt);
  assert.deepEqual(monthly(await loadRecords(store),'2027-01'),[edited]);
  assert.deepEqual(monthly(await loadRecords(store),'2026-11'),[b]);
  await deleteRecord(store,edited);
  assert.deepEqual(await loadRecords(adapter(map)),[b]);
});
test('failed edit or deletion preserves prior record', async () => {
  const {updateRecord,deleteRecord} = require('../src/storage');
  const store = adapter(new Map());
  const a = await insertRecord(store,data);
  store.removeItem = store.setItem = async () => {throw Error('blocked');};
  await assert.rejects(updateRecord(store,a,{note:'new'}),/blocked/);
  await assert.rejects(deleteRecord(store,a),/blocked/);
  assert.deepEqual(await loadRecords(store),[a]);
});
test('history combines inclusive dates, type and case insensitive searches', () => {
  const {historyRows} = require('../src/transactions');
  const b = {...data,date:'2026-12-01',type:'income',category:'Salary',note:'Bonus'};
  const rows = [data,b,{...data,date:'2026-11-29'}];
  const filter = {from:data.date,to:b.date,type:'all',query:''};
  assert.deepEqual(historyRows(rows,filter),[b,data]);
  assert.deepEqual(historyRows(rows,{...filter,query:' FOOD '}),[data]);
  assert.deepEqual(historyRows(rows,{...filter,query:'bon',type:'income'}),[b]);
  assert.deepEqual(historyRows(rows,{...filter,query:'bon',type:'expense'}),[]);
});
