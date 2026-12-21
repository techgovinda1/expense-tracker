import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import {useUI} from './src/useUI';
import React, { useState, useEffect } from 'react';
import { Alert, Modal, BackHandler, Pressable, ScrollView, StatusBar, StyleSheet, Text, TextInput, View } from 'react-native';
import { report } from './src/report';
import { Summary, Trend, Categories } from './src/Reports';
import { colors, icons } from './src/catalog';
import { parseAmount, historyRows } from './src/transactions';

import { MonthBar, DateField } from './src/Calendar';
import { localDate, days, monthly } from './src/dates';

import { TransactionProvider, useTransactions } from './src/TransactionContext';

import BackupPanel from './src/BackupPanel';
import {currencies, progress} from './src/preferences';
const tabs = ['Home', 'History', 'Add', 'Reports', 'Settings'];

const teal = '#0F766E';

function Choice({ label, active, onPress, tab }) {
  const {s, prefs, money, tint} = useUI(styles);
  return (
    <Pressable accessibilityRole={tab ? 'tab' : 'button'} accessibilityState={{selected:active}}
      onPress={onPress} style={({pressed}) => [s.choice, tab && s.tab,
        active && s.active, pressed && {opacity:0.65}]}>
      <Text style={[s.label, tab && {fontSize:12,textAlign:'center'}, active && s.white]}>{label}</Text>
    </Pressable>
  );
}

function TypePicker({ type, select }) {
  const {s, prefs, money, tint} = useUI(styles);
  return <View style={s.row}>
    {['expense','income'].map(item => <Choice key={item} label={item === 'expense' ? 'Expense' : 'Income'}
      active={type === item} onPress={() => select(item)} />)}
  </View>;
}

function CategoryManager() {
  const {s, prefs, money, tint} = useUI(styles);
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
      <Text style={[s.label,{color:tint(c.color),flex:1}]}>{c.icon}  {c.name}</Text>
      <Text style={s.meta}>Edit</Text>
    </Pressable>)}
    {draft && <Modal onRequestClose={() => !saving && edit(null)} animationType="slide">
      <SafeAreaProvider><SafeAreaView style={s.page} pointerEvents={saving ? 'none' : 'auto'}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[s.content,{paddingBottom:24}]}>
          <Text style={s.heading}>{draft.id ? 'Edit' : 'New'} {type} category</Text>
          <TextInput style={[s.input,{color:tint(draft.color)}]} value={draft.name} maxLength={30}
            accessibilityLabel="Category name" placeholder="Category name" placeholderTextColor={tint('#475569')}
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
      </SafeAreaView></SafeAreaProvider>
    </Modal>}
  </>;
}
function CategoryDropdown({ options, value, onSelect }) {
  const {s, prefs, money, tint} = useUI(styles);
  const current = options.find(c=>c.name===value);
  const [open, setOpen] = useState(false);
  return <View style={s.dropdown}>
    <Pressable accessibilityRole="combobox" accessibilityLabel={'Category, ' + value}
      accessibilityState={{expanded:open}} style={s.option} onPress={() => setOpen(!open)}>
      <Text style={[s.label,{color:tint(current.color),flex:1}]}>{current.icon}  {value}</Text>
      <Text style={s.label}>{open ? '▲' : '▼'}</Text>
    </Pressable>
    {open && options.map(item => (
      <Pressable key={item.id} accessibilityRole="button" accessibilityState={{selected:item.name === value}}
        style={({pressed}) => [s.option, s.divider, (pressed || item.name === value) && s.highlight]}
        onPress={() => { onSelect(item.name); setOpen(false); }}>
        <Text style={[s.label,{color:tint(item.color),flex:1}]}>{item.icon}  {item.name}</Text>
        {item.name === value && <Text style={s.income}>✓</Text>}
      </Pressable>
    ))}
  </View>;
}

function Entry({ saved, month, original }) {
  const {s, prefs, money, tint} = useUI(styles);
  const { save, saving, catalog } = useTransactions();
  const options = kind => catalog.filter(c=>c.type===kind);
  const [saveFailed, setSaveFailed] = useState(false);
  const [date, setDate] = useState(() => original?.date ?? (localDate().startsWith(month) ? localDate() : month + '-01'));
  const [type, setType] = useState(original?.type ?? 'expense');
  const [category, setCategory] = useState(original?.category ?? options(type)[0].name);
  const [amount, setAmount] = useState(original ? (original.paisa / 100).toFixed(2) : '');
  const [note, setNote] = useState(original?.note ?? '');
  const [error, setError] = useState('');
  const amountInput = React.useRef(null);
  async function submit() {
    const paisa = parseAmount(amount);
    if (!paisa) {
      setError(!amount.trim() ? 'Enter an amount.' : 'Use a positive amount like 1250.50, without commas or currency symbols. Maximum 10 digits before the decimal.');
      amountInput.current?.focus();
      return;
    }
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
    <Text style={s.heading}>Amount in {prefs.currency}</Text>
    <TextInput ref={amountInput} style={[s.input,!!error && {borderWidth:1,borderColor:tint('#BE123C')}]} accessibilityLabel={'Amount in '+prefs.currency} keyboardType="decimal-pad"
      placeholder="0.00" placeholderTextColor={tint('#475569')} value={amount}
      onChangeText={v => {setAmount(v); setError(''); setSaveFailed(false);}} />
    {!!error && <Text accessibilityLiveRegion="polite" style={s.expense}>{error}</Text>}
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
  const {s, prefs, money, tint} = useUI(styles);
  if (!rows.length) return <Text style={[s.card,s.body]}>No transactions this month. Tap Add to record one.</Text>;
  const Card = open ? Pressable : View;
  return rows.map(row => <Card onPress={open ? () => open(row) : undefined} accessibilityRole={open ? "button" : undefined} key={row.id || row.category} style={[s.card,s.row]}>
    <View style={{flex:1,minWidth:112}}>
      <Text style={[s.label,{color:tint(row.color)}]}>{row.icon} {row.category}</Text>
      {row.createdAt && <Text style={s.meta}>{row.date}</Text>}
      {!!row.note && <Text style={s.body}>{row.note}</Text>}
    </View>
    <Text style={[s.amount,s[row.type]]}>{row.type === 'expense' ? '−' : row.type ? '+' : ''}{money(row.paisa)}</Text>
  </Card>);
}

function History({ records, month, change, open }) {
  const {s, prefs, money, tint} = useUI(styles);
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
    <TextInput style={s.input} value={query} onChangeText={search} placeholderTextColor={tint('#475569')}
      placeholder="Search category or note" accessibilityLabel="Search history"/>
    <View style={s.row}>
      {['all','income','expense'].map(item => <Choice key={item} active={type === item}
        label={item[0].toUpperCase()+item.slice(1)} onPress={() => filter(item)}/>)}
    </View>
    {invalid ? <Text style={s.expense}>End date must be on or after the start date.</Text>
      : rows.length ? <List rows={rows} open={open}/> : <Text style={[s.card,s.body]}>No matching transactions</Text>}
  </>;
}

function Details({ row, close, saved }) {
  const {s, prefs, money, tint} = useUI(styles);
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
    <SafeAreaProvider><SafeAreaView style={s.page} pointerEvents={saving ? 'none' : 'auto'}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[s.content,{paddingBottom:24}]}>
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
    </SafeAreaView></SafeAreaProvider>
  </Modal>;
}
export default function App() {
  return <SafeAreaProvider><TransactionProvider><Tracker /></TransactionProvider></SafeAreaProvider>;
}

function Preferences({month,change}) {
  const {s,prefs,tint} = useUI(styles);
  const {configure} = useTransactions();
  const [name,setName] = useState(prefs.name);
  const [currency,setCurrency] = useState(prefs.currency);
  const [dark,setDark] = useState(prefs.dark);
  const [amount,setAmount] = useState('');
  useEffect(() => {
    setName(prefs.name);
    setCurrency(prefs.currency);
    setDark(prefs.dark);
  },[prefs]);
  useEffect(() => {
    setAmount(prefs.budgets[month] ? (prefs.budgets[month]/100).toFixed(2) : '');
  },[prefs,month]);
  async function apply() {
    const budgets = {...prefs.budgets};
    if (!amount.trim()) delete budgets[month];
    else {
      const limit = parseAmount(amount);
      if (!limit) return Alert.alert('Enter a positive budget with up to two decimal places.');
      budgets[month] = limit;
    }
    try {
      if (await configure({name:name.trim(),currency,dark,budgets})) Alert.alert('Settings saved');
    } catch { Alert.alert('Unable to save settings','Check available device storage.'); }
  }
  return <>
    <Text style={s.heading}>Display name</Text>
    <TextInput style={s.input} value={name} onChangeText={setName} maxLength={40}
      accessibilityLabel="Display name" placeholder="Your name (optional)" placeholderTextColor={tint('#475569')}/>
    <Text style={s.heading}>Appearance</Text>
    <View style={s.row}>
      <Choice label="Light" active={!dark} onPress={() => setDark(false)}/>
      <Choice label="Dark" active={dark} onPress={() => setDark(true)}/>
    </View>
    <Text style={s.heading}>Currency</Text>
    <Text style={s.meta}>Changes the label for all amounts, including past entries. No exchange rate is applied.</Text>
    <View style={s.row}>{currencies.map(code =>
      <Choice key={code} active={code === currency} label={code} onPress={() => setCurrency(code)}/>)}</View>
    <Text style={s.heading}>Monthly expense budget</Text>
    <MonthBar month={month} change={change}/>
    <TextInput style={s.input} value={amount} onChangeText={setAmount} keyboardType="decimal-pad"
      accessibilityLabel={'Budget for '+month} placeholder={'Limit in '+currency} placeholderTextColor={tint('#475569')}/>
    <Text style={s.meta}>Save before changing months. Clear the amount and save to remove this month's limit.</Text>
    <Choice label="Save settings" active onPress={apply}/>
  </>;
}

function Budget({data,setup}) {
  const {s,prefs,money,tint} = useUI(styles);
  const limit = prefs.budgets[data.current.key];
  const spent = data.current.expense;
  const status = progress(limit,spent);
  if (!status) return <Choice label="Set a monthly budget" onPress={setup}/>;
  const color = tint(status.over ? '#BE123C' : '#0F766E');
  return <Pressable accessibilityRole="button" style={s.card} onPress={setup}>
    <Text style={s.label}>Monthly budget · {status.percent.toFixed(1)}% used</Text>
    <Text style={s.meta}>{money(spent)} of {money(limit)}</Text>
    <View style={{backgroundColor:tint('#EDF2F5'),borderRadius:6,height:9}}>
      <View style={{backgroundColor:color,borderRadius:6,height:9,width:Math.min(100,status.percent)+'%'}}/>
    </View>
    <Text style={[s.label,{color}]}>{status.over ? 'Over budget by ' + money(-status.remaining) :
      status.remaining === 0 ? 'Budget reached' : money(status.remaining) + ' remaining'}</Text>
  </Pressable>;
}
function Tracker() {
  const {s, prefs, money, tint} = useUI(styles);
  const [selected, open] = useState(null);
  const [tab, go] = useState('Home');
  const { records: allRecords, saving } = useTransactions();
  const [month, setMonth] = useState(() => localDate().slice(0,7));
  const records = React.useMemo(() => monthly(allRecords, month), [allRecords, month]);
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
  return <SafeAreaView pointerEvents={saving ? "none" : "auto"} style={s.page}>
    {selected && <Details row={selected} close={() => open(null)} saved={date => {
      open(null);
      if (date.slice(0,7) !== month) {setMonth(date.slice(0,7)); go("Home");}
    }}/>}
    <StatusBar barStyle={prefs.dark ? 'light-content' : 'dark-content'} />
    <ScrollView key={tab} keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}>
      <Text style={s.brand}>EXPENSE TRACKER</Text>
      {tab === 'Home' && !!prefs.name && <Text style={s.label}>Hello, {prefs.name}</Text>}
      <Text style={s.title}>{tab === 'Home' ? 'Overview' : tab === 'Add' ? 'New transaction' : tab}</Text>
      {['Home','Reports'].includes(tab) && <MonthBar month={month} change={setMonth}/>}
      {tab === 'Home' && <><Summary data={data}/><Budget data={data} setup={() => go('Settings')}/><Text style={s.heading}>Recent transactions</Text><List rows={records.slice(0,5)} open={open}/></>}
      {tab === 'History' && <History records={allRecords} month={month} change={setMonth} open={open}/>}
      {tab === 'Add' && <Entry month={month} saved={date => {setMonth(date.slice(0,7)); go('Home');}}/>}
      {tab === 'Reports' && <>
        <Trend key={month} data={data}/>
        <Text style={s.heading}>By category</Text>
        <TypePicker type={type} select={select}/>
        
        <Categories data={data} type={type}/>
      </>}
      {tab === 'Settings' && <>
        <Preferences month={month} change={setMonth}/>
        <BackupPanel/>
        <CategoryManager/>
        <Text style={[s.card,s.body]}>Stored on this device only. Clearing app data or uninstalling removes your transactions.</Text>
      </>}
    </ScrollView>
    <View style={s.nav}>{tabs.map(item => <Choice tab key={item} label={item}
      active={item === tab} onPress={() => go(item)}/>)}</View>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  body:{color:'#0F172A'},
  dropdown:{backgroundColor:'white',borderRadius:14,overflow:'hidden'},
  option:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',minHeight:48,paddingHorizontal:16},
  divider:{borderTopWidth:1,borderTopColor:'#F1F5F9'},
  highlight:{backgroundColor:'#CCFBF1'},
  page:{flex:1,backgroundColor:'#F1F5F9'},
  content:{paddingHorizontal:16,paddingVertical:20,gap:12,width:'100%',maxWidth:680,alignSelf:'center'},
  brand:{color:teal,fontWeight:'700',letterSpacing:2},
  title:{fontSize:32,fontWeight:'800',color:'#0F172A'},
  heading:{color:'#0F172A',fontSize:18,fontWeight:'700',marginTop:10},
  row:{flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:8},
  hero:{backgroundColor:'#115E59',padding:22,borderRadius:22,gap:8},
  white:{color:'white'},
  card:{backgroundColor:'white',borderRadius:16,padding:14,gap:6},
  amount:{flexShrink:1,fontWeight:'700',fontSize:16},
  income:{color:teal},expense:{color:'#BE123C'},
  meta:{color:'#475569',lineHeight:20},
  choice:{backgroundColor:'white',borderRadius:14,minHeight:48,paddingHorizontal:14,alignItems:'center',justifyContent:'center'},
  label:{color:'#134E4A',fontWeight:'700'},
  active:{backgroundColor:teal},
  input:{color:'#0F172A',backgroundColor:'white',borderRadius:14,padding:14,fontSize:18},
  nav:{flexDirection:'row',backgroundColor:'white',padding:6,paddingBottom:8},
  tab:{flex:1,paddingHorizontal:0}
});








