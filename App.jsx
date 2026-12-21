import React, { useState, useEffect } from 'react';
import { Alert, Modal, BackHandler, Pressable, ScrollView, StatusBar, StyleSheet, Text, TextInput, View } from 'react-native';
import { report } from './src/report';
import { Summary, Trend, Categories, money } from './src/Reports';
import { colors, icons } from './src/catalog';
import { parseAmount, historyRows } from './src/transactions';

import { MonthBar, DateField } from './src/Calendar';
import { localDate, days, monthly } from './src/dates';

import { TransactionProvider, useTransactions } from './src/TransactionContext';

import BackupPanel from './src/BackupPanel';
const tabs = ['Home', 'History', 'Add', 'Reports', 'Settings'];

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

function CategoryManager() {
  const {catalog, manage, records, saving} = useTransactions();
  const [type, select] = useState('expense');
  const [draft, edit] = useState(null);
  const options = catalog.filter(c => c.type === type);
  const linked = draft?.id && records.filter(r => r.type === type && r.category ===
    options.find(c => c.id === draft.id)?.name).length;
  async function apply(deleting) {
    if (!deleting && !draft.name.trim()) return Alert.alert('Enter a category name');
    if (!deleting && options.some(c => c.id !== draft.id && c.name.toLowerCase() === draft.name.trim().toLowerCase()))
      return Alert.alert('That category already exists');
    try {
      if (await manage(draft,deleting)) edit(null);
    } catch {
      Alert.alert('Could not update categories','Your changes were not saved. Please try again.');
    }
  }
  return <>
    <Text style={s.heading}>Manage categories</Text>
    <TypePicker type={type} select={select}/>
    <Choice active label={'+ New ' + type + ' category'}
      onPress={() => edit({type,name:'',icon:icons[8],color:colors[0]})}/>
    {options.map(c => <Pressable accessibilityRole="button" key={c.id} style={[s.card,s.row]}
      onPress={() => edit(c)}>
      <Text style={[s.label,{color:c.color,flex:1}]}>{c.icon}  {c.name}</Text>
      <Text style={s.meta}>Edit</Text>
    </Pressable>)}
    {draft && <Modal onRequestClose={() => !saving && edit(null)} animationType="slide">
      <View style={s.page} pointerEvents={saving ? 'none' : 'auto'}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[s.content,{paddingBottom:80}]}>
          <Text style={s.heading}>{draft.id ? 'Edit' : 'New'} {type} category</Text>
          <TextInput style={[s.input,{color:draft.color}]} value={draft.name} maxLength={30}
            accessibilityLabel="Category name" placeholder="Category name" placeholderTextColor="#64748B"
            onChangeText={name => edit({...draft,name})}/>
          <Text style={s.label}>Icon</Text>
          <View style={s.row}>{icons.map(icon => <Choice key={icon} label={icon}
            active={draft.icon === icon} onPress={() => edit({...draft,icon})}/>)}</View>
          <Text style={s.label}>Color</Text>
          <View style={s.row}>{colors.map((color,i) => <Pressable key={color} accessibilityRole="button"
            accessibilityLabel={['Teal','Amber','Blue','Pink','Purple','Slate'][i]}
            accessibilityState={{selected:color === draft.color}} onPress={() => edit({...draft,color})}
            style={[s.choice,{backgroundColor:color,width:46,paddingHorizontal:0}]}>
            <Text style={s.white}>{color === draft.color ? '✓' : ''}</Text>
          </Pressable>)}</View>
          <Choice label={saving ? 'Saving...' : 'Save category'} active onPress={() => apply(false)}/>
          <Choice label="Cancel" onPress={() => edit(null)}/>
          {!!draft.id && (linked || options.length === 1 ?
            <Text style={s.meta}>{linked ? 'Linked transactions: ' + linked + '. Reassign them before deleting this category.' :
              'Keep at least one category of each type.'}</Text> :
            <Pressable style={s.choice} onPress={() => Alert.alert('Delete category?',
              options.find(c=>c.id===draft.id)?.name, [{text:'Cancel',style:'cancel'},
              {text:'Delete',style:'destructive',onPress:()=>apply(true)}])}>
              <Text style={s.expense}>Delete category</Text>
            </Pressable>)}
        </ScrollView>
      </View>
    </Modal>}
  </>;
}
function CategoryDropdown({ options, value, onSelect }) {
  const current = options.find(c=>c.name===value);
  const [open, setOpen] = useState(false);
  return <View style={s.dropdown}>
    <Pressable accessibilityRole="combobox" accessibilityLabel={'Category, ' + value}
      accessibilityState={{expanded:open}} style={s.option} onPress={() => setOpen(!open)}>
      <Text style={[s.label,{color:current.color,flex:1}]}>{current.icon}  {value}</Text>
      <Text style={s.label}>{open ? '▲' : '▼'}</Text>
    </Pressable>
    {open && options.map(item => (
      <Pressable key={item.id} accessibilityRole="button" accessibilityState={{selected:item.name === value}}
        style={({pressed}) => [s.option, s.divider, (pressed || item.name === value) && s.highlight]}
        onPress={() => { onSelect(item.name); setOpen(false); }}>
        <Text style={[s.label,{color:item.color,flex:1}]}>{item.icon}  {item.name}</Text>
        {item.name === value && <Text style={s.income}>✓</Text>}
      </Pressable>
    ))}
  </View>;
}

function Entry({ saved, month, original }) {
  const { save, saving, catalog } = useTransactions();
  const options = kind => catalog.filter(c=>c.type===kind);
  const [saveFailed, setSaveFailed] = useState(false);
  const [date, setDate] = useState(() => original?.date ?? (localDate().startsWith(month) ? localDate() : month + '-01'));
  const [type, setType] = useState(original?.type ?? 'expense');
  const [category, setCategory] = useState(original?.category ?? options(type)[0].name);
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
      if (next !== type) { setType(next); setCategory(options(next)[0].name); }
    }} />
    <Text style={s.heading}>Amount in NPR</Text>
    <TextInput style={s.input} accessibilityLabel="Amount in NPR" keyboardType="decimal-pad"
      placeholder="0.00" placeholderTextColor="#64748B" value={amount}
      onChangeText={v => {setAmount(v); setError(false);}} />
    {error && <Text accessibilityLiveRegion="polite" style={s.expense}>Enter a positive amount with up to 10 digits and 2 decimal places.</Text>}
    <Text style={s.heading}>Transaction date</Text>
    <DateField date={date} select={setDate}/>
    <Text style={s.heading}>Category</Text>
    <CategoryDropdown key={type} options={options(type)} value={category} onSelect={setCategory} />
    <Text style={s.heading}>Note (optional)</Text>
    <TextInput style={s.input} accessibilityLabel="Note" value={note} onChangeText={setNote} maxLength={160} />
    {saveFailed && <Text accessibilityRole="alert" style={s.expense}>Could not save. Check available storage and try again.</Text>}
    {saving ? <Text style={s.meta}>Saving...</Text> :
    <Choice label={original ? 'Save changes' : 'Add ' + type} active onPress={submit} />}
  </>;
}

function List({ rows, open }) {
  if (!rows.length) return <Text style={s.card}>No transactions yet</Text>;
  const Card = open ? Pressable : View;
  return rows.map(row => <Card onPress={open ? () => open(row) : undefined} accessibilityRole={open ? "button" : undefined} key={row.id || row.category} style={[s.card,s.row]}>
    <View style={{flex:1}}>
      <Text style={[s.label,{color:row.color}]}>{row.icon} {row.category}</Text>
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
  const data = React.useMemo(() => report(allRecords, month), [allRecords, month]);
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
      {tab === 'Home' && <><Summary data={data}/><Text style={s.heading}>Recent transactions</Text><List rows={records.slice(0,5)} open={open}/></>}
      {tab === 'History' && <History records={allRecords} month={month} change={setMonth} open={open}/>}
      {tab === 'Add' && <Entry month={month} saved={date => {setMonth(date.slice(0,7)); go('Home');}}/>}
      {tab === 'Reports' && <>
        <Trend key={month} data={data}/>
        <Text style={s.heading}>By category</Text>
        <TypePicker type={type} select={select}/>
        
        <Categories data={data} type={type}/>
      </>}
      {tab === 'Settings' && <>
        <BackupPanel/>
        <CategoryManager/>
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







