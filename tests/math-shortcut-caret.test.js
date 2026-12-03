'use strict';
const fs=require('node:fs');
const assert=require('node:assert/strict');
const source=fs.readFileSync(require('node:path').join(__dirname,'../extension/content.js'),'utf8');
function extract(name,next) {
  const start=source.indexOf('  function '+name+'(');
  const end=source.indexOf('\n  '+next,start);
  assert.ok(start>=0 && end>start);
  return source.slice(start,end);
}
const template=extract('shortcutTemplateContent','function insertMathShortcut');
const insert=extract('insertMathShortcut','function renderShortcutButtons');
const apply=extract('applyFormattedSnapshot','let activeSymbols');
const render=extract('renderEditableDraft','// Chromium cannot place');
const setup=new Function('state',template+insert+apply+render+
  "\nreturn {insertMathShortcut,applyFormattedSnapshot,renderEditableDraft};"+
  "\n"+''); // syntax check only; dependencies supplied below
const run=new Function('state', 'const CURSOR_MARKER="{{cursor}}", SELECTION_MARKER="{{selection}}";'+
  'let fullTextOpen=false,previewDraftText="",previewSoftBreakAtEnd=false,previewEditingFormula=false;'+
  'const peekBody={scrollTop:0,dataset:{},replaceChildren(){state.nodes=[];},appendChild(n){state.nodes.push(n);},focus(){state.calls.push("focus");}};'+
  'const document={createTextNode(raw){return {kind:"raw",raw};}};'+
  'const markdown={parts(raw){return [{kind:"text",raw}];}};'+
  'const markdownToken=p=>({kind:"markdown",raw:p.raw}); const mathToken=p=>({kind:"math",raw:p.raw});'+
  'const mathSegments=state.mathSegments; const integratedSegments=s=>mathSegments(s).map(p=>p.kind==="math"?p:{kind:"text",raw:p.value}); const resetFormulaEditor=()=>{}; const ensureTypingPositionAfterFormula=()=>{};'+
  'function setDraft(text){previewDraftText=text;state.text=text;state.calls.push("draft");}'+
  'function serializeEditable(){return state.original;} function restorePreviewCaret(n){state.caret=n;state.calls.push("caret");}'+
  'function updatePeekStatus(msg){state.warning=msg;} function formattingSnapshot(){return state.snapshot;}'+
  template+insert+apply+render+'\nreturn {insertMathShortcut,applyFormattedSnapshot};');
const actualMath=extract('mathSegments','function integratedSegments');
const parse=new Function('markdown','const standaloneMathEnvironments=new Set(["align","equation"]);'+actualMath+'\nreturn mathSegments;')({codeRanges:()=>[]});
const cases=[
  {label:'inline',source:'abc def',start:4,end:4,template:'\\({{selection}}{{cursor}}\\)',expected:'abc \\(\\)def',caret:6},
  {label:'multiline',source:'abc',start:3,end:3,template:'\\[\n{{selection}}{{cursor}}\n\\]',expected:'abc\\[\n\n\\]',caret:6},
  {label:'align',source:'',start:0,end:0,template:'\\begin{align}\n{{selection}}{{cursor}}\n\\end{align}',expected:'\\begin{align}\n\n\\end{align}',caret:14},
  {label:'selection',source:'abc + def',start:0,end:3,template:'\\({{selection}}{{cursor}}\\)',expected:'\\(abc\\) + def',caret:5},
  {label:'after rendered formula',source:'\\(x\\) text',start:5,end:5,template:'\\({{selection}}{{cursor}}\\)',expected:'\\(x\\)\\(\\) text',caret:7},
  {label:'custom',source:'before after',start:7,end:7,template:'\\(\\frac{ {{cursor}} }{2}\\)',expected:'before \\(\\frac{  }{2}\\)after',caret:16}
];
for(const c of cases){
  const snapshot={origin:'preview',source:c.source,start:c.start,end:c.end};
  const state={snapshot,original:c.source,mathSegments:parse,nodes:[],calls:[]};
  run(state).insertMathShortcut({template:c.template},snapshot);
  assert.equal(state.text,c.expected,c.label);
  assert.equal(state.caret,c.caret,c.label);
  assert.deepEqual(state.calls,['draft','focus','caret'],c.label);
  assert.ok(state.nodes.some(n=>n.kind==='raw' && n.raw.includes('\\')),c.label+' inserted math stays editable');
  assert.equal(state.nodes.map(n=>n.raw).join(''),c.expected,c.label+' source roundtrip');
  if(c.label==='after rendered formula')assert.equal(state.nodes[0].kind,'math');
}
const stale={snapshot:{origin:'preview',source:'old',start:3,end:3},original:'new',mathSegments:parse,nodes:[],calls:[]};
run(stale).insertMathShortcut({template:'\\({{cursor}}\\)'},stale.snapshot);
assert.ok(stale.warning);assert.equal(stale.calls.length,0);
console.log('PASS: 6 snippet cases and stale-selection guard (mocked UI adapters).');
