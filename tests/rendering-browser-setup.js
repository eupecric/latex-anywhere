/* Standalone test fixture only: supply a local extension URL resolver. */
if(!globalThis.chrome)globalThis.chrome={};
if(!globalThis.chrome.runtime)globalThis.chrome.runtime={getURL:path=>new URL('../extension/'+path,document.baseURI).href};
