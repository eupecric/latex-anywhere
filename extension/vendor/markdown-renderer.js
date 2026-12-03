/* LaTeX Anywhere: local, DOM-only Markdown renderer (Marked 4.0.19, MIT).
 * User HTML is always text, never injected. No external resources are loaded.
 */
(() => {
  'use strict';
  const markedApi = globalThis.marked;
  if (!markedApi?.lexer) return;
  const parserOptions = { gfm:true, breaks:false, headerIds:false, mangle:false, smartypants:false };
  const renderableInline = new Set(['strong','em','del','codespan','link','image','br']);
  const renderableBlock = new Set(['heading','list','blockquote','code','table','hr']);
  const el = (tag, parent, content) => {
    const node = document.createElement(tag);
    if (typeof content === 'string') node.textContent = content;
    if (parent) parent.appendChild(node);
    return node;
  };
  function safeUrl(url) {
    try {
      const parsed = new URL(url, location.href);
      return ['https:','http:','mailto:'].includes(parsed.protocol) ? parsed.href : null;
    } catch { return null; }
  }
  function inlineTokens(source) {
    try { return markedApi.Lexer.lexInline(source, parserOptions); }
    catch { return [{type:'text',raw:source,text:source}]; }
  }
  function paintInline(parent, tokens) {
    for (const token of (tokens || [])) {
      switch (token.type) {
        case 'strong': paintInline(el('strong',parent),token.tokens || inlineTokens(token.text || '')); break;
        case 'em': paintInline(el('em',parent),token.tokens || inlineTokens(token.text || '')); break;
        case 'del': paintInline(el('del',parent),token.tokens || inlineTokens(token.text || '')); break;
        case 'codespan': el('code',parent,token.text || ''); break;
        case 'br': el('br',parent); break;
        case 'link': {
          const href = safeUrl(token.href || '');
          const link = href ? el('a',parent) : el('span',parent);
          if (href) { link.href=href; link.target='_blank'; link.rel='noopener noreferrer'; }
          paintInline(link,token.tokens || inlineTokens(token.text || ''));
          break;
        }
        case 'image': {
          // Do not make requests to user-supplied image URLs from a content script.
          el('span',parent,`[imagem: ${token.text || 'sem descrição'}]`);
          break;
        }
        case 'text': {
          if (token.tokens) paintInline(parent,token.tokens);
          else el('span',parent,token.text || token.raw || '');
          break;
        }
        case 'escape': el('span',parent,token.text || ''); break;
        case 'html': el('span',parent,token.raw || token.text || ''); break;
        default: el('span',parent,token.raw || token.text || '');
      }
    }
  }
  function paintBlock(parent, token) {
    switch(token.type) {
      case 'heading': paintInline(el(`h${Math.min(6,Math.max(1,token.depth || 1))}`,parent),token.tokens || inlineTokens(token.text || '')); break;
      case 'hr': el('hr',parent); break;
      case 'code': { const pre=el('pre',parent); el('code',pre,token.text || ''); break; }
      case 'blockquote': {
        const q=el('blockquote',parent);
        for (const t of token.tokens || []) paintBlock(q,t);
        break;
      }
      case 'list': {
        const list=el(token.ordered ? 'ol':'ul',parent);
        if (token.ordered && Number(token.start) > 1) list.start=Number(token.start);
        for (const item of token.items || []) {
          const li=el('li',list);
          if (item.task) { const check=el('input',li);check.type='checkbox';check.disabled=true;check.checked=!!item.checked; }
          const children=item.tokens || [];
          if (children.length) for (const child of children) paintBlock(li,child);
          else paintInline(li,inlineTokens(item.text || ''));
        }
        break;
      }
      case 'table': {
        const table=el('table',parent),head=el('thead',table),tr=el('tr',head);
        for (const c of token.header || []) paintInline(el('th',tr),inlineTokens(typeof c==='string'?c:c.text || ''));
        const body=el('tbody',table);
        for (const row of token.rows || []) {
          const r=el('tr',body);
          for (const c of row) paintInline(el('td',r),inlineTokens(typeof c==='string'?c:c.text || ''));
        }
        break;
      }
      case 'paragraph':
      case 'text': paintInline(el('p',parent),token.tokens || inlineTokens(token.text || '')); break;
      case 'space': break;
      case 'html': el('span',parent,token.raw || token.text || ''); break;
      default: el('span',parent,token.raw || token.text || '');
    }
  }
  function parts(source) {
    if (!source) return [];
    let tokens;
    try { tokens=markedApi.lexer(source,parserOptions); }
    catch { return [{kind:'text',raw:source}]; }
    const result=[];
    const addText = raw => { if (!raw) return; const last=result[result.length-1];
      if (last?.kind==='text') last.raw+=raw; else result.push({kind:'text',raw}); };
    let cursor=0;
    for (const block of tokens) {
      const raw=block.raw || '';
      if (source.slice(cursor,cursor+raw.length)!==raw) {
        // Never lose raw user content if a tokenizer normalizes line endings.
        return [{kind:'text',raw:source}];
      }
      cursor+=raw.length;
      if (renderableBlock.has(block.type)) result.push({kind:'markdown',block:true,raw,token:block});
      else if (block.type==='paragraph' || block.type==='text') {
        let innerOffset=0;
        for (const child of block.tokens || inlineTokens(raw)) {
          const part=child.raw || '';
          if (raw.slice(innerOffset,innerOffset+part.length)!==part) break;
          if (renderableInline.has(child.type)) result.push({kind:'markdown',block:false,raw:part,token:child});
          else addText(part);
          innerOffset+=part.length;
        }
        addText(raw.slice(innerOffset));
      } else addText(raw);
    }
    addText(source.slice(cursor));
    return result;
  }
  function codeRanges(source) {
    const ranges=[];
    let fence=null, at=0;
    for(const line of source.match(/.*(?:\r\n|\n|\r|$)/g)||[]) {
      if(!line) continue;
      const body=line.replace(/^(?:[ \t]*>[ \t]?)*[ \t]*(?:(?:[-+*]|\d+[.)])[ \t]+)?/,'');
      const m=/^(\x60{3,}|~{3,})([^\r\n]*)/.exec(body);
      if(fence) {
        if(m && m[1][0]===fence.char && m[1].length>=fence.length && !m[2].trim()) {
          ranges.push([fence.at,at+line.length]); fence=null;
        }
      } else if(m) fence={at,char:m[1][0],length:m[1].length};
      at+=line.length;
    }
    if(fence) ranges.push([fence.at,source.length]);
    try {
      let offset=0;
      for(const block of markedApi.lexer(source,parserOptions)) {
        const raw=block.raw||'';
        if(source.slice(offset,offset+raw.length)!==raw) break;
        if(block.type==='code') ranges.push([offset,offset+raw.length]);
        offset+=raw.length;
      }
    } catch {}
    const inRange=i=>ranges.find(([a,b])=>i>=a&&i<b);
    const escaped=i=>{let n=0;while(i>0&&source[--i]==='\\')n++;return n%2===1;};
    const runs=[...source.matchAll(/\x60+/g)];
    for(let i=0;i<runs.length;i++) {
      const open=runs[i];
      if(inRange(open.index)||escaped(open.index)) continue;
      for(let j=i+1;j<runs.length;j++) {
        const close=runs[j];
        if(inRange(close.index)) break;
        if(close[0].length===open[0].length) {
          ranges.push([open.index,close.index+close[0].length]);i=j;break;
        }
      }
    }
    return ranges;
  }
  // Mask complete math spans BEFORE lexing Markdown. Marked therefore sees
  // one continuous document, including nested lists, tables and emphasis.
  // Each mask is reversible and never stored or sent to the original field.
  function integrate(source,segments) {
    let prefix='LAQMATHTOKENQ';
    while(source.includes(prefix)) prefix+='Q';
    const lookup=new Map();
    let masked='', number=0;
    for(const part of segments) {
      if(part.kind==='math') {
        const marker=prefix+(number++)+'QEND';
        lookup.set(marker,part);
        masked+=marker;
      } else masked+=part.value;
    }
    const pattern=()=>new RegExp(prefix+'\\d+QEND','g');
    const inflate=raw=>raw.replace(pattern(),marker=>lookup.get(marker).raw);
    const result=[];
    for(const piece of parts(masked)) {
      const raw=piece.raw;
      let at=0, length=0;
      const entries=[];
      for(const match of raw.matchAll(pattern())) {
        const part=lookup.get(match[0]);
        if(!part) continue;
        const before=raw.slice(at,match.index);
        if(piece.kind==='text' && before) result.push({kind:'text',raw:before});
        length+=before.length;
        if(piece.kind==='text') result.push({...part});
        else entries.push({marker:match[0],part,start:length,end:length+part.raw.length});
        length+=part.raw.length;
        at=match.index+match[0].length;
      }
      if(piece.kind==='text') {
        if(at<raw.length) result.push({kind:'text',raw:raw.slice(at)});
      } else result.push({...piece,raw:inflate(raw),entries});
    }
    // Never silently drop bytes, even for unusual Marked normalization cases.
    if(result.map(p=>p.raw).join('')!==source) return segments.map(p=>p.kind==='math'?p:{kind:'text',raw:p.value});
    return result;
  }
  function paint(parent,piece,renderMath) {
    if (piece.block) paintBlock(parent,piece.token);
    else paintInline(parent,[piece.token]);
    if(!piece.entries?.length) return;
    const byMarker=new Map(piece.entries.map(entry=>[entry.marker,entry]));
    const pattern=new RegExp(piece.entries.map(e=>e.marker).join('|'),'g');
    const walker=document.createTreeWalker(parent,NodeFilter.SHOW_TEXT);
    const texts=[];
    while(walker.nextNode()) texts.push(walker.currentNode);
    for(const node of texts) {
      const value=node.nodeValue||'';
      let at=0;
      const fragment=document.createDocumentFragment();
      for(const match of value.matchAll(pattern)) {
        const entry=byMarker.get(match[0]);
        fragment.appendChild(document.createTextNode(value.slice(at,match.index)));
        const literal=node.parentElement?.closest('code,pre');
        const math=literal?null:renderMath?.(entry.part,entry);
        fragment.appendChild(math||document.createTextNode(entry.part.raw));
        at=match.index+match[0].length;
      }
      if(at) {
        fragment.appendChild(document.createTextNode(value.slice(at)));
        node.replaceWith(fragment);
      }
    }
    for(const link of parent.querySelectorAll('a[href]')) {
      if(piece.entries.some(e=>link.getAttribute('href').includes(e.marker))) {
        link.removeAttribute('href'); link.removeAttribute('target');
      }
    }
  }
  const api={parts,paint,codeRanges,integrate};
  globalThis.LatexAnywhereMarkdown=api;
  if (typeof module!=='undefined' && module.exports) module.exports=api;
})();
