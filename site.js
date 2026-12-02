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

/* Clinical gap: one card, side hit areas and synchronised pagination. */
(() => {
 const deck=document.querySelector('[data-gap-deck]');
 if(!deck)return;
 const cards=[...deck.querySelectorAll('[data-gap-card]')];
 const dots=[...deck.querySelectorAll('[data-gap-dot]')];
 const previous=deck.querySelector('[data-gap-prev]'),next=deck.querySelector('[data-gap-next]');
 if(cards.length<2||dots.length!==cards.length||!previous||!next)return;
 let current=0;
 function sync(){
   cards.forEach((card,i)=>{card.hidden=i!==current;});
   dots.forEach((dot,i)=>{
     dot.classList.toggle('is-active',i===current);
     if(i===current)dot.setAttribute('aria-current','true');
     else dot.removeAttribute('aria-current');
   });
 }
 function move(direction){current=(current+direction+cards.length)%cards.length;sync();}
 previous.addEventListener('click',()=>move(-1));
 next.addEventListener('click',()=>move(1));
 dots.forEach((dot,i)=>dot.addEventListener('click',()=>{current=i;sync();}));
 deck.addEventListener('keydown',event=>{if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();move(event.key==='ArrowRight'?1:-1);}});
 sync();deck.dataset.ready='true';
})();

/* Continuous product cover flow: select, drag, swipe, or use arrow keys. */
(() => {
 const root=document.querySelector('[data-pipeline-carousel]');
 if(!root)return;
 const stage=root.querySelector('[data-pipeline-stage]');
 const cards=[...root.querySelectorAll('[data-pipeline-card]')];
 const dots=[...root.querySelectorAll('[data-pipeline-dot]')];
 const announce=root.querySelector('[data-pipeline-announcement]');
 if(!stage||cards.length<2||dots.length!==cards.length)return;
 const count=cards.length,reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let position=0,selected=0,frame=null,step=160,gesture=null,suppressUntil=0;
 let autoplay=null,inView=false;
 const keyboardFocused=()=>root.matches(':focus-within')&&!!root.querySelector(':focus-visible');
 const dwell=3200;
 const mod=(n,m)=>((n%m)+m)%m;
 const relative=(index,p)=>mod(index-p+2.5,count)-2.5;
 function measure(){
   const w=stage.clientWidth||root.clientWidth;
   const cardWidth=cards[0].offsetWidth||Math.min(340,w*.76);
   // Leave six individually visible edges on wide screens; on narrow screens
   // keep the selected card readable, with neighbours peeking in at the sides.
   step=count===2?Math.min(cardWidth*1.02,Math.max(72,(w-cardWidth)*.83)):w<600?Math.max(67,w*.23):Math.min(205,Math.max(85,(w-cardWidth*.70)/5.8));
   paint();
 }
 function paint(){
   if(count===2){
     // A continuous two-card orbit: foreground card to the left of centre,
     // its companion to the right. Both swap along opposite curved paths.
     cards.forEach((card,i)=>{
       const phase=Math.PI*(i-position),front=(1+Math.cos(phase))/2,turn=Math.sin(phase);
       const x=step*(-.5*Math.cos(phase)+.78*turn),y=-18*(1-front),z=-95*(1-front);
       const scale=.87+.13*front,yaw=-16*(1-front)+11*turn;
       card.style.transform='translate3d(calc(-50% + '+x.toFixed(2)+'px),calc(-50% + '+y.toFixed(2)+'px),'+z.toFixed(2)+'px) rotateY('+yaw.toFixed(2)+'deg) scale('+scale.toFixed(4)+')';
       card.style.zIndex=String(Math.round(60+40*front+turn*.2));
       card.style.opacity=String((.76+.24*front).toFixed(3));
     });
     return;
   }
   cards.forEach((card,i)=>{
     const r=relative(i,position),a=Math.abs(r),side=Math.sign(r);
     const x=r*step,scale=1-.10*Math.min(a,3.3),yaw=-side*Math.min(a*18,43);
     const y=-Math.min(a,3)*9,z=-Math.min(a,3)*28;
     // The furthest card crosses the back of the carousel, not the foreground.
     const seam=Math.min(1,Math.max(0,Math.min(r+2.5,3.5-r)*5));
     const fade=.99-.095*Math.min(a,3.2);
     card.style.transform='translate3d(calc(-50% + '+x.toFixed(2)+'px),calc(-50% + '+y.toFixed(2)+'px),'+z.toFixed(2)+'px) rotateY('+yaw.toFixed(2)+'deg) scale('+scale.toFixed(4)+')';
     card.style.zIndex=String(Math.round(100-a*20));
     card.style.opacity=String((fade*seam).toFixed(3));
   });
 }
 function sync(index){
   selected=mod(index,count);
   cards.forEach((card,i)=>{
     const active=i===selected;
     card.dataset.selected=String(active);
   });
   dots.forEach((dot,i)=>{
     dot.classList.toggle('is-active',i===selected);
     if(i===selected)dot.setAttribute('aria-current','true');else dot.removeAttribute('aria-current');
   });
   if(announce)announce.textContent=cards[selected].getAttribute('aria-label');
 }
 function clearAutoplay(){if(autoplay!==null)clearTimeout(autoplay);autoplay=null;}
 function scheduleAutoplay(){
   clearAutoplay();
   if(!inView||document.hidden||reduced.matches||keyboardFocused()||gesture||frame!==null)return;
   autoplay=setTimeout(()=>{
     autoplay=null;
     if(inView&&!document.hidden&&!reduced.matches&&!keyboardFocused()&&!gesture&&frame===null)go(Math.round(position)+1);
   },dwell);
 }
 function go(target){
   clearAutoplay();
   if(frame!==null)cancelAnimationFrame(frame);
   const from=position,delta=target-from;
   sync(Math.round(target));
   if(reduced.matches||Math.abs(delta)<.001){position=target;paint();frame=null;scheduleAutoplay();return;}
   const start=performance.now(),duration=Math.min(1050,560+Math.abs(delta)*145);
   function tick(now){
     const t=Math.max(0,Math.min(1,(now-start)/duration)),e=t*t*t*(10+t*(-15+6*t));
     position=from+delta*e;paint();
     if(t<1)frame=requestAnimationFrame(tick);
     else{position=mod(target,count);paint();frame=null;scheduleAutoplay();}
   }
   frame=requestAnimationFrame(tick);
 }
 function select(i){
   let delta=mod(i-position+count/2,count)-count/2;
   go(position+delta);
 }
 dots.forEach((dot,i)=>dot.addEventListener('click',()=>select(i)));
 stage.addEventListener('click',event=>{
   if(performance.now()<suppressUntil){event.preventDefault();return;}
   const card=event.target.closest('[data-pipeline-card]');
   if(!card)return;
   const i=Number(card.dataset.pipelineCard);
   if(i!==selected){event.preventDefault();select(i);}
 });
 stage.addEventListener('keydown',event=>{
   if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
     event.preventDefault();go(Math.round(position)+(event.key==='ArrowRight'?1:-1));
   }
 });
 stage.addEventListener('pointerdown',event=>{
   if(event.button!==0||!event.isPrimary)return;
   clearAutoplay();
   if(frame!==null){cancelAnimationFrame(frame);frame=null;}
   gesture={id:event.pointerId,x:event.clientX,y:event.clientY,from:position,dragged:false};
 });
 stage.addEventListener('pointermove',event=>{
   if(!gesture||event.pointerId!==gesture.id)return;
   const dx=event.clientX-gesture.x,dy=event.clientY-gesture.y;
   if(!gesture.dragged){
     if(Math.abs(dx)<7||Math.abs(dx)<Math.abs(dy))return;
     gesture.dragged=true;root.dataset.dragging='true';
     stage.setPointerCapture(event.pointerId);
   }
   position=gesture.from-dx/step;paint();
 });
 function release(event){
   if(!gesture||event.pointerId!==gesture.id)return;
   const g=gesture;gesture=null;root.dataset.dragging='false';
   if(g.dragged){
     suppressUntil=performance.now()+300;
     const dx=event.clientX-g.x;
     let target=Math.round(position);
     if(Math.abs(dx)>25&&target===Math.round(g.from))target+=dx<0?1:-1;
     go(target);
   }else if(Math.abs(position-Math.round(position))>.01)go(Math.round(position));
   else scheduleAutoplay();
 }
 stage.addEventListener('pointerup',release);
 stage.addEventListener('pointercancel',event=>{
   if(gesture&&event.pointerId===gesture.id){gesture=null;root.dataset.dragging='false';go(Math.round(position));}
 });
 stage.addEventListener('lostpointercapture',event=>{
   if(gesture&&event.pointerId===gesture.id){gesture=null;root.dataset.dragging='false';go(Math.round(position));}
 });
 stage.addEventListener('wheel',event=>{
   if(Math.abs(event.deltaX)<=Math.abs(event.deltaY)||Math.abs(event.deltaX)<18)return;
   if(!event.cancelable)return;
   event.preventDefault();
   if(frame===null)go(Math.round(position)+(event.deltaX>0?1:-1));
 },{passive:false});
 // Hover and mouse-click focus do not stop automatic rotation.
 root.addEventListener('focusin',scheduleAutoplay);
 root.addEventListener('focusout',()=>{queueMicrotask(scheduleAutoplay);});
 window.addEventListener('pointerup',release);
 window.addEventListener('pointercancel',event=>{
   if(gesture&&event.pointerId===gesture.id){gesture=null;root.dataset.dragging='false';go(Math.round(position));}
 });
 document.addEventListener('visibilitychange',scheduleAutoplay);
 reduced.addEventListener('change',scheduleAutoplay);
 function checkVisibility(){
   const rect=stage.getBoundingClientRect();
   const visibleHeight=Math.max(0,Math.min(rect.bottom,window.innerHeight)-Math.max(rect.top,0));
   inView=rect.height>0&&visibleHeight>=Math.min(rect.height*.25,window.innerHeight*.25);
   if(!inView)clearAutoplay();else if(autoplay===null)scheduleAutoplay();
 }
 root.dataset.ready='true';sync(0);measure();
 if(typeof IntersectionObserver==='function'){
   new IntersectionObserver(checkVisibility,{threshold:[0,.25,.5,1]}).observe(stage);
 }else window.addEventListener('scroll',checkVisibility,{passive:true});
 checkVisibility();
 if(typeof ResizeObserver==='function')new ResizeObserver(measure).observe(stage);
 else window.addEventListener('resize',measure,{passive:true});
})();
