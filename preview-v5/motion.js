import {portal,lakeside,landing,pageTurn,signature,charge,moves} from './ink.js';

const preference=matchMedia('(prefers-reduced-motion: reduce)');
const active=new Map();
const actors=new Set();
let firstVisit=true;
let captionTimer;
export const calm=()=>document.body.classList.contains('calm') || preference.matches;
const allowed=()=>!calm()&&!document.hidden;
const clamp=v=>Math.max(0,Math.min(1,v));

function play(node,frames,options) {
  if(!node?.animate || !allowed()) return;
  const animation=node.animate(frames,options);
  actors.add(animation);
  animation.onfinish=animation.oncancel=()=>actors.delete(animation);
}

export function clearMotion() {
  for(const stop of active.values()) stop();
  for(const animation of actors) animation.cancel();
  actors.clear();
  document.querySelectorAll('.xp-scene.animated').forEach(panel=>{
    panel.classList.remove('animated');
    panel.getAnimations?.({subtree:true}).forEach(animation=>animation.cancel());
    panel.querySelector('.xp-effects')?.replaceChildren();
    panel.querySelectorAll('[data-total]').forEach(label=>label.textContent=label.dataset.total);
  });
  document.querySelectorAll('.mission-xp .meter span').forEach(fill=>fill.getAnimations?.().forEach(a=>a.cancel()));
  clearTimeout(captionTimer);
  document.querySelector('.spell')?.replaceChildren();
  document.querySelector('.casting')?.classList.remove('casting');
}

// A bounded drawing surface per layer. The elapsed time is measured in
// seconds, independent of frame rate. Detached views release their frame.
function draw(host,layer,duration,paint,fps=60) {
  if(!host || !allowed()) return;
  active.get(layer)?.();
  const canvas=document.createElement('canvas');
  const c=canvas.getContext('2d');
  if(!c) return;
  canvas.className='ink-layer '+layer;
  canvas.setAttribute('aria-hidden','true');
  host.append(canvas);
  let frame, start, last=-Infinity, w,h;
  function stop(){
    cancelAnimationFrame(frame);
    canvas.remove();
    active.delete(layer);
  }
  function paintFrame(now){
    if(!canvas.isConnected || !allowed()) return stop();
    start??=now;
    const elapsed=(now-start)/1000;
    if(elapsed>=duration) return stop();
    if(now-last>=1000/fps-1){
      last=now;
      const width=canvas.clientWidth,height=canvas.clientHeight;
      if(!width||!height) return stop();
      if(w!==width || h!==height){
        w=width;h=height;
        const scale=Math.min(window.devicePixelRatio||1,2,1440/Math.max(w,h));
        canvas.width=Math.round(w*scale);
        canvas.height=Math.round(h*scale);
        c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
      }
      c.clearRect(0,0,w,h);
      c.save();
      paint(c,w,h,elapsed);
      c.restore();
    }
    frame=requestAnimationFrame(paintFrame);
  }
  active.set(layer,stop);
  frame=requestAnimationFrame(paintFrame);
}

function position(stage,actor) {
  const a=actor.getBoundingClientRect(), b=stage.getBoundingClientRect();
  return {x:a.left+a.width/2-b.left,y:a.bottom-b.top};
}

function leap(button,kid) {
  const image=button?.querySelector('img');
  if(!image) return;
  const duration=kid?600:700;
  const height=Math.min(button.clientHeight*(kid ? .06 : .31),kid ? button.closest('.scene').clientHeight*.026 : 78);
  const dir=kid?-1:1;
  // A short anticipation, parabolic flight, and a contact shadow.
  const frames=[{transform:'none',offset:0}];
  for(let i=0;i<=16;i++){
    const p=i/16, y=-4*p*(1-p)*height;
    frames.push({offset:.13+p*.65,transform:'translateY('+y+'px) rotate('+(dir*(p*12-6))+'deg)'});
  }
  frames.push({transform:'none',offset:1});
  play(image,frames,{duration});
  play(button.querySelector('.shade'),[
    {opacity:1},{opacity:.24,transform:'scale(.65)',offset:.45},{opacity:1,offset:.78},{opacity:1}
  ],{duration});
}

function arrive(scene,buttons) {
  if(!allowed()) return;
  const width=scene.clientWidth,height=scene.clientHeight;
  const feet=buttons.map(button=>position(scene,button));
  draw(scene,'gate',1.75,portal);
  buttons.forEach((button,i)=>{
    const dx=width*.5-feet[i].x, dy=height*.44-feet[i].y;
    const delay=i?485:285, duration=i?670:600;
    const transform=(x,y,s,tilt)=>'translate('+x+'px,'+y+'px) scale('+s+') rotate('+tilt+'deg)';
    const entry=[];
    for(let k=0;k<=20;k++){
      const p=k/20, perspective=1-(1-p)**2;
      // The taller hero needs to reach ground level as the figure gets
      // closer. Let the shorter sidekick take the higher, longer arc.
      const y=dy*(i ? 1-p*p : 1-perspective);
      entry.push({offset:.8*p,transform:transform(dx*(1-perspective),y,.08+.92*perspective,(i?16:-12)*(1-p)),
        opacity:clamp(p*4)});
    }
    entry.push({offset:.89,transform:transform(0,-height*.015,1.01,i?-2:1)},{transform:'none',opacity:1});
    play(button.querySelector('img'),entry,{delay,duration,fill:'backwards'});
    play(button.querySelector('.shade'),[{opacity:0,transform:'scale(.1)'},{opacity:1,transform:'scale(1.25)',offset:.76},{opacity:1}],{delay,duration,fill:'backwards'});
    play(button.querySelector('.charm'),[{opacity:0,transform:'scale(.3) rotate(-60deg)'},{opacity:1,transform:'scale(1.22)',offset:.65},{opacity:1,transform:'none'}],{duration:320,delay:delay+duration,fill:'backwards'});
    const trail=scene.querySelectorAll('.trail')[i];
    play(trail,[{translate:'0 6px'},{translate:'0 0'}],{duration:250,delay:delay+duration*.8,fill:'backwards'});
  });
  draw(scene,'impact',1.92,(c,w,h,t)=>{
    feet.forEach(({x,y},i)=>landing(c,x*w/width,y*h/height,Math.min(w,h)*.24,(t-(i ? .99 : .74))/.88,i?'#34ead3':'#ffbc1d'));
  });
}

export function react(button) {
  const scene=button.closest('.scene'), id=button.dataset.actor;
  const kid=button.classList.contains('kid');
  const label=scene.querySelector('.spell');
  clearTimeout(captionTimer);
  label.textContent=moves[id][3];
  scene.querySelector('.casting')?.classList.remove('casting');
  button.classList.add('casting');
  captionTimer=setTimeout(()=>{
    label.replaceChildren();
    button.classList.remove('casting');
  },1680);
  if(!allowed()) return;
  // A tap during the entrance takes priority immediately.
  for (const animation of actors) {
    if (scene.contains(animation.effect?.target)) animation.cancel();
  }
  active.get('gate')?.();
  active.get('impact')?.();
  leap(button,kid);
  const foot=position(scene,button);
  const width=scene.clientWidth, height=scene.clientHeight;
  draw(scene,'impact',.94,(c,w,h,t)=>landing(c,foot.x*w/width,foot.y*h/height,Math.min(w,h)*.2,(t-.4)/.54,moves[id][1]));
  draw(scene,'signature',1.8,(c,w,h,t)=>signature(c,w,h,t,id,{x:foot.x*w/width,y:foot.y*h/height},kid));
}

function ambient() {
  const scene=document.querySelector('.scene');
  if(scene&&!document.querySelector('dialog[open]')&&!active.has('lake')) draw(scene,'lake',Infinity,lakeside,24);
}

export function setStage(mode) {
  const scene=document.querySelector('.scene');
  if(scene) {
    ambient();
    const buttons=[...scene.querySelectorAll('.actor')];
    if(firstVisit || mode==='adventure') arrive(scene,buttons);
    firstVisit=false;
  }
  const lesson=document.querySelector('.lesson');
  if(lesson && mode==='mission') draw(lesson,'turn',.52,(c,w,h,t)=>pageTurn(c,w,h,t/.52));
  if(lesson && mode==='task') {
    const card=lesson.querySelector('.example') || lesson.querySelector('h2');
    play(card,[{translate:'16px 0',opacity:.55},{translate:'0 0',opacity:1}],{duration:260,easing:'ease-out'});
  }
}

export function welcomeTeam(kind) {
  const scene=document.querySelector('.scene');
  // The browser queues 'close'. A tap or key just after dismissal wins.
  if(!scene || !allowed() || scene.querySelector('.casting') || document.querySelector('dialog[open]')) return;
  const kid=kind==='kid';
  react(scene.querySelector(kid?'.actor.kid':'.actor.pet'));
  leap(scene.querySelector(kid?'.actor.pet':'.actor.kid'),!kid);
}

export function tap(button) {
  if(!allowed() || !button) return;
  const target=button.getBoundingClientRect();
  const parent=button.closest('dialog') || document.body;
  const bounds=parent===document.body?{x:0,y:0}:parent.getBoundingClientRect();
  const spark=document.createElement('span');
  spark.className='tap-ring';
  spark.setAttribute('aria-hidden','true');
  const x=target.left+target.width/2-bounds.x;
  const y=target.top+target.height/2-bounds.y+(parent===document.body?0:parent.scrollTop);
  spark.style.cssText='left:'+x+'px;top:'+y+'px';
  parent.querySelector('.tap-ring')?.remove();
  parent.append(spark);
  spark.onanimationend=spark.onanimationcancel=()=>spark.remove();
}

export function rewardTrails(host,large) {
  draw(host,'charge',large?2.85:1.9,(c,w,h,t)=>charge(c,w,h,t,large));
}

export function watchMotion(modal) {
  function refresh() {
    if(allowed()) ambient();
    else {
      clearMotion();
      document.querySelectorAll('.tap-ring').forEach(node=>node.remove());
      if(modal.open && modal.matches('.cinema, .before-evolution')) modal.querySelector('button')?.click();
    }
  }
  document.addEventListener('visibilitychange',refresh);
  preference.addEventListener?.('change',refresh);
  window.addEventListener('pagehide',clearMotion);
  window.addEventListener('pageshow',refresh);
  const observer=new MutationObserver(()=>{
    if(document.querySelector('dialog[open]')) {
      active.get('lake')?.();
      active.get('gate')?.();
      active.get('impact')?.();
      active.get('signature')?.();
    } else ambient();
  });
  for(const dialog of document.querySelectorAll('dialog')) observer.observe(dialog,{attributes:true,attributeFilter:['open']});
}
