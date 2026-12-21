import { initial, loadPreferences, savePreferences } from './preferences';
import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Text, View, Button } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { loadRecords, insertRecord, updateRecord, deleteRecord } from './storage';

import { loadCatalog, changeCatalog, displayRecords } from './catalog';
import { snapshot, openStore, replaceStore } from './backup';
const Transactions = createContext(null);
export const useTransactions = () => useContext(Transactions);

export function TransactionProvider({children}) {
  const [prefs,setPrefs] = useState(initial);
  const [records, setRecords] = useState(null);
  const [catalog, setCatalog] = useState([]);
  const visible = React.useMemo(() => displayRecords(records || [],catalog), [records,catalog]);

  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);
  const [saving, setSaving] = useState(false);
  const store = useRef(null);
  const busy = useRef(false);
  useEffect(() => {
    let live = true;
    openStore(AsyncStorage).then(async db => {
      const list = await loadCatalog(db);
      const rows = await loadRecords(db,list);
      const settings = await loadPreferences(db);
      if (live) setPrefs(settings);
      if (live) store.current = db;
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

  async function restore(data) {
    let warning = false;
    const done = await commit(async () => {
      const result = await replaceStore(AsyncStorage,data);
      store.current = result.store;
      setPrefs(result.preferences);
      setRecords(result.rows);
      setCatalog(data.catalog);
      warning = result.cleanupFailed;
    });
    if (!done) throw Error("Busy");
    return warning;
  }

  function configure(next) {
    return commit(async () => {
      await savePreferences(store.current,next);
      setPrefs(next);
    });
  }

  function manage(item,deleting) {
    return commit(async () => {
      const next = await changeCatalog(store.current,catalog,records,item,deleting);
      setCatalog(next);
    });
  }

  function save(input, original) {
    const category = catalog.find(c=>c.type===input.type && c.name===input.category);
    const data = {...input,category:category.id};
    return commit(async () => {
      const row = original ? await updateRecord(store.current, records.find(r=>r.id===original.id), data, catalog)
        : await insertRecord(store.current, data, catalog);
      setRecords(previous => original
        ? previous.map(item => item.id === row.id ? row : item)
        : [row, ...previous]);
    });
  }

  function remove(row) {
    return commit(async () => {
      await deleteRecord(store.current, row);
      setRecords(previous => previous.filter(item => item.id !== row.id));
    });
  }

  if (records === null) return <View style={{flex:1, justifyContent:'center', padding:24, gap:16}}>
    <Text>{failed ? 'Could not load local transactions. Your stored data has not been changed.' : 'Loading transactions...'}</Text>
    {failed && <Button title="Retry" onPress={() => {setFailed(false); retry(n => n+1);}}/>}
  </View>;
  return <Transactions.Provider value={{records:visible, prefs, configure, backup:snapshot(catalog,records,prefs), restore, catalog, manage, saving, save, remove}}>{children}</Transactions.Provider>;
}




