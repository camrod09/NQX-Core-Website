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

/* Blend header colours continuously as the section boundary approaches. */
(() => {
  const header=document.querySelector('.home .site-header');
  if(!header)return;
  const sections=[...document.querySelectorAll('.home main > section,.home > .footer')];
  if(!sections.length)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const toneOf=section=>section.id==='hero'?'hero':section.id==='vision'?'paper':
    section.classList.contains('pipeline')||section.classList.contains('footer')?'plum':
    section.id==='collaboration'?'gradient':'white';
  const backgrounds={hero:'transparent',paper:'var(--paper)',white:'var(--surface)',plum:'var(--plum)',gradient:'var(--gradient)'};
  const set=(key,value)=>{if(header.style.getPropertyValue(key)!==value)header.style.setProperty(key,value);};
  const clamp=t=>Math.max(0,Math.min(1,t));
  function update(){
    const bounds=header.getBoundingClientRect(),edge=bounds.bottom;
    const rects=sections.map(el=>el.getBoundingClientRect());
    let index=rects.findIndex(rect=>rect.bottom>edge+.5);
    if(index<0)index=sections.length-1;
    const next=Math.min(index+1,sections.length-1);
    const currentTone=toneOf(sections[index]),nextTone=toneOf(sections[next]);
    const distance=Math.max(0,rects[index].bottom-edge);
    const span=Math.min(220,Math.max(120,bounds.height*2.25));
    const t=next===index||reduced.matches?0:clamp(1-distance/span);
    const blend=t*t*(3-2*t);
    const darkA=currentTone==='plum'?1:0,darkB=nextTone==='plum'?1:0;
    const light=darkA+(darkB-darkA)*blend;
    function surface(key,tone,rect){
      set('--nav-'+key,backgrounds[tone]);
      set('--nav-'+key+'-height',tone==='gradient'?rect.height+'px':'100%');
      set('--nav-'+key+'-y',tone==='gradient'?Math.min(0,rect.top-bounds.top)+'px':'0px');
    }
    surface('base',currentTone,rects[index]);
    surface('next',nextTone,rects[next]);
    // A transparent incoming hero must fade the outgoing surface as well.
    // In normal document order the hero is first; this also handles reverse scroll.
    set('--nav-blend',blend.toFixed(4));
    set('--nav-light',light.toFixed(4));
    const ink=Math.round(17+238*light);
    set('--nav-ink','rgb('+ink+','+ink+','+ink+')');
    if(header.dataset.tone!==currentTone)header.dataset.tone=currentTone;
  }
  window.addEventListener('scroll',update,{passive:true});
  window.addEventListener('resize',update,{passive:true});
  window.addEventListener('pageshow',update);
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
  let locked = false, releaseTimer = 0, earliestRelease = 0, animationFrame = null;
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
    locked=true;
    if(animationFrame!==null)cancelAnimationFrame(animationFrame);
    const from=window.scrollY,delta=top-from;
    if(reduced.matches){
      window.scrollTo({top,behavior:'instant'});
      earliestRelease=performance.now()+150;
      prolongLock();return;
    }
    // One continuous eased glide, with a soft start and exact landing.
    const duration=Math.min(1050,Math.max(750,Math.abs(delta)*.5+350));
    const begin=performance.now();
    earliestRelease=begin+duration+90;
    function tick(now){
      const t=Math.min(1,Math.max(0,(now-begin)/duration));
      const eased=t*t*t*(10+t*(-15+6*t));
      window.scrollTo({top:from+delta*eased,behavior:'instant'});
      if(t<1)animationFrame=requestAnimationFrame(tick);
      else{animationFrame=null;window.scrollTo({top,behavior:'instant'});prolongLock();}
    }
    animationFrame=requestAnimationFrame(tick);
    prolongLock();
  }
  // Use the same eased section navigation for the hero technology link.
  const technologyLink=document.querySelector('.hero-copy a[href="#pipeline"]');
  if(technologyLink)technologyLink.addEventListener('click',event=>{
    if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    const index=sections.findIndex(section=>section.id==='pipeline');
    if(index<0)return;
    event.preventDefault();
    if(location.hash!=='#pipeline')history.pushState(null,'','#pipeline');
    jump(positions()[index]);
  });
  const enquiryLink=document.querySelector('#collaboration a[href="#contact-form"]');
  if(enquiryLink)enquiryLink.addEventListener('click',event=>{
    if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    const index=sections.findIndex(section=>section.id==='contact-form');
    if(index<0)return;
    event.preventDefault();
    if(location.hash!=='#contact-form')history.pushState(null,'','#contact-form');
    jump(positions()[index]);
  });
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
  window.addEventListener('pagehide',()=>{clearTimeout(releaseTimer);if(animationFrame!==null)cancelAnimationFrame(animationFrame);animationFrame=null;locked=false;});
})();

/* Clinical gap: continuous horizontal swipes with manual controls and automatic playback. */
(() => {
 const deck=document.querySelector('[data-gap-deck]');
 if(!deck)return;
 const stage=deck.querySelector('.gap-stage');
 const cards=[...deck.querySelectorAll('[data-gap-card]')];
 const dots=[...deck.querySelectorAll('[data-gap-dot]')];
 const previous=deck.querySelector('[data-gap-prev]'),next=deck.querySelector('[data-gap-next]');
 if(!stage||cards.length<2||dots.length!==cards.length||!previous||!next)return;
 const dwell=5000,duration=620,reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let current=0,timer=null,inView=false,transition=null,gesture=null,suppressClick=false;
 const mod=n=>(n+cards.length)%cards.length;
 function sync(keep=-1){
   cards.forEach((card,i)=>{
     card.hidden=i!==current&&i!==keep;
     card.inert=i!==current;
     if(i===current)card.removeAttribute('aria-hidden');else card.setAttribute('aria-hidden','true');
   });
   dots.forEach((dot,i)=>{
     dot.classList.toggle('is-active',i===current);
     if(i===current)dot.setAttribute('aria-current','true');else dot.removeAttribute('aria-current');
   });
 }
 function stop(){if(timer!==null)clearTimeout(timer);timer=null;}
 function allowed(){return inView&&!document.hidden&&!reduced.matches&&!gesture&&!deck.querySelector(':focus-visible')&&!deck.querySelector('.gap-card a:hover');}
 function schedule(){
   stop();
   if(allowed()&&!transition)timer=setTimeout(()=>{timer=null;if(allowed())move(1,true);},dwell);
 }
 function settle(){
   const old=transition;transition=null;
   if(old)old.animations.forEach(animation=>animation.cancel());
   stage.classList.remove('gap-sliding');sync();
 }
 function select(target,direction=1,automatic=false){
   stop();if(transition)settle();
   target=mod(target);
   if(target===current){schedule();return;}
   const old=current;current=target;
   stage.setAttribute('aria-live',automatic?'off':'polite');
   if(reduced.matches||typeof cards[old].animate!=='function'){sync();schedule();return;}
   stage.classList.add('gap-sliding');sync(old);
   const outgoing=cards[old],incoming=cards[current];
   const options={duration,easing:'cubic-bezier(.32,.72,.23,1)',fill:'both'};
   const offset=direction<0?-100:100;
   const animations=[
    outgoing.animate([{transform:'translate3d(0,0,0)'},{transform:'translate3d('+(-offset)+'%,0,0)'}],options),
    incoming.animate([{transform:'translate3d('+offset+'%,0,0)'},{transform:'translate3d(0,0,0)'}],options)
   ];
   const state={animations};transition=state;
   Promise.allSettled(animations.map(a=>a.finished)).then(()=>{
     if(transition!==state)return;
     settle();schedule();
   });
 }
 function move(direction,automatic=false){select(current+direction,direction,automatic);}
 previous.addEventListener('click',()=>move(-1));
 next.addEventListener('click',()=>move(1));
 dots.forEach((dot,i)=>dot.addEventListener('click',()=>{
   const forward=mod(i-current);select(i,forward<=cards.length/2?1:-1);
 }));
 deck.addEventListener('keydown',event=>{if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();move(event.key==='ArrowRight'?1:-1);}});
 stage.addEventListener('pointerdown',event=>{
   if(event.pointerType==='mouse'||event.target.closest('a')||!event.isPrimary)return;
   gesture={id:event.pointerId,x:event.clientX,y:event.clientY};stop();
 });
 stage.addEventListener('pointerup',event=>{
   if(!gesture||gesture.id!==event.pointerId)return;
   const dx=event.clientX-gesture.x,dy=event.clientY-gesture.y;gesture=null;
   if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.25){
     suppressClick=true;setTimeout(()=>{suppressClick=false;},350);move(dx<0?1:-1);
   }else schedule();
 });
 stage.addEventListener('pointercancel',()=>{gesture=null;schedule();});
 stage.addEventListener('click',event=>{if(suppressClick){event.preventDefault();event.stopImmediatePropagation();suppressClick=false;}},true);
 deck.addEventListener('pointerover',event=>{if(event.target.closest('.gap-card a'))stop();});
 deck.addEventListener('pointerout',event=>{if(event.target.closest('.gap-card a'))queueMicrotask(schedule);});
 deck.addEventListener('focusin',schedule);
 deck.addEventListener('focusout',()=>queueMicrotask(schedule));
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&transition)settle();schedule();});
 reduced.addEventListener('change',()=>{if(reduced.matches&&transition)settle();schedule();});
 sync();deck.dataset.ready='true';
 if(typeof IntersectionObserver==='function'){
   const observer=new IntersectionObserver(entries=>{inView=entries[0].isIntersecting&&entries[0].intersectionRatio>=.35;if(!inView&&transition)settle();schedule();},{threshold:[0,.35]});
   observer.observe(deck);
 }else{inView=true;schedule();}
})();
