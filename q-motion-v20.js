/* NQXcore: deeper coin-like strokes, dynamic lilac cast shadow, and final tail reveal. */
(() => {
  const mark = document.querySelector('.hero-art');
  const logo = mark?.querySelector('.q-mark-v18');
  if (!logo || mark.dataset.motionReady) return;
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const canvas = document.createElement('canvas');
  canvas.className = 'q-motion-v18';
  canvas.hidden = true;
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  mark.dataset.motionReady = 'true';
  mark.append(canvas);
  const chaseMs = 2400, coinMs = 2600, revealMs = 480, pauseMs = 3200, lead = 45;
  let frame = null, rest = null, started = null, inside = false, layers = [], fullLower, face, side;
  const allowed = () => motion.matches && !document.hidden;
  const ready = () => logo.complete && logo.naturalWidth > 0;
  const ease = t => t*t*t*(10+t*(-15+6*t));
  const rad = d => d*Math.PI/180;
  function clearRest() { if (rest !== null) clearTimeout(rest); rest = null; }
  function staticLogo() {
    canvas.hidden = true;
    for(const name of ['x','y','blur','colour']) canvas.style.removeProperty('--q-shadow-'+name);
    logo.hidden = false;
  }
  function prepare() {
    const size = Math.min(1600, Math.max(800, Math.ceil(logo.getBoundingClientRect().width * (devicePixelRatio || 1))));
    const w = logo.naturalWidth, h = logo.naturalHeight;
    const cut = Math.round(h*1810/4167), split = size*cut/h;
    canvas.width = canvas.height = size;
    ctx.imageSmoothingQuality = 'high';
    function buffer() {
      const b=document.createElement('canvas'); b.width=b.height=size; return b;
    }
    layers = [[cut,h-cut,split,size-split],[0,cut,0,split]].map(([y,sh,dy,dh]) => {
      const layer = buffer();
      const lc = layer.getContext('2d');
      lc.imageSmoothingQuality = 'high';
      lc.drawImage(logo,0,y,w,sh,0,dy,size,dh);
      return layer;
    });
    fullLower=buffer();
    fullLower.getContext('2d').drawImage(layers[0],0,0);
    // Mask only the tail region. Keep all original pixels on the left and
    // retain the original lower arc with a round cap at its right endpoint.
    const mask=buffer(), mc=mask.getContext('2d');
    mc.fillStyle=mc.strokeStyle='#fff';
    mc.fillRect(0,0,size*.57,size);
    mc.lineWidth=size*.059;mc.lineCap='round';
    mc.beginPath();
    mc.arc(size*.488,size*.470,size*.220,rad(48),rad(181));
    mc.stroke();
    const lower=layers[0].getContext('2d');
    lower.globalCompositeOperation='destination-in';
    lower.drawImage(mask,0,0);
    lower.globalCompositeOperation='source-over';
    face=buffer();side=buffer();
  }
  function render(angle,extra,yAngle,tail=0) {
    const size=canvas.width, px=size*.485, py=size*.475;
    const fc=face.getContext('2d'), sc=side.getContext('2d');
    fc.setTransform(1,0,0,1,0,0);
    fc.clearRect(0,0,size,size);
    // Draw both strokes independently before projecting their common plane.
    fc.translate(px,py);
    fc.save();fc.rotate(rad(angle));
    if(tail<1)fc.drawImage(layers[0],-px,-py);
    if(tail>0){fc.globalAlpha=tail;fc.drawImage(fullLower,-px,-py);fc.globalAlpha=1;}
    fc.restore();
    fc.save();fc.rotate(rad(angle+extra));fc.drawImage(layers[1],-px,-py);fc.restore();
    fc.setTransform(1,0,0,1,0,0);
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,size,size);
    const y=rad(yAngle), cos=Math.cos(y), sin=Math.sin(y);
    // Extrude the existing artwork itself, not a solid circular disc.
    // The deeper plum sidewall is most visible as the mark turns edge-on.
    const depth=size*.036, half=depth*sin/2;
    const scale=Math.abs(cos)<.001?(cos<0?-.001:.001):cos;
    if(Math.abs(half)>.05){
      sc.clearRect(0,0,size,size);sc.drawImage(face,0,0);
      sc.globalCompositeOperation='source-in';sc.fillStyle='#5d4364';sc.fillRect(0,0,size,size);
      sc.globalCompositeOperation='source-over';
      const front=cos>=0?half:-half,back=-front;
      const slices=Math.max(10,Math.ceil(Math.abs(front-back)));
      for(let i=0;i<=slices;i++){
        const shift=back+(front-back)*i/slices;
        ctx.setTransform(scale,0,0,1,px*(1-scale)+shift,0);
        ctx.drawImage(side,0,0);
      }
      ctx.setTransform(scale,0,0,1,px*(1-scale)+front,0);
    }else ctx.setTransform(scale,0,0,1,px*(1-scale),0);
    ctx.drawImage(face,0,0);
    ctx.setTransform(1,0,0,1,0,0);
    // The CSS drop-shadow is calculated from the complete rendered silhouette,
    // including the extruded edges and tail. Modulate the cast with its pose.
    const edge=Math.abs(sin), sway=Math.sin(rad(angle));
    const x=7+7*sin+2*sway;
    const dy=13+8*edge+2*Math.abs(sway);
    const blur=15+8*edge+2*Math.abs(sway);
    const opacity=.30+.09*edge;
    canvas.style.setProperty('--q-shadow-x',x.toFixed(2)+'px');
    canvas.style.setProperty('--q-shadow-y',dy.toFixed(2)+'px');
    canvas.style.setProperty('--q-shadow-blur',blur.toFixed(2)+'px');
    canvas.style.setProperty('--q-shadow-colour','rgba(91,55,107,'+opacity.toFixed(3)+')');
  }
  function tick(now) {
    if (!allowed()) { reset(); return; }
    if (started === null) started = now;
    const elapsed = Math.max(0,now-started);
    const speed = 2/(chaseMs+coinMs);
    let p,angle,yAngle=0;
    if(elapsed<chaseMs) {
      const t=elapsed/chaseMs;
      p=t*t*(3-2*t)+chaseMs*speed*t*t*(t-1);
      angle=360*p;
    } else {
      const t=Math.min(1,(elapsed-chaseMs)/coinMs);
      p=t*t*(3-2*t)+coinMs*speed*t*(1-t)*(1-t);
      angle=360*(1+p);
      yAngle=360*ease(t);
    }
    // Only reveal the tail once both rotations have finished.
    const tail=ease(Math.min(1,Math.max(0,(elapsed-chaseMs-coinMs)/revealMs)));
    render(angle,lead*Math.sin(Math.PI*p)**2,yAngle,tail);
    if(elapsed<chaseMs+coinMs+revealMs) frame=requestAnimationFrame(tick);
    else {frame=null;started=null;staticLogo();if(inside&&allowed())rest=setTimeout(spin,pauseMs);}
  }
  function spin() {
    clearRest();
    if(!inside||!allowed()||!ready()||frame!==null)return;
    prepare();started=null;render(0,0,0);logo.hidden=true;canvas.hidden=false;
    frame=requestAnimationFrame(tick);
  }
  function reset() {clearRest();if(frame!==null)cancelAnimationFrame(frame);frame=null;started=null;staticLogo();}
  function mouse(event) {if(event.pointerType!=='mouse')return;inside=true;if(frame===null&&rest===null)spin();}
  mark.addEventListener('pointerenter',mouse);
  mark.addEventListener('pointermove',mouse,{passive:true});
  mark.addEventListener('pointerleave',()=>{inside=false;clearRest();});
  logo.addEventListener('load',()=>{if(inside&&frame===null)spin();});
  function check(){if(!allowed()){inside=false;reset();}}
  motion.addEventListener('change',check);
  document.addEventListener('visibilitychange',check);
})();
