import {useUI} from './useUI';
import {useTransactions} from './TransactionContext';
import React, {useState} from 'react';
import {View, Text, Pressable, StyleSheet} from 'react-native';

const color = {income:'#08796D', expense:'#BE3958'};
const labels = {income:'Income', expense:'Expenses'};
const types = Object.keys(labels);
const monthLabel = key => new Date(key+'-01T12:00:00').toLocaleDateString('en-US',{month:'short',year:'numeric'});

function Meter({type, percent, tint:custom}) {
  const {s, prefs, money, tint} = useUI(styles);
  return <View style={s.track}>
    <View style={{height:8,width:percent+'%',backgroundColor:tint(custom || color[type]),borderRadius:6}}/>
  </View>;
}

export function Summary({data}) {
  const {s, prefs, money, tint} = useUI(styles);
  const {current, previous, savings, change} = data;
  const max = Math.max(1,current.income,current.expense);
  return <>
    <View style={s.hero}>
      <Text style={s.soft}>Monthly balance</Text>
      <Text adjustsFontSizeToFit numberOfLines={1} style={s.big}>{money(current.balance)}</Text>
      <View style={s.rule}/>
      <Text style={s.soft}>{savings === null ? 'Savings rate unavailable without income' :
        'Savings rate   ' + savings.toFixed(1) + '%'}</Text>
      {change !== null && <Text style={s.soft}>Balance vs {monthLabel(previous.key)}   {change > 0 ? '+' : ''}{money(change)}</Text>}
      {!!current.count && change === null && <Text style={s.soft}>No entries last month to compare</Text>}
    </View>
    <View style={s.card}>
      {types.map(type => <View key={type} style={s.group}>
        <View style={s.row}>
          <Text style={s.label}>{labels[type]}</Text>
          <Text style={[s.label,{color:tint(color[type])}]}>{money(current[type])}</Text>
        </View>
        <Meter type={type} percent={100*current[type]/max}/>
      </View>)}
    </View>
  </>;
}

export function Trend({data}) {
  const {s, prefs, money, tint} = useUI(styles);
  const {series,peak,current} = data;
  const [key, pick] = useState(current.key);
  const selected = series.find(m => m.key === key) || current;
  return <View style={s.card}>
    <Text style={s.heading}>Income and expenses</Text>
    <Text style={s.meta}>{monthLabel(series[0].key)} – {monthLabel(current.key)}</Text>
    <View style={{flexDirection:'row'}}>
      {series.map(m => <Pressable key={m.key} style={[s.column,m === selected && s.selected]}
        accessibilityRole="button" accessibilityState={{selected:m === selected}}
        accessibilityLabel={monthLabel(m.key)+', income '+money(m.income)+', expenses '+money(m.expense)}
        onPress={() => pick(m.key)}>
        <View style={s.bars}>
          {types.map(type => <View key={type} style={{width:'30%',backgroundColor:tint(color[type]),
            height:m[type] ? Math.max(1,110*m[type]/peak) : 0,borderRadius:4}}/>)}
        </View>
        <Text style={s.meta}>{monthLabel(m.key).split(' ')[0]}</Text>
      </Pressable>)}
    </View>
    <Text style={s.label}>{monthLabel(selected.key)}{selected.count ? '' : ' · No entries'}</Text>
    {types.map(type => <View key={type} style={s.row}>
      <Text style={[s.label,{color:tint(color[type])}]}>● {labels[type]}</Text>
      <Text style={s.label}>{money(selected[type])}</Text>
    </View>)}
    <Text style={s.meta}>Tap a column to inspect that month.</Text>
  </View>;
}

export function Categories({data,type}) {
  const {s, prefs, money, tint} = useUI(styles);
  const {catalog} = useTransactions();
  const rows = data.breakdown(type).map(row => ({...row, style:catalog.find(c=>c.type===type && c.name===row.category)}));
  return <View style={s.card}>
    <Text style={s.heading}>{labels[type]} · {monthLabel(data.current.key)}</Text>
    <Text style={s.label}>{money(data.current[type])} total</Text>
    {!rows.length && <Text style={s.meta}>No {labels[type].toLowerCase()} recorded this month.</Text>}
    {rows.map(row => <View key={row.category} style={s.group}>
      <View style={s.row}>
        <Text style={s.label}>{row.style.icon} {row.category} · {row.share.toFixed(1)}%</Text>
        <Text style={s.meta}>{money(row.paisa)}</Text>
      </View>
      <Meter type={type} tint={row.style.color} percent={row.share}/>
    </View>)}
  </View>;
}
const styles = StyleSheet.create({
  body:{color:'#0F172A'},
  hero:{backgroundColor:'#115E59',padding:20,gap:8,borderRadius:22},
  big:{fontSize:32,fontWeight:'800',color:'white'},
  soft:{color:'#D5FAF1',fontSize:14},
  rule:{height:1,backgroundColor:'#42837D',marginVertical:4},
  card:{backgroundColor:'white',padding:16,borderRadius:18,gap:12},
  row:{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',gap:5},
  group:{gap:7},track:{backgroundColor:'#EDF2F5',height:8,borderRadius:6},
  column:{flex:1,alignItems:'center',paddingVertical:8,gap:6,borderRadius:10},
  selected:{backgroundColor:'#E3F3F0'},
  bars:{width:'100%',height:112,flexDirection:'row',alignItems:'flex-end',justifyContent:'center',gap:3,
    borderBottomWidth:1,borderBottomColor:'#CBD5E1'},
  heading:{fontSize:18,fontWeight:'700',color:'#102F37'},
  label:{fontWeight:'600',color:'#183E43'},meta:{color:'#475569',fontSize:13}
});


