// Render real application components with in-memory replacements for Android modules.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const babel = require('@babel/core');
const React = require('react');
const {create,act} = require('react-test-renderer');
global.IS_REACT_ACT_ENVIRONMENT = true;
const db = new Map();
const storage = {
  getItem:async key=>db.get(key) ?? null,
  setItem:async (key,value)=>db.set(key,value),
  removeItem:async key=>db.delete(key),
  getAllKeys:async()=>[...db.keys()],
  multiGet:async keys=>keys.map(key=>[key,db.get(key)])
};
const mocks = {
  'react-native':{
    StyleSheet:{create:s=>s}, Text:'Text',View:'View',Pressable:'Pressable',
    ScrollView:'ScrollView', StatusBar:'StatusBar', TextInput:'TextInput', Modal:'Modal',
    Alert:{alert(){}},BackHandler:{addEventListener:()=>({remove(){}})}
  },
  'react-native-safe-area-context':{SafeAreaProvider:'Provider',SafeAreaView:'SafeArea'},
  '@react-native-async-storage/async-storage':storage,
  'expo-file-system':{}
};
const cache = new Map();
function component(file) {
  if (cache.has(file)) return cache.get(file);
  const {code} = babel.transformFileSync(file,{
    configFile:false,babelrc:false,plugins:['@babel/plugin-transform-react-jsx','@babel/plugin-transform-modules-commonjs']
  });
  const exports = {};
  const resolve = name => {
    if (!name.startsWith('.')) return mocks[name] || require(name);
    const local = path.resolve(path.dirname(file),name);
    return require('fs').existsSync(local+'.jsx') ? component(local+'.jsx') :
      local.endsWith('useUI') ? component(local+'.js') : require(local);
  };
  new Function('require','exports',code)(resolve,exports);
  cache.set(file,exports);
  return exports;
}
test('add, validate, review, edit and reopen an offline transaction',async()=>{
  const App=component(path.resolve(__dirname,'../App.jsx')).default;
  let tree;
  const mount=()=>act(async()=>{tree=create(React.createElement(App));});
  const unmount=()=>act(async()=>tree.unmount());
  const text=n=>n.children.filter(x=>typeof x==='string').join('');
  const visible=label=>tree.root.findAllByType('Text').some(n=>text(n).includes(label));
  async function tap(label) {
    let node=tree.root.findAllByType('Text').find(n=>text(n)===label);
    assert.ok(node,'Missing '+label);
    while(node.type!=='Pressable') node=node.parent;
    await act(async()=>{await node.props.onPress();});
  }
  const amount=value=>act(async()=>tree.root.findByProps({accessibilityLabel:'Amount in NPR'}).props.onChangeText(value));
  await mount();
  await tap('Add');
  await tap('Add expense');
  assert.ok(visible('Enter an amount.'));
  await amount('130.50');
  await tap('Add expense');
  assert.ok(visible('−NPR 130.50'));
  await tap('History');
  await tap('−NPR 130.50');
  await tap('Edit transaction');
  await amount('200');
  await tap('Save changes');
  await tap('Reports');
  assert.ok(visible('NPR 200.00 total'));
  await tap('Settings');
  await tap('Dark');
  await tap('Save settings');
  await tap('Home');
  await unmount();
  await mount();
  assert.ok(visible('−NPR 200.00'));
  assert.equal(tree.root.findByType('StatusBar').props.barStyle,'light-content');
  await unmount();
});

