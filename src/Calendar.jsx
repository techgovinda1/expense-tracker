import {useUI} from './useUI';
import React, { useState } from 'react';
import { Pressable, Text, View, StyleSheet } from 'react-native';
import { localDate, shiftMonth, days } from './dates';

export function MonthBar({ month, change }) {
  const {s, prefs, money, tint} = useUI(styles);
  const current = localDate().slice(0,7);
  return <View style={s.panel}>
    <View style={s.line}>
      {[-1,0,1].map(step => <Pressable key={step} style={[s.button,!step && {flexShrink:1}]}
        accessibilityRole="button" accessibilityLabel={['Previous month','Go to current month','Next month'][step+1]}
        onPress={() => change(step ? shiftMonth(month,step) : current)}>
        <Text adjustsFontSizeToFit numberOfLines={1} style={s.title}>{step === -1 ? '‹' : step === 1 ? '›' :
          new Date(month+'-01T12:00:00').toLocaleDateString('en-US',{month:'long',year:'numeric'})}</Text>
      </Pressable>)}
    </View>
    {month !== current && <Pressable onPress={() => change(current)} style={s.button}>
      <Text style={s.link}>Go to this month</Text>
    </Pressable>}
  </View>;
}

export function DateField({ date, select }) {
  const {s, prefs, money, tint} = useUI(styles);
  const [open, toggle] = useState(false);
  const [month, change] = useState(date.slice(0,7));
  const offset = new Date(month+'-01T12:00:00').getDay();
  function choose(value) {
    select(value);
    toggle(false);
  }
  return <View style={s.panel}>
    <Pressable style={[s.button,s.line]} onPress={() => {change(date.slice(0,7)); toggle(!open);}}>
      <Text style={s.title}>{date}</Text><Text style={s.link}>{open ? 'Close' : 'Change date'}</Text>
    </Pressable>
    {open && <>
      <MonthBar month={month} change={change}/>
      <View style={s.grid}>
        {['Su','Mo','Tu','We','Th','Fr','Sa'].map(day => <Text key={day} style={s.cell}>{day}</Text>)}
        {Array.from({length:offset},(_,i) => <View key={i} style={s.cell}/>)}
        {days(month).map(day => <Pressable key={day} accessibilityLabel={day} accessibilityRole="button"
          accessibilityState={{selected:date === day}} onPress={() => choose(day)}
          style={[s.cell,date === day && s.selected]}>
          <Text style={{color:date === day ? 'white':tint('#134E4A')}}>{Number(day.slice(-2))}</Text>
        </Pressable>)}
      </View>
      <Pressable style={s.button} onPress={() => choose(localDate())}><Text style={s.link}>Use today</Text></Pressable>
    </>}
  </View>;
}
const styles = StyleSheet.create({
  body:{color:'#0F172A'},
  panel:{backgroundColor:'white',borderRadius:16,paddingHorizontal:6},
  line:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},
  button:{minWidth:44,minHeight:46,paddingHorizontal:8,alignItems:'center',justifyContent:'center'},
  title:{fontSize:18,fontWeight:'700',color:'#134E4A'},
  link:{color:'#0F766E',fontWeight:'700'},
  grid:{flexDirection:'row',flexWrap:'wrap'},
  cell:{width:'14.28%',textAlign:'center',alignItems:'center',justifyContent:'center',minHeight:42,color:'#475569'},
  selected:{backgroundColor:'#0F766E',borderRadius:14}
});

