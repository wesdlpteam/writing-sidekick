import {hearIt,text} from './lesson.js';

// Before any feedback, the student rereads and picks one thing to make better.
// It fills the wait, and the pick never leaves the device.
const youngPicks=[['more','Tell the reader more'],['words','Use a better word'],
  ['stops','Fix capitals and full stops'],['spelling','Fix my spelling']];
const picks=[['more','Add more detail'],['order','Put ideas in a better order'],
  ['sentences','Make a sentence clearer'],['words','Choose stronger words'],
  ['stops','Fix punctuation'],['spelling','Fix spelling']];
export const picksFor=year=>year<=2?youngPicks:picks;
export const pickLabel=(year,pick)=>picksFor(year).find(([id])=>id===pick)?.[1]||'';

const ask='Read your writing aloud from your book.';
const question='What one thing would you make better?';
const mark='Find the spot in your book. Put a small dot next to it.';
export const stillReading='Your sidekick is reading too. This can take a minute or two.';
export const isReady='Your feedback is ready.';
export const pickFirst='Pick one thing first. Then you can see your feedback.';

export function firstLook({year,pick='',ready=false}){
  const choices=picksFor(year).map(([id,label])=>`<label data-read="pick-${id}"><input type="radio" name="pick" value="${id}"${id===pick?' checked':''}><span>${label}</span></label>`).join('');
  return `<p class="first-ask" data-read="ask">${ask}</p>
    ${hearIt('data-action="hearfirst"')}
    <fieldset class="choices first-look"><legend data-read="question">${question}</legend><div>${choices}</div></fieldset>
    <p data-read="mark">${mark}</p>
    <div class="waiting" aria-hidden="true"${ready?' hidden':''}></div>
    <button type="button" class="primary" data-action="see"${ready?'':' hidden'}>See my feedback</button>`;
}
export function firstLookScript(year){
  const parts=[['ask',ask],['question',question],
    ...picksFor(year).map(([id,label])=>['pick-'+id,label+'.']),['mark',mark]];
  return {id:null,lines:parts.map(([,line])=>line),targets:parts.map(([target])=>target)};
}

// The same pick, next to the feedback and again once the mission is done.
export function pickBefore(year,pick){
  const label=pickLabel(year,pick);
  return label&&`<p class="my-pick" data-read="pick">You picked: <b>${text(label)}</b>. See if your sidekick picks it too.</p>`;
}
export function pickAfter(year,pick){
  const label=pickLabel(year,pick);
  return label&&`<p class="my-pick" data-read="pick">Before your feedback, you picked: <b>${text(label)}</b>. Go back to your dot. Is it better now?</p>`;
}
// Listen reads the pick too, so it is not a surprise for a student who can't read it.
const spoken=html=>html.replace(/<[^>]*>/g,'');
export const withPick=(script,html,first=false)=>{
  if(!html) return script;
  const add=(list,item)=>first?[item,...list]:[...list,item];
  return {id:null,lines:add(script.lines,spoken(html)),targets:add(script.targets,'pick')};
};
