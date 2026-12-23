import {pageTools} from './pages-ui.js';
import {lineup,greet} from './lineup.js';
import {createProfiles,juniorProfile,partnerProfile} from './profiles.js';
import {active,calendar,credits,getPair,illustration,level,levels,levelNames,loadBooks,needsYear,owned,restoreBooks,saveBooks,selectPair,yearPage,yearsFor} from './books.js';
import {archive,handover,pairTrail,partners,shelf,stages} from './library.js';
import {key as juniorKey} from './storage.js';
import {createAnswers} from './answers.js';
import {writingSession} from './writing.js';
import {wordInLine,text,challenge,extraOffer,jobsDone,nextExtra,taskTabs,progressText} from './lesson.js';
import {misread,remember,putBack} from './exits.js';
import {takeExtra} from './mission.js';
import {createReader} from './reader.js';
import {naturalVoice} from './natural-voice.js';
import {afterScript,beforeScript,pickAfter,pickBefore} from './first-look.js';
import {duration,phase,prepareFigure,stagePainter} from './evolution.js';
import {hearWord,narration,previewLine,readWhole} from './narration.js';
import {roster,juniorArt,thumbnail} from './roster.js';
import {calm,clearMotion,watchMotion,setStage,react,tap,welcomeTeam} from './motion.js';
import {stageMeter,fresh,stage,choose,claimActivity,earnedPoints,settle,MISSION,XP,team,complete} from './progress.js';
import {chime,cheer,soundOn,toggleSound,playEvolutionSound} from './rewards.js';
import {load,save} from './storage.js';

const reader=createReader(naturalVoice());
const meet=createProfiles(reader);
// 'stuck' is the student's own turn with a smaller step on offer.
let ownTurn=false,changedMember,undo;
const onTeamChosen=()=>welcomeTeam(changedMember);
const main=document.querySelector('main'), modal=document.querySelector('dialog');
const status=document.querySelector('aside');
modal.addEventListener('close',()=>{if(!modal.open) reader.stop(modal)});
main.addEventListener('toggle',e=>{if(e.target.classList.contains('hint')) reader.stop()},true);
let state,warning,books,yearBook;
const pair=()=>active(books);
const header=document.querySelector('header');
let view='home',skill=0;
const studio=writingSession(main,()=>act('check'),discardWriting,reader);
const portfolio=pageTools({
  modal,main,studio,show,art:(...args)=>art(...args),
  profile:()=>({books,state}),
  update(merged){
    state=merged;books=merged.books;
    const juniorWarning=books.junior?save(state):'';
    persist();render();return warning||juniorWarning;
  },
  reset:()=>act('confirm')
});
const mission=()=>studio.mission;
const tasks=()=>mission()?.tasks||[];
const finished=()=>state.finished;
const resume=()=>Math.max(0,tasks().findIndex(t=>!state[t.key]&&!t.optional));
const currentTask=()=>tasks()[skill];
// The finish screen, unless the student has opened the extra power-up.
const onFinish=()=>finished()&&!(currentTask()?.optional&&!state[currentTask().key]);
const triedChange=()=>jobsDone(tasks(),state).some(t=>t.kind==='power');
// Stay with the same kind of job while there is one, so the page doesn't jump.
function nextJob(kind){
  const same=tasks().findIndex(t=>t.kind===kind&&!state[t.key]&&!t.optional);
  return same<0?resume():same;
}
function persist(){
  books.calm=state.calm;
  const juniorWarning=books.year<4&&books.junior?save(state):'';
  warning=saveBooks(books)||juniorWarning;
}
function award(key,options) {
  const reward=claimActivity(state,state.piece,key,tasks(),options);
  if(reward && currentTask()?.kind==='review' && key===currentTask().key) reward.review=true;
  return reward;
}
const art=(c,n=stage(state,c),small=false)=>{
  const src=juniorArt(c.id,n);
  return `<img src="${small?thumbnail(src):src}" alt="${c.forms[n-1][0]}">`;
};
// Keep fine ink lines legible when a display needs more pixels than the
// illustration supplies. Only observe character art, never writing photos.
if(typeof ResizeObserver==='function'){
  const sizes=new ResizeObserver(entries=>{
    for(const {target:img,contentRect:box} of entries){
      if(!img.isConnected){sizes.unobserve(img);continue}
      const density=window.devicePixelRatio||1;
      const scale=Math.min(box.width/img.naturalWidth,box.height/img.naturalHeight);
      img.classList.toggle('print-detail',density>1 && scale*density>1.1);
    }
  });
  document.addEventListener('load',event=>{
    const img=event.target;
    if(img instanceof HTMLImageElement&&img.matches('.lineup img,.actor img,.first-heroes img,.compare img,.panel-spread>img,.year-pet')){
      // A new evolution can replace the source without changing the box.
      sizes.unobserve(img);
      sizes.observe(img);
    }
  },true);
}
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
function actor(c,mini=false){
  return `<button type="button" class="${mini?'mini-member':'actor'} ${c.kind}" data-actor="${c.id}" aria-haspopup="dialog" aria-label="Meet ${c.name}">
    ${mini?'':'<span class="shade" aria-hidden="true"></span>'}${art(c)}</button>`;
}
function home(){
  const [kid,pet]=team(state), s=mission();
  const activity=s?.tasks[resume()]?.name;
  return `<div class="board${s?'':' start'}">
    ${pair()?`<section class="comic"><small>BOOK TWO · LEGENDS IN INK</small>${lineup(pair(),level(books,pair()),true)}${pairTrail(books)}</section>`:`<section class="scene" aria-label="My team"><div class="pair">${actor(kid)}${actor(pet)}<span class="spell" role="status"></span></div>
    <div class="trails">${trail(kid)}${trail(pet)}</div></section>`}
    <section class="brief">
    <div class="eyebrow">${s?'Year '+books.year:btn('year','Year '+books.year+' · Change','change-year')}</div>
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
  // Moving to another card stops the one that is being read.
  mission,select:index=>{if(index!==skill) reader.stop();skill=index},check:studio.check,stopReading:()=>reader.stop(),
  passed(key){
    const reward=award(key);
    if(!reward) return;
    persist();
    undo=null;
    main.querySelector('.card-note').replaceChildren();
    main.querySelector('.mission-xp').outerHTML=missionMeter();
    main.querySelector('.options').innerHTML=taskTabs(tasks(),skill,state);
    playReward(reward);
  }
});
// Once the mission is done the bar is full, even when a job was left.
const missionWidth=points=>(finished()?100:Math.min(100,100*points/MISSION))+'%';
function missionMeter(){
  const points=earnedPoints(state,tasks());
  return `<div class="mission-xp" role="status">
    <span>★ Mission XP</span><span class="meter"><span style="width:${missionWidth(points)}"></span></span>
    <b>${points*XP}${finished()?' XP':' / '+MISSION*XP}</b></div>`;
}

// A second word can finish while an evolution is playing. Keep its XP
// and queue another reveal only if that word also crossed a threshold.
const waitingReveals=[];
modal.addEventListener('close',()=>{
  if(!modal.open&&waitingReveals.length) playReward(waitingReveals.shift());
});
function playReward(reward){
  if(!reward.previewTier&&!reward.points&&!reward.finished) return;
  if(modal.open&&modal.matches('.before-evolution,.cinema,.reveal')){
    if(reward.evolved.length) waitingReveals.push(reward);
    return;
  }
  const {evolved,previewTier}=reward;
  if(pair()){
    const p=pair(), n=level(books,p);
    if(evolved.length) return showPanel(p,n,false);
    const score=books.scores[p.id], base=levels[n-1];
    const meter=n===5?{max:true,percent:100}:{percent:100*(score-base)/(levels[n]-base),value:(score-base)*XP,limit:(levels[n]-base)*XP};
    return cheer(main.querySelector('.reading'),[{name:p.name,art:lineup(p,n),...meter}],reward,calm());
  }
  const members=(previewTier?evolved:team(state)).map(c=>{
    const tier=previewTier?previewTier-1:stage(state,c)-(evolved.includes(c)?1:0);
    return {name:c.name,art:art(c,tier),...(!previewTier&&stageMeter(state,c,tier,reward.was))};
  });
  const reduced=calm();
  const fill=main.querySelector('.mission-xp .meter span');
  const from=earnedPoints(state,tasks())-(reward.points||0);
  if(!previewTier && !reduced && fill?.animate) fill.animate([{width:reward.finished?100*from/MISSION+'%':missionWidth(from)},{width:fill.style.width}],{duration:750,easing:'ease-out'});
  // Keep the old form on screen until the evolution sequence begins.
  if(evolved.length){
    show(previewTier?'Evolution preview':'Stage complete!', '<div class="reward-host"></div>','before-evolution');
    const skip=modal.querySelector('button');
    skip.textContent='Skip';
    const host=modal.querySelector('.reward-host');
    const advance=()=>{if(modal.open && host.isConnected) celebrate(reward)};
    skip.onclick=e=>{e.stopPropagation();advance()};
    cheer(host,members,reward,reduced,advance);
  }else{
    const reading=main.querySelector('.reading');
    if(!main.querySelector('.recall-list')&&reading.getBoundingClientRect().bottom<reading.offsetHeight*.75) reading.scrollIntoView({block:'start'});
    cheer(reading,members,reward,reduced);
  }
}
function feedback(){
  const [kid,juniorPet]=team(state),s=mission();
  const pet=pair()?{name:pair().pet,id:pair().id}:juniorPet;
  const end=btn('next','Finish and clear writing','link');
  const positives=view==='strengths';
  const artwork=pair()?lineup(pair(),level(books,pair()),true):actor(kid,true)+actor(juniorPet,true);
  const next=onFinish()?'Review mission':currentTask()?.kind==='power'?'Go to my power-up':'Go to activities';
  return `<div class="lesson ${positives?'positives':'practice-page'}">
    <section class="reading">
      <div class="issue-title">
      <small>${text(s.genre)} · Writing checked&nbsp;✓</small>
      <h1>${positives?'What went well':onFinish()?'My mission':currentTask()?.kind==='power'?'My power-up':'My activities'}</h1>
      </div>
      <div class="mini">${artwork}${pair()?`<b class="byline">${pair().name}</b>`:''}</div>
      <div class="tools">${btn('listen','▷ Listen','secondary')}${btn('draft','My writing','secondary')}
      ${studio.piece.saved?'<span class="saved-note">✓ Saved in my book</span>':btn('add','Add to my book','save-page')}</div>
      <p class="voice-note" role="status"></p>
      ${!positives&&s.strengths.length?btn('strengths','← What went well','link'):''}

    </section>
    <section class="brief">
    ${positives?'':'<p class="card-note" role="status"></p>'}
    ${positives?`
      <h2 class="from-pet">${pair()?`A message from ${pet.name}`:`A note from ${pet.name}`}</h2>
      ${pickBefore(s.year,studio.piece.pick)}
      <ul class="strength-list">${s.strengths.map((item,i)=>`
        <li data-read="strength${i}">
          ${item.label?`<h3>${text(item.label)}</h3>`:''}
          <p>${wordInLine(item.message,item.focus,'mark')}</p>
        </li>`).join('')}</ul>
      ${btn('practice',next+' →','primary')}
      ${end}`: `${missionMeter()}
    ${onFinish()?`<h2>Mission complete!</h2><p data-read="finish">${progressText(s.tasks,state)} ${triedChange()?'Read your new writing aloud. What sounds better?':readWhole}</p>
      ${pickAfter(s.year,studio.piece.pick)}
      <details><summary>Review activities</summary>${jobsDone(s.tasks,state).map(t=>'<p><b>'+text(t.name)+'</b> · '+text(t.check||t.cue||t.prompt||t.line)+'</p>').join('')}</details>
      ${extraOffer(s,state,btn)}
      <div class="summary">${pair()?pairTrail(books):team(state).map(trail).join('')}</div>
      ${btn('next','Finish and clear writing','primary')}${btn('crew','Visit my crew','secondary')}`:
    `${finished()?'':`<div class="options">${taskTabs(s.tasks,skill,state)}</div>`}
    ${challenge({tasks:s.tasks,skill,ownTurn,state,pet,btn,year:s.year})}
    ${end}`}`}
    </section></div>`;
}
function focusOn(element){
  element.tabIndex=-1;
  element.focus({preventScroll:true});
}
function render(mode){
  answers.cancel();
  clearMotion();
  reader.stop();
  undo=null;
  document.body.classList.toggle('calm',state.calm);
  status.textContent=warning||'';
  document.body.dataset.edition=view==='year'||view==='shelf'||view==='handover'?'library':pair()?'ink':'story';
  header.hidden=view==='year';
  header.querySelector('.crew').hidden=!!mission()||view==='shelf';
  const opening=view==='shelf'&&needsYear(books);
  header.querySelector('.brand').disabled=opening||books.year>=4&&!pair();
  main.innerHTML=view==='year'?yearPage(books.year,!yearBook,yearBook):
    view==='shelf'?shelf(books,state,art,opening):
    view==='handover'?handover(books,state,art):
    view==='home'?home():feedback();
  if(view==='shelf') portfolio.counts();
  answers.restore();
  // A new card takes the focus itself, so a keyboard goes on from there.
  if(!modal.open) focusOn(main.querySelector('.lesson .brief h2')||main);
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
    const picked=c.id===state[kind];
    return `<section class="portrait-card" style="--order:${index}">
      <button class="portrait-meet" data-junior="${c.id}" aria-haspopup="dialog" aria-label="Meet ${c.name}, Stage ${n}">
        ${art(c,n,true)}<b>${c.name}</b><small>${n===5?'★ Legend':'Stage '+n}</small></button>
      <button class="portrait-choose" aria-label="Choose ${c.name}" data-do="select-${c.id}" aria-pressed="${picked}">${picked?'✓ Chosen':'Choose'}</button>
    </section>`;
  }).join('');
  show('My crew',`<p>Tap a picture to meet a friend. Tap Choose to add them to your crew.</p>
    <div class="options">${[['kid','Heroes'],['pet','Sidekicks'],['gallery','Legends · '+legends().length+'/15']].map(([id,label])=>
      `<button data-do="pick-${id}" aria-pressed="${kind===id}">${label}</button>`).join('')}</div>
    ${kind==='gallery'?gallery():`<div class="cards">${cards}</div>`}
    <div class="foot crew-summary"><div class="partners" aria-hidden="true">${team(state).map(c=>art(c)).join('')}</div>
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
function celebrate(reward){
  const {evolved,previewTier}=reward;
  const level=c=>previewTier||stage(state,c);
  const titles=evolved.map(c=>c.forms[level(c)-1][0]).join(' &amp; ');
  const actors=evolved.map(c=>({id:c.id,name:c.name,tier:level(c)-1}));
  return animateEvolution(actors,titles,()=>reveal(reward));
}
function animateEvolution(actors,titles,result){
  if(calm() || document.hidden) return result();
  const names=actors.map(c=>c.name).join(' &amp; ');
  show(actors.length===1?'Evolution':'Double evolution',`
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
  // A double evolution may need four full-resolution cutouts over school Wi-Fi.
  const timeout=setTimeout(end,8000);
  Promise.all(actors.map(prepareFigure)).then(figures=>{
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
function reveal({evolved,action,previewTier,points,finished:done}){
  const last=evolved.some(c=>stage(state,c)===5);
  const label=done?'Mission complete':action==='checked'?'Writing checked':action.startsWith('power')?'Change tried':action.startsWith('word')?'Synonym found':action.startsWith('spell')?'Spelling solved':'Punctuation checked';
  show(previewTier?'Evolution preview':complete(state)?'Legendary Writers!':'Evolution!',`
    <small>${previewTier?'Your XP hasn’t changed.':label+(points?' · +'+points*XP+' XP':'')}</small>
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
        ${voice.choice?btn('voice','Voice<br><b>'+text(voice.voice)+'</b>','secondary'):`<div class="voice-only">Voice<br><b>${text(voice.voice)}</b></div>`}
        ${btn('pace','Pace<br><b>'+voice.pace+'</b>','secondary')}
        ${btn('preview','▷ Try voice','preview-voice')}
      </div>
      <p class="voice-note" role="status"></p>
    </div>
    <div class="preference-row">
      ${btn('sound','Reward sounds · '+(soundOn()?'On':'Off'),'secondary')}
      ${btn('calm','Calm motion · '+(state.calm?'On':'Off'),'secondary')}
    </div>
    ${books.year<4&&books.junior?`<div class="trial-options">${btn('quick','Preview sidekick','secondary')}</div>
    <small>This preview doesn't change your XP.</small>`:''}
    ${mission()||needsYear(books)?'':btn('year','Change year level · Year '+books.year,'secondary')}
    <h3>On this device</h3>
    <small>Saved pages, teams and XP stay in this browser. Anyone using it can read them. Finish and clear removes just the working copy. Back up your books and reset this device before handing it over.</small>
    ${mission()?'':btn('transfer','Export or restore my books','secondary')+btn('reset','Reset both books','link')}`,'settings');
  if(focus) modal.querySelector('[data-do="'+focus+'"]')?.focus();
}

// A spelling card says its word. A writing job reads the whole card.
function hear(key){
  const index=tasks().findIndex(t=>t.key===key),task=tasks()[index];
  if(!task) return;
  skill=index;
  const button=main.querySelector('[data-do="hear:'+key+'"]');
  return task.kind==='spelling'?reader.play(button,hearWord(task)):listen(button);
}
function listen(button=main.querySelector('[data-do="listen"]')){
  const item=mission(),task=currentTask();
  if(view==='strengths'){
    const lines=item.strengths.map(r=>r.label?r.label+'. '+r.message:r.message);
    return reader.play(button,beforeScript(item.year,studio.piece.pick,{id:null,lines,targets:lines.map((_,i)=>'strength'+i)}));
  }
  const card=main.querySelector('.word-card[data-index="'+skill+'"]');
  const reply=card?answers.reply(task):'';
  const script=narration(item,skill,{ownTurn,hint:main.querySelector('.hint')?.open,
    completed:onFinish()&&!card,changed:triedChange(),offer:nextExtra(item,state)?.name,reply});
  reader.play(button,onFinish()&&!card?afterScript(item.year,studio.piece.pick,script):script,card);
}

function discardWriting(reason){
  waitingReveals.length=0;
  reader.forget();
  answers.clear();
  studio.clear();
  modal.close();
  modal.replaceChildren();
  state={...fresh(),books,kid:state.kid,pet:state.pet,points:state.points,calm:state.calm};
  skill=0;ownTurn=false;view='home';
  render();
  if(reason==='idle') status.textContent='Writing cleared after a break. Your team kept its XP.';
}

let beforeChange='home';
main.addEventListener('submit',event=>{
  if(!event.target.matches('.year-page')) return;
  event.preventDefault();
  const year=Number(new FormData(event.target).get('year'));
  if(!yearsFor(yearBook).includes(year)) return;
  books.year=year;
  books.confirmed=calendar();
  if(year<=3) books.junior=true;
  studio.setYear(year);
  const chosen=yearBook;
  yearBook=undefined;
  persist();
  // From a cover, continue straight into that book. Settings changes return
  // to the library, where a child can also revisit an earlier book.
  if(chosen&&(year<4||pair())){
    view='home';
    return render('adventure');
  }
  view='shelf';
  render();
  if(chosen==='senior') act('partners');
});

function showPanel(p,n,replay){
  const title=n===5?p.title:levelNames[n-1];
  function result(){
    const note=n===3&&credits(books)?'You can recruit another team.':n===5?'Added to your Hall of Legends.':'';
    show(title,`<p>${p.name} · Level ${n}</p>
      <div class="panel-spread">${lineup(p,n)}${illustration(p,n)}</div>
      <p>${replay?'Replay · Your XP stays the same.':note}</p>
      ${btn(replay?'partners':'close',replay?'Back to teams':'Continue','primary')}`,'splash');
    if(!calm()) chime(true);
  }
  if(n===1) return result();
  const actors=['hero','pet'].map(role=>({id:p.id,role,name:p[role],tier:n-1}));
  return animateEvolution(actors,title,result);
}

// The card goes, or the next idea takes its place. It costs no XP, and it can
// be undone until the student does something else.
function dropCard(key){
  const s=mission(),index=s.tasks.findIndex(t=>t.key===key),kind=s.tasks[index]?.kind;
  // Checks in progress find their card by its place in the list.
  answers.cancel();
  const memory=remember(s),change=misread(s,key,state);
  if(!change) return;
  ownTurn=false;
  skill=change==='swapped'?index:nextJob(kind);
  const reward=settle(state,s.tasks);
  if(reward) persist();
  render('task');
  const note=main.querySelector('.card-note');
  note.textContent=change==='swapped'?'Thanks for checking. Here’s another idea.':'Thanks for checking. We read that wrong, so that card is gone.';
  if(reward) return playReward(reward);
  undo={memory,index};
  note.insertAdjacentHTML('beforeend',btn('putback','Put it back','link'));
  // Tab goes to Put it back, then on to the card.
  focusOn(note);
  note.scrollIntoView({block:'nearest'});
}

function act(action){
  const [command,id,num]=action.split(':');
  const n=Number(num);
  if(action==='add'&&mission()) return portfolio.open('add');
  if((command==='pages'||action==='transfer')&&!mission())return portfolio.open(command,id);
  if(action==='books'&&!mission()){
    modal.close();view='shelf';return render();
  }
  if(view==='shelf'&&(action==='junior'||action==='senior')&&needsYear(books)){
    yearBook=action;view='year';return render();
  }
  if(action==='back-books'){
    yearBook=undefined;view='shelf';return render();
  }
  if(action==='year'&&!mission()){
    modal.close();beforeChange=view;yearBook=undefined;view='year';return render();
  }
  if(action==='cancel-year'){view=beforeChange;return render()}
  if(action==='junior'){
    if(books.year>=4) return show('My First Heroes',archive(state,art),'wide');
    view='home';return render('adventure');
  }
  if(command==='memory'){
    const c=roster.find(c=>c.id===id);
    if(c&&n>=1&&n<=stage(state,c)){
      if(n>1) return celebrate({evolved:[c],previewTier:n});
      return show(c.forms[0][0],`<div class="memory">${art(c,1)}<p>${c.forms[0][1]}</p>${btn('junior','Back to my heroes')}</div>`);
    }
    return;
  }
  if(action==='senior'&&pair()){view='home';return render()}
  if(action==='partners'||action==='senior'){
    return show('Legends in Ink',partners(books,!!mission()),'wide teams');
  }
  if(command==='duo'&&!mission()){
    const first=!pair();
    if(!selectPair(books,getPair(id))) return;
    modal.close();
    view=first&&books.junior?'handover':'home';
    persist();return render();
  }
  if(command==='stages'||command==='replay'){
    const p=getPair(id);
    if(!p||!owned(books,p)) return;
    if(command==='stages') return show(p.name,stages(books,p),'wide teams');
    if(n>=1&&n<=level(books,p)) return showPanel(p,n,true);
    return;
  }
  if(action==='preview') return reader.play(modal.querySelector('[data-do="preview"]'),{...previewLine,id:null});
  if(action==='pace'||action==='voice'){
    reader.set(action==='pace'?'slow':'device');
    return settings(action);
  }
  if(command==='hear') return hear(id);
  if(action!=='listen') reader.stop();
  if(action==='camera'||action==='files') return studio.open(action);
  if(action==='draft'){answers.cancel();return studio.review()}
  if(action==='next') return show('Clear this writing?',`<p>Your draft and feedback will disappear. ${studio.piece?.saved?'Your saved pages will stay in My books.':'Unsaved photos will be cleared.'} Your team keeps its XP.</p>${btn('clear','Clear writing','primary')}`);
  if(action==='clear') return discardWriting();
  if(action==='quick'&&books.year<4&&books.junior){
    return playReward({action:'preview',previewTier:2,evolved:[team(state)[1]]});
  }
  if(['own','model','stuck'].includes(action)){
    ownTurn=action==='stuck'?action:action==='own';
    render('task');
    main.querySelector('.brief').scrollIntoView({block:'center'});
    return;
  }
  if(['home','check','confirm'].includes(action)||action.startsWith('task-')) ownTurn=false;
  if(command==='misread'&&mission()) return dropCard(id);
  if(action==='extra'||action==='notnow'){
    if(!mission()||!finished()) return;
    const extra=action==='extra'&&takeExtra(mission());
    skill=extra?tasks().indexOf(extra):0;
    ownTurn=false;
    return render('task');
  }
  if(action==='putback'){
    if(!undo) return;
    const {memory,index}=undo;
    putBack(mission(),memory);
    skill=index;ownTurn=false;
    return render('task');
  }
  if(command==='leave'&&mission()){
    const task=tasks().find(t=>t.key===id);
    const reward=task&&award(id,{left:true});
    if(!reward) return;
    ownTurn=false;skill=nextJob(task.kind);
    persist();render('task');
    return playReward(reward);
  }
  if(action==='close') return modal.close();
  if(action==='settings') return settings();
  if(action==='crew') return pair()?act('partners'):crew();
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
    modal.querySelector('.portrait-choose[aria-pressed="true"]')?.focus({preventScroll:true});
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
  if(action==='reset') return portfolio.erase();
  if(action==='listen') return listen();
  modal.close();
  if(action==='confirm'){
    try{ localStorage.removeItem(juniorKey) }catch{}
    books=restoreBooks();
    state={...fresh(),books};
    view='shelf';skill=0;yearBook=undefined;studio.clear();
    persist();return render();
  }
  if(action==='strengths'||action==='practice'){
    view=action==='strengths'?'strengths':'feedback';
    return render('mission');
  }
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
  if(action==='continue') skill=resume();
  let reward;
  if(key){
    reward=award(key);
    skill=resume();
    view=key==='checked'&&mission().strengths.length?'strengths':'feedback';
  }
  const mode=action==='check'||action==='feedback'?'mission':action==='home'?'adventure':'task';
  persist(); render(mode);
  if(reward) playReward(reward);
}
document.addEventListener('click',e=>{
  const button=e.target.closest('button');
  if(!button||button.disabled||button.closest('[data-intake]')) return;
  if(button.dataset.member||button.dataset.greet){
    const p=button.dataset.member?getPair(button.dataset.member):pair();
    if(!p) return;
    if(button.dataset.greet) greet(button,p,level(books,p),calm());
    const profiles=['hero','pet'].map(role=>partnerProfile(books,p,role));
    return meet(button,profiles,(button.dataset.role||button.dataset.greet)==='pet'?1:0);
  }
  if(button.dataset.junior){
    const c=roster.find(item=>item.id===button.dataset.junior);
    if(c) meet(button,[juniorProfile(state,c)]);
    return;
  }
  if(button.dataset.actor){
    if(button.closest('.scene')) react(button);
    return meet(button,team(state).map(c=>juniorProfile(state,c)),button.classList.contains('pet')?1:0);
  }
  if(button.dataset.do!=='calm') tap(button);
  if(button.dataset.do) act(button.dataset.do);
});
({state,warning}=load());
books=loadBooks(juniorKey);
state.books=books;
if(books.year) state.calm=books.calm;
studio.setYear(books.year);
view=needsYear(books)||books.year>=4&&!pair()?'shelf':'home';
watchMotion(modal);
render();
