const categories = {
  income: ['Salary', 'Freelancing', 'Business', 'Investment', 'Gift', 'Other'],
  expense: ['Food', 'Transportation', 'Shopping', 'Health', 'Education', 'Rent', 'Entertainment', 'Utilities', 'Other']
};

function parseAmount(input) {
  const value = input.trim();
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(value)) return null;
  const [whole, fraction = ''] = value.split('.');
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0')) || null;
}

function byCategory(records, type) {
  const names = new Set(records.filter(r => r.type === type).map(r => r.category));
  return [...names].map(category => ({
    category,
    paisa: records.reduce((sum, r) =>
      r.type === type && r.category === category ? sum + r.paisa : sum, 0)
  })).filter(row => row.paisa).sort((a,b) => b.paisa - a.paisa);
}

module.exports = { categories, parseAmount, byCategory };

function historyRows(records, {query, type, from, to}) {
  const needle = query.trim().toLowerCase();
  return records.filter(row => (!from || row.date >= from) && (!to || row.date <= to)
    && (type === 'all' || row.type === type)
    && [row.category, row.note].some(text => text.toLowerCase().includes(needle)))
    .sort((a,b) => b.date.localeCompare(a.date));
}
module.exports.historyRows = historyRows;

