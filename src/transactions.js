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
  return categories[type].map(category => ({
    category,
    paisa: records.reduce((sum, r) =>
      r.type === type && r.category === category ? sum + r.paisa : sum, 0)
  })).filter(row => row.paisa).sort((a,b) => b.paisa - a.paisa);
}

module.exports = { categories, parseAmount, byCategory };
