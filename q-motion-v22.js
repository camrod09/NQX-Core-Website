/* NQXcore: persistent Q canvas, full tail, continuous shadow and black depth. */
(() => {
  const mark=document.querySelector('.hero-art');
  const logo=mark?.querySelector('.q-mark-v18');
  if(!logo||mark.dataset.motionReady)return;
  const motion=matchMedia('(prefers-reduced-motion: no-preference)');
  const canvas=document.createElement('canvas');
  canvas.className='q-motion-v22';canvas.hidden=true;
  canvas.setAttribute('aria-hidden','true');
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  mark.dataset.motionReady='true';mark.append(canvas);
  const chaseMs=2400,coinMs=2600,pauseMs=3200,lead=45;
  let frame=null,rest=null,started=null,inside=false,prepared=false;
  let layers,face,side,composite,cssScale=1;
  const allowed=()=>motion.matches&&!document.hidden;
  const ready=()=>logo.complete&&logo.naturalWidth>0;
  const ease=t=>t*t*t*(10+t*(-15+6*t));
  const rad=d=>d*Math.PI/180;
  function clearRest(){if(rest!==null)clearTimeout(rest);rest=null;}
  function prepare(){
    if(prepared)return true;
    if(!ready())return false;
    const width=logo.getBoundingClientRect().width;
    if(!width)return false;
    const size=Math.min(1600,Math.max(800,Math.ceil(width*(devicePixelRatio||1))));
    cssScale=size/width;
    const w=logo.naturalWidth,h=logo.naturalHeight;
    const cut=Math.round(h*1810/4167),split=size*cut/h;
    canvas.width=canvas.height=size;
    function buffer(){const b=document.createElement('canvas');b.width=b.height=size;return b;}
    layers=[[cut,h-cut,split,size-split],[0,cut,0,split]].map(([y,sh,dy,dh])=>{
      const b=buffer(),lc=b.getContext('2d');
      lc.imageSmoothingQuality='high';
      lc.drawImage(logo,0,y,w,sh,0,dy,size,dh);
      return b;
    });
    face=buffer();side=buffer();composite=buffer();
    prepared=true;
    render(0,0,0);
    // The initial image is replaced only once. All future rests use the canvas.
    canvas.hidden=false;logo.hidden=true;
    return true;
  }
  function render(angle,extra,yAngle){
    const size=canvas.width,px=size*.485,py=size*.475;
    const fc=face.getContext('2d'),sc=side.getContext('2d'),cc=composite.getContext('2d');
    fc.setTransform(1,0,0,1,0,0);fc.clearRect(0,0,size,size);
    fc.translate(px,py);
    for(let i=0;i<2;i++){
      fc.save();fc.rotate(rad(angle+(i?extra:0)));fc.drawImage(layers[i],-px,-py);fc.restore();
    }
    fc.setTransform(1,0,0,1,0,0);
    cc.setTransform(1,0,0,1,0,0);cc.clearRect(0,0,size,size);
    const y=rad(yAngle),cos=Math.cos(y),sin=Math.sin(y);
    // Maintain the exact previous 3.6% depth and neutral black sidewall.
    const depth=size*.036,half=depth*sin/2;
    const scale=Math.abs(cos)<.004?(cos<0?-.004:.004):cos;
    const front=cos>=0?half:-half,back=-front;
    if(Math.abs(half)>.05){
      // Project the black silhouette once, then sweep it along the depth
      // using overlapping copies. Doubling the sweep reduces draw calls.
      sc.setTransform(1,0,0,1,0,0);sc.clearRect(0,0,size,size);
      sc.setTransform(scale,0,0,1,px*(1-scale)+back,0);
      sc.drawImage(face,0,0);
      sc.setTransform(1,0,0,1,0,0);
      sc.globalCompositeOperation='source-in';sc.fillStyle='#080808';sc.fillRect(0,0,size,size);
      sc.globalCompositeOperation='source-over';
      const distance=Math.abs(front-back),direction=Math.sign(front-back);
      let covered=0,step=.5;
      while(covered<distance){
        const shift=Math.min(step,distance-covered);
        sc.drawImage(side,direction*shift,0);
        covered+=shift;step=covered+.5;
      }
      cc.drawImage(side,0,0);
    }
    cc.setTransform(scale,0,0,1,px*(1-scale)+front,0);
    cc.drawImage(face,0,0);cc.setTransform(1,0,0,1,0,0);
    // Render the shadow with the finished silhouette in a single canvas draw.
    // No changing CSS filters, layer swaps, or empty visible frames.
    const edge=Math.abs(sin),sway=Math.sin(rad(angle));
    ctx.setTransform(1,0,0,1,0,0);
    ctx.shadowColor='transparent';ctx.clearRect(0,0,size,size);
    ctx.shadowOffsetX=(7+7*sin+2*sway)*cssScale;
    ctx.shadowOffsetY=(13+8*edge+2*Math.abs(sway))*cssScale;
    ctx.shadowBlur=(15+8*edge+2*Math.abs(sway))*cssScale;
    ctx.shadowColor='rgba(91,55,107,'+(.30+.09*edge).toFixed(3)+')';
    ctx.drawImage(composite,0,0);
    ctx.shadowColor='transparent';
  }
  function tick(now){
    if(!allowed()){reset();return;}
    if(started===null)started=now;
    const elapsed=Math.max(0,now-started),speed=2/(chaseMs+coinMs);
    let p,angle,yAngle=0;
    if(elapsed<chaseMs){
      const t=elapsed/chaseMs;
      p=t*t*(3-2*t)+chaseMs*speed*t*t*(t-1);angle=360*p;
    }else{
      const t=Math.min(1,(elapsed-chaseMs)/coinMs);
      p=t*t*(3-2*t)+coinMs*speed*t*(1-t)*(1-t);angle=360*(1+p);yAngle=360*ease(t);
    }
    render(angle,lead*Math.sin(Math.PI*p)**2,yAngle);
    if(elapsed<chaseMs+coinMs)frame=requestAnimationFrame(tick);
    else{frame=null;started=null;if(inside&&allowed())rest=setTimeout(spin,pauseMs);}
  }
  function spin(){
    clearRest();if(!inside||!allowed()||frame!==null||!prepare())return;
    started=null;frame=requestAnimationFrame(tick);
  }
  function reset(){clearRest();if(frame!==null)cancelAnimationFrame(frame);frame=null;started=null;if(prepared)render(0,0,0);}
  function mouse(event){if(event.pointerType!=='mouse')return;inside=true;if(frame===null&&rest===null)spin();}
  mark.addEventListener('pointerenter',mouse);
  mark.addEventListener('pointermove',mouse,{passive:true});
  mark.addEventListener('pointerleave',()=>{inside=false;clearRest();});
  function init(){if(allowed()&&prepare()&&inside&&frame===null)spin();}
  logo.addEventListener('load',init);
  function check(){if(!allowed()){inside=false;reset();}else init();}
  motion.addEventListener('change',check);
  document.addEventListener('visibilitychange',check);
  if(ready())init();
})();
