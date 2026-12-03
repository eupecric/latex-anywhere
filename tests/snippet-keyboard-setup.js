/* Test-only extension API shim. No real site storage is accessed. */
const localValues={};
globalThis.chrome=globalThis.chrome||{};
globalThis.chrome.runtime={getURL:path=>new URL('../extension/'+path,document.baseURI).href,sendMessage:async()=>({hidden:false,minimized:false}),onMessage:{addListener(){}}};
globalThis.chrome.storage={local:{get:async keys=>Object.fromEntries((Array.isArray(keys)?keys:[keys]).filter(k=>k in localValues).map(k=>[k,localValues[k]])),set:async patch=>Object.assign(localValues,JSON.parse(JSON.stringify(patch)))},onChanged:{addListener(){}}};
globalThis.testLocalValues=localValues;
