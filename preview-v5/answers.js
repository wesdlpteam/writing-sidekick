import {showLetterCheck} from '../js/letter-check.js';
import {phraseIndex} from './lesson.js';
import {XP} from './progress.js';
import {fixedWord,nextSpellingStep,trickyPart,validSpelling} from './spelling-help.js';

const solved=row=>!!row.correct||row.step==='done';
const askSomeone='Say your sentence out loud to a partner. Ask them for a word that means nearly the same.';

// Keep answers only for this open piece. Each card has its own steps and
// feedback so changing sections never gives away a word.
export function createAnswers(main,{mission,select,check,passed,stopReading}){
  const entries=new Map(),pending=new Map();
  function entry(task){
    if(!entries.has(task.key)) entries.set(task.key,task.kind==='spelling'?{step:'try',tries:0,value:'',note:''}:{value:''});
    return entries.get(task.key);
  }
  function line(tag,content,className=''){
    const element=document.createElement(tag);
    element.className=className;
    element.append(content);
    return element;
  }
  // The word is on the page only while the student studies it.
  function showWord(response,row,task){
    const target=task.accepted[0],[start,end]=trickyPart(task.word,target);
    const word=line('p',target.slice(0,start),'show-word');
    word.append(line('mark',target.slice(start,end)),target.slice(end));
    const hide=line('button','Hide it and write it','primary');
    hide.type='button';
    hide.dataset.help='hide';
    response.append(line('p',row.note||'Here it is. Look at the marked part and say the word.'),word,hide);
  }
  function renderCard(card,task){
    const row=entry(task);
    const form=card.querySelector('form'),input=form?.querySelector('input');
    // A job that was left has nothing to type.
    if(!form) return;
    const response=card.querySelector('.word-result');
    response.replaceChildren();
    response.classList.toggle('success',solved(row));
    card.dataset.step=row.step||'';
    card.toggleAttribute('data-done',solved(row));
    input.value=row.value;
    form.hidden=solved(row)||row.step==='show';
    for(const extra of card.querySelectorAll('.ways-out,.hear')) extra.toggleAttribute('hidden',solved(row));
    card.querySelector('[data-help=stuck]')?.toggleAttribute('hidden',row.step==='show'||!!row.stuck);
    // The hint repeats the meaning, so show it once.
    const hinted=row.step==='try'&&!!row.tries&&!!row.note&&validSpelling(row.value);
    card.querySelector('.meaning')?.toggleAttribute('hidden',hinted&&!!task.meaning);
    if(solved(row)){
      const changed=document.createElement('p');
      // Only a word the student has already written is inserted.
      const word=document.createElement('mark');
      const at=phraseIndex(task.line,task.word);
      word.textContent=task.kind==='spelling'?fixedWord(task.word,task.accepted[0],task.line.slice(0,Math.max(0,at))):row.value;
      if(at<0) changed.append(word);
      else changed.append(task.line.slice(0,at),word,task.line.slice(at+task.word.length));
      response.append(changed);
      if(task.kind==='word'&&row.note) response.append(line('p',row.note,'word-spelling'));
      response.append('✓ +'+task.points*XP+' XP · '+(task.kind==='word'?'Read both sentences. Which do you prefer?':'You wrote it. Now fix it in your book.'));
    }else if(row.step==='show') showWord(response,row,task);
    else if(row.step==='write') response.textContent=row.note||'Now write it from memory, then tap Check.';
    else if(row.note){
      // Ticks are about letters. A sound-alike needs its meaning instead.
      if(hinted&&!task.soundAlike) showLetterCheck(response,row.value,task.accepted[0]);
      response.append(row.note);
    }
    // Help comes first, then the choice to leave it.
    if(row.stuck&&!solved(row)){
      const leave=line('button','Leave this one','secondary');
      leave.type='button';
      leave.dataset.do='leave:'+task.key;
      response.append(line('p',askSomeone),leave);
    }
  }
  function cancel(){
    for(const [request,form] of pending){
      request.abort();
      const card=form.closest('.word-card'),task=mission()?.tasks[Number(card.dataset.index)];
      form.querySelector('input').readOnly=false;
      form.querySelector('button').disabled=false;
      if(!task) continue;
      entry(task).note='Check stopped. Tap Check when you’re ready.';
      // Drawn again, so a student who is stuck can still leave the word.
      renderCard(card,task);
    }
    pending.clear();
  }
  function activate(event){
    const card=event.target.closest('.word-card');
    if(!card) return;
    const index=Number(card.dataset.index);
    select(index);
    return {card,task:mission().tasks[index]};
  }
  const working=card=>document.activeElement===document.body||card.contains(document.activeElement);
  function finish(card,task){
    const next=main.querySelector('.next-answer'),waiting=main.querySelector('.word-card:not([data-done])');
    next.hidden=!!waiting;
    if(working(card)){
      (waiting?.querySelector('form:not([hidden]) input:not([readonly]),[data-help=hide]')||next.querySelector('button')).focus({preventScroll:true});
    }
    passed(task.key);
  }
  // A tap on iPad does not move the focus, so a tapped button says so itself.
  function spell(card,task,event,here=working(card)){
    const before=entry(task),row=nextSpellingStep(before,event);
    if(row===before) return;
    entries.set(task.key,row);
    renderCard(card,task);
    if(row.step==='done') return finish(card,task);
    if(!here) return;
    if(row.step==='show') return card.querySelector('[data-help=hide]').focus({preventScroll:true});
    const input=card.querySelector('input');
    input.focus();
    input.select();
  }
  main.addEventListener('focusin',activate);
  main.addEventListener('click',event=>{
    const button=event.target.closest('[data-help]');
    if(!button) return;
    const {card,task}=activate(event);
    stopReading();
    if(task.kind==='spelling') return spell(card,task,{type:button.dataset.help},true);
    entry(task).stuck=true;
    renderCard(card,task);
    card.querySelector('input').focus({preventScroll:true});
  });
  main.addEventListener('input',event=>{
    const focus=activate(event);
    if(!focus) return;
    stopReading();
    const row=entry(focus.task);
    row.value=event.target.value;
    row.note='';
    if(row.step!=='write'&&!row.stuck) focus.card.querySelector('.word-result').replaceChildren();
  });
  main.addEventListener('submit',async event=>{
    event.preventDefault();
    const focus=activate(event);
    if(!focus) return;
    const {task,card}=focus,form=event.target;
    const input=form.querySelector('input'),button=form.querySelector('button');
    const row=entry(task);
    if(solved(row)||button.disabled) return;
    stopReading();
    row.value=input.value.trim();
    if(task.kind==='spelling') return spell(card,task,{type:'check',attempt:row.value,target:task.accepted[0],
      others:mission().tasks.filter(t=>t.kind==='spelling'&&t!==task).map(t=>t.accepted[0]),
      ...(task.soundAlike?{meaningText:task.meaning}:{})});
    if(!row.value){
      row.note='Type a different word first.';
      renderCard(card,task);
      input.focus();
      return;
    }
    const request=new AbortController();
    pending.set(request,form);
    input.readOnly=true;
    button.disabled=true;
    row.note='';
    card.querySelector('.word-result').textContent='Checking…';
    let result;
    try{
      result=await check(task,row.value,request.signal);
    }catch{
      result={message:'Couldn’t check that yet. Try again.'};
    }finally{
      pending.delete(request);
      input.readOnly=false;
      button.disabled=false;
    }
    if(request.signal.aborted||!card.isConnected) return;
    row.correct=!!result.ok;
    row.note=result.message;
    renderCard(card,task);
    if(row.correct) return finish(card,task);
    if(working(card)){
      input.focus();
      input.select();
    }
  });
  return {
    cancel,
    clear(){cancel();entries.clear()},
    restore(){
      for(const card of main.querySelectorAll('.word-card')){
        renderCard(card,mission().tasks[Number(card.dataset.index)]);
      }
    },
    // While the word is showing or being written, Listen says the word again.
    reply(task){
      const row=entries.get(task?.key);
      if(!row) return '';
      if(solved(row)) return task.kind==='word'?row.note||'word':'edit';
      return ['show','write'].includes(row.step)?'':row.note||'';
    }
  };
}
