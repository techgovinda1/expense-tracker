const pad = n => String(n).padStart(2, '0');
function localDate(d = new Date()) {
  return [d.getFullYear(), pad(d.getMonth()+1), pad(d.getDate())].join('-');
}
function shiftMonth(month, offset) {
  const [year, number] = month.split('-').map(Number);
  const next = new Date(year, number-1+offset, 1);
  return next.getFullYear() < 1000 || next.getFullYear() > 9999 ? month : localDate(next).slice(0,7);
}
function days(month) {
  const [year, number] = month.split('-').map(Number);
  return Array.from({length:new Date(year,number,0).getDate()}, (_,i) => month+'-'+pad(i+1));
}
function monthly(records, month) {
  return records.filter(row => row.date.startsWith(month+'-'))
    .sort((a,b) => b.date.localeCompare(a.date));
}
module.exports = { localDate, shiftMonth, days, monthly };
