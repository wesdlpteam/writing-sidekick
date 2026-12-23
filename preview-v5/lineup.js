import {levelNames,partnerArt} from './books.js';
import {thumbnail} from './roster.js';

const hues={kai:40,zara:330,jett:191,amara:202,ren:264,talia:174,eli:30,noor:95,sora:42,luca:215,imani:145,ash:235};
const flying=new Set(['kai','jett','ren','talia','sora','ash']);
export {partnerArt};
export function lineup(p,n,interactive=false){
  const picking=interactive==='profiles';
  const tag=interactive?'button':'span';
  const actor=role=>{
    const label=p[role];
    const image=partnerArt(p.id,role,n);
    const action=picking?`data-member="${p.id}" data-role="${role}"`:`data-greet="${role}"`;
    const portrait=`<img src="${picking?thumbnail(image):image}" alt="${label}" draggable="false"${picking?' loading="lazy"':''}>`;
    return `<${tag} class="figure ${role==='hero'?'writer':'ally'}" ${interactive?`type="button" ${action} aria-haspopup="dialog" aria-label="Meet ${label}"`:''}>
      ${interactive&&!picking?`<span class="pose">${portrait}</span>`:portrait}
    </${tag}>`;
  };
  const scene=`art/worlds/${p.id}-${n}.webp`;
  const pose=p.id==='kai'&&n<3?'perched':p.id==='ren'&&n===1?'':flying.has(p.id)?'air':'';
  return `<span class="lineup panel-art ${pose}" data-level="${n}" style="--scene:url(${scene});--h:${hues[p.id]};--size:${[.56,.66,.77,.89,1][n-1]}" aria-label="${p.name} · ${levelNames[n-1]}" role="${interactive?'group':'img'}">
    ${actor('hero')}${actor('pet')}${interactive&&!picking?'<span class="hello" role="status"></span>':''}
  </span>`;
}

const timers=new WeakMap();
export function greet(button,p,n,calm){
  const stage=button.closest('.lineup'), label=stage.querySelector('.hello');
  clearTimeout(timers.get(stage));
  const hero=button.dataset.greet==='hero';
  label.textContent=hero?p.hero+' · '+levelNames[n-1]:p.pet+' · '+p.kind;
  if(!calm){
    const img=button.querySelector('.pose');
    img.getAnimations().filter(a=>a.id==='hello').forEach(a=>a.cancel());
    img.animate(hero?['none','translateY(-5%) rotate(4deg)','rotate(-2deg)','none'].map(transform=>({transform})):
      ['none','translateY(-12%) rotate(-6deg)','translateY(0)','translateY(-4%)','none'].map(transform=>({transform})),
      {id:'hello',duration:680,easing:'ease-in-out'});
  }
  timers.set(stage,setTimeout(()=>label.textContent='',2100));
}
