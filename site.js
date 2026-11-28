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

/* Blend the sticky header with the hero until the next section reaches it. */
(() => {
  const hero=document.querySelector('.home .hero');
  const header=document.querySelector('.home .site-header');
  if(!hero || !header)return;
  let scheduled=false;
  function update(){scheduled=false;header.classList.toggle('past-hero',hero.getBoundingClientRect().bottom<=header.getBoundingClientRect().bottom);}
  function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(update);}}
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',schedule,{passive:true});
  update();
})();
// One canvas, one animation clock, two disjoint regions of the original PNG.
    (() => {
      const mark = document.querySelector('.hero-art');
      if (!mark) return;
      const logo = mark.querySelector('.q-mark');
      if (!logo) return;
      const motion = matchMedia('(prefers-reduced-motion: no-preference)');
      const mouse = matchMedia('(any-hover: hover) and (any-pointer: fine)');
      const canvas = document.createElement('canvas');
      canvas.className = 'q-motion';
      canvas.hidden = true;
      canvas.setAttribute('aria-hidden', 'true');
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      mark.append(canvas);
      let inside = false, frame = null, rest = null, started = null;
      const duration = 2400, pause = 3200, lead = 45;
      const allowed = () => motion.matches && mouse.matches && !document.hidden;
      const ready = () => logo.complete && logo.naturalWidth > 0;
      function clearRest() {
        if (rest !== null) clearTimeout(rest);
        rest = null;
      }
      function staticLogo() {
        canvas.hidden = true;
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
      function tick(now) {
        if (!allowed()) { reset(); return; }
        if (started === null) started = now;
        const t = Math.min(1, (now - started) / duration);
        // Both strokes accelerate and settle together. The smaller one gains
        // 45 degrees at mid-spin, then smoothly returns to its original spacing.
        const progress = t*t*t*(10 + t*(-15 + 6*t));
        const angle = 360 * progress;
        const extra = lead * Math.sin(Math.PI * progress)**2;
        render(angle, extra);
        if (t < 1) {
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
      mark.addEventListener('pointerenter', event => {
        if (event.pointerType !== 'mouse') return;
        inside = true;
        if (frame === null && rest === null) spin();
      });
      mark.addEventListener('pointerleave', () => {
        inside = false;
        clearRest(); // The current spin finishes naturally.
      });
      logo.addEventListener('load', () => { if (inside && frame === null) spin(); });
      function checkMotion() {
        if (!allowed()) { inside = false; reset(); }
      }
      motion.addEventListener('change', checkMotion);
      mouse.addEventListener('change', checkMotion);
      document.addEventListener('visibilitychange', checkMotion);
    })();
