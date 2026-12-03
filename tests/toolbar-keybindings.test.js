'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const source=fs.readFileSync(require('node:path').join(__dirname,'../extension/content.js'),'utf8');
const actions=new Function(source.slice(source.indexOf('  const KEYBOARD_TOOLBAR_ACTIONS'),source.indexOf('  const KEYBOARD_FORMAT_ACTIONS'))+'\nreturn KEYBOARD_TOOLBAR_ACTIONS;')();
assert.equal(actions.length,15);
assert.equal(new Set(actions.map(x=>x[0])).size,15);
const state={tabHidden:false,domainHidden:false,globalHidden:false,tabMinimized:false,domainMinimized:false,globalMinimized:false};
const calls=[];
const mock={
  visibilityReady:true,extensionEnabled:true,modalOpen:false,currentTarget:{},toolbarMinimized:false,
  keyboardWindowOpen:false,shortcutWindowOpen:false,keyboardBindings:[],
  visibilityState:()=>({...state}),
  setVisibility:(scope,value)=>{state[scope+'Hidden']=value;calls.push(['hide',scope,value]);},
  setMinimizeScope:(scope,value)=>{state[scope+'Minimized']=value;calls.push(['minimize',scope,value]);},
  restoreMinimization:()=>{for(const scope of ['tab','domain','global'])state[scope+'Minimized']=false;calls.push(['maximize']);},
  dismissScopeMenu:()=>{},openVisibilityMenu:()=>calls.push(['hide-menu']),openMinimizeMenu:()=>calls.push(['minimize-menu']),
  isEligible:()=>true,toggleEditorFromKeyboard:()=>{calls.push(['editor']);return true;},
  confirmKeyboardModalClose:()=>true,closeModal:()=>calls.push(['close-modal']),setPreviewVisibility:s=>calls.push(['preview-mode',s]),
  refreshFloating:()=>{},togglePreview:()=>calls.push(['preview']),
  cornerButtons:new Map([['top-left',{click:()=>calls.push(['corner','top-left'])}]]),
  isToolbarKeyboardAction:a=>actions.some(item=>item[0]===a),
  eventKeyCombo:e=>e.combo
};
const start=source.indexOf('  function executeToolbarKeyboardAction('),end=source.indexOf('  function toggleWithShortcut()',start);
const api=new Function('mock','with(mock){'+source.slice(start,end)+'\nreturn {executeToolbarKeyboardAction,handleToolbarKeyboardEvent};}')(mock);
const run=api.executeToolbarKeyboardAction;
for(const kind of ['hide','minimize'])for(const scope of ['tab','domain','global']){
 const action='toolbar:'+kind+':'+scope,key=scope+(kind==='hide'?'Hidden':'Minimized');
 assert.equal(run(action),true);assert.equal(state[key],true);
 assert.equal(run(action),true);assert.equal(state[key],false);
}
run('toolbar:hide:tab');run('toolbar:hide:global');run('toolbar:hide:tab');
assert.equal(state.globalHidden,true);assert.equal(state.tabHidden,false);
mock.extensionEnabled=false;assert.equal(run('toolbar:hide:global'),true);assert.equal(state.globalHidden,false);
assert.equal(run('toolbar:hide-menu'),false);assert.equal(run('toolbar:preview'),false);
mock.extensionEnabled=true;
for(const action of ['hide-menu','minimize-menu','editor','preview']){
 assert.equal(run('toolbar:'+action),true);assert.equal(calls.at(-1)[0],action);
}
run('toolbar:minimize:domain');run('toolbar:hide:domain');run('toolbar:maximize');
assert.equal(state.domainHidden,true);assert.equal(state.domainMinimized,false);
mock.toolbarMinimized=true;assert.equal(run('toolbar:corner:top-left'),true);assert.deepEqual(calls.at(-1),['corner','top-left']);
assert.equal(run('format:bold'),false);
mock.keyboardBindings=[{key:'Alt+Shift+1',action:'toolbar:editor'}];
let consumed=0;
const e={combo:'Alt+Shift+1',preventDefault(){consumed++;},stopImmediatePropagation(){consumed++;}};
assert.equal(api.handleToolbarKeyboardEvent(e),true);assert.equal(consumed,2);
mock.keyboardWindowOpen=true;assert.equal(api.handleToolbarKeyboardEvent(e),false);
mock.keyboardWindowOpen=false;assert.equal(api.handleToolbarKeyboardEvent({...e,repeat:true}),false);
assert.equal(api.handleToolbarKeyboardEvent({...e,combo:'Ctrl+B'}),false);
console.log('PASS: 15 toolbar action identifiers, independent scope toggles, hidden recovery, menu and editor dispatch, conflicts and guards.');
