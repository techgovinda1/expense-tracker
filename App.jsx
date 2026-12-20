import React from 'react';
import { ScrollView, View, Text, StatusBar, StyleSheet } from 'react-native';
import { totals } from './src/totals';

const money = paisa => 'NPR ' + (paisa / 100).toFixed(2);

export default function App() {
  const { income, expense, balance } = totals([]);
  return (
    <ScrollView style={s.page} contentContainerStyle={s.content}>
      <StatusBar barStyle="dark-content" />
      <Text style={s.label}>EXPENSE TRACKER</Text>
      <Text style={s.heading}>Overview</Text>
      <View style={s.card}>
        <Text style={s.caption}>Total balance</Text>
        <Text adjustsFontSizeToFit numberOfLines={1} style={s.balance}>{money(balance)}</Text>
        <View style={s.row}>
          <View><Text style={s.caption}>Income</Text><Text style={s.value}>{money(income)}</Text></View>
          <View><Text style={s.caption}>Expenses</Text><Text style={s.value}>{money(expense)}</Text></View>
        </View>
      </View>
      <Text style={s.section}>Recent transactions</Text>
      <Text style={s.empty}>No transactions yet</Text>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: { backgroundColor: '#F8FAFC' },
  content: { padding: 22, paddingTop: (StatusBar.currentHeight || 0) + 32 },
  label: { color: '#0F766E', fontWeight: '700', letterSpacing: 2 },
  heading: { color: '#0F172A', fontWeight: '700', fontSize: 32, marginVertical: 16 },
  card: { backgroundColor: '#115E59', padding: 22, borderRadius: 24 },
  caption: { color: '#CCFBF1', marginBottom: 6 },
  balance: { color: 'white', fontSize: 36, fontWeight: '700' },
  row: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12,
    marginTop: 22, paddingTop: 18, borderTopColor: '#40807B', borderTopWidth: 1 },
  value: { color: 'white', fontWeight: '600', fontSize: 16 },
  section: { marginTop: 32, fontSize: 19, fontWeight: '700', color: '#0F172A' },
  empty: { marginTop: 16, backgroundColor: 'white', padding: 32, textAlign: 'center', color: '#475569', borderRadius: 16 }
});
