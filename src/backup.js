const {checked, catalogKey, defaults, displayRecords} = require('./catalog');
const {validate, recordPrefix, loadRecords} = require('./storage');
const activeKey = '@expense-tracker/active';
const root = '@expense-tracker/set/';

function snapshot(catalog = defaults, records = []) {
  return {app:'expense-tracker', version:1, currency:'NPR', catalog, records};
}
function verify(data) {
  if (data?.app !== 'expense-tracker' || data.version !== 1 || data.currency !== 'NPR' ||
      !Array.isArray(data.records)) throw Error('Unsupported backup');
  checked(data.catalog);
  const ids = new Set();
  for (const row of data.records) {
    validate(row,data.catalog);
    if (typeof row.id !== 'string' || !row.id.trim() || row.id.length > 128 ||
        ids.has(row.id) || row.note.length > 160 || row.paisa >= 1e12 ||
        row.date < '1000-01-01') throw Error('Invalid transaction in backup');
    ids.add(row.id);
  }
  return data;
}
function csv(data) {
  const cell = value => {
    const text = /^[\s\u0000-\u001f]*[=+@-]/.test(value) ? "'" + value : value;
    return '"' + text.replace(/"/g,'""') + '"';
  };
  const rows = displayRecords(data.records,data.catalog).map(r =>
    [cell(r.date),cell(r.type),cell(r.category),(r.paisa/100).toFixed(2),cell(r.note)].join(','));
  return '\uFEFFDate,Type,Category,Amount (NPR),Note\r\n' + rows.join('\r\n');
}

// Keep the original key layout until the first restore. Later writes use the active set.
function scoped(db, base) {
  return {
    getItem:key=>db.getItem(base+key),
    setItem:(key,value)=>db.setItem(base+key,value),
    removeItem:key=>db.removeItem(base+key),
    getAllKeys:async()=> (await db.getAllKeys()).filter(k=>k.startsWith(base)).map(k=>k.slice(base.length)),
    multiGet:async keys=>(await db.multiGet(keys.map(k=>base+k))).map(([k,v])=>[k.slice(base.length),v])
  };
}
async function openStore(db) {
  const base = await db.getItem(activeKey);
  if (base !== null && (!base.startsWith(root) || !await db.getItem(base+catalogKey)))
    throw Error('Missing active catalog');
  return scoped(db,base || '');
}
async function replaceStore(db,data) {
  verify(data);
  const base = root + Date.now() + '-' + Math.random().toString(36).slice(2) + '/';
  const old = (await db.getAllKeys()).filter(k=>k===catalogKey || k.startsWith(recordPrefix) || k.startsWith(root));
  const pairs = [[base+catalogKey,JSON.stringify(data.catalog)],
    ...data.records.map(r=>[base+recordPrefix+r.id,JSON.stringify(r)])];
  const store = scoped(db,base);
  // Commit only after staging and reading back every new record.
  try {
    for (let i=0;i<pairs.length;i+=100) await db.multiSet(pairs.slice(i,i+100));
    if (await store.getItem(catalogKey) !== pairs[0][1]) throw Error('Incomplete catalog');
    const rows = await loadRecords(store,data.catalog);
    if (rows.length !== data.records.length) throw Error('Incomplete restore');
    await db.setItem(activeKey,base);
    let cleanupFailed = false;
    try { if (old.length) await db.multiRemove(old); } catch { cleanupFailed = true; }
    return {store,rows,cleanupFailed};
  } catch (error) {
    try {
      if (await db.getItem(activeKey) !== base) await db.multiRemove(pairs.map(([k])=>k));
    } catch { /* Leave inactive keys for the next successful reset. */ }
    throw error;
  }
}
module.exports = {snapshot,verify,csv,openStore,replaceStore};
