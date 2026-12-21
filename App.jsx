import React, { useState, useEffect } from 'react';
import { BackHandler, Pressable, ScrollView, StatusBar, StyleSheet, Text, TextInput, View } from 'react-native';
import { totals } from './src/totals';
import { categories, parseAmount, byCategory } from './src/transactions';

import { MonthBar, DateField } from './src/Calendar';
import { localDate, monthly } from './src/dates';

import { TransactionProvider, useTransactions } from './src/TransactionContext';

const tabs = ['Home', 'History', 'Add', 'Reports', 'Settings'];
const money = value => 'NPR ' + (value / 100).toFixed(2);
const teal = '#0F766E';

function Choice({ label, active, onPress, tab }) {
  return (
    <Pressable accessibilityRole={tab ? 'tab' : 'button'} accessibilityState={{selected:active}}
      onPress={onPress} style={({pressed}) => [s.choice, tab && s.tab,
        active && s.active, pressed && {opacity:0.65}]}>
      <Text style={[s.label, tab && {fontSize:12}, active && s.white]}>{label}</Text>
    </Pressable>
  );
}

function TypePicker({ type, select }) {
  return <View style={s.row}>
    {['expense','income'].map(item => <Choice key={item} label={item === 'expense' ? 'Expense' : 'Income'}
      active={type === item} onPress={() => select(item)} />)}
  </View>;
}

function CategoryDropdown({ options, value, onSelect }) {
  const [open, setOpen] = useState(false);
  return <View style={s.dropdown}>
    <Pressable accessibilityRole="combobox" accessibilityLabel={'Category, ' + value}
      accessibilityState={{expanded:open}} style={s.option} onPress={() => setOpen(!open)}>
      <Text style={s.label}>{value}</Text>
      <Text style={s.label}>{open ? '▲' : '▼'}</Text>
    </Pressable>
    {open && options.map(item => (
      <Pressable key={item} accessibilityRole="button" accessibilityState={{selected:item === value}}
        style={({pressed}) => [s.option, s.divider, (pressed || item === value) && s.highlight]}
        onPress={() => { onSelect(item); setOpen(false); }}>
        <Text style={s.label}>{item}</Text>
        {item === value && <Text style={s.income}>✓</Text>}
      </Pressable>
    ))}
  </View>;
}

function Entry({ saved, month }) {
  const { add, saving } = useTransactions();
  const [saveFailed, setSaveFailed] = useState(false);
  const [date, setDate] = useState(() => localDate().startsWith(month) ? localDate() : month + '-01');
  const [type, setType] = useState('expense');
  const [category, setCategory] = useState('Food');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState(false);
  async function submit() {
    const paisa = parseAmount(amount);
    if (!paisa) return setError(true);
    setSaveFailed(false);
    try {
      if (await add({date, type, category, paisa, note:note.trim(), createdAt:new Date().toISOString()})) saved(date);
    } catch {
      setSaveFailed(true);
    }
  }
  return <>
    <TypePicker type={type} select={next => {
      if (next !== type) { setType(next); setCategory(categories[next][0]); }
    }} />
    <Text style={s.heading}>Amount in NPR</Text>
    <TextInput style={s.input} accessibilityLabel="Amount in NPR" keyboardType="decimal-pad"
      placeholder="0.00" placeholderTextColor="#64748B" value={amount}
      onChangeText={v => {setAmount(v); setError(false);}} />
    {error && <Text accessibilityLiveRegion="polite" style={s.expense}>Enter a positive amount with up to 10 digits and 2 decimal places.</Text>}
    <Text style={s.heading}>Transaction date</Text>
    <DateField date={date} select={setDate}/>
    <Text style={s.heading}>Category</Text>
    <CategoryDropdown key={type} options={categories[type]} value={category} onSelect={setCategory} />
    <Text style={s.heading}>Note (optional)</Text>
    <TextInput style={s.input} accessibilityLabel="Note" value={note} onChangeText={setNote} maxLength={160} />
    {saveFailed && <Text accessibilityRole="alert" style={s.expense}>Could not save. Check available storage and try again.</Text>}
    {saving ? <Text style={s.meta}>Saving...</Text> :
    <Choice label={'Add ' + type} active onPress={submit} />}
  </>;
}

function Summary({ records }) {
  const result = totals(records);
  return <>
    <View style={s.hero}>
      <Text style={s.white}>Monthly balance</Text>
      <Text adjustsFontSizeToFit numberOfLines={1} style={[s.title,s.white]}>{money(result.balance)}</Text>
    </View>
    <View style={s.row}>{['income','expense'].map(type =>
      <View key={type} style={[s.card,{flex:1}]}>
        <Text>{type === 'income' ? 'Income' : 'Expenses'}</Text>
        <Text numberOfLines={1} adjustsFontSizeToFit style={[s.amount,s[type]]}>{money(result[type])}</Text>
      </View>)}</View>
    <Text style={s.heading}>Recent transactions</Text>
  </>;
}

function List({ rows }) {
  if (!rows.length) return <Text style={s.card}>No transactions yet</Text>;
  return rows.map(row => <View key={row.id || row.category} style={[s.card,s.row]}>
    <View style={{flex:1}}>
      <Text style={s.label}>{row.category}</Text>
      {row.createdAt && <Text style={s.meta}>{row.date}</Text>}
      {!!row.note && <Text>{row.note}</Text>}
    </View>
    <Text style={[s.amount,s[row.type]]}>{row.type === 'expense' ? '−' : row.type ? '+' : ''}{money(row.paisa)}</Text>
  </View>);
}

export default function App() {
  return <TransactionProvider><Tracker /></TransactionProvider>;
}

function Tracker() {
  const [tab, go] = useState('Home');
  const { records: allRecords, saving } = useTransactions();
  const [month, setMonth] = useState(() => localDate().slice(0,7));
  const records = monthly(allRecords, month);
  const [type, select] = useState('expense');
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (saving) return true;
      if (tab === 'Home') return false;
      go('Home');
      return true;
    });
    return () => sub.remove();
  }, [tab, saving]);
  return <View pointerEvents={saving ? "none" : "auto"} style={s.page}>
    <StatusBar barStyle="dark-content" />
    <ScrollView key={tab} keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}>
      <Text style={s.brand}>EXPENSE TRACKER</Text>
      <Text style={s.title}>{tab === 'Home' ? 'Overview' : tab === 'Add' ? 'New transaction' : tab}</Text>
      {['Home','History','Reports'].includes(tab) && <MonthBar month={month} change={setMonth}/>}
      {tab === 'Home' && <><Summary records={records}/><List rows={records.slice(0,5)}/></>}
      {tab === 'History' && <List rows={records}/>}
      {tab === 'Add' && <Entry month={month} saved={date => {setMonth(date.slice(0,7)); go('Home');}}/>}
      {tab === 'Reports' && <>
        <TypePicker type={type} select={select}/>
        <Text style={s.heading}>Totals by category</Text>
        <List rows={byCategory(records,type)}/>
      </>}
      {tab === 'Settings' && <>
        <Text style={s.card}>Currency · Nepalese rupee (NPR)</Text>
        <Text style={s.card}>Stored on this device only. Clearing app data or uninstalling removes your transactions.</Text>
      </>}
    </ScrollView>
    <View style={s.nav}>{tabs.map(item => <Choice tab key={item} label={item}
      active={item === tab} onPress={() => go(item)}/>)}</View>
  </View>;
}

const s = StyleSheet.create({
  dropdown:{backgroundColor:'white',borderRadius:14,overflow:'hidden'},
  option:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',minHeight:48,paddingHorizontal:16},
  divider:{borderTopWidth:1,borderTopColor:'#F1F5F9'},
  highlight:{backgroundColor:'#CCFBF1'},
  page:{flex:1,backgroundColor:'#F1F5F9',paddingTop:StatusBar.currentHeight || 0},
  content:{padding:18,gap:12},
  brand:{color:teal,fontWeight:'700',letterSpacing:2},
  title:{fontSize:32,fontWeight:'800',color:'#0F172A'},
  heading:{fontSize:18,fontWeight:'700',marginTop:10},
  row:{flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:8},
  hero:{backgroundColor:'#115E59',padding:22,borderRadius:22,gap:8},
  white:{color:'white'},
  card:{backgroundColor:'white',borderRadius:16,padding:14,gap:6},
  amount:{fontWeight:'700',fontSize:16},
  income:{color:teal},expense:{color:'#BE123C'},
  meta:{color:'#475569',lineHeight:20},
  choice:{backgroundColor:'white',borderRadius:14,minHeight:48,paddingHorizontal:14,alignItems:'center',justifyContent:'center'},
  label:{color:'#134E4A',fontWeight:'700'},
  active:{backgroundColor:teal},
  input:{color:'#0F172A',backgroundColor:'white',borderRadius:14,padding:14,fontSize:18},
  nav:{flexDirection:'row',backgroundColor:'white',padding:6,paddingBottom:48},
  tab:{flex:1,paddingHorizontal:0}
});


