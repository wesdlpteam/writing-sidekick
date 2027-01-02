import {forReader,heroPowers,editingCount,editingItems} from '../js/feedback-visuals.js';
import {phraseIndex} from './lesson.js';
import {authorExample,plainQuote} from './author-quotes.js';
import {howFor,smallerFor,yellowFor} from './how-to.js';
import {BONUS,sharePoints} from './progress.js';
import {meaningOf,sameWord,validSpelling} from './spelling-help.js';

export const genres={recount:'Recount',narrative:'Narrative',persuasive:'Persuasive',report:'Informative'};
const youngGenres={recount:'Something that happened',narrative:'A story',persuasive:'My opinion',report:'Facts'};
const isYoung=year=>year<=2;
// Years 1 and 2 choose from four plain names. Older years keep the three school terms.
export const genreChoices=year=>Object.entries(isYoung(year)?youngGenres:genres).filter(([id])=>isYoung(year)||id!=='recount');
export const genreName=(year,genre)=>(isYoung(year)?youngGenres:genres)[genre];
const tidy=s=>typeof s==='string'?s.trim().replace(/\s+/g,' '):'';
// A blank line can be the whole point of an example, so new paragraphs are kept.
// Children say an idea before they write it. They do not stop to make notes.
const spoken=(verb,words)=>/^[A-Z]/.test(verb)?words[0].toUpperCase()+words.slice(1):words;
const aloud=s=>s.replace(/(^|[.!?] )(?:in|use) (?:(?:a few|brief|quick|short|some) )*notes(?:,| to) (\p{L})/giu,(all,lead,letter)=>lead+letter.toUpperCase())
  .replace(/ in (?:(?:a few|brief|quick|short|some) )*notes\b/gi,'')
  .replace(/\b(?:(?:jot|make|take)(?: down)?(?: (?:an?|few|some|quick|brief|short|two|three|your|couple|of))* notes?|write(?: down)?(?: (?:a|few|some|quick|brief|short|two|three|your))* notes)\b( (?:about|on|of|for|answering|to answer)\b)?/gi,
    (all,about)=>spoken(all,about?'talk about':'say your answers aloud'))
  .replace(/\bjot (it|them|this|that) down\b/gi,(all,what)=>spoken(all,'say '+what+' aloud'))
  .replace(/\b(?:jot(?: down)?|note down)\b/gi,all=>spoken(all,'say'))
  .replace(/(^|[.!?;:,] |\b(?:and|then|first) )(note) (?=(?:when|where|why|how|who|what)\b)/gi,(all,lead,verb)=>lead+spoken(verb,'say '));
const paragraphs=s=>typeof s==='string'?s.split(/\n\s*\n/).map(tidy).filter(Boolean).join('\n\n'):'';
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
// What the student had to say comes first. Years 1 and 2 hear one good thing.
function strengthsFor(lesson,year,source){
  const results=[];
  const areas=heroPowers(lesson.criteria,lesson.criteria.length);
  for(const area of [...areas.filter(a=>a.key==='ideas'),...areas.filter(a=>a.key!=='ideas')]){
    const message=tidy(area.text);
    if(!message||results.some(r=>r.message.toLowerCase()===message.toLowerCase()||(area.key&&area.key===r.key))) continue;
    const label=skills[area.key]?.[year<=3?0:1]||tidy(area.label);
    results.push({key:area.key,label,message,focus:praiseFocus(source,message)});
    if(results.length===(isYoung(year)?1:3)) break;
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
export const validSynonym=s=>s.length<=40&&/^\p{L}[\p{L}'-]*(?: \p{L}[\p{L}'-]*){0,2}$/u.test(canonical(s));

export function changedWords(before,after){
  const a=before.split(/\s+/),b=after.split(/\s+/);
  const clean=v=>v.replace(/[.!,?;:'"“”]+$/g,'').toLowerCase();
  let start=0,end=0;
  while(start<Math.min(a.length,b.length)&&clean(a[start])===clean(b[start])) start++;
  while(end<Math.min(a.length,b.length)-start&&clean(a.at(-1-end))===clean(b.at(-1-end))) end++;
  let stop=b.length-end;
  // Nothing was taken away, so the rest is all new and is marked however long it is.
  const added=stop>start&&start+end===a.length;
  if(added){
    // A new sentence can begin like the one after it. Step back to its own first word.
    const opens=i=>i===0||/[.!?]["'”’]?$/.test(b[i-1]);
    let back=0;
    while(!opens(start-back)&&clean(b[start-back-1])===clean(b[stop-back-1])) back++;
    if(opens(start-back)){start-=back;stop-=back}
  }else if(stop===start&&a.length===b.length){
    // The same words, so the change is a full stop or a capital.
    const differs=b.map((word,i)=>word!==a[i]);
    if(differs.includes(true)){start=differs.indexOf(true);stop=differs.lastIndexOf(true)+1}
  }
  // Cut from the text itself, so a new paragraph inside the change is kept and can be marked.
  const words=[...after.matchAll(/\S+/g)].slice(start,stop);
  return words.length&&(added||words.length<=8)?after.slice(words[0].index,words.at(-1).index+words.at(-1)[0].length):'';
}

// "Got" has another word when it means took or received. In "got stuck" and
// "got up" it has none, so a student would be hunting for nothing.
const hasSynonym=({word,line})=>!/^got$/i.test(word)||
  /\bgot (?!a (?:bit|little|lot(?! of))\b)(?:an?|the|my|your|his|her|its|our|their|some|lots of|more|it|them|one|two|three|four|five|six|seven|eight|nine|ten)\b/i.test(line);

// Keep a whole-word window around the actual target. Very long run-ons
// must not send the whole draft to check just one word.
export function wordContext(source,word){
  const sentence=source.replace(/([.!?])\s+/g,'$1\0').split('\0').find(line=>phraseIndex(line,word)>=0);
  if(!sentence) return '';
  if(sentence.length<=180) return sentence;
  const index=phraseIndex(sentence,word);
  const before=sentence.slice(0,index),after=sentence.slice(index+word.length);
  const left=before.length<=68?before:'…'+before.slice(-68).replace(/^\S*\s*/,'');
  const right=after.length<=68?after:after.slice(0,68).replace(/\s*\S*$/,'')+'…';
  return left+word+right;
}

// The last job. Years 1 and 2 read aloud for capitals and full stops, with no
// numbers. Older years get the one or two kinds with the most to check.
export function shortCheck(year,errorTotals){
  const rows=editingItems(year).map(({key,plain,tip})=>({key,plain,tip,count:editingCount(errorTotals,key)}));
  if(isYoung(year)) return {prompt:'Read your writing aloud. Check where each sentence starts and stops.',
    rows:rows.filter(r=>['capital_letters','full_stops'].includes(r.key)).map(r=>({...r,count:null}))};
  const found=rows.filter(r=>r.count>0).sort((a,b)=>b.count-a.count).slice(0,2);
  if(found.length) return {rows:found,prompt:'Find and fix any mistakes in your book. Then read each sentence aloud to check it.'};
  return {rows:[],prompt:rows.every(r=>r.count===0)?'We found nothing to fix. Read your writing aloud once to be sure.':
    'Read your writing aloud. Check capitals and full stops with a partner.'};
}

const QUICK_JOBS=3;
// The reader's own mark means nothing to a student. Changed on both sides, so
// a quoted line still matches the writing it came from.
export const readable=s=>s.replace(/\[unclear\]/gi,"(a word we couldn't read)");
// Only offer tasks the feedback actually supports. No invented example,
// spelling answer or error count is used to fill an empty category.
export function buildMission(data,{draft,year,genre}){
  data=JSON.parse(readable(JSON.stringify(data??null)));
  const source=tidy(readable(draft));
  if(!source||!Number.isInteger(year)||!(year>=1&&year<=6)||!Object.hasOwn(genres,genre)) return null;
  const lesson=forReader({...data,criteria:items(data?.criteria),powerUps:[...items(data?.powerUps),...items(data?.morePowerUps)]},year);
  const strengths=strengthsFor(lesson,year,source);
  // The first idea that holds up is the writing job. The rest wait in reserve.
  const ideas=[],used=[];
  for(const power of lesson.powerUps){
    const name=tidy(power.skill),prompt=aloud(tidy(power.nowYou)),line=tidy(power.yourLine);
    if(!name||!prompt||ideas.some(t=>t.prompt===prompt)) continue;
    if(line&&phraseIndex(source,quote(line))<0) continue;
    const before=paragraphs(power.example?.before),after=paragraphs(power.example?.after);
    const model=before&&after&&before!==after && phraseIndex(source,tidy(before))<0 &&
      phraseIndex(source,tidy(after))<0 && (!line||/^the end\W*$/i.test(line)||phraseIndex(tidy(after),line)<0);
    // A real author's sentence comes first, but only when it shows this very change.
    const author=authorExample(power,{year,source,used});
    if(author) used.push(author.marked);
    ideas.push({
      kind:'power',name,line,prompt,why:tidy(power.why),
      how:howFor(power,year),smaller:smallerFor(power),
      hint:aloud(tidy(power.rule)||tidy(power.move?.rule))||prompt,
      check:year===1?'Say your new words. How do they sound?':'Read both versions. What can your reader picture or understand now?',
      ...(author?{before:author.before,after:plainQuote(author.marked),marked:author.marked,
        author:author.author,book:author.book,yellow:yellowFor(power.move.key,author),...(author.word?{word:author.word}:{})}:
      model?{before,after,highlight:changedWords(before,after)}:{})
    });
    if(ideas.length===3) break;
  }
  const [first,...more]=ideas;
  const tasks=first?[{...first,key:'power1'}]:[];
  function original(entry,field,allowMissingLine=false){
    const word=tidy(entry[field]),line=tidy(entry.sentence);
    if(!word||word.length>40||phraseIndex(source,word)<0) return null;
    if(allowMissingLine&&!line) return {word,line:''};
    if(allowMissingLine&&(phraseIndex(quote(line),word)<0||phraseIndex(source,quote(line))<0)) return {word,line:wordContext(source,word)};
    if(!line||phraseIndex(source,quote(line))<0||phraseIndex(quote(line),word)<0) return null;
    return {word,line:line.length<=200?line:wordContext(source,word)};
  }
  const spellings=new Set();
  if(lesson.spellingStatus==='words'){
    for(const entry of items(lesson.spellingWords)){
      const match=original(entry,'wrote',true), target=tidy(entry.correct);
      if(!match||!validSpelling(target)||!validSpelling(match.word)||
        sameWord(target,match.word)||
        spellings.has(match.word.toLowerCase())||![undefined,'sounds','sound_alike'].includes(entry.kind)) continue;
      spellings.add(match.word.toLowerCase());
      tasks.push({...match,key:'spell'+spellings.size,kind:'spelling',name:'Check spelling',
        accepted:[target],...(entry.kind==='sound_alike'?{soundAlike:true,meaning:meaningOf(target)}:{})});
      if(spellings.size===QUICK_JOBS) break;
    }
    // No card shows its own answer, or the answer to another card.
    const spelling=tasks.filter(t=>t.kind==='spelling'),shows=line=>spelling.some(t=>phraseIndex(line,t.accepted[0])>=0);
    for(const t of spelling){
      if(shows(t.line)) t.line='';
      if(t.meaning&&shows(t.meaning)) t.meaning='';
    }
  }
  // One synonym from Year 3, and only when spelling leaves room for it. It is
  // always a word the student wrote. Suggested replacements are never shown.
  if(!isYoung(year)&&spellings.size<QUICK_JOBS){
    // Few pieces repeat a tired word, so a plain word picked out for upgrading can fill in.
    const plain=items(lesson.wordBoost?.swaps).map(({from})=>({word:tidy(from),sentence:wordContext(source,tidy(from))}));
    const match=[...items(lesson.wordBoost?.challenge),...plain].map(entry=>original(entry,'word'))
      .find(m=>m&&validSynonym(m.word)&&hasSynonym(m)&&!spellings.has(m.word.toLowerCase()));
    if(match) tasks.push({...match,key:'word1',kind:'word',name:'Find a synonym'});
  }
  // A strong Year 4 to 6 piece can leave nothing but the writing job. Its second
  // idea joins the mission then, for the XP it would have paid as the extra.
  if(year>=4&&tasks.length===1&&first&&more.length) tasks.push({...more.shift(),key:'power2'});
  if(tasks.length||editingItems(year).some(({key})=>editingCount(lesson.errorTotals,key)!==null)){
    const {rows,prompt}=shortCheck(year,lesson.errorTotals);
    tasks.push({key:'edit2',kind:'review',name:'Punctuation and capitals',checks:rows,prompt});
  }
  if(!tasks.length||(!tidy(lesson.headline)&&!lesson.criteria.some(c=>['strength','steady','next_step','not_assessed'].includes(c.status)))) return null;
  return {title:'My writing',genre:'Year '+year+' · '+genreName(year,genre),
    year,strengths,more,tasks:sharePoints(tasks)};
}

// The next idea becomes one more job, but only if the student asks for it.
export function takeExtra(mission){
  const open=mission.tasks.find(t=>t.optional);
  if(open||!mission.more.length) return open||null;
  const [idea,...more]=mission.more,extra={...idea,key:'power2',optional:true,points:BONUS};
  mission.tasks=[...mission.tasks,extra];
  mission.more=more;
  return extra;
}

// Only a synonym needs the service. Spelling is checked on the device.
export function checkRequest(task,attempt,yearLevel){
  if(task.kind==='word') return {yearLevel,synonymCheck:{word:canonical(task.word),sentence:task.line,attempt:canonical(attempt)}};
  throw Error('This task is not checked online');
}

// How many letters would have to change to turn one word into the other.
function lettersApart(a,b){
  let row=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){
    const next=[i];
    for(let j=1;j<=b.length;j++) next[j]=Math.min(next[j-1]+1,row[j]+1,row[j-1]+(a[i-1]===b[j-1]?0:1));
    row=next;
  }
  return row[b.length];
}

// A synonym counts even when it is spelt wrong. The note then has the right
// spelling, so it has to reach the student before the word goes in the book.
function spellingNote(note,attempt,word){
  note=tidy(note);
  const tried=attempt.toLowerCase(),sorted=s=>[...s].sort().join('');
  // Short words sit close to many others, such as food and good, so the first letter has to agree.
  const near=(note.toLowerCase().match(/\p{L}[\p{L}'-]*\p{L}/gu)||[]).some(w=>w.length>3&&!sameWord(w,attempt)&&!sameWord(w,word)&&
    (w.length>5?lettersApart(w,tried)<3:w[0]===tried[0]&&(lettersApart(w,tried)<2||sorted(w)===sorted(tried))));
  return near||/\bspel(?:t|l|ls|led|ling)\b/i.test(note)?note:'';
}

export function judgement(task,result,attempt=''){
  if(task.kind==='word'&&result?.verdict==='yes'){
    const message=spellingNote(result.note,attempt,task.word);
    return {ok:true,...(message?{message}:{})};
  }
  if(task.kind==='word'&&result?.verdict==='close') return {message:'That’s close. Read your sentence aloud. Does the new word fit?'};
  if(task.kind==='word'&&result?.verdict==='no') return {message:'That changes the meaning. Say your sentence another way and try again.'};
  throw Error('Could not check the answer');
}
