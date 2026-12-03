/* Test-only extension API shim, with independent tab and local state. */
const localValues={},listeners=[];
let tabScope={hidden:false,minimized:false};
globalThis.chrome=globalThis.chrome||{};
globalThis.chrome.runtime={getURL:path=>new URL('../extension/'+path,document.baseURI).href,sendMessage:async message=>{
 if(message.type==='latex-anywhere:set-tab-scope')tabScope={...tabScope,...message.patch};
 return {...tabScope};
},onMessage:{addListener(){}}};
globalThis.chrome.storage={local:{get:async keys=>Object.fromEntries((Array.isArray(keys)?keys:[keys]).filter(k=>k in localValues).map(k=>[k,localValues[k]])),set:async patch=>{const changes={};for(const [key,value] of Object.entries(patch)){changes[key]={oldValue:localValues[key],newValue:value};localValues[key]=JSON.parse(JSON.stringify(value));}for(const fn of listeners)fn(changes,'local');}},onChanged:{addListener(fn){listeners.push(fn);}}};
globalThis.testLocalValues=localValues;
globalThis.testTabScope=()=>({...tabScope});
