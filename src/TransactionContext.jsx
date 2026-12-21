import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Text, View, Button } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { loadRecords, insertRecord, updateRecord, deleteRecord } from './storage';

import { loadCatalog, changeCatalog, displayRecords } from './catalog';
const Transactions = createContext(null);
export const useTransactions = () => useContext(Transactions);

export function TransactionProvider({children}) {
  const [records, setRecords] = useState(null);
  const [catalog, setCatalog] = useState([]);
  const visible = React.useMemo(() => displayRecords(records || [],catalog), [records,catalog]);

  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);
  useEffect(() => {
    let live = true;
    loadCatalog(AsyncStorage).then(async list => {
      const rows = await loadRecords(AsyncStorage,list);
      if (live) setCatalog(list);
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

  function manage(item,deleting) {
    return commit(async () => {
      const next = await changeCatalog(AsyncStorage,catalog,records,item,deleting);
      setCatalog(next);
    });
  }

  function save(input, original) {
    const category = catalog.find(c=>c.type===input.type && c.name===input.category);
    const data = {...input,category:category.id};
    return commit(async () => {
      const row = original ? await updateRecord(AsyncStorage, records.find(r=>r.id===original.id), data, catalog)
        : await insertRecord(AsyncStorage, data, catalog);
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
  return <Transactions.Provider value={{records:visible, catalog, manage, saving, save, remove}}>{children}</Transactions.Provider>;
}



