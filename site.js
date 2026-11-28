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

/* Match the sticky header to the active section, including snap-scroll landings. */
(() => {
  const header=document.querySelector('.home .site-header');
  if(!header)return;
  const sections=[...document.querySelectorAll('.home main > section,.home > .footer')];
  let scheduled=false;
  function update(){
    scheduled=false;
    const edge=header.getBoundingClientRect().bottom+1;
    const section=sections.find(el=>el.getBoundingClientRect().bottom>edge)||sections[sections.length-1];
    if(!section)return;
    const tone=section.id==='hero'?'hero':section.id==='vision'?'paper':
      section.classList.contains('pipeline')||section.classList.contains('footer')?'plum':
      section.id==='collaboration'?'gradient':'white';
    header.dataset.tone=tone;
    if(tone==='gradient'){
      const rect=section.getBoundingClientRect();
      header.style.setProperty('--section-bg-height',rect.height+'px');
      header.style.setProperty('--section-bg-y',Math.min(0,rect.top-header.getBoundingClientRect().top)+'px');
    }
  }
  function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(update);}}
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',schedule,{passive:true});
  if(document.fonts)document.fonts.ready.then(schedule);
  if(typeof ResizeObserver==='function'){const observer=new ResizeObserver(schedule);sections.forEach(el=>observer.observe(el));}
  update();
})();
// One canvas, one animation clock, two disjoint regions of the original PNG.
    (() => {
      const mark = document.querySelector('.hero-art');
      if (!mark) return;
      const logo = mark.querySelector('.q-mark');
      if (!logo) return;
      const motion = matchMedia('(prefers-reduced-motion: no-preference)');
      const canvas = document.createElement('canvas');
      canvas.className = 'q-motion';
      canvas.hidden = true;
      canvas.setAttribute('aria-hidden', 'true');
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      mark.append(canvas);
      let inside = false, frame = null, rest = null, started = null;
      const duration = 2400, flipDuration = 1800, pause = 3200, lead = 45;
      const allowed = () => motion.matches && !document.hidden;
      const ready = () => logo.complete && logo.naturalWidth > 0;
      function clearRest() {
        if (rest !== null) clearTimeout(rest);
        rest = null;
      }
      function staticLogo() {
        canvas.hidden = true;
        canvas.style.removeProperty('--q-flip');
        logo.hidden = false;
      }
      function render(angle, extra) {
        const w = logo.naturalWidth, h = logo.naturalHeight;
        const size = canvas.width;
        const cut = Math.round(h * 1810 / 4167);
        const sy = size * cut / h;
        const px = size * .485, py = size * .475;
        ctx.clearRect(0, 0, size, size);
        function stroke(y, height, destY, destHeight, degrees) {
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(degrees * Math.PI / 180);
          ctx.translate(-px, -py);
          ctx.drawImage(logo, 0, y, w, height, 0, destY, size, destHeight);
          ctx.restore();
        }
        stroke(cut, h - cut, sy, size - sy, angle);
        stroke(0, cut, 0, sy, angle + extra);
      }
      function ease(t) {
        return t*t*t*(10 + t*(-15 + 6*t));
      }
      function tick(now) {
        if (!allowed()) { reset(); return; }
        if (started === null) started = now;
        const elapsed = Math.max(0, now - started);
        // Two planar revolutions with matched angular velocity at the join.
        // The second revolution continues throughout the vertical-axis spin.
        const joinSpeed = 2 / (duration + flipDuration);
        let turns, progress;
        if (elapsed < duration) {
          const t = elapsed / duration;
          progress = t*t*(3-2*t) + duration*joinSpeed*t*t*(t-1);
          turns = progress;
        } else {
          const t = Math.min(1, (elapsed - duration) / flipDuration);
          progress = t*t*(3-2*t) + flipDuration*joinSpeed*t*(1-t)*(1-t);
          turns = 1 + progress;
          canvas.style.setProperty('--q-flip', (360 * ease(t)) + 'deg');
        }
        render(360 * turns, lead * Math.sin(Math.PI * progress)**2);
        if (elapsed < duration + flipDuration) {
          frame = requestAnimationFrame(tick);
        } else {
          frame = null;
          started = null;
          staticLogo();
          if (inside && allowed()) rest = setTimeout(spin, pause);
        }
      }
      function spin() {
        clearRest();
        if (!inside || !allowed() || !ready() || frame !== null) return;
        const size = Math.min(1800, Math.max(1000, Math.ceil(logo.getBoundingClientRect().width * (devicePixelRatio || 1))));
        canvas.width = canvas.height = size;
        ctx.imageSmoothingQuality = 'high';
        started = null;
        canvas.style.removeProperty('--q-flip');
        render(0, 0);
        logo.hidden = true;
        canvas.hidden = false;
        frame = requestAnimationFrame(tick);
      }
      function reset() {
        clearRest();
        if (frame !== null) cancelAnimationFrame(frame);
        frame = null;
        started = null;
        staticLogo();
      }
      function handleMouse(event) {
        if (event.pointerType !== 'mouse') return;
        inside = true;
        if (frame === null && rest === null) spin();
      }
      mark.addEventListener('pointerenter', handleMouse);
      mark.addEventListener('pointermove', handleMouse, {passive:true});
      mark.addEventListener('pointerleave', () => {
        inside = false;
        clearRest(); // The current spin finishes naturally.
      });
      logo.addEventListener('load', () => { if (inside && frame === null) spin(); });
      function checkMotion() {
        if (!allowed()) { inside = false; reset(); }
      }
      motion.addEventListener('change', checkMotion);
      document.addEventListener('visibilitychange', checkMotion);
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
