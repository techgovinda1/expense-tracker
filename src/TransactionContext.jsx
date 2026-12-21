import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Text, View, Button } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { loadRecords, insertRecord, updateRecord, deleteRecord } from './storage';

const Transactions = createContext(null);
export const useTransactions = () => useContext(Transactions);

export function TransactionProvider({children}) {
  const [records, setRecords] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);
  useEffect(() => {
    let live = true;
    loadRecords(AsyncStorage).then(rows => {
      if (live) setRecords(rows);
    }).catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [attempt]);

  async function commit(operation) {
    if (busy.current) return false;
    busy.current = true;
    setSaving(true);
    try {
      await operation();
      return true;
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  function save(data, original) {
    return commit(async () => {
      const row = original ? await updateRecord(AsyncStorage, original, data)
        : await insertRecord(AsyncStorage, data);
      setRecords(previous => original
        ? previous.map(item => item.id === row.id ? row : item)
        : [row, ...previous]);
    });
  }

  function remove(row) {
    return commit(async () => {
      await deleteRecord(AsyncStorage, row);
      setRecords(previous => previous.filter(item => item.id !== row.id));
    });
  }

  if (records === null) return <View style={{flex:1, justifyContent:'center', padding:24, gap:16}}>
    <Text>{failed ? 'Could not load local transactions. Your stored data has not been changed.' : 'Loading transactions...'}</Text>
    {failed && <Button title="Retry" onPress={() => {setFailed(false); retry(n => n+1);}}/>}
  </View>;
  return <Transactions.Provider value={{records, saving, save, remove}}>{children}</Transactions.Provider>;
}


