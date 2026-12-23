import {hearIt,text} from './lesson.js';

// Before any feedback, the student rereads and picks one thing to make better.
// It fills the wait, and the pick never leaves the device.
// Each pick is [id, label, how to find a spot, how to try a change, before, after].
// The example is always another writer's, so the student still does the thinking.
const youngPicks=[
  ['more','Tell the reader more','Find a part where your reader might ask who, where or what happened.',
    'Say the answer out loud. Then write it in.','We played.','We played tag under the big tree.'],
  ['words','Use a better word','Find a word like went, good or big.',
    'What did it look or sound like? Say two other words. Choose the one that fits.','The dog went out.','The dog raced out.'],
  ['stops','Fix capitals and full stops','Find a place where your voice stops.',
    'Put a full stop there. Start the next word with a capital.','We ran home it was wet.','We ran home. It was wet.'],
  ['spelling','Fix my spelling','Find a word that looks wrong.',
    'Say it slowly. Write a letter for each sound you hear. Does it look right now?','The shp was big.','The ship was big.']];
const picks=[
  ['more','Add more detail','Find a sentence where your reader could ask who, where, when or why.',
    'Choose one of those questions. Add the answer to your sentence.','The boy waited.','The boy waited by the gate until the last bus had gone.'],
  ['order','Put ideas in a better order','Find a part that comes too early or too late.',
    'Number your ideas in the order your reader needs them. Draw an arrow to where this part should go.','We ate the cake. Before that, we baked it.','First, we baked the cake. Then we ate it.'],
  ['sentences','Make a sentence clearer','Find a sentence you had to read twice.',
    'Say it aloud in a simpler way. If it holds too many ideas, split it in two.','The dog ran in and it was muddy and Mum was cross.','The muddy dog ran inside. Mum was cross.'],
  ['words','Choose stronger words','Find a plain word, like went, said, nice or big.',
    'What do you want your reader to picture? List two or three words that could fit. Read your sentence with each one, then choose.','The cat went along the fence.','The cat crept along the fence.'],
  ['stops','Fix punctuation','Find a place where your voice stops or pauses, but there is no mark.',
    'Does it need a full stop, a question mark or a comma? Add one, then read the sentence aloud.','After lunch we left where did Sam go?','After lunch, we left. Where did Sam go?'],
  ['spelling','Fix spelling','Find a word you are not sure about.',
    'Break the word into parts. Write it two ways and choose the one that looks right. Then check it in a dictionary.','It was a beautful day.','It was a beautiful day.']];
export const picksFor=year=>year<=2?youngPicks:picks;
const picked=(year,pick)=>picksFor(year).find(([id])=>id===pick);
export const pickLabel=(year,pick)=>picked(year,pick)?.[1]||'';

const ask='Read your writing aloud from your book.';
const question='What one thing would you make better?';
// Nothing about how to look until there is something to look for.
export const markLine=(year,pick)=>picked(year,pick)?picked(year,pick)[2]+' Put a small dot next to it in your book.':
  'Pick one, and we’ll help you find a spot to work on.';
export const stillReading='Your sidekick is reading too. This can take a minute or two.';
export const isReady='Your feedback is ready.';
export const pickFirst='Pick one thing first. Then you can see your feedback.';

export function firstLook({year,pick='',ready=false}){
  const choices=picksFor(year).map(([id,label])=>`<label data-read="pick-${id}"><input type="radio" name="pick" value="${id}"${id===pick?' checked':''}><span>${label}</span></label>`).join('');
  return `<p class="first-ask" data-read="ask">${ask}</p>
    ${hearIt('data-action="hearfirst"')}
    <fieldset class="choices first-look"><legend data-read="question">${question}</legend><div>${choices}</div></fieldset>
    <p class="find-spot" data-read="mark" aria-live="polite">${text(markLine(year,pick))}</p>
    <div class="waiting" aria-hidden="true"${ready?' hidden':''}></div>
    <button type="button" class="primary" data-action="see"${ready?'':' hidden'}>See my feedback</button>`;
}
export function firstLookScript(year,pick=''){
  const parts=[['ask',ask],['question',question],
    ...picksFor(year).map(([id,label])=>['pick-'+id,label+'.']),['mark',markLine(year,pick)]];
  return {id:null,lines:parts.map(([,line])=>line),targets:parts.map(([target])=>target)};
}

// The same pick, next to the feedback and again once the mission is done.
export function pickBefore(year,pick){
  const label=pickLabel(year,pick);
  return label&&`<p class="my-pick" data-read="pick">You picked: <b>${text(label)}</b>. See if your sidekick picks it too.</p>`;
}
const afterParts=(year,pick)=>{
  const [,label,,how,before,after]=picked(year,pick);
  return [['pick','Now try your own idea',label+'.'],['pick-how','','Go back to your dot. '+how],
    ['pick-before','Another writer wrote',before],['pick-after','Then changed it to',after],
    ['pick-check','','Read your old and new versions aloud. Which one works better, and why?']];
};
export function pickAfter(year,pick){
  if(!picked(year,pick)) return '';
  const [title,how,before,after,check]=afterParts(year,pick);
  const model=([key,name,line])=>`<p data-read="${key}"><small>${name}</small>${text(line)}</p>`;
  return `<section class="my-pick own-idea"><h3 data-read="pick">${title[1]}: ${text(pickLabel(year,pick))}</h3>
      <p data-read="pick-how">${text(how[2])}</p>
      <div class="pick-model">${model(before)}${model(after)}</div>
      <p data-read="pick-check">${check[2]}</p></section>`;
}

// Listen reads the pick too, for a student who can't read it yet.
export const beforeScript=(year,pick,script)=>pickLabel(year,pick)?{id:null,
  lines:['You picked: '+pickLabel(year,pick)+'. See if your sidekick picks it too.',...script.lines],targets:['pick',...script.targets]}:script;
// The recording only covers the first message, so it is just the last resort.
export function afterScript(year,pick,script){
  if(!picked(year,pick)) return script;
  const parts=afterParts(year,pick);
  // The page shows the pick straight after the first message, before any offer.
  const lines=[...script.lines],targets=[...script.targets];
  lines.splice(1,0,...parts.map(([,name,line])=>(name?name+': ':'')+line));
  targets.splice(1,0,...parts.map(([key])=>key));
  return {id:null,lines,targets,...(script.id?{fallback:script.id}:{})};
}
