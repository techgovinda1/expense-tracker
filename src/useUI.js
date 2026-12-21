import {useTransactions} from './TransactionContext';

const format = new Intl.NumberFormat('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
const palette = {
  white:'#1D2C40', '#F1F5F9':'#101A29', '#CCFBF1':'#234A49', '#EDF2F5':'#394960',
  '#E3F3F0':'#244544', '#CBD5E1':'#526781', '#475569':'#C3CFDE',
  '#0F766E':'#5EEAD4', '#08796D':'#5EEAD4', '#BE3958':'#FDA4AF', '#BE123C':'#FDA4AF',
  '#134E4A':'#C2F5EB','#0F172A':'#F1F5F9','#102F37':'#F1F5F9','#183E43':'#E5EBF2',
  '#B45309':'#FCD34D','#1D4ED8':'#93C5FD','#BE185D':'#F9A8D4','#6D28D9':'#C4B5FD'
};
const cache = new WeakMap();
function darkStyles(styles) {
  if (!cache.has(styles)) {
    const result = {};
    for (const [key,style] of Object.entries(styles)) {
      const next = {...style};
      for (const prop of ['color','backgroundColor','borderTopColor','borderBottomColor']) {
        const value = style[prop];
        if (prop === 'color' && value === 'white') continue;
        if (prop === 'backgroundColor' && value === '#0F766E') continue;
        if (palette[value]) next[prop] = palette[value];
      }
      result[key] = next;
    }
    cache.set(styles,result);
  }
  return cache.get(styles);
}
export function useUI(styles) {
  const {prefs} = useTransactions();
  const tint = value => prefs.dark ? palette[value] || value : value;
  const money = value => prefs.currency + ' ' + format.format(value/100);
  return {prefs, money, tint, s:prefs.dark ? darkStyles(styles) : styles};
}
