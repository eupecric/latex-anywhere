(async()=>{
 const report=document.getElementById('report'),log=[];
 const check=(value,message)=>{if(!value)throw Error(message);log.push('PASS: '+message);report.textContent=log.join('\n');};
 const delay=ms=>new Promise(r=>setTimeout(r,ms));
 const press=(target,code,mods={ctrlKey:true,shiftKey:true})=>target.dispatchEvent(new KeyboardEvent('keydown',{code,key:code.startsWith('Digit')?code.slice(5):code.startsWith('Key')?code.slice(3):code,bubbles:true,composed:true,cancelable:true,...mods}));
 const right=node=>node.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,composed:true}));
 try{
  await delay(300);
  const host=document.getElementById('latex-anywhere-root'),root=host?.shadowRoot;
  check(root,'extension initialized');
  const site=document.getElementById('site');
  site.focus();site.value='start \\(x\\)';site.dispatchEvent(new Event('input',{bubbles:true}));await delay(200);
  const toolbar=root.querySelector('.la-toolbar'),peek=root.querySelector('.la-peek'),modal=root.querySelector('.la-backdrop'),manager=root.querySelector('.la-kbwindow');
  const menu=root.querySelector('[aria-label="Ocultar LaTeX Anywhere"]'),minMenu=root.querySelector('[aria-label="Minimizar LaTeX Anywhere"]');
  const btn=(parent,text)=>[...parent.querySelectorAll('button')].find(b=>b.textContent.trim()===text);
  const shown=node=>!node.classList.contains('la-hidden');
  right(btn(toolbar,'Editor'));
  check(shown(manager)&&manager.querySelector('select').value==='toolbar:editor','right click editor preselects action');
  check(manager.querySelector('optgroup[label="Barra principal e visibilidade"]')?.children.length===15,'all toolbar controls available in grouped selector');
  press(btn(manager,'Pressione…'),'Digit1');
  const definitions=[
    ['Digit2','toolbar:preview'],['Digit3','toolbar:hide-menu'],['Digit4','toolbar:minimize-menu'],
    ['Digit5','toolbar:hide:tab'],['Digit6','toolbar:hide:domain'],['Digit7','toolbar:hide:global'],
    ['Digit8','toolbar:minimize:tab'],['Digit9','toolbar:minimize:domain'],['Digit0','toolbar:minimize:global'],
    ['KeyK','toolbar:maximize'],['KeyY','toolbar:corner:top-left']
  ];
  for(const [code,action] of definitions){
    btn(manager,'+ Novo atalho').click();
    const row=[...manager.querySelectorAll('.la-kbrow')].at(-1);
    const sel=row.querySelector('select');sel.value=action;sel.dispatchEvent(new Event('change',{bubbles:true}));
    btn(row,'Gravar teclas…').click();press(btn(row,'Pressione…'),code);
  }
  btn(manager,'Salvar').click();await delay(200);
  const layout=Object.values(globalThis.testLocalValues).find(v=>v?.keyboardBindings);
  check(layout?.keyboardBindings.length===12,'toolbar bindings persisted');
  check(btn(toolbar,'Editor').title.includes('Ctrl+Shift+1'),'toolbar hint displays assigned key');
  site.focus();press(site,'Digit1');await delay(80);
  check(shown(modal),'editor key opens from source field');
  press(root.activeElement,'Digit1');await delay(150);check(!shown(modal),'same editor key closes editor');
  check(shown(peek),'preview visible');
  press(site,'Digit2');await delay(100);check(!shown(peek),'preview key closes preview');
  press(site,'Digit2');await delay(100);check(shown(peek),'same preview key reopens preview');
  press(site,'Digit3');await delay(80);check(shown(menu)&&host.style.display!=='none','hide key opens menu only');
  press(root.activeElement,'ArrowDown',{});check(root.activeElement===btn(menu,'Ocultar neste domínio'),'menu keyboard navigation');
  press(root.activeElement,'Escape',{});check(!shown(menu)&&document.activeElement===site,'Escape closes menu and restores focus');
  press(site,'Digit4');check(shown(minMenu)&&!toolbar.classList.contains('la-mini-mode'),'minimize key opens menu only');
  press(root.activeElement,'Digit4');check(!shown(minMenu),'same menu key closes menu');
  press(site,'Digit5');await delay(100);check(host.style.display==='none'&&testTabScope().hidden,'tab hide key hides extension');
  press(site,'Digit5');await delay(150);check(host.style.display!=='none'&&!testTabScope().hidden,'tab hide key reactivates while hidden');
  press(site,'Digit6');await delay(100);check(host.style.display==='none','domain hide key hides extension');
  press(site,'Digit7');await delay(100);check(testLocalValues['latex-anywhere-visibility-v2:global-hidden']===true,'global hide key works while domain hidden');
  press(site,'Digit6');await delay(100);check(host.style.display==='none','disabling domain leaves global hiding active');
  press(site,'Digit7');await delay(150);check(host.style.display!=='none','global hide key reactivates');
  press(site,'Digit8');await delay(100);check(toolbar.classList.contains('la-mini-mode')&&testTabScope().minimized,'tab minimize key');
  const other=document.getElementById('other');
  const full=root.querySelector('.la-fulltextwindow');
  check(!shown(peek)&&!shown(modal)&&(!full||!shown(full)),'minimize immediately retracts sticky preview');
  other.focus();other.value='new \\(y^2\\)';other.dispatchEvent(new Event('input',{bubbles:true}));await delay(150);
  check(!shown(peek)&&!shown(modal),'focus and typing math in another field do not open editors');
  site.focus();site.dispatchEvent(new Event('input',{bubbles:true}));await delay(120);
  check(!shown(peek)&&!shown(modal),'returning to the original field does not reopen preview');
  press(site,'Digit2');await delay(120);check(shown(peek),'explicit preview shortcut remains available in compact mode');
  other.focus();await delay(120);check(!shown(peek),'changing field retracts explicitly opened compact preview');
  site.focus();await delay(80);
  press(site,'Digit1');await delay(100);check(shown(modal),'explicit editor shortcut remains available in compact mode');
  press(root.activeElement,'Digit1');await delay(150);check(!shown(modal)&&!shown(peek),'closing explicit editor does not reopen compact preview');
  press(site,'Digit4');check(shown(minMenu),'menu opens from compact toolbar');
  press(root.activeElement,'Escape',{});check(!shown(minMenu),'compact menu closes');
  press(site,'KeyY');check(toolbar.style.top==='12px'&&toolbar.style.left==='12px','compact corner key');
  press(site,'Digit9');await delay(100);
  press(site,'Digit0');await delay(100);check(testLocalValues['latex-anywhere-minimize-v1:global']===true,'global minimization independently set');
  press(site,'Digit8');await delay(100);check(toolbar.classList.contains('la-mini-mode')&&!testTabScope().minimized,'disabling tab leaves other minimization active');
  other.focus();await delay(120);check(!shown(peek)&&!shown(modal),'domain and global scopes also suppress automatic opening');
  site.focus();await delay(80);
  press(site,'KeyK');await delay(200);check(!toolbar.classList.contains('la-mini-mode')&&!testTabScope().minimized&&testLocalValues['latex-anywhere-minimize-v1:global']===false,'maximize clears minimizing scopes');
  check(shown(peek),'maximize restores normal sticky preview preference');
  check(site.value==='start \\(x\\)','original text untouched');
  document.body.dataset.status='pass';report.textContent+='\nALL TOOLBAR KEYBOARD CHECKS PASSED';
 }catch(e){document.body.dataset.status='fail';report.textContent+='\nFAIL: '+String(e.stack||e);}
})();
