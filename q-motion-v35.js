/* NQXcore: geometry-based extrusion, low-resolution soft shadow, persistent canvas. */
document.querySelectorAll('.hero-art,.footer-art').forEach(mark => {
 const logo=mark.querySelector('.q-mark-v18');
 const light=mark.classList.contains('footer-art');
 if(!logo||mark.dataset.motionReady)return;
 const motion=matchMedia('(prefers-reduced-motion: no-preference)');
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
 if(!ctx)return;
 canvas.className='q-motion-v23';canvas.hidden=true;canvas.setAttribute('aria-hidden','true');
 mark.dataset.motionReady='true';mark.append(canvas);
 // Sub-pixel outlines traced from the supplied original 4167px artwork.
 const outlines=[
 '1002,1940 1002,2014 1008,2087 1018,2153 1037,2236 1061,2312 1086,2375 1116,2438 1156,2508 1195,2566 1241,2625 1282,2671 1345,2732 1407,2783 1470,2827 1593,2895 1724,2947 1856,2980 1990,2995 2079,2995 2153,2989 2291,2963 2379,2936 2431,2916 2555,2855 2612,2820 2678,2773 2825,2905 2842,2915 2876,2923 2930,2920 2971,2904 2990,2882 2998,2851 2999,2811 2992,2772 2980,2747 2639,2411 2610,2399 2570,2398 2524,2409 2492,2427 2478,2446 2472,2479 2476,2519 2492,2564 2518,2607 2472,2642 2406,2682 2350,2709 2274,2737 2209,2754 2138,2766 2052,2772 1979,2770 1916,2763 1836,2747 1755,2722 1688,2694 1585,2636 1499,2570 1420,2490 1350,2395 1301,2305 1261,2201 1234,2086 1226,2022 1223,1955 1213,1930 1196,1907 1177,1888 1148,1867 1122,1857 1107,1857 1087,1863 1049,1886 1023,1910',
 '1622,1047 1607,1091 1607,1117 1614,1141 1623,1154 1648,1176 1676,1192 1704,1202 1744,1205 1829,1181 1923,1165 1989,1160 2070,1161 2145,1169 2235,1188 2304,1210 2364,1235 2431,1270 2497,1313 2565,1368 2623,1426 2679,1495 2715,1549 2761,1635 2793,1714 2812,1736 2858,1759 2892,1765 2919,1764 2939,1759 2957,1748 2983,1712 2999,1658 2999,1636 2994,1616 2963,1540 2927,1468 2888,1403 2848,1346 2780,1265 2730,1215 2671,1164 2575,1096 2475,1041 2377,1000 2305,977 2240,961 2113,942 2006,938 1881,947 1736,976 1689,990 1668,1000 1636,1027'
 ].map(s=>s.split(' ').map(p=>p.split(',').map(Number)));
 const N=4167,px=N*.485,py=N*.475,depth=N*.036;
 const chaseMs=2400,coinMs=2600,pauseMs=3200,lead=45;
 const rad=d=>d*Math.PI/180,ease=t=>t*t*t*(10+t*(-15+6*t));
 let frame=null,rest=null,started=null,inView=true,prepared=false,width=1,back,bc,shadow,sh,pausedAt=null;
 const allowed=()=>motion.matches&&!document.hidden&&inView;
 const ready=()=>logo.complete&&logo.naturalWidth>0;
 function clearRest(){if(rest!==null)clearTimeout(rest);rest=null;}
 function prepare(){
  if(prepared)return true;if(!ready())return false;
  width=logo.getBoundingClientRect().width;if(!width)return false;
  const size=light?Math.min(1200,Math.max(520,Math.ceil(width*Math.min(devicePixelRatio||1,1.5)))):Math.min(1400,Math.max(650,Math.ceil(width*(devicePixelRatio||1))));
  canvas.width=canvas.height=size;back=document.createElement('canvas');back.width=back.height=size;bc=back.getContext('2d');
  shadow=document.createElement('canvas');shadow.width=shadow.height=240;sh=shadow.getContext('2d');
  if(!bc||!sh)return false;
  prepared=true;render(0,0,0);canvas.hidden=false;logo.hidden=true;return true;
 }
 // Consistent positive winding makes overlapping faces and swept edges a union,
 // with no holes, even at the exact edge-on position.
 function polygon(path,points){
  let area=0;for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];area+=a[0]*b[1]-a[1]*b[0];}
  if(Math.abs(area)<1e-8)return;
  const p=area>0?points:points.slice().reverse();path.moveTo(...p[0]);for(let i=1;i<p.length;i++)path.lineTo(...p[i]);path.closePath();
 }
 function render(angle,extra,yAngle){
  const size=canvas.width,k=size/N,yr=rad(yAngle),cos=Math.cos(yr),sin=Math.sin(yr),half=depth*sin/2;
  const front=cos>=0?half:-half,backShift=-front;
  const silhouette=new Path2D(),frontFace=new Path2D();
  for(let i=0;i<2;i++){
   const r=rad(angle+(i?extra:0)),c=Math.cos(r),s=Math.sin(r);
   const projected=outlines[i].map(([x,y])=>{const dx=x-px,dy=y-py;return [px+(dx*c-dy*s)*cos,py+dx*s+dy*c];});
   const a=projected.map(([x,y])=>[x+front,y]),b=projected.map(([x,y])=>[x+backShift,y]);
   polygon(frontFace,a);polygon(silhouette,a);polygon(silhouette,b);
   if(Math.abs(half)>1e-6)for(let j=0;j<a.length;j++){const n=(j+1)%a.length;polygon(silhouette,[a[j],a[n],b[n],b[j]]);}
  }
  // Blur only a 240px shadow surface, not the full-resolution logo on every frame.
  const edge=Math.abs(sin),sway=Math.sin(rad(angle)),ss=shadow.width/N;
  sh.setTransform(1,0,0,1,0,0);sh.filter='none';sh.clearRect(0,0,240,240);
  sh.setTransform(ss,0,0,ss,0,0);
  sh.filter='blur('+((15+8*edge+2*Math.abs(sway))*240/width*.5).toFixed(2)+'px)';
  sh.fillStyle=light?'rgba(174,136,191,'+(.22+.10*edge).toFixed(3)+')':'rgba(91,55,107,'+(.30+.09*edge).toFixed(3)+')';sh.fill(silhouette);sh.filter='none';
  bc.setTransform(1,0,0,1,0,0);bc.clearRect(0,0,size,size);
  const ratio=size/width;bc.drawImage(shadow,(7+7*sin+2*sway)*ratio,(13+8*edge+2*Math.abs(sway))*ratio,size,size);
  bc.setTransform(k,0,0,k,0,0);
  if(Math.abs(half)>1e-6){bc.fillStyle=light?'#bfbfc4':'#080808';bc.fill(silhouette);}
  // Draw the exact original bitmap at rest, and subpixel outline faces in motion.
  if(!light&&Math.abs(angle%360)<1e-8&&Math.abs(extra)<1e-8&&Math.abs(sin)<1e-8&&cos>0){bc.drawImage(logo,0,0,N,N);}
  else{bc.fillStyle=light?'#ffffff':'#111111';bc.fill(frontFace);}
  bc.setTransform(1,0,0,1,0,0);
  // A single atomic replacement of the visible pixels; never clear or hide it.
  ctx.globalCompositeOperation='copy';ctx.drawImage(back,0,0);ctx.globalCompositeOperation='source-over';
 }
 function tick(now){
  if(!allowed()){if(light)pauseFooter();else reset();return;}if(started===null)started=now;
  const elapsed=Math.max(0,now-started),speed=2/(chaseMs+coinMs);let p,angle,yAngle=0;
  if(elapsed<chaseMs){const t=elapsed/chaseMs;p=t*t*(3-2*t)+chaseMs*speed*t*t*(t-1);angle=360*p;}
  else{const t=Math.min(1,(elapsed-chaseMs)/coinMs);p=t*t*(3-2*t)+coinMs*speed*t*(1-t)*(1-t);angle=360*(1+p);yAngle=360*ease(t);}
  render(angle,lead*Math.sin(Math.PI*p)**2,yAngle);
  if(elapsed<chaseMs+coinMs)frame=requestAnimationFrame(tick);else{frame=null;started=null;if(allowed())rest=setTimeout(spin,pauseMs);}
 }
 function spin(){clearRest();if(!allowed()||frame!==null||!prepare())return;started=null;frame=requestAnimationFrame(tick);}
 function reset(){clearRest();if(frame!==null)cancelAnimationFrame(frame);frame=null;started=null;pausedAt=null;if(prepared)render(0,0,0);}
 // Preserve the footer phase instead of jumping back to the resting pose
 // whenever scrolling crosses a visibility threshold.
 function pauseFooter(){
  clearRest();
  if(frame!==null){cancelAnimationFrame(frame);frame=null;}
  if(started!==null&&pausedAt===null)pausedAt=performance.now();
 }
 function resumeFooter(){
  if(!allowed()||!prepare()||frame!==null||rest!==null)return;
  if(started!==null&&pausedAt!==null){
   started+=Math.max(0,performance.now()-pausedAt);pausedAt=null;frame=requestAnimationFrame(tick);
  }else{pausedAt=null;spin();}
 }
 // Start as soon as the original artwork is available; no hover required.
 // Pause offscreen to leave scrolling and navigation rendering responsive.
 const hero=light?mark:(mark.closest('.hero,.footer-animation')||mark);
 function visible(){
  const r=hero.getBoundingClientRect();
  if(light){
   const shown=Math.max(0,Math.min(r.bottom,window.innerHeight)-Math.max(r.top,0));
   return shown>Math.min(r.height,window.innerHeight)*(inView?.08:.16);
  }
  return r.bottom>Math.min(r.height*.05,window.innerHeight*.05)&&r.top<window.innerHeight;
 }
 function init(){
  if(allowed()&&prepare()&&frame===null&&rest===null)spin();
 }
 function check(){
  inView=visible();
  if(light){
   if(!motion.matches){reset();return;}
   if(!allowed())pauseFooter();else resumeFooter();
  }else if(!allowed())reset();else init();
 }
 logo.addEventListener('load',check);
 motion.addEventListener('change',check);
 document.addEventListener('visibilitychange',check);
 if(typeof IntersectionObserver==='function'){
  const observer=new IntersectionObserver(check,{threshold:light?[0,.08,.16,.25]:[0,.05]});
  observer.observe(hero);
 }else addEventListener('scroll',check,{passive:true});
 if(ready())check();
});
