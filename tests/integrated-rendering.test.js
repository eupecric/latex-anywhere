/* Run: node tests/integrated-rendering.test.js (no dependencies). */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'../extension');
globalThis.marked=require('../extension/vendor/marked.js');
const md=require('../extension/vendor/markdown-renderer.js');
const source=fs.readFileSync(path.join(root,'content.js'),'utf8');
const extract=(start,end)=>source.slice(source.indexOf(start),source.indexOf(end,source.indexOf(start)+start.length));
const mathSegments=new Function('markdown',extract('  const standaloneMathEnvironments','  function integratedSegments')+'\nreturn mathSegments;')(md);
const serialize=new Function(extract('  function serializeMarkdownToken','  function copyNestedMathRange')+'\nreturn serializeMarkdownToken;')();
const cases=[
  ['- \\(x\\) aqui.\n- \\(y\\), depois.\n','list',2],
  ['1. \\(x\\)\n   - \\(y\\)\n','list',2],
  ['**A \\(\\frac{a}{b}\\) B** e \\(\\pi\\).','strong',2],
  ['| A | B |\n| --- | --- |\n| \\(x\\) | \\(y\\) |\n','table',2],
  ['> - \\(a\\)\n> - \\(b\\)','blockquote',2],
  ['# \\(x^2\\) e \\(y^2\\)','heading',2],
  ['- \x60\\(literal\\)\x60 e \\(x\\)\n','list',1],
  ['- \x60\x60\x60latex\n  \\(literal\\)\n  \x60\x60\x60\n- \\(x\\)','list',1],
  ['Before\n\n\\[\n\\boxed{x}\n\\]\n\nAfter.',null,1],
  ['A LAQMATHTOKENQ0QEND \\(x\\)',null,1],
  ['A \\(not finished',null,0],
  ['A \\begin{align}a&=b\\\\c&=d\\end{align} B',null,1]
];
for(const [raw,kind,count] of cases){
  const math=mathSegments(raw);
  const pieces=md.integrate(raw,math);
  assert.equal(pieces.map(p=>p.raw).join(''),raw,'exact source roundtrip');
  assert.equal(math.filter(p=>p.kind==='math').length,count,'math count');
  if(kind)assert.ok(pieces.some(p=>p.token?.type===kind),'Markdown '+kind);
  for(const p of pieces)for(const e of p.entries||[])
    assert.equal(p.raw.slice(e.start,e.end),e.part.raw,'exact nested interval');
}
const original='- \\(x\\) aqui.\n- \\(y\\)\n';
const list=md.integrate(original,mathSegments(original))[0];
const nodes=list.entries.map((e,i)=>({dataset:{laMathStart:String(e.start),laMathEnd:String(e.end),latexRaw:e.part.raw},classList:{contains:()=>i===0},value:i===0?'\\(\\frac{1}{2}\\)':undefined}));
const token={dataset:{markdownRaw:original},querySelectorAll:()=>nodes};
assert.equal(serialize(token),'- \\(\\frac{1}{2}\\) aqui.\n- \\(y\\)\n');
const engines=require('../extension/vendor/render-engines.js');
assert.deepEqual(engines.normalize(),{engine:'mathjax-svg',spacing:'document',highlight:false});
assert.deepEqual(engines.normalize({engine:'invalid',spacing:'invalid',highlight:1}),engines.defaults);
assert.deepEqual(engines.normalize({engine:'katex-html',spacing:'wide',highlight:true}),{engine:'katex-html',spacing:'wide',highlight:true});
let options,called=0;
globalThis.LatexAnywhereKaTeX={render:(source,target,opts)=>{called++;options=opts;}};
globalThis.LatexAnywhereKaTeXAssets={installFonts:()=>{}};
const target={dataset:{}};
assert.equal(engines.render('x',target,{displayMode:false},'katex-mathml'),'katex-mathml');
assert.equal(options.output,'mathml');
assert.equal(engines.render('x',target,{displayMode:true},'katex-html'),'katex-html');
assert.equal(options.output,'htmlAndMathml');
assert.equal(engines.render('x',target,{},'mathjax-svg'),'katex-mathml');
assert.equal(called,3);
console.log('PASS: integrated math/Markdown roundtrips, source intervals, nested edit and engine dispatch.');
