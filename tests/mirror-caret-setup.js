/* Test-only local Chrome API shim. */
const localValues={};
const listeners=[];
globalThis.chrome=globalThis.chrome||{};
globalThis.chrome.runtime={getURL:path=>new URL('../extension/'+path,document.baseURI).href,sendMessage:async()=>({hidden:false,minimized:false}),onMessage:{addListener(){}}};
globalThis.chrome.storage={local:{get:async keys=>Object.fromEntries((Array.isArray(keys)?keys:[keys]).filter(k=>k in localValues).map(k=>[k,localValues[k]])),set:async patch=>{const changes={};for(const [key,value] of Object.entries(patch)){changes[key]={oldValue:localValues[key],newValue:value};localValues[key]=JSON.parse(JSON.stringify(value));}for(const fn of listeners)fn(changes,'local');}},onChanged:{addListener(fn){listeners.push(fn);}}};
