import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Text, View, Button } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { loadRecords, insertRecord } from './storage';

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

  async function add(data) {
    if (busy.current) return false;
    busy.current = true;
    setSaving(true);
    try {
      const row = await insertRecord(AsyncStorage, data);
      setRecords(previous => [row, ...previous]);
      return true;
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  if (records === null) return <View style={{flex:1, justifyContent:'center', padding:24, gap:16}}>
    <Text>{failed ? 'Could not load local transactions. Your stored data has not been changed.' : 'Loading transactions...'}</Text>
    {failed && <Button title="Retry" onPress={() => {setFailed(false); retry(n => n+1);}}/>}
  </View>;
  return <Transactions.Provider value={{records, saving, add}}>{children}</Transactions.Provider>;
}
