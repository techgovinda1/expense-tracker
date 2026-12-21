const {categories} = require('./transactions');
const key = '@expense-tracker/categories/v1';
const colors = ['#0F766E','#B45309','#1D4ED8','#BE185D','#6D28D9','#475569'];
const icons = ['🍴','🚌','🛍️','🩺','📚','🏠','🎬','💡','🏷️','💼','💻','🏪','📈','🎁','💰','✈️'];
// Original names remain the keys for records created before category management.
const defaults = Object.entries(categories).flatMap(([type,names]) =>
  names.map((id,i) => ({type,id,name:id,color:colors[i%colors.length],
    icon:id === 'Other' ? icons[8] : icons[i+(type === 'income' ? 9 : 0)]})));

function checked(list) {
  if (!Array.isArray(list)) throw Error('Invalid categories');
  const ids = new Set(), names = new Set();
  for (const c of list) {
    if (!['expense','income'].includes(c.type) || typeof c.id !== 'string' || !c.id ||
        typeof c.name !== 'string' || !c.name.trim() || c.name.length > 30 ||
        !colors.includes(c.color) || !icons.includes(c.icon)) throw Error('Invalid category');
    const id = c.type + ':' + c.id;
    const name = c.type + ':' + c.name.trim().toLowerCase();
    if (names.has(name) || ids.has(id)) throw Error('That category already exists.');
    names.add(name);
    ids.add(id);
  }
  if (!list.some(c=>c.type==='income') || !list.some(c=>c.type==='expense'))
    throw Error('Keep at least one category of each type.');
  return list;
}
async function loadCatalog(storage) {
  const raw = await storage.getItem(key);
  return raw === null ? defaults : checked(JSON.parse(raw));
}
async function changeCatalog(storage,list,records,item,deleting=false) {
  const matches = c => c.type === item.type && c.id === item.id;
  let next;
  if (deleting) {
    if (records.some(r=>r.type===item.type && r.category===item.id))
      throw Error('Reassign linked transactions first.');
    next = list.filter(c=>!matches(c));
  } else {
    const clean = {...item,name:item.name.trim()};
    next = item.id ? list.map(c=>matches(c) ? clean : c)
      : [...list,{...clean,id:'custom-' + Date.now() + '-' + Math.random().toString(36).slice(2)}];
  }
  checked(next);
  await storage.setItem(key,JSON.stringify(next));
  return next;
}
function displayRecords(records,list) {
  return records.map(row => {
    const c = list.find(c=>c.type===row.type && c.id===row.category);
    return {...row,category:c.name,icon:c.icon,color:c.color};
  });
}
module.exports = {defaults,colors,icons,loadCatalog,changeCatalog,displayRecords};
module.exports.checked = checked;
module.exports.catalogKey = key;
