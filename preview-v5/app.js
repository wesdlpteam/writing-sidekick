import {createAnswers} from './answers.js';
import {writingSession} from './writing.js';
import {text,challenge,taskTabs,progressText} from './lesson.js';
import {createReader} from './reader.js';
import {installCutouts} from './cutouts.js';
import {duration,phase,prepareFigure,stagePainter} from './evolution.js';
import {narration,previewLine} from './narration.js';
import {roster} from './roster.js';
import {calm,clearMotion,watchMotion,setStage,react,tap,welcomeTeam} from './motion.js';
import {moves} from './ink.js';
import {stageMeter,fresh,stage,choose,claimActivity,XP,team,complete} from './progress.js';
import {cheer,soundOn,toggleSound,playEvolutionSound} from './rewards.js';
import {load,save} from './storage.js';

const reader=createReader();
let ownTurn=false,changedMember;
const onTeamChosen=()=>welcomeTeam(changedMember);
const main=document.querySelector('main'), modal=document.querySelector('dialog');
const status=document.querySelector('aside');
modal.addEventListener('close',()=>{if(!modal.open) reader.stop(modal)});
main.addEventListener('toggle',e=>{if(e.target.classList.contains('hint')) reader.stop()},true);
let state,warning;
let view='home',skill=0;
const studio=writingSession(main,()=>act('check'),discardWriting);
const mission=()=>studio.mission;
const tasks=()=>mission()?.tasks||[];
const keys=()=>['checked',...tasks().map(t=>t.key)];
const earned=()=>keys().filter(k=>state[k]).length;
const finished=()=>state.checked && earned()===keys().length;
const resume=()=>Math.max(0,tasks().findIndex(t=>!state[t.key]));
const currentTask=()=>tasks()[skill];
function persist(){
  warning=save(state);
}
function award(key) {
  const reward=claimActivity(state,state.piece,key,keys());
  if(reward && currentTask()?.kind==='review' && key===currentTask().key) reward.review=true;
  return reward;
}
const art=(c,n=stage(state,c))=>`<img src="../preview-v4/art/heroes/${c.id}-stage${n}.png" alt="${c.forms[n-1][0]}">`;
document.addEventListener('error',e=>{
  if(e.target instanceof HTMLImageElement){
    const label=document.createElement('span');
    label.textContent=e.target.alt;
    e.target.replaceWith(label);
  }
},true);
function btn(action,label,cls=''){
  const audioLabel=action==='listen'?'Listen':action==='preview'?'Try voice':'';
  return `<button data-do="${action}" class="${cls}"${audioLabel?' aria-label="'+audioLabel+'"':''}>${label}</button>`;
}
const legends=()=>roster.filter(c=>stage(state,c)===5);
function trail(c){
  const n=stage(state,c);
  const {max,value,limit,percent}=stageMeter(state,c);
  return `<button class="trail ${c.kind}" data-do="pick-${c.kind}">
    <strong>${c.name} <small>↗</small></strong><small>Stage ${n}</small>
    <span class="meter" aria-hidden="true"><span style="width:${percent}%"></span></span>
    <small>${max?'★ Fully evolved':value+' / '+limit+' XP to Stage '+(n+1)}</small></button>`;
}
function actor(c){
  return `<button type="button" class="actor ${c.kind}" data-actor="${c.id}" aria-label="${c.name} · ${moves[c.id][2]}">
    <span class="shade" aria-hidden="true"></span>${art(c)}
    <span class="charm" aria-hidden="true">✦</span></button>`;
}
function home(){
  const [kid,pet]=team(state), s=mission();
  const activity=s?.tasks[resume()]?.name;
  return `<div class="board${s?'':' start'}">
    <section class="scene" aria-label="My team"><div class="pair">${actor(kid)}${actor(pet)}<span class="spell" role="status"></span></div>
    <div class="trails">${trail(kid)}${trail(pet)}</div></section>
    <section class="brief">
    <div class="eyebrow">✦ &nbsp; Writing adventure</div>
    <h1>${s?'My mission':'Check my writing'}</h1>
    ${!s?studio.welcome():`
      <div class="paper"><small>${text(s.genre)}</small><h2>${text(s.title)}</h2>
        <p>Bring your book to continue this piece.</p>${missionMeter()}</div>
      <p class="upcoming">${finished()?'✓ Mission complete!':'Up next · '+text(activity)}</p>
      ${btn('feedback',finished()?'Review mission':'Continue my mission →','primary')}
      ${btn('next','Finish and clear writing','secondary')}`}
    </section></div>`;
}
const answers=createAnswers(main,{
  mission,select:index=>{skill=index},check:studio.check,stopReading:()=>reader.stop(),
  passed(key){
    const reward=award(key);
    if(!reward) return;
    persist();
    main.querySelector('.mission-xp').outerHTML=missionMeter();
    main.querySelector('.options').innerHTML=taskTabs(tasks(),skill,state);
    playReward(reward);
  }
});
function missionMeter(){
  return `<div class="mission-xp" role="status">
    <span>★ Mission XP</span><span class="meter"><span style="width:${100*earned()/keys().length}%"></span></span>
    <b>${XP*earned()} / ${XP*keys().length}</b></div>`;
}

// A second word can finish while an evolution is playing. Keep its XP
// and queue another reveal only if that word also crossed a threshold.
const waitingReveals=[];
modal.addEventListener('close',()=>{
  if(!modal.open&&waitingReveals.length) playReward(waitingReveals.shift());
});
function playReward(reward){
  if(modal.open&&modal.matches('.before-evolution,.cinema,.reveal')){
    if(reward.evolved.length) waitingReveals.push(reward);
    return;
  }
  const {evolved,action,previewTier}=reward;
  const members=(previewTier?evolved:team(state)).map(c=>{
    const tier=previewTier?previewTier-1:stage(state,c)-(evolved.includes(c)?1:0);
    return {name:c.name,art:art(c,tier),...(!previewTier&&stageMeter(state,c,tier))};
  });
  const reduced=calm();
  const fill=main.querySelector('.mission-xp .meter span');
  if(!previewTier && !reduced && fill?.animate) fill.animate([{width:(earned()-1)*100/keys().length+'%'},{width:earned()*100/keys().length+'%'}],{duration:750,easing:'ease-out'});
  // Keep the old form on screen until the evolution sequence begins.
  if(evolved.length){
    show(previewTier?'Evolution preview':'Stage complete!', '<div class="reward-host"></div>','before-evolution');
    const skip=modal.querySelector('button');
    skip.textContent='Skip';
    const host=modal.querySelector('.reward-host');
    const advance=()=>{if(modal.open && host.isConnected) celebrate(evolved,action,previewTier)};
    skip.onclick=e=>{e.stopPropagation();advance()};
    cheer(host,members,reward,reduced,advance);
  }else{
    const reading=main.querySelector('.reading');
    if(!main.querySelector('.recall-list')&&reading.getBoundingClientRect().bottom<reading.offsetHeight*.75) reading.scrollIntoView({block:'start'});
    cheer(reading,members,reward,reduced);
  }
}
function feedback(){
  const [kid,pet]=team(state),s=mission();
  const end=btn('next','Finish and clear writing','link');
  return `<div class="lesson">
    <section class="reading">
    <small>${text(s.genre)} · Writing checked&nbsp;✓</small>
    <h1>${text(s.title)}</h1><p class="quote">${text(s.quote)}</p>
    <div class="speech"><h3>${s.praise?'★ What worked well':'Your next step'}</h3><p data-read="praise">${text(s.praise||'Choose one activity to try in your book, then read your writing aloud.')}</p>
    <b>— ${pet.name}</b></div>
    <div class="tools">${btn('listen','▷ Listen','secondary')}${btn('draft','My writing','secondary')}</div>
    <p class="voice-note" role="status"></p>
    <div class="mini">${art(kid)}${art(pet)}</div>
    </section>
    <section class="brief">
    ${missionMeter()}
    ${finished()?`<h2>Mission complete!</h2><p data-read="finish">${progressText(s.tasks)} Read your new writing aloud. What sounds better?</p>
      <details><summary>Review activities</summary>${s.tasks.map(t=>'<p><b>'+text(t.name)+'</b> · '+text(t.check||t.cue||t.prompt||t.line)+'</p>').join('')}</details>
      <div class="summary">${team(state).map(trail).join('')}</div>
      ${btn('next','Finish and clear writing','primary')}${btn('crew','Visit my crew','secondary')}`:
    `<div class="options">${taskTabs(s.tasks,skill,state)}</div>
    ${challenge({tasks:s.tasks,skill,ownTurn,state,pet,btn})}
    ${end}`}
    </section></div>`;
}
function render(mode){
  answers.cancel();
  clearMotion();
  reader.stop();
  document.body.classList.toggle('calm',state.calm);
  status.textContent=warning||'';
  main.innerHTML=view==='home'?home():feedback();
  answers.restore();
  if(!modal.open) main.focus({preventScroll:true});
  if(mode==='task' && matchMedia('(max-width:890px)').matches) main.querySelector('.lesson .brief')?.scrollIntoView({block:'start'});
  else window.scrollTo(0,0);
  setStage(mode);
}
function show(title,body,cls=''){
  reader.stop();
  if(!['before-evolution','cinema','reveal','reveal single'].includes(cls)) answers.cancel();
  modal.className=cls;
  modal.innerHTML=`<div class="heading"><h2 id="title">${title}</h2>${btn('close','Close','secondary')}</div>${body}`;
  if(!modal.open) modal.showModal();
  modal.scrollTop=0;
  modal.querySelector('button').focus({preventScroll:true});
}
function crew(kind='kid'){
  if(kind==='gallery' && complete(state)) return show('Legendary Writers',gallery(),'wide trophy');
  const cards=roster.filter(c=>c.kind===kind).map((c,index)=>{
    const n=stage(state,c);
    return `<button class="portrait-card" style="--order:${index}" aria-label="${c.name}, Stage ${n}" data-do="select-${c.id}" aria-pressed="${state[kind]===c.id}">
      ${art(c)}<b>${c.name}</b><small>${n===5?'★ Legend':'Stage '+n}${c.id===state[kind]?' ✓':''}</small></button>`;
  }).join('');
  show('My crew',`<p>Choose a hero and a sidekick. Each keeps their own progress.</p>
    <div class="options">${[['kid','Heroes'],['pet','Sidekicks'],['gallery','Legends · '+legends().length+'/15']].map(([id,label])=>
      `<button data-do="pick-${id}" aria-pressed="${kind===id}">${label}</button>`).join('')}</div>
    ${kind==='gallery'?gallery():`<div class="cards">${cards}</div>`}
    <div class="foot lineup"><div class="partners" aria-hidden="true">${team(state).map(c=>art(c)).join('')}</div>
    <div class="bio" aria-live="polite">${team(state).map(c=>`<p><b>${c.name}</b> · ${c.forms[0][1]}</p>`).join('')}</div>
    ${btn('close','Let’s go, team!','primary')}</div>`,'wide');
}
function gallery(){
  return `<p>${complete(state)?'All 15 friends have fully evolved!':'Fully evolve all 15 friends to reveal your team portrait.'}</p>
    <div class="cards ${complete(state)?'portrait':''}">${roster.map(c=>stage(state,c)===5?
    `<figure>${art(c)}<figcaption>${c.name}</figcaption></figure>`:`<figure>?<figcaption>${c.name}</figcaption></figure>`).join('')}</div>`;
}
// The result is already saved. A missed frame, unavailable canvas or Skip
// always leads to the same comparison without awarding any more XP.
function celebrate(evolved,action,previewTier){
  const level=c=>previewTier||stage(state,c);
  const result=()=>reveal(evolved,action,previewTier);
  if(calm() || document.hidden) return result();
  const names=evolved.map(c=>c.name).join(' &amp; ');
  const titles=evolved.map(c=>c.forms[level(c)-1][0]).join(' &amp; ');
  show(evolved.length===1?'Evolution':'Double evolution',`
    <canvas class="magic" aria-hidden="true"></canvas>
    <div class="form-name">${names}</div>
    <div class="form-name newForm" aria-hidden="true">${titles}</div>`,'cinema');
  const skip=modal.querySelector('button');
  skip.textContent='Skip';
  skip.dataset.do='skip';
  const canvas=modal.querySelector('.magic');
  const oldName=modal.querySelector('.form-name'), newName=modal.querySelector('.newForm');
  let frame,start,stopSound;
  const live=()=>modal.open && canvas.isConnected;
  function end(){
    clearTimeout(timeout);
    cancelAnimationFrame(frame);
    stopSound?.();
    modal.removeEventListener('cancel',escape);
    modal.removeEventListener('close',closed);
    if(live()) result();
  }
  function escape(event){event.preventDefault();end()}
  function closed(){if(!modal.open) end()}
  modal.addEventListener('cancel',escape);
  modal.addEventListener('close',closed);
  skip.onclick=event=>{event.stopPropagation();end()};
  const timeout=setTimeout(end,2000);
  Promise.all(evolved.map(c=>prepareFigure({id:c.id,tier:level(c)-1}))).then(figures=>{
    clearTimeout(timeout);
    if(!live() || calm() || document.hidden) return end();
    const paint=stagePainter(canvas,figures);
    function draw(now){
      if(!live() || calm() || document.hidden) return end();
      start??=now;
      const t=(now-start)/1000;
      if(t>=duration) return end();
      try{paint(t)}catch{return end()}
      if(!t){
        modal.classList.add('playing');
        stopSound=playEvolutionSound();
      }
      const {name,intro}=phase(t);
      oldName.style.opacity=intro;
      newName.style.opacity=name;
      newName.style.transform='translateY('+(1-name)*14+'px)';
      frame=requestAnimationFrame(draw);
    }
    frame=requestAnimationFrame(draw);
  }).catch(end);
}
function reveal(evolved,action,previewTier){
  const last=evolved.some(c=>stage(state,c)===5);
  const label=action==='checked'?'Writing checked':action.startsWith('power')?'Change tried':action.startsWith('word')?'Synonym found':action.startsWith('spell')?'Spelling solved':'Punctuation checked';
  show(previewTier?'Evolution preview':complete(state)?'Legendary Writers!':'Evolution!',`
    <small>${previewTier?'Your XP hasn’t changed.':label+' · +'+XP+' XP'}</small>
    ${evolved.map(c=>{
      const n=previewTier||stage(state,c);
      return `<div class="evolution"><div class="compare">${art(c,n-1)}<b>→</b>${art(c,n)}</div>
      <div><h3>${c.forms[n-1][0]} · ${n}/5</h3><p>${c.forms[n-1][1]}</p></div></div>`;
    }).join('')}
    ${last&&!previewTier?'<p>Added to your Legends! Keep your team or choose a new friend.</p>':''}
    <div class="options">${btn('close','Continue','primary')}${previewTier?'':complete(state)?btn('pick-gallery','Team portrait'):last?btn('pick-'+evolved.find(c=>stage(state,c)===5).kind,'Choose a friend'):''}</div>`,evolved.length===1?'reveal single':'reveal');
}
function settings(focus){
  const voice=reader.options();
  show('Settings',`<div class="listening">
      <h3>Listen</h3>
      <div class="preference-row">
        <div class="voice-only">Voice<br><b>${text(voice.voice)}</b></div>
        ${btn('pace','Pace<br><b>'+voice.pace+'</b>','secondary')}
        ${btn('preview','▷ Try voice','preview-voice')}
      </div>
      <p class="voice-note" role="status"></p>
    </div>
    <div class="preference-row">
      ${btn('sound','Reward sounds · '+(soundOn()?'On':'Off'),'secondary')}
      ${btn('calm','Calm motion · '+(state.calm?'On':'Off'),'secondary')}
    </div>
    <h3>See your team evolve</h3>
    <div class="trial-options">${btn('quick','Preview sidekick','secondary')}${btn('evolution','Preview double evolution','secondary')}</div>
    <small>Previews don’t change your XP.</small>
    <h3>On this device</h3>
    <small>This browser keeps your crew, XP and settings. Finish and clear your writing before sharing the device. Your writing also clears when you leave or after a break.</small>
    ${mission()?'':btn('reset','Reset this device’s crew','link')}`,'settings');
  if(focus) modal.querySelector('[data-do="'+focus+'"]')?.focus();
}

function listen(){
  const item=mission(),task=currentTask();
  const card=main.querySelector('.word-card[data-index="'+skill+'"]');
  const reply=card?answers.reply(task):'';
  const script=narration(item,skill,{ownTurn,hint:main.querySelector('.hint')?.open,
    completed:finished()&&!card,reply});
  reader.play(main.querySelector('[data-do="listen"]'),script,card);
}

function discardWriting(reason){
  waitingReveals.length=0;
  answers.clear();
  studio.clear();
  modal.close();
  modal.replaceChildren();
  state={...fresh(),kid:state.kid,pet:state.pet,points:state.points,calm:state.calm};
  skill=0;ownTurn=false;view='home';
  render();
  if(reason==='idle') status.textContent='Writing cleared after a break. Your team kept its XP.';
}

function act(action){
  if(action==='preview') return reader.play(modal.querySelector('[data-do="preview"]'),{...previewLine,id:null});
  if(action==='pace'){
    reader.set('slow');
    return settings(action);
  }
  if(action!=='listen') reader.stop();
  if(action==='camera'||action==='files') return studio.open(action);
  if(action==='draft'){answers.cancel();return studio.review()}
  if(action==='next') return show('Clear this writing?',`<p>The draft and feedback will disappear. Your crew keeps its XP.</p>${btn('clear','Clear writing','primary')}`);
  if(action==='clear') return discardWriting();
  if(action==='quick'||action==='evolution'){
    const both=action==='evolution';
    return playReward({action:'preview',previewTier:both?5:2,evolved:both?team(state):[team(state)[1]]});
  }
  if(action==='own'||action==='model'){
    ownTurn=action==='own';
    render('task');
    main.querySelector('.brief').scrollIntoView({block:'center'});
    return;
  }
  if(['home','check','confirm'].includes(action)||action.startsWith('task-')) ownTurn=false;
  if(action==='close') return modal.close();
  if(action==='settings') return settings();
  if(action==='crew') return crew();
  if(action.startsWith('pick-')) return crew(action.slice(5));
  if(action.startsWith('select-')){
    const id=action.slice(7);
    choose(state,id);
    changedMember=state.kid===id?'kid':'pet';
    modal.addEventListener('close',onTeamChosen,{once:true});
    const hint=main.querySelector('.hint')?.open;
    persist(); render();
    if(hint) main.querySelector('.hint').open=true;
    crew('pet');
    modal.querySelector('[aria-pressed="true"].portrait-card')?.focus({preventScroll:true});
    return;
  }
  if(action==='sound'){toggleSound(); return settings('sound')}
  if(action==='calm'){
    state.calm=!state.calm;
    document.body.classList.toggle('calm',state.calm);
    clearMotion();
    persist();
    return settings('calm');
  }
  if(action==='reset') return show('Reset your crew?',`<p>This permanently removes progress for every hero and sidekick on this browser.</p>${btn('confirm','Erase crew progress','primary')}`);
  if(action==='listen') return listen();
  modal.close();
  if(action==='confirm'){state=fresh(); view='home'; skill=0}
  if(action==='feedback'){skill=resume();ownTurn=false}
  if(action==='home'||action==='feedback') view=action;
  if(action.startsWith('task-')) skill=Number(action.slice(5));
  let key;
  if(action==='check'&&mission()) key='checked';
  if(action==='try' && ownTurn && currentTask().kind==='power'){
    key=currentTask().key;
    ownTurn=false;
  }
  if(action==='review' && currentTask().kind==='review') key=currentTask().key;
  if(action==='oral' && currentTask().oral) key=currentTask().key;
  if(action==='continue') skill=resume();
  let reward;
  if(key){
    reward=award(key);
    skill=resume();
    view='feedback';
  }
  const mode=action==='check'||action==='feedback'?'mission':action==='home'?'adventure':'task';
  persist(); render(mode);
  if(reward) playReward(reward);
}
document.addEventListener('click',e=>{
  const button=e.target.closest('button');
  if(!button||button.disabled||button.closest('[data-intake]')) return;
  if(button.dataset.actor) return react(button);
  if(button.dataset.do!=='calm') tap(button);
  if(button.dataset.do) act(button.dataset.do);
});
installCutouts();
({state,warning}=load());
watchMotion(modal);
render();
