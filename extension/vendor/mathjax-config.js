/* MathJax 3.2.2: local SVG conversion only; never typeset the host page. */
globalThis.MathJax = {
  loader: {
    paths: { mathjax: chrome.runtime.getURL('vendor') },
    load: [],
    require: () => { throw new Error('Dynamic MathJax loading is disabled'); }
  },
  startup: { typeset: false },
  options: { enableMenu: false },
  svg: { fontCache: 'none' },
  tex: {
    packages: ['base','ams','newcommand','configmacros','boldsymbol','cancel','color','mathtools','textmacros','braket','cases','extpfeil','gensymb','mhchem','unicode','upgreek'],
    tags: 'none',
    maxBuffer: 16384,
    maxMacros: 500,
    macros: {
      sfrac: ['{}^{#1}\\! / \\! {}_{#2}',2],
      abs: ['\\left|#1\\right|',1],
      norm: ['\\left\\lVert#1\\right\\rVert',1],
      degree: '{}^\\circ',
      centernot: '\\not'
    },
    formatError: (_jax,error) => { throw error; }
  }
};
