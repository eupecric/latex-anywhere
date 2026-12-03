/* Local source-coordinate mapping for the non-interactive mirrored caret. */
(() => {
  'use strict';
  const KEY='latex-anywhere-mirror-caret-v1';
  const ZWSP='\u200b';
  const normal=s=>String(s).replaceAll('\u00a0',' ');
  const blocks=new Set(['P','DIV','LI','H1','H2','H3','H4','H5','H6','BLOCKQUOTE','PRE']);
  const isText=n=>n?.nodeType===3;
  const isElement=n=>n?.nodeType===1;
  const isBlock=n=>isElement(n)&&blocks.has(n.tagName);
  function richMap(root,mode) {
    let source='';
    const offsets=new Map();
    function visit(node) {
      if(isText(node)) {
        const value=node.nodeValue||'';
        const start=source.length;
        offsets.set(node,Array.from({length:value.length+1},(_,i)=>start+i));
        source+=value;return;
      }
      if(!isElement(node))return;
      const children=[...node.childNodes];
      const boundaries=[source.length];
      offsets.set(node,boundaries);
      if(node.tagName==='BR') {
        const siblings=[...node.parentNode.childNodes].filter(n=>!isText(n)||n.nodeValue!=='');
        const last=siblings[siblings.length-1]===node;
        const previous=siblings[siblings.length-2];
        const sentinel=last&&(siblings.length===1||previous?.nodeName==='BR'||mode==='trim-final');
        if(!sentinel)source+='\n';
        return;
      }
      let previous=null;
      for(const child of children) {
        const skip=mode==='paragraphs'&&node===root&&isText(child)&&!child.nodeValue.trim();
        if(skip) offsets.set(child,Array(child.nodeValue.length+1).fill(source.length));
        else {
          if(previous&&(isBlock(previous)||isBlock(child))&&(mode!=='literal'))source+='\n';
          visit(child);previous=child;
        }
        boundaries.push(source.length);
      }
    }
    visit(root);
    return {source,offsets};
  }
  function richOffset(root,node,offset,expected) {
    if(!root||!node||!(root===node||root.contains(node)))return null;
    for(const mode of ['paragraphs','blocks','trim-final','literal']) {
      const map=richMap(root,mode);
      if(map.source!==expected)continue;
      const value=map.offsets.get(node)?.[offset];
      if(Number.isInteger(value))return value;
    }
    // Unsupported rich layouts are deliberately not guessed: the visible
    // indicator must never imply a different source position.
    return null;
  }
  function hostOffset(target,source,selection) {
    if(!target)return null;
    if(target.matches('input,textarea')) {
      const start=target.selectionStart,end=target.selectionEnd;
      return Number.isInteger(start)&&start===end&&start>=0&&start<=source.length?start:null;
    }
    if(!selection?.isCollapsed)return null;
    return richOffset(target,selection.focusNode,selection.focusOffset,source);
  }
  function textPoint(node,index) {
    const value=node.nodeValue||'';
    let at=0,logical=0;
    while(at<value.length&&(logical<index||value[at]===ZWSP)) {
      if(value[at]!==ZWSP)logical++;
      at++;
    }
    return {kind:'text',node,offset:at};
  }
  function atomicPoint(node,offset,length,kind='math') {
    const inside=offset>0&&offset<length;
    return {kind:inside?kind:'boundary',node,side:offset>length/2?'end':'start',active:inside&&kind==='math'};
  }
  // Map rendered Markdown leaves back to the exact raw source where possible.
  // Explicit nested-math ranges act as anchors; a two-sided alignment rejects
  // ambiguous matches (e.g. text repeated in a hidden link destination).
  const markdownCache=new WeakMap();
  function markdownLeaves(root,raw) {
    const cached=markdownCache.get(root);
    if(cached?.raw===raw)return cached.leaves;
    const leaves=[];
    function walk(node) {
      if(isText(node)) {
        if(node.nodeValue)leaves.push({node,text:node.nodeValue});
        return;
      }
      if(!isElement(node))return;
      if(node.classList.contains('la-math-token')) {
        const start=Number(node.dataset.laMathStart),end=Number(node.dataset.laMathEnd);
        if(Number.isInteger(start)&&Number.isInteger(end)&&start>=0&&end>start&&end<=raw.length&&raw.slice(start,end)===node.dataset.latexRaw)
          leaves.push({node,start,end,math:true});
        return;
      }
      for(const child of node.childNodes)walk(child);
    }
    for(const child of root.childNodes)walk(child);
    let from=0;
    for(const leaf of leaves) {
      if(leaf.math){from=leaf.end;continue;}
      const start=raw.indexOf(leaf.text,from);
      if(start>=0){leaf.forward=start;from=start+leaf.text.length;}
    }
    let to=raw.length;
    for(let i=leaves.length-1;i>=0;i--) {
      const leaf=leaves[i];
      if(leaf.math){to=leaf.start;continue;}
      if(to<leaf.text.length)continue;
      const start=raw.lastIndexOf(leaf.text,to-leaf.text.length);
      if(start>=0){leaf.backward=start;to=start;}
    }
    const mapped=leaves.filter(leaf=>leaf.math||(leaf.forward!==undefined&&leaf.forward===leaf.backward)).map(leaf=>leaf.math?leaf:{node:leaf.node,start:leaf.forward,end:leaf.forward+leaf.text.length});
    markdownCache.set(root,{raw,leaves:mapped});return mapped;
  }
  function markdownPoint(node,raw,offset) {
    const leaves=markdownLeaves(node,raw);
    const exact=leaves.find(l=>offset>=l.start&&offset<=l.end);
    if(exact)return exact.math?atomicPoint(exact.node,offset-exact.start,exact.end-exact.start):textPoint(exact.node,offset-exact.start);
    // Hidden syntax (list markers, delimiters, URLs) has no rendered glyph.
    // Use the nearest mapped boundary, or the containing token as a fallback.
    let nearest=null,distance=Infinity;
    for(const leaf of leaves)for(const edge of ['start','end']) {
      const d=Math.abs(offset-leaf[edge]);
      if(d<distance){distance=d;nearest={leaf,edge};}
    }
    if(nearest) {
      const {leaf,edge}=nearest;
      const point=leaf.math?atomicPoint(leaf.node,edge==='start'?0:leaf.end-leaf.start,leaf.end-leaf.start):textPoint(leaf.node,edge==='start'?0:leaf.end-leaf.start);
      return {...point,approximate:true};
    }
    return {...atomicPoint(node,offset,raw.length,'markdown'),approximate:true};
  }
  function locate(root,source,offset) {
    if(!Number.isInteger(offset)||offset<0||offset>source.length)return null;
    let at=0,chosen=null;
    for(const node of root.childNodes) {
      let raw,point;
      if(isText(node)) {
        raw=(node.nodeValue||'').replaceAll(ZWSP,'');
        point=n=>textPoint(node,n);
      } else if(isElement(node)&&node.classList.contains('la-math-token')) {
        raw=node.dataset.latexRaw||'';
        point=n=>atomicPoint(node,n,raw.length);
      } else if(isElement(node)&&node.classList.contains('la-markdown-token')) {
        raw=node.dataset.markdownRaw||'';
        point=n=>markdownPoint(node,raw,n);
      } else return null;
      if(normal(source.slice(at,at+raw.length))!==normal(raw))return null;
      if(offset>=at&&offset<=at+raw.length) {
        // Prefer literal text at a shared boundary; prefer the interior of a
        // formula when the source caret is actually within its delimiters.
        if(!chosen||offset>at&&offset<at+raw.length||isText(node)&&raw.length&&offset===at)
          chosen=point(offset-at);
      }
      at+=raw.length;
    }
    if(at!==source.length)return null;
    return chosen||(source.length===0?{kind:'empty',node:root}:null);
  }
  const rect=(left,top,height)=>({left,top,height});
  function geometry(point,root) {
    if(!point)return null;
    const style=getComputedStyle(root),lineHeight=parseFloat(style.lineHeight)||parseFloat(style.fontSize)*1.4||20;
    if(point.kind==='empty') {
      const box=root.getBoundingClientRect();
      return rect(box.left+root.clientLeft+parseFloat(style.paddingLeft),box.top+root.clientTop+parseFloat(style.paddingTop),lineHeight);
    }
    if(point.kind==='text') {
      const range=document.createRange(),value=point.node.nodeValue||'';
      range.setStart(point.node,point.offset);range.collapse(true);
      const box=range.getBoundingClientRect();
      if(box.height>0&&Number.isFinite(box.left))return rect(box.left,box.top,box.height);
      if(point.offset<value.length) {
        range.setEnd(point.node,point.offset+1);
        const next=range.getBoundingClientRect();
        if(next.height>0)return rect(next.left,next.top,next.height);
      }
      if(point.offset>0) {
        range.setStart(point.node,point.offset-1);range.setEnd(point.node,point.offset);
        const prev=range.getBoundingClientRect();
        if(prev.height>0)return rect(prev.right,prev.top,prev.height);
      }
      return null;
    }
    const node=point.node;
    // Display-math tokens fill an entire row. Measure the glyphs themselves,
    // not the full-width wrapper, for a meaningful formula boundary.
    const engine=node.dataset?.renderEngine;
    const graphic=(engine==='katex-html'?node.querySelector?.('.katex-html'):engine==='mathjax-svg'?node.querySelector?.('svg'):node.querySelector?.('math'))||node.querySelector?.('.katex-html,svg,math')||node;
    const boxes=[...graphic.getClientRects()].filter(b=>b.height>0);
    const box=point.side==='end'?boxes[boxes.length-1]:boxes[0];
    if(!box)return null;
    const height=Math.min(box.height,lineHeight*1.25);
    return rect(point.side==='end'?box.right:box.left,box.top+(box.height-height)/2,height);
  }
  const api={KEY,richOffset,hostOffset,locate,geometry};
  globalThis.LatexAnywherePreviewCaret=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();
