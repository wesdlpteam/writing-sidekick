import {letterCheck} from '../js/letter-check.js';

// Spelling help worked out on the device. No try is sent anywhere.
const fold=s=>String(s??'').toLowerCase().replace(/[‘’\x60]/g,"'");
export const sameWord=(a,b)=>fold(a)===fold(b);
export const validSpelling=s=>s.length<=30&&/^\p{L}[\p{L}'-]*$/u.test(s.replace(/[‘’\x60]/g,"'"));

// The right spelling. The student's own capital stays only where a sentence or
// speech begins, so a stray one in the middle of a line is not copied.
export const fixedWord=(wrote,target,before='')=>/^\p{Lu}/u.test(wrote)&&/(^|[.!?\n]|["“‘(])\s*$/.test(before)?
  target[0].toUpperCase()+target.slice(1):target;

const endings={
  ed:['played','wanted','jumped'],ing:['playing','jumping','reading'],tion:['action','fraction','station'],
  ful:['helpful','careful','playful'],ly:['slowly','quickly','sadly'],ous:['famous','nervous','dangerous'],
  ture:['picture','nature','future']
};
// These only look like the ending. They don't sound like the examples.
const otherSounds=new Set(['hundred','naked','wicked','sacred','reply','apply','supply','rely','july',
  'multiply','butterfly','dragonfly','mature']);
function endingOf(target){
  if(otherSounds.has(target)||target.endsWith('eed')) return '';
  return Object.keys(endings).find(end=>target.endsWith(end)&&/[aeiouy]/.test(target.slice(0,-end.length)))||'';
}
const once=s=>s.replace(/(.)\1+/gu,'$1');
const sorted=s=>Array.from(s).sort().join('');
// True when `short` is `long` with one or more letters left out.
function leftOut(short,long){
  let i=0;
  for(const c of long) if(c===short[i]) i++;
  return short.length<long.length&&i===short.length;
}

export function mistake(attempt,target){
  const a=fold(attempt),t=fold(target),end=endingOf(t);
  if(end&&a.startsWith(t.slice(0,-end.length))&&!a.endsWith(end)) return 'ending';
  if(once(a)===once(t)) return 'doubled';
  if(sorted(a)===sorted(t)) return 'order';
  if(leftOut(a,t)) return 'missing';
  if(leftOut(t,a)) return 'extra';
  return 'sound';
}

const wordsIn=line=>line.toLowerCase().split(/[^a-z']+/);
// No two of these share a word. A mission has three spelling words at most, so
// one of the four is always safe to show.
const plainHints=['Have a closer look and try again.','Say it slowly, then change one letter.',
  'Not quite. Check each sound.','Nearly there.'];
// `others` are the answers to the other cards, which a hint must not give away.
export function spellingHint(attempt,target,others=[]){
  const t=fold(target),secret=new Set([t,...others.map(fold)]);
  const hints={
    ending(){
      const like=endings[endingOf(t)].filter(word=>!secret.has(word)).slice(0,2);
      return like.length?`The start is right. The ending is spelt like the ending in ${like.join(' and ')}.`:'';
    },
    doubled:()=>t.length>fold(attempt).length?'Nearly. One letter needs to be there twice.':
      'Nearly. One letter is there twice, but it only needs to be there once.',
    order:()=>'You have all the right letters. Try them in a different order.',
    // The card shows a box for each gap. A silent letter or an apostrophe can't be
    // found by saying the word, so the hint points to the box.
    missing:()=>`All your letters are right. Something goes in ${letterCheck(attempt,target).filter(c=>c.gap).length>1?'each':'the'} empty box. You might not hear it.`,
    extra:()=>"Nearly. There's a letter you don't need.",
    sound:()=>letterCheck(attempt,target).some(c=>c.ok)?'Keep the letters with ticks. The rest can be spelt another way.':
      'Say the word slowly. Which sound comes first?'
  };
  // A hint can use the very word the student is spelling, such as "right".
  return [hints[mistake(attempt,target)](),...plainHints].find(line=>line&&!wordsIn(line).some(word=>secret.has(word)));
}

const meanings={
  there:'in that place',their:'belonging to them',"they're":'they are',to:'towards a place',too:'also, or more than enough',two:'the number 2',
  your:'belonging to you',"you're":'you are',where:'asks about a place',were:'the past of are',wear:'have clothes on',
  no:'the opposite of yes',know:'have it in your mind',here:'in this place',hear:'what you do with your ears',
  right:'correct, or not left',write:'what you do with a pencil',one:'the number 1',won:'came first',for:'meant to go to someone',four:'the number 4',
  new:'not old',knew:'had it in your mind',by:'next to, or made it',buy:'pay money to get something',see:'what you do with your eyes',sea:'the ocean',
  our:'belonging to us',hour:'60 minutes',wood:'what trees are made of',would:'the past of will',whole:'all of it',hole:'a gap you could fall into',
  which:'asks you to choose',witch:'casts spells in stories',piece:'a part of something',peace:'calm and quiet',meet:'get together with someone',meat:'food from animals',
  tail:'what a dog wags',tale:'a story',of:'belonging to, or made from',off:'not on',then:'what happened next',than:'used to compare two things',
  past:'going by, or before now',passed:'went by, or did well in a test',board:'a flat piece of wood',bored:'with nothing to do',
  threw:'sent it into the air with your hand',through:'in one side and out the other',weather:'sun, rain and wind',whether:'if',break:'snap or smash',brake:'slow down a bike'
};
export const meaningOf=word=>Object.hasOwn(meanings,fold(word))?meanings[fold(word)]:'';

// Where the two spellings differ, as [start,end) in the target. An extra letter
// leaves nothing to point at, so mark the letters on either side of it.
export function trickyPart(wrote,target){
  const a=fold(wrote),t=fold(target),most=Math.min(a.length,t.length);
  let start=0,tail=0;
  while(start<most&&a[start]===t[start]) start++;
  while(tail<most-start&&a.at(-1-tail)===t.at(-1-tail)) tail++;
  const end=t.length-tail;
  return start<end?[start,end]:[Math.max(0,start-1),Math.min(t.length,end+1)];
}

// One card's steps: try it, see it, hide it, write it from memory. Pure, so the
// whole path can be tested without a browser.
export function nextSpellingStep(row,{type,attempt='',target='',others=[],meaningText}){
  const answering=row.step==='try'||row.step==='write';
  if(type==='stuck'&&answering) return {...row,step:'show',value:'',note:''};
  if(type==='hide'&&row.step==='show') return {...row,step:'write',value:'',note:''};
  if(type!=='check'||!answering) return row;
  if(!attempt) return {...row,note:'Type your spelling first.'};
  if(!validSpelling(attempt)) return {...row,note:'Type just one word using letters.'};
  const next={...row,tries:row.tries+1,value:attempt,note:''};
  if(sameWord(attempt,target)) return {...next,step:'done'};
  if(row.step==='write') return {...next,step:'show',note:'Not quite. Look once more, then hide it and try again.'};
  if(next.tries>1) return {...next,step:'show'};
  return {...next,note:meaningText===undefined?spellingHint(attempt,target,others):
    meaningText?`Read your sentence again. You need the word that means: ${meaningText}.`:'Another word sounds like this one. Which one fits your sentence?'};
}
