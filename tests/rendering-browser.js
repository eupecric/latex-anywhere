/* Browser smoke test, no external dependencies or network access. */
(async()=>{
  'use strict';
  const report=document.getElementById('report');
  const output=[];
  const log=message=>{output.push(message);report.textContent=output.join('\n');};
  const check=(value,message)=>{if(!value)throw Error(message);log('PASS: '+message);};
  try {
    const engines=globalThis.LatexAnywhereRender;
    check(await engines.ready,'MathJax startup completed');
    const root=document.getElementById('fixture').attachShadow({mode:'open'});
    const css=document.createElement('style');
    css.textContent=globalThis.LatexAnywhereKaTeXAssets.css;
    root.append(css);
    const samples=[
      ['\\frac{1}{2}+\\pi',false],
      ['\\boxed{\\sqrt[3]{x^2+1}}',true],
      ['\\mathbb{R}\\setminus\\mathbb{Q}',false],
      ['\\begin{align}x&=1\\\\y&=2\\end{align}',true],
      ['\\theta(2^k)=2\\pi\\left(1-\\frac{1}{2^k}\\right)',true],
      ['\\text{a formula }\\abs{x}',false],
      ['a\\centernot\\implies b',false]
    ];
    for(const [source,displayMode] of samples) {
      const target=document.createElement('span');root.append(target);
      const result=engines.render(source,target,{displayMode,throwOnError:true,trust:false},'mathjax-svg');
      check(result==='mathjax-svg'&&target.querySelector('svg path'),'MathJax SVG '+source);
      check(!target.querySelector('script,foreignObject,a,image,use'),'No unsafe or external SVG element');
    }
    const html=document.createElement('span');root.append(html);
    check(engines.render('\\frac{a}{b}',html,{throwOnError:true},'katex-html')==='katex-html','KaTeX HTML adapter');
    await document.fonts.ready;
    check(html.querySelector('.katex-html .mfrac'),'KaTeX HTML DOM');
    check(document.fonts.check('16px LA_KaTeX_Main'),'Local KaTeX fonts loaded');
    check(getComputedStyle(html.querySelector('.base')).display==='inline-block','KaTeX CSS inside Shadow DOM');
    const mml=document.createElement('span');root.append(mml);
    check(engines.render('x^2',mml,{throwOnError:true},'katex-mathml')==='katex-mathml'&&mml.querySelector('math'),'Legacy MathML');
    const raw='- \\(x\\) aqui.\n- \\(y\\), depois.\n';
    const segments=[{kind:'text',value:'- '},{kind:'math',raw:'\\(x\\)',value:'x',display:false},{kind:'text',value:' aqui.\n- '},{kind:'math',raw:'\\(y\\)',value:'y',display:false},{kind:'text',value:', depois.\n'}];
    const md=globalThis.LatexAnywhereMarkdown;
    const parts=md.integrate(raw,segments);
    check(parts.length===1&&parts[0].token.type==='list','One integrated Markdown list');
    const list=document.createElement('div');root.append(list);
    md.paint(list,parts[0],part=>{
      const node=document.createElement('span');engines.render(part.value,node,{displayMode:false},'mathjax-svg');return node;
    });
    check(list.querySelectorAll('li').length===2&&list.querySelectorAll('li svg').length===2,'Both SVG formulas remain inside list items');
    check(list.querySelectorAll('li')[1].textContent.includes(', depois.'),'Punctuation remains in second list item');
    document.body.dataset.status='pass';log('ALL BROWSER CHECKS PASSED');
  } catch(error) {
    document.body.dataset.status='fail';log('FAIL: '+String(error.stack||error));
  }
})();
