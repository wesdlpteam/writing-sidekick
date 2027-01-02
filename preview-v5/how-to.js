import {amounts,goesFirst,joins,links,newSentence,openers,plainWord,questions,starters,swaps} from './author-quotes.js';
import {phraseIndex} from './lesson.js';

// One line for each writing move that says how to make the change.
const listed=(list,word)=>list.length<2?list.join(''):list.slice(0,-1).join(', ')+' '+word+' '+list.at(-1);
const capital=s=>s[0].toUpperCase()+s.slice(1);
const quoted=list=>listed(list.map(v=>'“'+v+'”'),'or');
const finish={because:'Then write the reason.',but:'Then write what is different.',so:'Then write what happened because of it.'};
// The question that gets a new sentence started, for each thing a task can ask for.
const ask={
  feeling:'What do the face, hands or feet do?',
  suspense:'What can be seen or heard?',
  next:'What happens next?',
  thought:'What thought comes up?',
  why:'Why is that?',
  sound:'What can you hear?',
  place:'What is one small thing you can see there?',
  look:'What would you notice first?',
  self:'What makes them different?'
};
// Joining leaves a capital in the middle. Only words that are never a name are mentioned, so “I” and “Sam” keep theirs.
const common=/^(?:it|he|she|they|we|you|the|a|this|that|these|those|there|then|my|his|her|its|our|their|your)$/i;
const smallLetter=(line,task)=>{
  const [,before,word]=/^([^.!?…]+)[.!?]\s+(\p{Lu}[\p{L}'’]*) [^.!?…]+[.!?]?$/u.exec(line.trim())||[];
  // With the order changed, another word may come first. A capital used earlier inside the sentence is a name.
  if(!word||/\b(?:first|last|order|start|begin|swap|switch)\b/i.test(task)||before.split(/\s+/).slice(1).includes(word)) return '';
  return common.test(word)?' Write “'+word.toLowerCase()+'” with a small letter.':'';
};
// "How" asks for different things: what something is good for, a plan, or the way it works.
// Helping one person in a story, or calling for help, is an action, so it keeps the last of these.
const helps=/\bhow\b[^.;,]{1,60}\b(?:helps?|encourages?)\b/i,action=/\bhelps? (?:\p{Lu}|(?:him|her|me|us)\b)|\b(?:for|needs?|gets?|got|finds?|wants?|gives?|brings?|some|more) help\b/u;
const planned=/\bhow (?:to|(?:the |your |our )?(?:classes|class|students|children|people|families|teachers|helpers|visitors|readers|everyone|we|you) (?:could|might|would|should)(?! (?:see|hear|smell|feel|taste)\b))\b/i;
const marks={'!':'exclamation mark','?':'question mark'};
const between=line=>marks[/[.!?](?=\s)/.exec(line)?.[0]]||'full stop';
const how={
  sentence_expansion({task,rule,year}){
    const known=['when','where','why','how'],{asked,choice}=questions(task,rule),sizes=amounts(task);
    let want=known.filter(v=>asked.includes(v)),pick=choice;
    if(!want.length&&!asked.length){want=year<3?known.slice(0,3):known;pick=true}
    const tell=[...want,...sizes];
    const first=goesFirst(task)?(tell.length===1?' at the start':want.includes('when')?'. Put the “when” part first':''):'';
    return tell.length?(swaps(task)?'Make the swap first. Then add':'Add')+' words that tell '+listed(tell,pick?'or':'and')+first+(swaps(task)?'.':'. Keep the words you started with.'):
      'Add the new words inside your sentence. Keep the words you started with.';
  },
  elaborate({task}){
    const kind=newSentence(task).split(' ').at(-1),size=amounts(task).find(v=>/much|many|far|often/.test(v));
    if(/\b(?:add|write|ask) a question (?:asking|for|to) (?:your |the )?readers?\b/i.test(task)) return 'What do you want to ask your reader? Write it as a question straight after yours.';
    return (ask[kind]||(size?capital(size)+'?':helps.test(task)&&!action.test(task)?'What gets easier or better because of it?':planned.test(task)?'What would people do?':
      /\bwhat [\p{L}'’ ]{1,30} (?:does|did|do)\b/iu.test(task)?'What can you see happening?':
      /\bhow\b/i.test(task)?'How does it happen?':'What else would your reader want to know?'))+' Write it as a new sentence straight after yours.';
  },
  sentence_combining({task,rule,line}){
    const words=joins(task,rule),first=openers(task).map(capital),clause=/\b(?:using|use|with) ["“‘']?(who|which)\b/i.exec(task)?.[1].toLowerCase();
    const {named,all}=links(task,rule);
    if(all) return 'Use '+listed(named.map(v=>'“'+v+'”'),'and')+' to join them. Take out the full stops between them.';
    if(words.length&&goesFirst(task)) return 'Start with '+quoted(words.map(capital))+'. Put a comma between the two ideas.';
    return words.length?'Join them with '+quoted(words)+'. Take out the '+between(line)+' between them.'+smallLetter(line,task):
      first.length?'Start with '+quoted(first)+'. Put a comma between the two ideas.':
      clause?'Turn one sentence into a part that starts with “'+clause+'”. Put it straight after the person or thing it tells about.':
      /\bpronouns?\b/i.test(task)?'Join them into one sentence. Swap the repeated name for “he”, “she”, “they” or “it”.':
      'Join them to make one sentence. Take out the full stop between them.';
  },
  because_but_so({task,rule,year}){
    // “So” is taught from Year 2.
    const named=joins(task,rule),words=named.length?named:year<2?['because','but']:['because','but','so'],one=words.length===1&&finish[words[0]];
    if(named.length&&goesFirst(task)) return 'Start with '+quoted(named.map(capital))+'. Put a comma between the two ideas.';
    return 'Take off the full stop. Add '+quoted(words)+'. '+(one||'Then finish the idea.');
  },
  subordinating_conjunction({task,rule}){
    const words=starters(task,rule).map(capital);
    return (words.length&&words.length<4?'Start with '+quoted(words)+'.':'Start with a word such as “When” or “After”.')+' Put a comma after the first part, then finish with your main idea.';
  },
  appositive:()=>'After the name, add a few words that say who or what it is. Put a comma before them, and another after them if your sentence keeps going.',
  vary_vocabulary({task,line}){
    const word=plainWord(task);
    return 'Say your sentence with two other words in place of '+(word&&phraseIndex(line,word)>=0?'“'+word+'”':'the plain word')+'. Choose the one that gives your reader the clearest picture.';
  },
  run_on_fix:()=>'Put a full stop where the first whole idea ends. Cross out “and”, “but” or “so” if it comes next. Start the new sentence with a capital.',
  fragment_fix:()=>'Who or what is it about? What did they do? Add the answer that is missing.'
};
// Joining sentences has no move in Year 1, so the job is known by its rule and the joining word it names.
const unnamed=(task,rule)=>/^sentence combining\b/i.test(rule)&&joins(task,rule).length?'sentence_combining':'';
// The page is already written, so a new paragraph can only be marked. The mark goes before the line on the card,
// so a job that quotes its own place, or a line with two sentences or speech, keeps the general tip.
function paragraphStart(task,line){
  if(!/\b(?:start|begin) a (?:new )?paragraph (?:here|where|at|with this)\b/i.test(task)||/\b(?:after|before)\b|["“‘]/i.test(task)||/[.!?]["'”’]?\s+\S/.test(line)) return '';
  // “Where the rain starts” can be partway through a line that holds two ideas.
  if(/\bparagraph where\b/i.test(task)&&/\s(?:and|but|so|then|when|while|until|as|because)\s/i.test(line)) return '';
  return /^(\p{L}[\p{L}'’-]*(?: \p{L}[\p{L}'’-]*){0,2})/u.exec(line.trim())?.[1]||'';
}
function newParagraph(task,line){
  const first=paragraphStart(task,line);
  return first?'Draw two small slanting lines just before “'+first+'”. If you write it out again, start a new line there.'+
    (/\band move (?:the|this|that|your)\b/i.test(task)?' Draw an arrow from the sentence you are moving to its new place.':''):'';
}
export function howFor(power,year){
  const task=power.nowYou||'',rule=power.rule||'',line=power.yourLine||'',key=power.move?.key||unnamed(task,rule);
  return Object.hasOwn(how,key)?how[key]({task,rule,line,year}):newParagraph(task,line);
}

// The step behind “I’m stuck”, for the jobs where there is no new sentence to say yet.
const smaller={
  vary_vocabulary:'Picture it, or act it out with a partner. Say one word for what you see. Try that word in your sentence.',
  run_on_fix:'Read your sentence aloud slowly. Stop when the first whole idea ends. Put one full stop there.'
};
export function smallerFor(power){
  const key=power.move?.key||'',first=key?'':paragraphStart(power.nowYou||'',power.yourLine||'');
  const step=Object.hasOwn(smaller,key)?smaller[key]:first&&'Put your finger just before “'+first+'” in your book. Draw two small slanting lines there.';
  return step?'Try a smaller step. '+step:'';
}

// Points from the example to the change it shows.
const reason={because:'give the reason',but:'tell what is different',so:'tell what happened because of it'};
const tells={feeling:' It shows the feeling through what someone does.',suspense:' It keeps you waiting to find out.',next:' It tells what happened next.',
  thought:' It tells what someone was thinking.',why:' It tells you why.',sound:' It tells what could be heard.',place:' It helps you picture the place.'};
const shows={
  sentence_expansion:q=>'The yellow words tell '+q.fits.join(' and ')+'.',
  elaborate:q=>'The yellow part is a whole new sentence.'+(tells[q.fits[0]]||''),
  sentence_combining:()=>'The yellow word joins two sentences into one.',
  because_but_so:q=>'The yellow words '+reason[q.fits[0]]+'.',
  subordinating_conjunction:()=>'The yellow part comes first and ends with a comma.',
  appositive:()=>'The yellow words tell who or what it is.',
  vary_vocabulary:q=>q.marked.match(/\{/g).length>1?'The yellow words are more exact.':'The yellow part is more exact.'
};
export const yellowFor=(move,quote)=>shows[move](quote);
