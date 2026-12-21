const key = '@expense-tracker/preferences/v1';
const currencies = ['NPR','INR','USD','EUR','GBP','AUD'];
const initial = {name:'',dark:false,currency:'NPR',budgets:{}};
function validatePreferences(p) {
  if (!p || typeof p.name !== 'string' || p.name.length > 40 || typeof p.dark !== 'boolean' ||
      !currencies.includes(p.currency) || !p.budgets || typeof p.budgets !== 'object' ||
      Array.isArray(p.budgets) || Object.entries(p.budgets).some(([month,value]) =>
        !/^\d{4}-(0[1-9]|1[0-2])$/.test(month) || !Number.isSafeInteger(value) || value <= 0 || value >= 1e12))
    throw Error('Invalid preferences');
  return p;
}
async function loadPreferences(db) {
  const raw = await db.getItem(key);
  return raw === null ? initial : validatePreferences(JSON.parse(raw));
}
async function savePreferences(db,p) {
  await db.setItem(key,JSON.stringify(validatePreferences(p)));
}
function progress(limit,spent) {
  if (!limit) return null;
  return {remaining:limit-spent, percent:spent/limit*100, over:spent>limit};
}
module.exports = {key,currencies,initial,validatePreferences,loadPreferences,savePreferences,progress};
