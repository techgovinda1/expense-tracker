const test = require('node:test');
const assert = require('node:assert/strict');
const {defaults,changeCatalog,loadCatalog,displayRecords} = require('../src/catalog');
const {insertRecord,loadRecords} = require('../src/storage');
const {report} = require('../src/report');
function device() {
  const map = new Map();
  return {
    getItem:async key => map.get(key) ?? null,
    setItem:async (key,value) => map.set(key,value),
    getAllKeys:async () => [...map.keys()],
    multiGet:async keys => keys.map(k=>[k,map.get(k)])
  };
}
const food = defaults.find(c=>c.id==='Food');
const data = {type:'expense',category:'Food',date:'2026-03-01',createdAt:'2026-03-01T00:00:00Z',note:'',paisa:500};
test('legacy records survive a rename and cannot lose their category',async()=>{
  const store=device();
  const row=await insertRecord(store,data);
  await changeCatalog(store,defaults,[row],{...food,name:'Meals'});
  const list=await loadCatalog(store);
  const rows=await loadRecords(store,list);
  assert.deepEqual(rows,[row]);
  assert.equal(displayRecords(rows,list)[0].category,'Meals');
  await assert.rejects(changeCatalog(store,list,rows,food,true),/Reassign/);
});
test('custom categories persist and contribute to reports after restart',async()=>{
  const store=device();
  const list=await changeCatalog(store,defaults,[],{...food,id:null,name:'Travel'});
  await insertRecord(store,{...data,category:list.at(-1).id},list);
  const loaded=await loadCatalog(store);
  const rows=displayRecords(await loadRecords(store,loaded),loaded);
  assert.deepEqual(report(rows,'2026-03').breakdown('expense'),[{category:'Travel',paisa:500,share:100}]);
});
test('duplicate category names are rejected and unused categories can be deleted',async()=>{
  const store=device();
  await assert.rejects(changeCatalog(store,defaults,[],{...food,id:null,name:' FOOD '}),/already/);
  await changeCatalog(store,defaults,[],food,true);
  assert.equal((await loadCatalog(store)).some(c=>c.id==='Food'),false);
});
test('last category of each type is protected',async()=>{
  await assert.rejects(changeCatalog(device(),[food,defaults[0]],[],food,true),/at least/);
});
