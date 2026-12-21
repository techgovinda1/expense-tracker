const {shiftMonth} = require('./dates');
const {totals} = require('./totals');
const {byCategory} = require('./transactions');

function report(records, month) {
  const months = new Map();
  for (let offset = -5; offset <= 0; offset++) {
    const key = shiftMonth(month, offset);
    if (key <= month) months.set(key, []);
  }
  for (const row of records) months.get(row.date.slice(0,7))?.push(row);
  const series = Array.from(months, ([key, rows]) => ({
    key, count:rows.length, ...totals(rows)
  }));
  const current = series.at(-1);
  const previous = series.at(-2);
  const savings = current.income ? current.balance / current.income * 100 : null;
  const change = current.count && previous?.count
    ? current.balance - previous.balance : null;
  const peak = Math.max(1, ...series.map(m => Math.max(m.income,m.expense)));
  function breakdown(type) {
    return byCategory(months.get(month),type).map(row => ({
      ...row, share:row.paisa / current[type] * 100
    }));
  }
  return {series, current, previous, savings, change, peak, breakdown};
}
module.exports = {report};
