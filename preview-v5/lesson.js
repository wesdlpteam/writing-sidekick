import {XP} from './progress.js';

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

const groups=[
  {id:'power',label:'Power-ups',icon:'✦'},
  {id:'word',label:'Synonyms',icon:'Aa'},
  {id:'spelling',label:'Spelling',icon:'✓'},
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
export function taskTabs(tasks,skill,state) {
  return groups.map(({id,label,icon})=>{
    const members=tasks.filter(item=>groupOf(item)===id);
    if(!members.length) return '';
    const done=members.filter(t=>state[t.key]).length;
    const next=members.find(t=>!state[t.key])||members[0];
    return `<button data-do="task-${tasks.indexOf(next)}" aria-pressed="${groupOf(tasks[skill])===id}">
      <span class="glyph" aria-hidden="true">${icon}</span>${label}<br><span class="fraction">${done}/${members.length}</span></button>`;
  }).join('');
}

export function progressText(tasks){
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

function wordCard(task,index,state){
  const spelling=task.kind==='spelling';
  const label=spelling?'You wrote':'A synonym for';
  const id='answer-'+task.key;
  return `<article class="word-card" data-index="${index}">
    <h3><label for="${id}" data-read="question">${label} <strong>${text(task.word)}</strong></label></h3>
    ${task.line?`<p class="word-line" data-read="original">${wordInLine(task.line,task.word)}</p>`:''}
    <form class="answers" autocomplete="off"${state[task.key]?' hidden':''}>
      <input id="${id}" type="text" maxlength="${spelling?30:40}" placeholder="${spelling?'Type a new spelling':'Type your word'}"
        aria-describedby="word-guide result-${task.key}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false">
      <button type="submit" class="primary" aria-label="Check ${text(task.word)}">Check</button>
    </form>
    <div class="word-result" id="result-${task.key}" data-read="response" role="status" aria-live="polite"></div>
  </article>`;
}

function wordList(tasks,task,state,btn){
  const spelling=task.kind==='spelling';
  const section=tasks.filter(t=>t.kind===task.kind);
  const title=spelling?'Check your spelling':'Find a synonym';
  const cue=spelling?'Say the word slowly. Type it the way you think it is spelt, then tap Check.':
    'Think of a different word that keeps the same meaning. Try it in your sentence, then tap Check.';
  return `<h2>${title}</h2><p id="word-guide" data-read="cue">${cue}</p>
    <div class="recall-list">${section.map(t=>wordCard(t,tasks.indexOf(t),state)).join('')}</div>
    <div class="next-answer"${section.every(t=>state[t.key])?'':' hidden'}>${btn('continue','Continue →','primary')}</div>`;
}

function punctuation(task,complete,btn){
  const rows=task.checks.map(({key,plain,count,tip})=>{
    const message=count===null?'Not available':count===0?'None found':count===1?'1 to check':count+' to check';
    const hint=count===null?'Ask your teacher to check this with you.':tip;
    return `<li data-read="${key}" class="${count===0?'checked':count===null?'uncertain':'find'}">
      <div><b>${text(plain)}</b><span>${message}</span></div>
      ${count===0?'':'<p>'+text(hint)+'</p>'}</li>`;
  }).join('');
  return `<h2>Punctuation and capitals</h2>
    <p data-read="prompt">${text(task.prompt)}</p>
    <ul class="checklist">${rows}</ul>
    <p class="estimate">The numbers are a guide. You might find more or fewer.</p>
    ${complete?'<b>✓ You checked your writing.</b>':btn('review','I checked my writing &nbsp; +'+task.points*XP+' XP','primary')}`;
}

export function challenge({tasks,skill,ownTurn,state,pet,btn}){
  const task=tasks[skill],group=groupOf(task);
  const members=tasks.filter(item=>groupOf(item)===group);
  const position=(members.indexOf(task)+1)+' of '+members.length;
  const complete=state[task.key];
  const tried='<b>✓ You tried this change.</b>';
  if(task.kind==='power'){
    const hasModel=task.before&&task.after;
    const heading=`<small>Power-up ${position} · ${ownTurn?'Your turn':'Where to improve'}</small>
      <h2>${text(task.name)}</h2>
      ${task.line?`<div class="your-line"><small>You wrote</small><p data-read="original">“${text(task.line)}”</p></div>`:''}`;
    if(!ownTurn) return heading+(hasModel?
      `<div class="example model"><strong>Another writer’s example</strong><small>Before</small><p data-read="before">${text(task.before)}</p>
       <small>After</small><p data-read="after">${wordInLine(task.after,task.highlight,'mark')}</p></div>`:
      `<div class="example"><small>Try this</small><p data-read="hint">${text(task.hint||task.prompt)}</p></div>`)+
      (task.why?`<p data-read="why"><b>Why it works</b> · ${text(task.why)}</p>`:'')+
      btn('own','Try it on my sentence →','primary');
    return heading+

      `<p data-read="prompt">${text(task.prompt)}</p>
      <details class="hint"><summary>Hint from ${pet.name}</summary>
        <p data-read="hint">${nudges[pet.id]??'Try this.'} ${text(task.hint)}</p></details>
      <p class="read-back" data-read="check"><b>Read it back</b> · ${text(task.check)}</p>
      ${complete?tried:btn('try','I tried it in my book &nbsp; +'+task.points*XP+' XP','primary')}
      ${btn('model',hasModel?'See the example again':'Show the tip again','link')}`;
  }
  if(task.kind==='review') return punctuation(task,complete,btn);
  if(task.oral) return `<h2 data-read="question">Say another word for “${text(task.word)}”.</h2>
    <div class="example"><p data-read="original">${wordInLine(task.line,task.word)}</p></div>
    <p>Say the sentence again. Does it still mean the same thing?</p>
    ${complete?tried:btn('oral','I tried my word aloud &nbsp; +'+task.points*XP+' XP','primary')}`;
  return wordList(tasks,task,state,btn);
}
