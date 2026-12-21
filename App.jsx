import React, { useState, useEffect } from 'react';
import { Alert, Modal, BackHandler, Pressable, ScrollView, StatusBar, StyleSheet, Text, TextInput, View } from 'react-native';
import { totals } from './src/totals';
import { categories, parseAmount, historyRows, byCategory } from './src/transactions';

import { MonthBar, DateField } from './src/Calendar';
import { localDate, days, monthly } from './src/dates';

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

function Entry({ saved, month, original }) {
  const { save, saving } = useTransactions();
  const [saveFailed, setSaveFailed] = useState(false);
  const [date, setDate] = useState(() => original?.date ?? (localDate().startsWith(month) ? localDate() : month + '-01'));
  const [type, setType] = useState(original?.type ?? 'expense');
  const [category, setCategory] = useState(original?.category ?? 'Food');
  const [amount, setAmount] = useState(original ? (original.paisa / 100).toFixed(2) : '');
  const [note, setNote] = useState(original?.note ?? '');
  const [error, setError] = useState(false);
  async function submit() {
    const paisa = parseAmount(amount);
    if (!paisa) return setError(true);
    setSaveFailed(false);
    try {
      if (await save({date, type, category, paisa, note:note.trim(), createdAt:new Date().toISOString()}, original)) saved(date);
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
    <Choice label={original ? 'Save changes' : 'Add ' + type} active onPress={submit} />}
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

function List({ rows, open }) {
  if (!rows.length) return <Text style={s.card}>No transactions yet</Text>;
  const Card = open ? Pressable : View;
  return rows.map(row => <Card onPress={open ? () => open(row) : undefined} accessibilityRole={open ? "button" : undefined} key={row.id || row.category} style={[s.card,s.row]}>
    <View style={{flex:1}}>
      <Text style={s.label}>{row.category}</Text>
      {row.createdAt && <Text style={s.meta}>{row.date}</Text>}
      {!!row.note && <Text>{row.note}</Text>}
    </View>
    <Text style={[s.amount,s[row.type]]}>{row.type === 'expense' ? '−' : row.type ? '+' : ''}{money(row.paisa)}</Text>
  </Card>);
}

function History({ records, month, change, open }) {
  const [query, search] = useState('');
  const [type, filter] = useState('all');
  const [range, setRange] = useState(null);
  const invalid = range && range.from > range.to;
  const rows = historyRows(range ? records : monthly(records, month), {query,type,...range});
  return <>
    <View style={s.row}>
      <Choice label="Month" active={!range} onPress={() => setRange(null)}/>
      <Choice label="Date range" active={!!range} onPress={() =>
        setRange(range || {from:month+'-01', to:days(month).at(-1)})}/>
    </View>
    {range ? <>
      <Text style={s.label}>From</Text>
      <DateField date={range.from} select={from => setRange({...range,from})}/>
      <Text style={s.label}>Through</Text>
      <DateField date={range.to} select={to => setRange({...range,to})}/>
    </> : <MonthBar month={month} change={change}/>}
    <TextInput style={s.input} value={query} onChangeText={search} placeholderTextColor="#64748B"
      placeholder="Search category or note" accessibilityLabel="Search history"/>
    <View style={s.row}>
      {['all','income','expense'].map(item => <Choice key={item} active={type === item}
        label={item[0].toUpperCase()+item.slice(1)} onPress={() => filter(item)}/>)}
    </View>
    {invalid ? <Text style={s.expense}>End date must be on or after the start date.</Text>
      : rows.length ? <List rows={rows} open={open}/> : <Text style={s.card}>No matching transactions</Text>}
  </>;
}

function Details({ row, close, saved }) {
  const { remove, saving } = useTransactions();
  const [editing, edit] = useState(false);
  function confirm() {
    Alert.alert('Delete transaction?', row.date + ' · ' + row.category + ' · ' + money(row.paisa) + '\nThis cannot be undone.', [
      {text:'Cancel', style:'cancel'},
      {text:'Delete', style:'destructive', onPress:async () => {
        try { if (await remove(row)) close(); }
        catch { Alert.alert('Could not delete transaction', 'Please try again.'); }
      }}
    ]);
  }
  function back() {
    if (!saving) editing ? edit(false) : close();
  }
  return <Modal visible onRequestClose={back} animationType="slide">
    <View style={s.page} pointerEvents={saving ? 'none' : 'auto'}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[s.content,{paddingBottom:80}]}>
        <Choice label={editing ? 'Cancel edit' : 'Back'} onPress={back}/>
        <Text style={s.title}>{editing ? 'Edit transaction' : 'Transaction details'}</Text>
        {editing ? <Entry original={row} month={row.date.slice(0,7)} saved={saved}/> : <>
          <Text style={s.heading}>{row.type === 'income' ? 'Income' : 'Expense'}</Text>
          <List rows={[row]}/>
          <Choice label="Edit transaction" active onPress={() => edit(true)}/>
          <Pressable accessibilityRole="button" style={s.choice} onPress={confirm}>
            <Text style={s.expense}>Delete transaction</Text>
          </Pressable>
        </>}
      </ScrollView>
    </View>
  </Modal>;
}
export default function App() {
  return <TransactionProvider><Tracker /></TransactionProvider>;
}

function Tracker() {
  const [selected, open] = useState(null);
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
    {selected && <Details row={selected} close={() => open(null)} saved={date => {
      open(null);
      if (date.slice(0,7) !== month) {setMonth(date.slice(0,7)); go("Home");}
    }}/>}
    <StatusBar barStyle="dark-content" />
    <ScrollView key={tab} keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}>
      <Text style={s.brand}>EXPENSE TRACKER</Text>
      <Text style={s.title}>{tab === 'Home' ? 'Overview' : tab === 'Add' ? 'New transaction' : tab}</Text>
      {['Home','Reports'].includes(tab) && <MonthBar month={month} change={setMonth}/>}
      {tab === 'Home' && <><Summary records={records}/><List rows={records.slice(0,5)} open={open}/></>}
      {tab === 'History' && <History records={allRecords} month={month} change={setMonth} open={open}/>}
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



