import {BONUS,XP} from './progress.js';

// Text from a writer or feedback service must stay text, even in examples.
export function text(value) {
  return String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;')
    .replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
}

// Match complete words, including a later occurrence after a substring
// (for example "had" in "In the shade, we had lunch").
export function phraseIndex(line,word) {
  if(!word) return -1;
  const fold=s=>s.toLowerCase().replace(/[‘’‚′\x60]/g,"'").replace(/[“”„″]/g,'"');
  const lower=fold(line),needle=fold(word);
  let i=lower.indexOf(needle);
  const part=c=>/[\p{L}\p{N}]/u.test(c||'');
  while(i>=0){
    if(!(part(needle[0]) && part(lower[i-1])) &&
       !(part(needle.at(-1)) && part(lower[i+needle.length]))) return i;
    i=lower.indexOf(needle,i+1);
  }
  return -1;
}

export function wordInLine(line,word,tag='strong') {
  const index=phraseIndex(line,word);
  if(index<0) return text(line);
  return text(line.slice(0,index))+'<'+tag+'>'+text(line.slice(index,index+word.length))+'</'+tag+'>'+text(line.slice(index+word.length));
}

const marks=marked=>text(marked).replaceAll('{','<mark>').replaceAll('}','</mark>');
// The plain version is ours, so it is never called the author's.
const authorCard=task=>`<div class="example model"><strong>A real author did it the same way</strong><small>A plain version</small><p data-read="before">${text(task.before)}</p>
       <small>What ${text(task.author)} wrote</small><p data-read="after">“${marks(task.marked)}”</p>
       <p class="yellow" data-read="yellow">${text(task.yellow)}</p>
       <p class="source" data-read="source">From <cite>${text(task.book)}</cite>.${task.word?' '+text(task.word):''}</p></div>`;

// The child finds their own sentence first, so the example has something to sit beside.
export const findLine=line=>(line.match(/[.!?](?=\s|$)/g)||[]).length>1?'Find these sentences in your writing.':'Find this sentence in your writing.';
const howTo=task=>task.how?`<p data-read="steps"><b>How to do it</b> · ${text(task.how)}</p>`:'';

const groups=[
  {id:'power',label:'Power-up',icon:'✦'},
  {id:'spelling',label:'Spelling',icon:'✓'},
  {id:'word',label:'Synonym',icon:'Aa'},
  {id:'review',label:'Punctuation',icon:'…'}
];
const groupOf=t=>t.kind;
const nudges={
  koala:'Slow down and say it.',
  corgi:'Try it with a partner.',
  cat:'Listen for one tiny change.',
  penguin:'One small step first.',
  dragon:'Bring this bit to life!',
  fox:'Paint a picture with words.',
  axolotl:'Say your idea out loud.',
  owl:'Read it like a storyteller.',
  platypus:'Hunt for a clue.',
  dino:'Grow one idea.'
};
// The reader puts any message in the line under the button.
export const hearIt=attribute=>`<button type="button" class="secondary hear" ${attribute} aria-label="Hear it">▷ Hear it</button>
    <p class="voice-note" role="status"></p>`;
// Jobs the student did. One that was left is finished with, but not done.
export const jobsDone=(tasks,state)=>tasks.filter(t=>state[t.key]&&!state.left.includes(t.key));
const leftNote='<p><b>You left this one. You can still try it in your book.</b></p>';
const notMine=(task,state,btn)=>state[task.key]?'':btn('misread:'+task.key,'That’s not what I wrote','link');
export const smallerStep='Try a smaller step. Say your new sentence out loud to a partner or your teacher. Then write just that sentence in your book.';

export function taskTabs(tasks,skill,state) {
  return groups.map(({id,label,icon})=>{
    const members=tasks.filter(item=>groupOf(item)===id);
    if(!members.length) return '';
    const done=jobsDone(members,state).length;
    // With both writing jobs done, the tab moves between them. Word cards share a page.
    const again=id==='power'?members[(members.indexOf(tasks[skill])+1)%members.length]:members[0];
    const next=members.find(t=>!state[t.key])||again;
    return `<button data-do="task-${tasks.indexOf(next)}" aria-pressed="${groupOf(tasks[skill])===id}">
      <span class="glyph" aria-hidden="true">${icon}</span>${label}<br><span class="fraction">${done}/${members.length}</span></button>`;
  }).join('');
}

export function progressText(tasks,state){
  tasks=jobsDone(tasks,state);
  const powers=tasks.filter(t=>t.kind==='power').length;
  const words=tasks.filter(t=>t.kind==='word').length;
  const edits=tasks.length-powers-words;
  const items=[
    powers && `tried ${powers} writing change${powers>1?'s':''}`,
    words && `found ${words} synonym${words>1?'s':''}`,
    edits && `checked ${edits===1?'one edit':edits+' edits'}`
  ].filter(Boolean);
  if(!items.length) return 'Your writing has been checked.';
  const last=items.pop();
  return 'You '+(items.length?items.join(', ')+' and ':'')+last+'.';
}

// The word sounds right, so the student needs its meaning and not its sounds.
export const meaningLine=task=>task.meaning?`You need the word that means: ${task.meaning}.`:
  'Another word sounds like this one. Which one fits your sentence?';

function wordCard(task,index,state,btn){
  const left=state.left.includes(task.key);
  const spelling=task.kind==='spelling';
  const label=spelling?'You wrote':'A synonym for';
  const id='answer-'+task.key;
  return `<article class="word-card" data-index="${index}"${left?' data-done':''}>
    <h3><label for="${id}" data-read="question">${label} <strong>${text(task.word)}</strong></label></h3>
    ${task.line?`<p class="word-line" data-read="original">${wordInLine(task.line,task.word)}</p>`:''}
    ${task.soundAlike?`<p class="meaning" data-read="meaning">${text(meaningLine(task))}</p>`:''}
    ${left||!spelling?'':hearIt(`data-do="hear:${task.key}"`)}
    ${left?leftNote:`<form class="answers" autocomplete="off"${state[task.key]?' hidden':''}>
      <input id="${id}" type="text" maxlength="${spelling?30:40}" placeholder="${spelling?'Type a new spelling':'Type your word'}"
        aria-describedby="word-guide result-${task.key}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false">
      <button type="submit" class="primary" aria-label="Check ${text(task.word)}">Check</button>
    </form>
    <div class="word-result" id="result-${task.key}" data-read="response" role="status" aria-live="polite"></div>
    ${state[task.key]?'':`<div class="ways-out"><button type="button" class="link" data-help="stuck">I’m stuck</button>${notMine(task,state,btn)}</div>`}`}
  </article>`;
}

function wordList(tasks,task,state,btn){
  const spelling=task.kind==='spelling';
  const section=tasks.filter(t=>t.kind===task.kind);
  const title=spelling?'Check your spelling':'Find a synonym';
  const cue=spelling?'Say the word slowly. Type it the way you think it is spelt, then tap Check.':
    'Think of a different word that keeps the same meaning. Try it in your sentence, then tap Check.';
  return `<h2>${title}</h2><p id="word-guide" data-read="cue">${cue}</p>
    <div class="recall-list">${section.map(t=>wordCard(t,tasks.indexOf(t),state,btn)).join('')}</div>
    <div class="next-answer"${section.every(t=>state[t.key])?'':' hidden'}>${btn('continue','Continue →','primary')}</div>`;
}

function punctuation(task,complete,btn){
  // Years 1 and 2 have rows without numbers.
  const rows=task.checks.map(({key,plain,count,tip})=>`<li data-read="${key}">
      <div><b>${text(plain)}</b>${count===null?'':'<span>'+count+' to check</span>'}</div>
      <p>${text(tip)}</p></li>`).join('');
  return `<h2>Punctuation and capitals</h2>
    <p data-read="prompt">${text(task.prompt)}</p>
    ${rows?`<ul class="checklist">${rows}</ul>`:''}
    ${task.checks.some(c=>c.count!==null)?'<p class="estimate">The numbers are a guide. You might find more or fewer.</p>':''}
    ${complete?'<b>✓ You checked your writing.</b>':btn('review','I checked my writing &nbsp; +'+task.points*XP+' XP','primary')}`;
}

// What a finished mission can still offer: one extra idea, never two.
export const nextExtra=(mission,state)=>state.finished&&!state.power2&&
  (mission.tasks.find(t=>t.optional)||mission.more[0])||null;
const extraWords=['Want another power-up?','Your mission is done, so this one is up to you.'];
export const extraLine=extraWords.join(' ');
export function extraOffer(mission,state,btn){
  const idea=nextExtra(mission,state);
  if(!idea) return '';
  const [question,rest]=extraWords;
  return `<section class="extra" data-read="offer"><h3>${question}</h3><p>${rest}</p>
    <p><b>Next idea</b> · ${text(idea.name)}</p>${btn('extra','Show me · +'+BONUS*XP+' XP','secondary')}</section>`;
}

export function challenge({tasks,skill,ownTurn,state,pet,btn,year}){
  const task=tasks[skill],young=year<=2;
  const complete=state[task.key],left=state.left.includes(task.key),stuck=ownTurn==='stuck';
  const tried=left?leftNote:'<b>✓ You tried this change.</b>';
  if(task.kind==='power'){
    const hasModel=task.before&&task.after;
    // An extra is never owed, so it can wait but there is nothing to leave.
    const later=task.optional&&!complete?btn('notnow','Not now','link'):'';
    const heading=`<small>${task.optional?'Bonus power-up':'Power-up'} · ${ownTurn?'Your turn':'Where to improve'}</small>
      <h2>${text(task.name)}</h2>
      ${hearIt(`data-do="hear:${task.key}"`)}
      ${task.line?`<div class="your-line"><small>You wrote</small><p data-read="original">“${text(task.line)}”</p><p data-read="find"><b>${findLine(task.line)}</b></p></div>${notMine(task,state,btn)}`:''}`;
    if(!ownTurn) return heading+(task.author?authorCard(task):hasModel?
      `<div class="example model"><strong>Another writer’s example</strong><small>Before</small><p data-read="before">${text(task.before)}</p>
       <small>After</small><p data-read="after">${wordInLine(task.after,task.highlight,'mark')}</p></div>`:
      `<div class="example"><small>Try this</small><p data-read="hint">${text(task.hint||task.prompt)}</p></div>`)+
      (howTo(task)||(hasModel&&task.hint?`<p data-read="steps"><b>How to do it</b> · ${text(task.hint)}</p>`:''))+
      (task.why?`<p data-read="why"><b>Why it works</b> · ${text(task.why)}</p>`:'')+
      (left?leftNote:'')+btn('own','Try it on my sentence →','primary')+later;
    const pay=' &nbsp; +'+task.points*XP+' XP';
    return heading+
      `<p data-read="prompt">${text(task.prompt)}</p>
      ${stuck?'':howTo(task)}
      ${young&&!(stuck&&task.smaller)?'<p data-read="how"><b>Say it, then write it.</b></p>':''}
      <details class="hint"${stuck?' open':''}><summary>Hint from ${pet.name}</summary>
        <p data-read="hint">${nudges[pet.id]??'Try this.'} ${text(task.hint)}</p></details>
      ${stuck?`<p class="read-back" data-read="step"><b>${text(task.smaller||smallerStep)}</b></p>
      ${btn('try','I had a go'+pay,'primary')}${task.optional?'':btn('leave:'+task.key,'Leave this one','secondary')}`:
      `<p class="read-back" data-read="check"><b>Read it back</b> · ${text(task.check)}</p>
      ${complete?tried:btn('try',(young?'I said it and wrote it':'I tried it in my book')+pay,'primary')+btn('stuck','I’m stuck','link')}`}
      ${btn('model',hasModel?'See the example again':'Show the tip again','link')}${later}`;
  }
  if(task.kind==='review') return punctuation(task,complete,btn);
  return wordList(tasks,task,state,btn);
}
