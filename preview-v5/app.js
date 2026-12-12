import {practice} from './practice.js';
import {roster} from './roster.js';
import {records,reopen,removeRecord,actions,fresh,stage,paths,choose,nextPiece,award,team,complete} from './progress.js';
import {load,save} from './storage.js';

const samples=[
  ['At the beach','Recount','A wave rose above me. I got dumped!','The short sentence “I got dumped!” makes the surprise feel sudden.',
   {name:'Add a sound', before:'A beach flag flew above me.', after:'A beach flag snapped above me.',
    why:'“Snapped” lets you hear the sharp sound of the flag in the wind.',
    line:'A wave rose above me.', prompt:'What sound did you hear as the wave rose? Change your sentence so a reader can hear it too.'},
   {name:'Show a feeling', before:'I got nervous!', after:'My hands shook as I climbed the diving board.',
    why:'Shaking hands show us how the diver feels without naming the feeling.',
    line:'I got dumped!', prompt:'How did your body react when the wave hit? Show that feeling in your own words.'}],
  ['The hidden door','Narrative','Under the stairs, I found a tiny golden door. I went closer.',
   '“Tiny golden door” gives your reader a clear picture and a mystery to solve.',
   {name:'Pick a stronger verb', before:'I went upstairs.', after:'I tiptoed upstairs.',
    why:'“Tiptoed” tells us the explorer is trying to stay quiet. “Went” leaves that out.',
    line:'I went closer.', prompt:'How did you move towards the door? Replace “went” with a word that shows how you moved.'},
   {name:'Build suspense', before:'Behind the curtain, I found a wooden chest.', after:'Behind the curtain, I found a wooden chest that was ticking.',
    why:'The ticking makes us wonder what is inside the chest.',
    line:'Under the stairs, I found a tiny golden door.', prompt:'What strange detail might you notice about the door? Add a clue that makes your reader curious.'}],
  ['Our school garden','Persuasive','Our school needs a garden. We could grow our own lunch.',
   'Growing lunch gives your reader a reason to agree with you.',
   {name:'Give an example', before:'We could help our school birds.', after:'We could help our school birds by planting bottlebrush trees.',
    why:'Naming a tree gives the reader a clear picture of how the plan could work.',
    line:'We could grow our own lunch.', prompt:'What could you grow and use for lunch? Add your own example to make your idea clear.'},
   {name:'Invite the reader', before:'Our school needs a shady spot.', after:'Where could you sit at school on a hot day?',
    why:'The question gets readers to imagine needing shade themselves.',
    line:'Our school needs a garden.', prompt:'What could a garden change for your classmates? Turn your sentence into a question that gets them thinking.'}]
];
let ownTurn=false;
const main=document.querySelector('main'), modal=document.querySelector('dialog');
const status=document.querySelector('aside');
let {state,warning}=load();
let hint="", returning=state.checked;
let demo=false, view=state.checked?'feedback':'home', skill=0;
const earned=()=>actions.filter(k=>state[k]).length;
const resume=()=>Math.max(0,actions.slice(1).findIndex(k=>!state[k]));
skill=resume();
function persist(){
  warning=demo?'Teacher practice · Changes won’t be saved.':save(state);
}
const art=(c,n=stage(state,c))=>`<img src="../preview-v4/art/heroes/${c.id}-stage${n}.png" alt="${c.forms[n-1][0]}">`;
document.addEventListener('error',e=>{
  if(e.target instanceof HTMLImageElement){
    const label=document.createElement('span');
    label.textContent=e.target.alt;
    e.target.replaceWith(label);
  }
},true);
const btn=(action,label,cls='')=>`<button data-do="${action}" class="${cls}">${label}</button>`;
const sample=()=>samples[(state.piece-1)%samples.length];
const legends=()=>roster.filter(c=>stage(state,c)===5);
function trail(c){
  const n=stage(state,c), path=paths[c.kind];
  return `<button class="trail" data-do="pick-${c.kind}">
    <strong>${c.name} <small>↗</small></strong><small>Stage ${n}</small>
    <span class="track" aria-hidden="true">${path.map((_,i)=>`<i class="${i<n?'lit':''}">${i<n?'★':'?'}</i>`).join('')}</span>
    <small>${n===5?'Fully evolved · Choose another':(path[n]-state.points[c.id])+' steps to evolve'}</small></button>`;
}
function home(){
  const [kid,pet]=team(state), s=sample();
  return `<div class="board">
    <section class="scene"><div class="pair">${art(kid)}${art(pet)}</div>
    <div class="trails">${trail(kid)}${trail(pet)}</div></section>
    <section class="brief">
    <div class="eyebrow">✦ &nbsp; Writing adventure</div>
    <h1>${kid.name} &amp; ${pet.name}</h1>
    ${btn('crew','Choose your team &nbsp; →','link')}
    <div class="paper"><small>Sample ${s[1].toLowerCase()}</small><h2>${s[0]}</h2>
      <p>${returning?"Bring your book to continue this piece.":s[2]}</p></div>
    ${state.checked?`<p>${earned()===8?'Mission complete!':'Your feedback is ready.'}</p>
      ${btn('feedback','See feedback','secondary')}${btn('next','New writing mission →','primary')}`:
      `<p>Earn up to 8 steps with a writing check, two power-ups, synonyms and editing.</p>
      ${btn('check','Check sample writing →','primary')}`}
    ${Object.keys(records(state)).length?btn('shelf','My feedback','secondary'):''}
    </section></div>`;
}
function shelf(){
  const items=Object.entries(records(state)).reverse().map(([id,done])=>{
    const s=samples[(Number(id)-1)%samples.length];
    return `<div class="record">${btn('open-'+id,'#'+id+' · '+s[0]+'<br><small>'+done.length+'/8 steps · '+(done.length===8?'Review':'Continue')+'</small>','secondary')}${btn('delete-'+id,'Delete')}</div>`;
  });
  show('My feedback',`<p>Keep your book nearby. This browser remembers your feedback and activities until you delete them or clear site data.</p>${items.join('')||'<p>No saved feedback yet.</p>'}`);
}
function challenge(){
  const key=actions[skill+1];
  if(skill<2){
    const {name,before,after,why,line,prompt}=sample()[4+skill];
    const heading=`<small>Power-up ${skill+1} of 2 · ${ownTurn?'Your turn':'Another writer’s example'}</small><h2>${name}</h2>`;
    if(!ownTurn) return heading+`
      <div class="example model"><small>Before</small><p>${before}</p>
      <small>After</small><p>${after}</p></div>
      <p><b>Why it works</b> · ${why}</p>
      ${btn('own','Try it on my sentence →','primary')}`;
    return heading+`
      <div class="example"><small>Your original sentence</small><p>${line}</p></div>
      <p>${prompt}</p>
      ${state[key]?'<b>✓ You tried this change.</b>':btn('try','I tried it in my book &nbsp; +1 ★','primary')}
      ${btn('model','See the example again','link')}`;
  }
  const [prompt,choices,correct]=practice[(state.piece-1)%samples.length][skill-2];
  return `<small>${skill<5?'Synonym '+(skill-1)+' of 3':'Editing '+(skill-4)+' of 2'} · +1 step</small>
    <h3>${prompt}</h3>
    <div class="answers">${choices.map((choice,i)=>state[key]?(i===correct?'<b>✓ '+choice+'</b>':''):btn('answer-'+i,choice,'secondary')).join('')}</div>
    <p role="status">${hint}</p>`;
}
function feedback(){
  const [kid,pet]=team(state),s=sample();
  const tabs=[['Power-ups',0,2],['Synonyms',2,5],['Editing',5,7]];
  return `<div class="lesson">
    <section class="reading">
    <small>Sample ${s[1].toLowerCase()} · Writing checked ✓</small>
    <h1>${s[0]}</h1><p class="quote">${returning?"Use the draft in your book.":s[2]}</p>
    <h3>★ What worked well</h3><p>${s[3]}</p>
    <div class="tools">${btn('listen','▷ Listen','secondary')}${btn('shelf','My feedback','secondary')}</div>
    <div class="mini">${art(kid)}${art(pet)}</div>
    </section>
    <section class="brief">
    <div class="eyebrow" role="status">✦ ${pet.name}’s challenge · ${earned()}/8 steps</div>
    ${earned()===8?`<h2>Mission complete!</h2><p>You tried two changes, found three synonyms and edited two sentences. Read your new writing aloud. What sounds better?</p><details><summary>Review activities</summary>${s.slice(4).map(t=>'<p><b>'+t.name+'</b> · '+t.prompt+'</p>').join('')}${practice[(state.piece-1)%samples.length].map(([q,a,i])=>'<p>'+q+' <b>'+a[i]+'</b></p>').join('')}</details>
      <div class="summary">${team(state).map(trail).join('')}</div>
      ${btn('next','New writing mission →','primary')}${btn('crew','Visit my crew','secondary')}`:
    `<div class="options">${tabs.map(([label,start,end])=>{
       const tasks=actions.slice(start+1,end+1);
       const done=tasks.filter(k=>state[k]).length;
       const target=done===tasks.length?start:start+tasks.findIndex(k=>!state[k]);
       return `<button data-do="task-${target}" aria-pressed="${skill>=start&&skill<end}">${label}<br>${done}/${tasks.length}</button>`;
    }).join('')}</div>
    ${challenge()}
    ${btn('next','Save for later and start another piece','link')}`}
    </section></div>`;
}
function render(){
  window.speechSynthesis?.cancel();
  document.body.classList.toggle('calm',state.calm);
  status.textContent=warning||'';
  main.innerHTML=view==='home'?home():feedback();
  main.focus({preventScroll:true});
  window.scrollTo(0,0);
}
function show(title,body,cls=''){
  modal.className=cls;
  modal.innerHTML=`<div class="heading"><h2 id="title">${title}</h2>${btn('close','Close','secondary')}</div>${body}`;
  if(!modal.open) modal.showModal();
  modal.scrollTop=0;
  modal.querySelector('button').focus({preventScroll:true});
}
function crew(kind='kid'){
  if(kind==='gallery' && complete(state)) return show('Legendary Writers',gallery(),'wide trophy');
  const cards=roster.filter(c=>c.kind===kind).map(c=>{
    const n=stage(state,c);
    return `<button data-do="select-${c.id}" aria-pressed="${state[kind]===c.id}">
      ${art(c)}<b>${c.name}</b><small>${n===5?'★ Legend':'Stage '+n}${c.id===state[kind]?' ✓':''}</small></button>`;
  }).join('');
  show('My crew',`<p>Choose a hero and a sidekick. Each keeps their own progress.</p>
    <div class="options">${[['kid','Heroes'],['pet','Sidekicks'],['gallery','Legends · '+legends().length+'/15']].map(([id,label])=>
      `<button data-do="pick-${id}" aria-pressed="${kind===id}">${label}</button>`).join('')}</div>
    ${kind==='gallery'?gallery():`<div class="cards">${cards}</div>`}
    <div class="foot"><b>${team(state).map(c=>c.name).join(' &amp; ')}</b>${btn('close','Done','primary')}</div>`,'wide');
}
function gallery(){
  return `<p>${complete(state)?'All 15 friends have fully evolved!':'Fully evolve all 15 friends to reveal your team portrait.'}</p>
    <div class="cards ${complete(state)?'portrait':''}">${roster.map(c=>stage(state,c)===5?
    `<figure>${art(c)}<figcaption>${c.name}</figcaption></figure>`:`<figure>?<figcaption>${c.name}</figcaption></figure>`).join('')}</div>`;
}
// Wait for both illustrations before starting the one-shot celebration.
function celebrate(evolved,action){
  const result=()=>reveal(evolved,action);
  if(state.calm || matchMedia('(prefers-reduced-motion: reduce)').matches) return result();
  const names=evolved.map(c=>c.name).join(' & ');
  show(names+(evolved.length===1?' is':' are')+' evolving!',`
    <div class="magic">
      <div class="rays"></div><div class="orbit"></div>
      ${evolved.map(c=>`<div class="transform">${art(c,stage(state,c)-1)}${art(c)}</div>`).join('')}
      <canvas aria-hidden="true"></canvas>
    </div>
    <div class="newForm">${evolved.map(c=>c.forms[stage(state,c)-1][0]).join(' & ')}</div>`,'cinema');
  const skip=modal.querySelector('button');
  skip.textContent='Skip';
  skip.dataset.do='skip';
  const panel=modal.querySelector('.magic');
  const canvas=panel.querySelector('canvas');
  let frame;
  function end(){
    cancelAnimationFrame(frame);
    if(modal.open && panel.isConnected) result();
  }
  skip.onclick=e=>{e.stopPropagation();end()};
  const ready=[...panel.querySelectorAll('img')].map(img=>img.decode());
  Promise.race([Promise.all(ready),new Promise(resolve=>setTimeout(resolve,1800))]).then(()=>{
    if(!modal.open || !panel.isConnected) return;
    const ctx=canvas.getContext('2d');
    const w=canvas.width=panel.clientWidth*2,h=canvas.height=panel.clientHeight*2;
    const stars=Array.from({length:95},(_,i)=>({
      angle:i*2.4, radius:Math.random()*.57+.22, size:3+Math.random()*12, delay:Math.random()*.26
    }));
    const start=performance.now();
    modal.classList.add('playing');
    function paint(now){
      if(!modal.open || !panel.isConnected) return;
      const t=(now-start)/1000;
      if(t>=3.8) return end();
      ctx.clearRect(0,0,w,h);
      for(const star of stars){
        const f=t-1.38-star.delay;
        const angle=star.angle+Math.min(f,0)*1.5;
        const radius=star.radius*Math.min(w,h)*(f<0?Math.min(1,-f):1-Math.exp(-3*f));
        const x=w/2+radius*Math.cos(angle), y=h/2+radius*Math.sin(angle)+Math.max(f,0)**2*60;
        ctx.save();
        ctx.translate(x,y);ctx.rotate(angle);
        ctx.globalAlpha=Math.min(1,Math.max(0,1-f*.56),t*1.7);
        ctx.fillStyle=f<0?'#ffda79':['#fff3ac','#fff','#98fff4'][Math.floor(star.size)%3];
        ctx.shadowBlur=12;ctx.shadowColor='#ffbf55';
        ctx.beginPath();
        for(let i=0;i<8;i++){
          const r=star.size*(i%2 ? .23 : 1)*(f<0 ? .65 : 1.4);
          ctx.lineTo(r*Math.cos(i*Math.PI/4),r*Math.sin(i*Math.PI/4));
        }
        ctx.fill();ctx.restore();
      }
      frame=requestAnimationFrame(paint);
    }
    frame=requestAnimationFrame(paint);
  }).catch(end);
}
function reveal(evolved,action){
  const last=evolved.some(c=>stage(state,c)===5);
  show(complete(state)?'Legendary Writers!':'Evolution!',`
    <small>${action==='checked'?'Writing checked':action.startsWith('power')?'Change tried':action.startsWith('word')?'Synonym found':'Edit complete'} · +1 step</small>
    ${evolved.map(c=>{
      const n=stage(state,c);
      return `<div class="evolution"><div class="compare">${art(c,n-1)}<b>→</b>${art(c,n)}</div>
      <div><h3>${c.forms[n-1][0]} · ${n}/5</h3><p>${c.forms[n-1][1]}</p></div></div>`;
    }).join('')}
    ${last?'<p>Added to your Legends! Keep your team or choose a new friend.</p>':''}
    <div class="options">${btn('close','Continue','primary')}${complete(state)?btn('pick-gallery','Team portrait'):last?btn('pick-'+evolved.find(c=>stage(state,c)===5).kind,'Choose a friend'):''}</div>`,evolved.length===1?'reveal single':'reveal');
}
function settings(){
  show('Settings',`<p>Progress stays in this browser on this device. Clearing site data removes it. Only feedback, activities and game progress are kept. Drafts and photos are discarded.</p>
    ${btn('calm','Calm motion · '+(state.calm?'On':'Off'),'secondary')}
    <h3>Teacher practice</h3><p>Test an evolution with a temporary team. Your saved team stays safe.</p>
    ${demo?btn('exit','End practice','primary'):btn('practice','Practise final evolution','secondary')+btn('reset','Reset this device’s crew','link')}`);
}
function act(action){
  if(action==='own'||action==='model'){
    ownTurn=action==='own';
    render();
    main.querySelector('.brief').scrollIntoView({block:'center'});
    return;
  }
  if(['home','next','check','confirm','practice','exit'].includes(action) ||
    /^(task|open|erase)-/.test(action)) ownTurn=false;
  if(action==='close') return modal.close();
  if(action==='shelf') return shelf();
  if(action.startsWith('delete-')) return show('Delete this feedback?',`<p>Your team keeps its steps. This piece and its activities will disappear from My feedback.</p>${btn('erase-'+action.slice(7),'Delete feedback','primary')}`);
  if(action.startsWith('erase-')){
    const id=Number(action.slice(6));
    if(id===state.piece){view='home'; skill=0; returning=false}
    removeRecord(state,id);
    persist(); render(); return shelf();
  }
  if(action.startsWith('open-')){
    reopen(state,Number(action.slice(5)));
    returning=true; hint=''; skill=resume(); view='feedback';
    modal.close(); persist(); return render();
  }
  if(action==='settings') return settings();
  if(action==='crew') return crew();
  if(action.startsWith('pick-')) return crew(action.slice(5));
  if(action.startsWith('select-')){
    const id=action.slice(7);
    choose(state,id);
    persist(); render();
    return crew('pet');
  }
  if(action==='calm'){
    state.calm=!state.calm; persist(); render(); return settings();
  }
  if(action==='reset') return show('Reset your crew?',`<p>This permanently removes progress for every hero and sidekick on this browser.</p>${btn('confirm','Erase crew progress','primary')}`);
  if(action==='listen'){
    const s=sample();
    if(!window.speechSynthesis) return status.textContent='Read aloud is unavailable in this browser.';
    speechSynthesis.cancel();
    const voice=new SpeechSynthesisUtterance([s[0],returning?'Use your book.':s[2],s[3],main.querySelector('.brief').innerText].join('. '));
    voice.lang='en-AU';
    voice.onerror=e=>{if(!['canceled','interrupted'].includes(e.error)) status.textContent='Read aloud is unavailable.'};
    return speechSynthesis.speak(voice);
  }

  if(['next','confirm','practice'].includes(action)) returning=false;
  modal.close();
  let evolved=[];
  if(action==='confirm'){state=fresh(); view='home'; skill=0}
  if(action==='practice'){
    demo=true; state={...fresh(),calm:state.calm}; skill=0;
    for(const c of roster) state.points[c.id]=paths[c.kind][4];
    for(const c of team(state)) state.points[c.id]--;
    view='home';
  }
  if(action==='exit'){demo=false; ({state,warning}=load()); view=state.checked?'feedback':'home'; returning=state.checked; skill=resume(); return render()}
  if(action==='home'||action==='feedback') view=action;
  if(action==='next'){nextPiece(state); skill=0; view='home'}
  if(action.startsWith('task-')) skill=Number(action.slice(5));
  hint='';
  let key;
  if(action==='check') key='checked';
  if(action==='try' && ownTurn && skill<2){key=actions[skill+1]; ownTurn=false}
  if(action.startsWith('answer-') && skill>=2){
    const [,choices,correct,help]=practice[(state.piece-1)%samples.length][skill-2];
    if(Number(action.slice(7))!==correct){
      hint='Try again. '+help;
      main.querySelector('.answers + p').textContent=hint;
      return;
    }
    key=actions[skill+1];
    hint='✓ '+choices[correct]+' earned a step!';
  }
  if(key){
    evolved=award(state,state.piece,key);
    skill=resume();
    view='feedback';
  }
  persist(); render();
  if(evolved.length) celebrate(evolved,key);
}
document.addEventListener('click',e=>{
  const button=e.target.closest('button[data-do]');
  if(button) act(button.dataset.do);
});
render();
