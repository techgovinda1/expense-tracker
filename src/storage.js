const { categories } = require('./transactions');
const prefix = '@expense-tracker/v1/';
function validate(row) {
  if (!row || !['income','expense'].includes(row.type) ||
      !categories[row.type].includes(row.category) ||
      !Number.isSafeInteger(row.paisa) || row.paisa < 1 ||
      typeof row.note !== 'string' || typeof row.createdAt !== 'string' ||
      !Number.isFinite(Date.parse(row.createdAt)) ||
      typeof row.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(row.date) ||
      new Date(row.date).toISOString().slice(0,10) !== row.date) {
    throw new Error('Invalid transaction');
  }
}
async function loadRecords(storage) {
  const keys = (await storage.getAllKeys()).filter(key => key.startsWith(prefix));
  if (!keys.length) return [];
  const pairs = await storage.multiGet(keys);
  return pairs.map(([key, value]) => {
    const row = JSON.parse(value);
    validate(row);
    if (prefix + row.id !== key) throw new Error('Transaction ID mismatch');
    return row;
  }).sort((a,b) => b.createdAt.localeCompare(a.createdAt));
}
async function insertRecord(storage, data) {
  validate(data);
  const row = {...data, id:data.createdAt + '-' + Math.random().toString(36).slice(2)};
  await storage.setItem(prefix + row.id, JSON.stringify(row));
  return row;
}
module.exports = {loadRecords, insertRecord};

async function updateRecord(storage, original, changes) {
  const row = {...original, ...changes, id:original.id, createdAt:original.createdAt};
  validate(row);
  await storage.setItem(prefix + row.id, JSON.stringify(row));
  return row;
}
async function deleteRecord(storage, row) {
  await storage.removeItem(prefix + row.id);
}
module.exports.updateRecord = updateRecord;
module.exports.deleteRecord = deleteRecord;
