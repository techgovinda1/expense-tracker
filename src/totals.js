function totals(records) {
  let income = 0, expense = 0;
  for (const { type, paisa } of records) {
    if (!Number.isSafeInteger(paisa) || paisa <= 0) throw new Error('Invalid amount');
    if (type === 'income') income += paisa;
    else if (type === 'expense') expense += paisa;
    else throw new Error('Invalid type');
  }
  return { income, expense, balance: income - expense };
}
module.exports = { totals };
