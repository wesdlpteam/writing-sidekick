import {showLetterCheck} from '../js/letter-check.js';
import {phraseIndex} from './lesson.js';
import {XP} from './progress.js';

// Keep answers only for this open piece. Each card has its own request,
// attempt count and feedback so changing sections never gives away a word.
export function createAnswers(main,{mission,select,check,passed,stopReading}){
  const entries=new Map(),pending=new Map();
  function entry(task){
    if(!entries.has(task.key)) entries.set(task.key,{value:'',tries:0});
    return entries.get(task.key);
  }
  function renderCard(card,task){
    const row=entry(task);
    const form=card.querySelector('form'),input=form.querySelector('input');
    const response=card.querySelector('.word-result');
    response.replaceChildren();
    response.classList.remove('success');
    input.value=row.value;
    form.hidden=!!row.correct;
    if(row.correct){
      response.classList.add('success');
      const changed=document.createElement('p');
      // Only the student's own successful suggestion is inserted.
      const word=document.createElement('mark');
      word.textContent=row.value;
      const at=phraseIndex(task.line,task.word);
      if(at<0) changed.append(word);
      else changed.append(task.line.slice(0,at),word,task.line.slice(at+task.word.length));
      response.append(changed);
      if(task.kind==='spelling') showLetterCheck(response,row.value,task.accepted[0]);
      response.append('✓ +'+task.points*XP+' XP · '+(task.kind==='word'?'Read both sentences. Which do you prefer?':'Read your spelling aloud.'));
    }else if(row.showLetters){
      row.note=showLetterCheck(response,row.value,task.accepted[0],mission().year,task.meaning,row.tries);
      response.append(row.note);
    }else if(row.note) response.textContent=row.note;
  }
  function cancel(){
    for(const [request,form] of pending){
      request.abort();
      const index=Number(form.closest('.word-card').dataset.index);
      const task=mission()?.tasks[index];
      if(task) entry(task).note='Check stopped. Tap Check when you’re ready.';
      form.querySelector('input').readOnly=false;
      form.querySelector('button').disabled=false;
      form.closest('.word-card').querySelector('.word-result').replaceChildren();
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
  main.addEventListener('focusin',activate);
  main.addEventListener('input',event=>{
    const focus=activate(event);
    if(!focus) return;
    stopReading();
    const row=entry(focus.task);
    row.value=event.target.value;
    row.showLetters=false;
    row.note='';
    focus.card.querySelector('.word-result').replaceChildren();
  });
  main.addEventListener('submit',async event=>{
    event.preventDefault();
    const focus=activate(event);
    if(!focus) return;
    const {task,card}=focus,form=event.target;
    const input=form.querySelector('input'),button=form.querySelector('button');
    const row=entry(task);
    if(row.correct||button.disabled) return;
    stopReading();
    row.value=input.value.trim();
    row.showLetters=false;
    if(!row.value){
      row.note=task.kind==='word'?'Type a different word first.':'Type your spelling first.';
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
      result=await check(task,row.value,row.tries+1,request.signal);
    }catch{
      result={invalid:true,message:'Couldn’t check that yet. Try again.'};
    }finally{
      pending.delete(request);
      input.readOnly=false;
      button.disabled=false;
    }
    if(request.signal.aborted||!card.isConnected) return;
    if(!result.invalid) row.tries++;
    row.correct=!!result.ok;
    row.note=result.message;
    row.showLetters=task.kind==='spelling'&&!result.invalid&&!task.meaning;
    renderCard(card,task);
    if(!row.correct){
      if(document.activeElement===document.body||card.contains(document.activeElement)){
        input.focus();
        input.select();
      }
      return;
    }
    const next=main.querySelector('.next-answer');
    next.hidden=!!main.querySelector('.word-card form:not([hidden])');
    if(document.activeElement===document.body||card.contains(document.activeElement)){
      (main.querySelector('.word-card form:not([hidden]) input:not([readonly])')||next.querySelector('button')).focus({preventScroll:true});
    }
    passed(task.key);
  });
  return {
    cancel,
    clear(){cancel();entries.clear()},
    restore(){
      for(const card of main.querySelectorAll('.word-card')){
        renderCard(card,mission().tasks[Number(card.dataset.index)]);
      }
    },
    reply(task){
      const row=entries.get(task?.key);
      return row?.correct?(task.kind==='word'?'word':'edit'):row?.note||'';
    }
  };
}
