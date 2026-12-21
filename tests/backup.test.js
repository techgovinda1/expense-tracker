const test = require('node:test');
const assert = require('node:assert/strict');
const {snapshot,verify,csv,openStore,replaceStore} = require('../src/backup');
const {loadRecords,insertRecord} = require('../src/storage');
const {defaults,loadCatalog} = require('../src/catalog');

function device() {
  const map = new Map([['unrelated','keep']]);
  return {
    getItem:async k=>map.get(k) ?? null,
    getAllKeys:async()=>[...map.keys()],
    multiGet:async keys=>keys.map(k=>[k,map.get(k)]),
    setItem:async(k,v)=>map.set(k,v),
    multiSet:async pairs=>pairs.forEach(([k,v])=>map.set(k,v)),
    multiRemove:async keys=>keys.forEach(k=>map.delete(k))
  };
}
const row = {type:'expense',category:'Food',date:'2026-01-01',note:'=a,"b"\nline',
  paisa:1234,createdAt:'2026-01-02T00:00:00Z',id:'abc'};
const data = snapshot(defaults,[row]);
async function read(db) {
  const store = await openStore(db);
  const catalog = await loadCatalog(store);
  return snapshot(catalog,await loadRecords(store,catalog));
}
test('JSON restore keeps custom categories and allows more entries after restart',async()=>{
  const db=device();
  const custom=snapshot([...defaults,{...defaults[0],id:'custom',name:'Tips'}],
    [{...row,type:'income',category:'custom'}]);
  await replaceStore(db,JSON.parse(JSON.stringify(custom)));
  assert.deepEqual(await read(db),custom);
  await insertRecord(await openStore(db),row);
  assert.equal((await read(db)).records.length,2);
  await replaceStore(db,snapshot());
  assert.deepEqual(await read(db),snapshot());
  assert.equal(await db.getItem('unrelated'),'keep');
});
test('invalid backups rejected before replacing data',async()=>{
  const db=device();
  await replaceStore(db,data);
  for (const bad of [{...data,version:2},{...data,records:[row,row]},
    {...data,catalog:[]},{...data,records:[{...row,category:'missing'}]},
    {...data,records:[{...row,date:'2026-02-30'}]}]) {
    await assert.rejects(replaceStore(db,bad));
    assert.deepEqual(await read(db),data);
  }
});
test('interrupted staging preserves legacy and restored records',async()=>{
  const db=device();
  await insertRecord(db,row);
  const broken = {...db,multiSet:async pairs=>{await db.multiSet(pairs.slice(0,1)); throw Error('full');}};
  const before=await read(db);
  await assert.rejects(replaceStore(broken,data),/full/);
  assert.deepEqual(await read(db),before);
  await replaceStore(db,data);
  await assert.rejects(replaceStore(broken,snapshot()),/full/);
  assert.deepEqual(await read(db),data);
});
test('CSV protects formulas, escapes quotes and retains multiline notes',()=>{
  assert.ok(csv(data).includes("12.34,\"'=a,\"\"b\"\"\nline\""));
});
