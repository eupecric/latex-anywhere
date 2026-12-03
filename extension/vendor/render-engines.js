/* Synchronous render adapters for the editable-preview lifecycle. */
(() => {
  'use strict';
  const KEY='latex-anywhere-rendering-v1';
  const defaults=Object.freeze({engine:'mathjax-svg',spacing:'document',highlight:false});
  function normalize(value) {
    return {
      engine:['mathjax-svg','katex-html','katex-mathml'].includes(value?.engine)?value.engine:defaults.engine,
      spacing:['compact','document','wide'].includes(value?.spacing)?value.spacing:defaults.spacing,
      highlight:value?.highlight===true
    };
  }
  const ready=Promise.resolve(globalThis.MathJax?.startup?.promise).then(()=>typeof globalThis.MathJax?.tex2svg==='function',()=>false);
  function svg(source,display) {
    const mj=globalThis.MathJax;
    if(typeof mj?.tex2svg!=='function') return null;
    // Conversion never scans the document. Disable cross-expression state and
    // reject any unexpected output before attaching it to the extension UI.
    if(source.length>16384) throw new Error('Expressão muito longa');
    mj.texReset?.();
    const node=mj.tex2svg(source,{display,em:16,ex:8,containerWidth:1280});
    if(node.querySelector('[data-mml-node="merror"]')) throw new Error(node.textContent||'LaTeX inválido');
    const graphic=node.querySelector('svg');
    if(!graphic) throw new Error('Saída SVG indisponível');
    const allowed=new Set(['svg','g','path','rect','line','text','tspan','title','desc','defs','polygon','polyline','circle','ellipse']);
    for(const child of [graphic,...graphic.querySelectorAll('*')]) {
      if(child.namespaceURI!=='http://www.w3.org/2000/svg'||!allowed.has(child.localName)) throw new Error('Elemento SVG não permitido');
      for(const attr of [...child.attributes]) {
        if(/^on/i.test(attr.name)||/^(?:href|xlink:href|src)$/i.test(attr.name)||
           /url\s*\(|@import|expression\s*\(/i.test(attr.value)) throw new Error('Atributo SVG não permitido');
      }
    }
    // Standalone SVG preserves its intrinsic baseline and scales with the
    // surrounding text. Do not attach the MathJax menu or host stylesheet.
    graphic.setAttribute('role','img');
    graphic.setAttribute('aria-label',source);
    graphic.style.overflow='visible';
    return graphic;
  }
  function render(source,target,options,engine) {
    const selected=normalize({engine}).engine;
    if(selected==='mathjax-svg') {
      const graphic=svg(source,options.displayMode);
      if(graphic) {
        target.replaceChildren(graphic);
        target.dataset.renderEngine='mathjax-svg';
        return 'mathjax-svg';
      }
    }
    const html=selected==='katex-html'&&globalThis.LatexAnywhereKaTeXAssets;
    if(html) globalThis.LatexAnywhereKaTeXAssets.installFonts();
    const actual=html?'katex-html':'katex-mathml';
    globalThis.LatexAnywhereKaTeX.render(source.replace(/\\centernot(?=\\[A-Za-z]+)/g,'\\not'),target,{...options,output:html?'htmlAndMathml':'mathml'});
    target.dataset.renderEngine=actual;
    return actual;
  }
  const api={KEY,defaults,normalize,ready,render};
  globalThis.LatexAnywhereRender=api;
  if(typeof module!=='undefined'&&module.exports) module.exports=api;
})();
