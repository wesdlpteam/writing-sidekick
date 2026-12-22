import {forReader,heroPowers,editingCount,editingItems} from '../js/feedback-visuals.js';
import {phraseIndex} from './lesson.js';
import {sharePoints} from './progress.js';

export const genres={narrative:'Narrative',persuasive:'Persuasive',report:'Informative'};
const tidy=s=>typeof s==='string'?s.trim().replace(/\s+/g,' '):'';
const items=a=>Array.isArray(a)?a.filter(v=>v&&typeof v==='object'):[];
// Praise and the first practice activity can refer to different sentences.
// Only show evidence quoted by the feedback and present in the reviewed draft.
const skills={
  text_structure:['Story order','How you organised your writing'],
  cohesion:['Joining ideas','Linking ideas'],audience:['Your reader','Engaging your reader'],
  character_setting:['People and places','Characters and setting'],paragraphing:['Paragraphs','Paragraphs'],
  vocabulary:['Your words','Word choice'],sentence_structure:['Sentences','Sentence structure'],
  ideas:['Your ideas','Developing ideas'],persuasive_devices:['Giving reasons','Persuasive techniques'],
  spelling:['Spelling','Spelling'],punctuation:['Punctuation','Punctuation']
};

// Only draw from assessed strengths. A headline can also contain next steps.
function strengthsFor(lesson,year,source){
  const results=[];
  for(const area of heroPowers(lesson.criteria,lesson.criteria.length)){
    const message=tidy(area.text);
    if(!message||results.some(r=>r.message.toLowerCase()===message.toLowerCase()||(area.key&&area.key===r.key))) continue;
    const label=skills[area.key]?.[year<=3?0:1]||tidy(area.label);
    results.push({key:area.key,label,message,focus:praiseFocus(source,message)});
    if(results.length===3) break;
  }
  return results;
}

function praiseFocus(source,praise){
  const quoted=/(?:^|[\s(])(?:["“]([^"”]{1,100})["”]|['‘]([^\n]{1,100}?)['’])(?=$|[\s.,!?;:)])/gu;
  for(const match of praise.matchAll(quoted)){
    const phrase=tidy(match[1]||match[2]);
    if(!/[\p{L}\p{N}]/u.test(phrase)) continue;
    const index=phraseIndex(source,phrase);
    if(index<0) continue;
    return phrase;
  }
  return '';
}
const quote=s=>s.replace(/^…|…$/g,'').trim();
const canonical=s=>s.replace(/[‘’\x60]/g,"'");
export const validSpelling=s=>s.length<=30&&/^\p{L}[\p{L}'-]*$/u.test(canonical(s));
export const validSynonym=s=>s.length<=40&&/^\p{L}[\p{L}'-]*(?: \p{L}[\p{L}'-]*){0,2}$/u.test(canonical(s));

export function changedWords(before,after){
  const a=before.split(' '),b=after.split(' ');
  const clean=v=>v.replace(/[.!,?;:'"“”]+$/g,'').toLowerCase();
  let start=0,end=0;
  while(start<Math.min(a.length,b.length)&&clean(a[start])===clean(b[start])) start++;
  while(end<Math.min(a.length,b.length)-start&&clean(a.at(-1-end))===clean(b.at(-1-end))) end++;
  const changed=b.slice(start,b.length-end);
  return changed.length<=8?changed.join(' '):'';
}

// Keep a whole-word window around the actual target. Very long run-ons
// must not send the whole draft to check just one word.
export function wordContext(source,word){
  const sentence=source.split(/(?<=[.!?])\s+/).find(line=>phraseIndex(line,word)>=0);
  if(!sentence) return '';
  if(sentence.length<=180) return sentence;
  const index=phraseIndex(sentence,word);
  const before=sentence.slice(0,index),after=sentence.slice(index+word.length);
  const left=before.length<=68?before:'…'+before.slice(-68).replace(/^\S*\s*/,'');
  const right=after.length<=68?after:after.slice(0,68).replace(/\s*\S*$/,'')+'…';
  return left+word+right;
}

// Only offer tasks the feedback actually supports. No invented example,
// spelling answer or error count is used to fill an empty category.
export function buildMission(data,{draft,year,genre}){
  const source=tidy(draft);
  if(!source||!Number.isInteger(year)||!(year>=1&&year<=6)||!Object.hasOwn(genres,genre)) return null;
  const lesson=forReader({...data,criteria:items(data?.criteria),powerUps:items(data?.powerUps)},year);
  const strengths=strengthsFor(lesson,year,source);
  const tasks=[];
  for(const power of lesson.powerUps){
    const name=tidy(power.skill),prompt=tidy(power.nowYou),line=tidy(power.yourLine);
    if(!name||!prompt||tasks.some(t=>t.prompt===prompt)) continue;
    if(line&&phraseIndex(source,quote(line))<0) continue;
    const before=tidy(power.example?.before),after=tidy(power.example?.after);
    const model=before&&after&&before!==after && phraseIndex(source,before)<0 &&
      phraseIndex(source,after)<0 && (!line||phraseIndex(after,line)<0);
    tasks.push({
      kind:'power',key:'power'+(tasks.length+1),name,line,prompt,why:tidy(power.why),
      hint:tidy(power.rule)||tidy(power.move?.rule)||prompt,
      check:year===1?'Say your new words. How do they sound?':'Read both versions. What can your reader picture or understand now?',
      ...(model?{before,after,highlight:changedWords(before,after)}:{})
    });
    if(tasks.length===3) break;
  }
  function original(entry,field,allowMissingLine=false){
    const word=tidy(entry[field]),line=tidy(entry.sentence);
    if(!word||word.length>40||phraseIndex(source,word)<0) return null;
    if(allowMissingLine&&!line) return {word,line:''};
    if(allowMissingLine&&(phraseIndex(quote(line),word)<0||phraseIndex(source,quote(line))<0)) return {word,line:wordContext(source,word)};
    if(!line||phraseIndex(source,quote(line))<0||phraseIndex(quote(line),word)<0) return null;
    return {word,line:line.length<=200?line:wordContext(source,word)};
  }
  // Only a word the student actually wrote is a prompt. The service's
  // suggested replacements are never presented as answers to choose from.
  const words=new Set();
  function addWord(entry){
    const match=original(entry,'word');
    if(!match||!validSynonym(match.word)||words.has(match.word.toLowerCase())) return;
    words.add(match.word.toLowerCase());
    tasks.push({...match,key:'word'+words.size,kind:'word',name:'Find a synonym',oral:year===1});
  }
  if(year>=2){
    for(const entry of items(lesson.wordBoost?.challenge)){
      addWord(entry);
      if(words.size===3) break;
    }
  }
  if(!words.size){
    for(const swap of items(lesson.wordBoost?.swaps)){
      const word=tidy(swap.from);
      if(!word) continue;
      const sentence=wordContext(source,word);
      if(sentence) addWord({word,sentence});
      if(words.size) break;
    }
  }
  const spellings=new Set();
  if(lesson.spellingStatus==='words'){
    for(const entry of items(lesson.spellingWords)){
      const match=original(entry,'wrote',true), target=tidy(entry.correct);
      if(!match||!validSpelling(target)||!validSpelling(match.word)||
        canonical(target.toLowerCase())===canonical(match.word.toLowerCase())||
        spellings.has(match.word.toLowerCase())||![undefined,'sounds','sound_alike'].includes(entry.kind)) continue;
      spellings.add(match.word.toLowerCase());
      // The classroom service may withhold a sentence that gives away the spelling.
      if(phraseIndex(match.line,target)>=0) match.line='';
      tasks.push({...match,key:'spell'+spellings.size,kind:'spelling',name:'Check spelling',
        accepted:[target],meaning:entry.kind==='sound_alike',errorType:entry.kind||'sounds'});
      if(spellings.size===(year<=2?3:5)) break;
    }
  }
  const checks=editingItems(year).map(({key,plain,tip})=>({key,plain,tip,count:editingCount(lesson.errorTotals,key)}));
  if(tasks.length||checks.some(check=>check.count!==null)){
    tasks.push({key:'edit2',kind:'review',name:'Punctuation and capitals',checks,
      prompt:year===1?'Read your writing aloud. Check where each sentence starts and stops.':
        'Find and fix any mistakes in your book. Then read each sentence aloud to check it.'});
  }
  if(!tasks.length||(!tidy(lesson.headline)&&!lesson.criteria.some(c=>['strength','steady','next_step','not_assessed'].includes(c.status)))) return null;
  return {title:'My writing',genre:'Year '+year+' · '+genres[genre],
    year,strengths,tasks:sharePoints(tasks)};
}

export function checkRequest(task,attempt,tries,yearLevel){
  const sentence=task.line;
  attempt=canonical(attempt);
  if(task.kind==='word') return {yearLevel,synonymCheck:{word:canonical(task.word),sentence,attempt}};
  if(task.kind==='spelling') return {yearLevel,spellingCheck:{wrote:task.word,correct:task.accepted[0],
    kind:task.errorType,sentence,attempt,tryNumber:Math.min(3,Math.max(1,tries))}};
  throw Error('This task is not checked online');
}

export function judgement(task,result){
  if(task.kind==='word'&&result?.verdict==='yes'||task.kind==='spelling'&&result?.verdict==='right') return {ok:true};
  if(task.kind==='word'&&result?.verdict==='close') return {message:'That’s close. Read your sentence aloud. Does the new word fit?'};
  if(task.kind==='word'&&result?.verdict==='no') return {message:'That changes the meaning. Say your sentence another way and try again.'};
  if(task.kind==='spelling'&&['same','try_again'].includes(result?.verdict)) return {message:task.meaning?'Read your sentence again. Which meaning fits?':'Say the word slowly. Listen for each sound.'};
  throw Error('Could not check the answer');
}
