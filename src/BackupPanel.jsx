import {useUI} from './useUI';
import React, {useState} from 'react';
import {Alert, Pressable, StyleSheet, Text, View} from 'react-native';
import {Directory, File} from 'expo-file-system';
import {useTransactions} from './TransactionContext';
import {snapshot, verify, csv} from './backup';

export default function BackupPanel() {
  const {s, prefs, money, tint} = useUI(styles);
  const {backup, restore, saving} = useTransactions();
  const [working,setWorking] = useState(false);
  const [pending,preview] = useState(null);

  async function exportFile(extension) {
    setWorking(true);
    try {
      const content = extension === 'csv' ? csv(backup) : JSON.stringify(verify(backup),null,2);
      const folder = await Directory.pickDirectoryAsync();
      const name = 'expense-tracker-' + new Date().toISOString().replace(/[:.]/g,'-') + '.' + extension;
      const file = folder.createFile(name,extension === 'csv' ? 'text/csv' : 'application/json');
      await file.write(content);
      if (await file.text() !== content) throw Error('File mismatch');
      Alert.alert('Export verified', name);
    } catch (err) {
      if (!/cancel/i.test(String(err))) Alert.alert('Export could not be verified','Choose a writable folder and try again. Do not rely on a partial file.');
    } finally { setWorking(false); }
  }

  async function pickBackup() {
    setWorking(true);
    try {
      const file = await File.pickFileAsync({multipleFiles:false});
      if (file.canceled) return;
      const text = await file.result.text();
      preview(verify(JSON.parse(text.replace(/^\uFEFF/,''))));
    } catch {
      Alert.alert('Cannot restore this file','Select a valid Expense Tracker JSON backup. No records were changed.');
    } finally { setWorking(false); }
  }

  function confirm(reset) {
    const data = reset ? snapshot() : pending;
    Alert.alert(reset ? 'Reset all app data?' : 'Replace all app data?',
      'This replaces your preferences, budgets, ' + backup.records.length + ' transactions and ' + backup.catalog.length +
      ' categories with ' + (reset ? 'an empty history and default categories.' :
      data.records.length + ' transactions and ' + data.catalog.length + ' categories.') +
      ' Export a JSON backup first if you want to keep your current data. This cannot be undone.',
      [{text:'Cancel',style:'cancel'}, {text:reset ? 'Reset' : 'Replace',style:'destructive',onPress: async () => {
        try {
          const warning = await restore(data);
          preview(null);
          Alert.alert(reset ? 'Reset complete' : 'Backup restored',warning ?
            'Old inactive records could not be removed from device storage.' : 'Your exported files have not been changed.');
        } catch {
          Alert.alert('Could not replace data','Check available space and try again.');
        }
      }}]);
  }
  function action(label, onPress, danger=false) {
    return <Pressable accessibilityRole="button" disabled={working || saving} style={s.button} onPress={onPress}>
      <Text style={{color:tint(danger ? '#BE123C':'#134E4A'),fontWeight:'700'}}>{label}</Text>
    </Pressable>;
  }
  return <View style={s.panel}>
    <Text style={s.heading}>Backup and restore</Text>
    <Text style={s.body}>All months · {backup.records.length} transactions · {backup.catalog.length} categories</Text>
    <Text style={s.note}>Choose a private folder. Files are unencrypted. JSON includes category settings, preferences and budgets. CSV is for spreadsheets only.</Text>
    {action('Save JSON backup',()=>exportFile('json'))}
    {action('Export transactions as CSV',()=>exportFile('csv'))}
    {pending ? <>
      <Text style={s.heading}>Backup preview</Text>
      <Text style={s.body}>{pending.currency} · {Object.keys(pending.preferences.budgets).length} monthly budgets</Text>
      <Text style={s.body}>{pending.records.length} transactions · {pending.catalog.length} categories</Text>
      {action('Replace with backup',()=>confirm(false),true)}
      {action('Cancel import',()=>preview(null))}
    </> : <>
      {action('Choose JSON backup',pickBackup)}
      {action('Reset app data',()=>confirm(true),true)}
    </>}
    {(saving || working) && <Text accessibilityLiveRegion="polite">Working...</Text>}
  </View>;
}
const styles = StyleSheet.create({
  body:{color:'#0F172A'},
  panel:{gap:10,padding:16,borderRadius:16,backgroundColor:'white'},
  heading:{fontSize:18,fontWeight:'700',color:'#134E4A'},
  note:{color:'#475569',lineHeight:20},
  button:{backgroundColor:'#F1F5F9',padding:14,borderRadius:12,alignItems:'center'}
});
