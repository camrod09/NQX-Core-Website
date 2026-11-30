'use strict';
(() => {
  const dialog=document.querySelector('#site-menu');
  const opener=document.querySelector('.menu-toggle');
  if(dialog && opener){
    const close=dialog.querySelector('.menu-close');
    opener.addEventListener('click',()=>{if(!dialog.open){dialog.showModal();opener.setAttribute('aria-expanded','true');close.focus();}});
    close.addEventListener('click',()=>dialog.close());
    dialog.addEventListener('close',()=>{opener.setAttribute('aria-expanded','false');opener.focus();});
    dialog.querySelectorAll('nav a').forEach(a=>a.addEventListener('click',()=>dialog.close()));
  }
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  document.querySelectorAll('[data-carousel]').forEach(carousel=>{
    const track=carousel.querySelector('.carousel-track'), prev=carousel.querySelector('[data-prev]'), next=carousel.querySelector('[data-next]'), count=carousel.querySelector('.carousel-count');
    const items=[...track.children];
    const step=()=>items.length>1?items[1].offsetLeft-items[0].offsetLeft:track.clientWidth;
    function sync(){
      const max=Math.max(0,track.scrollWidth-track.clientWidth);
      const first=Math.min(items.length,Math.max(1,Math.round(track.scrollLeft/Math.max(1,step()))+1));
      const last=Math.min(items.length,Math.max(first,Math.floor((track.scrollLeft+track.clientWidth+2)/Math.max(1,step()))+1));
      prev.disabled=track.scrollLeft<=2;
      next.disabled=track.scrollLeft>=max-2;
      const visible=first===last?String(first):first+'–'+last;
      count.textContent=visible+' / '+items.length;
    }
    function move(dir){track.scrollBy({left:dir*step(),behavior:reduced.matches?'auto':'smooth'});}
    prev.addEventListener('click',()=>move(-1));
    next.addEventListener('click',()=>move(1));
    track.addEventListener('keydown',e=>{if(e.target!==track)return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowRight'?1:-1);}});
    track.addEventListener('scroll',sync,{passive:true});
    if(typeof ResizeObserver==='function')new ResizeObserver(sync).observe(track);else addEventListener('resize',sync);
    sync();
  });
})();

/* Synchronise navigation paint directly with scroll; no extra animation frame. */
(() => {
  const header=document.querySelector('.home .site-header');
  if(!header)return;
  const sections=[...document.querySelectorAll('.home main > section,.home > .footer')];
  const toneOf=section=>section.id==='hero'?'hero':section.id==='vision'?'paper':
    section.classList.contains('pipeline')||section.classList.contains('footer')?'plum':
    section.id==='collaboration'?'gradient':'white';
  let previousTone='';
  function update(){
    // Switch as the incoming section approaches the bar, before it lands.
    const edge=header.getBoundingClientRect().bottom+18;
    const section=sections.find(el=>el.getBoundingClientRect().bottom>edge)||sections[sections.length-1];
    if(!section)return;
    const tone=toneOf(section);
    if(tone!==previousTone){header.dataset.tone=tone;previousTone=tone;}
    if(tone==='gradient'){
      const rect=section.getBoundingClientRect();
      header.style.setProperty('--section-bg-height',rect.height+'px');
      header.style.setProperty('--section-bg-y',Math.min(0,rect.top-header.getBoundingClientRect().top)+'px');
    }
  }
  addEventListener('scroll',update,{passive:true});
  addEventListener('resize',update,{passive:true});
  addEventListener('pageshow',update);
  if(document.fonts)document.fonts.ready.then(update);
  if(typeof ResizeObserver==='function'){const observer=new ResizeObserver(update);sections.forEach(el=>observer.observe(el));}
  header.querySelectorAll('img').forEach(img=>{if(img.decode)img.decode().catch(()=>{});});
  update();
})();
/* One wheel gesture always advances one desktop homepage section.
   Do not intercept small/touch layouts, browser zoom, or horizontal gestures. */
(() => {
  if (!document.body.classList.contains('home')) return;
  const header = document.querySelector('.site-header');
  const sections = [...document.querySelectorAll('main > section, body > .footer')];
  const desktop = matchMedia('(min-width: 761px) and (min-height: 650px) and (any-pointer: fine)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (!header || sections.length < 2) return;
  let locked = false, releaseTimer = 0, earliestRelease = 0;
  const epsilon = 6;
  function positions() {
    const y = window.scrollY;
    const offset = header.getBoundingClientRect().height;
    const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    return sections.map((section,i) => i===0 ? 0 :
      Math.min(max,Math.max(0,section.getBoundingClientRect().top+y-offset)));
  }
  function prolongLock() {
    clearTimeout(releaseTimer);
    releaseTimer = setTimeout(() => { locked = false; }, Math.max(170,earliestRelease-performance.now()));
  }
  function jump(top) {
    locked = true;
    earliestRelease = performance.now() + (reduced.matches ? 150 : 540);
    window.scrollTo({top,behavior:reduced.matches?'instant':'smooth'});
    prolongLock();
  }
  window.addEventListener('wheel', event => {
    if (!desktop.matches || event.defaultPrevented || !event.cancelable || event.ctrlKey || event.metaKey || event.shiftKey || !event.deltaY) return;
    if (Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
    if (document.querySelector('dialog[open]')) return;
    if (event.target instanceof Element && event.target.closest('textarea,select,input,[contenteditable="true"]')) return;
    if (locked) { event.preventDefault(); prolongLock(); return; }
    const points = positions(), y = window.scrollY, down = event.deltaY > 0;
    // Use the section immediately before/after the current viewport, regardless
    // of its actual height. No normal-scroll exception for intermediate sections.
    let next = -1;
    if (down) next = points.findIndex(p => p > y+epsilon);
    else for(let i=points.length-1;i>=0;i--) {if(points[i]<y-epsilon){next=i;break;}}
    if (next<0) return;
    event.preventDefault();
    jump(points[next]);
  },{passive:false});
  window.addEventListener('pagehide',()=>{clearTimeout(releaseTimer);locked=false;});
})();
