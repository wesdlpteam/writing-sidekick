import {amounts,joins,newSentence,openers,plainWord,questions} from './author-quotes.js';
import {phraseIndex} from './lesson.js';

// Short steps for each writing move, so a child is shown how and not just asked.
const either=list=>list.length<2?list.join(''):list.slice(0,-1).join(', ')+' or '+list.at(-1);
const capital=s=>s[0].toUpperCase()+s.slice(1);
const quoted=list=>either(list.map(v=>'“'+v+'”'));
const finish={because:'Then write the reason.',but:'Then write what is different.',so:'Then write what happened because of it.'};
// The question that gets a new sentence started, for each thing a task can ask for.
const ask={
  feeling:'Picture the moment. What do the face, hands or feet do?',
  suspense:'Picture the moment. What can be seen or heard?',
  next:'Picture the moment. What happens next?',
  thought:'Picture the moment. What thought comes up?',
  why:'Ask yourself: Why? Say your reason aloud.',
  sound:'Picture the place. What can you hear?',
  place:'Picture the place. Choose one small thing you can see.',
  look:'Picture them. Choose one thing you would notice first.',
  self:'Think of one thing that makes them different.'
};
const last={feeling:'Read both sentences. Can your reader guess the feeling?',suspense:'Read both sentences. Is your reader still waiting to find out?'};
const steps={
  sentence_expansion({task,rule,year}){
    const known=['when','where','why','how'],{asked,choice}=questions(task,rule),sizes=amounts(task);
    let want=known.filter(v=>asked.includes(v)),pick=choice;
    if(!want.length&&!asked.length){want=year<3?known.slice(0,3):known;pick=true}
    const ask=pick&&want.length>1?'Choose one to answer: '+either(want)+'?':
      want.length||sizes.length?'Ask yourself: '+[...want.map(v=>capital(v)+' did it happen?'),...sizes.map(v=>capital(v)+'?')].join(' '):
      'Read the job again. What does your reader need to know?';
    return [ask,'Jot down your answer in a few words.',
      'Add those words to your sentence. Keep the words you started with.'];
  },
  elaborate({task}){
    const kind=newSentence(task).split(' ').at(-1);
    const first=ask[kind]||(/\bwhat [\p{L}'’ ]{1,30} (?:does|did|do)\b/iu.test(task)?'Picture the moment. What can you see happening?':
      /\bhow\b/i.test(task)?'Ask yourself: How? Say your answer aloud.':'Ask yourself: What else would my reader want to know?');
    return [first,'Write your answer as a whole new sentence. Put it straight after your first one.',
      last[kind]||'Read both sentences. Does the new one tell your reader more?'];
  },
  sentence_combining({task,rule}){
    const words=joins(task,rule),first=openers(task).map(capital),clause=/\b(?:using|use|with) ["“‘']?(who|which)\b/i.exec(task)?.[1].toLowerCase();
    return ['Read your sentences aloud. How do the ideas go together?',
      words.length?'Join them with '+quoted(words)+'. Take out the full stop between them.':
      first.length?'Start with '+quoted(first)+'. Put a comma between the two ideas.':
      clause?'Turn one sentence into a part that starts with “'+clause+'”. Put it straight after the person or thing it tells about.':
      /\bpronouns?\b/i.test(task)?'Join them into one sentence. Swap the repeated name for “he”, “she”, “they” or “it”.':
      'Join them to make one sentence. Take out the full stop between them.','Check that all your facts are still there.'];
  },
  because_but_so({task,rule,year}){
    // “So” is taught from Year 2.
    const named=joins(task,rule),words=named.length?named:year<2?['because','but']:['because','but','so'],one=words.length===1&&finish[words[0]];
    return ['Take the full stop off the end of your sentence.',
      'Add '+quoted(words)+'. '+(one||'Then finish the idea.'),'Put the full stop at the new end.'];
  },
  subordinating_conjunction({task,rule}){
    const words=openers(task,rule).map(capital);
    return [words.length&&words.length<4?'Start with '+quoted(words)+'.':'Choose a word to start with, such as “When” or “After”.',
      'Write the first part. Put a comma after it.','Finish the sentence with your main idea.'];
  },
  appositive:()=>['Find the name of a person or thing in your sentence.','Think of a few words that say who or what it is.',
    'Write them straight after the name, with a comma before them. Add another comma after them if your sentence keeps going.'],
  vary_vocabulary({task,line}){
    const word=plainWord(task);
    return [word&&phraseIndex(line,word)>=0?'Find “'+word+'” in your sentence.':'Find the plain word in your sentence.',
      'Think of two or three words that could fit. What should your reader picture?','Choose the best one. Read your sentence aloud to check it.'];
  },
  run_on_fix:()=>['Read your sentence aloud. Stop where the first whole idea ends.','Put a full stop there. Cross out “and”, “but” or “so” if it comes next.','Start the new sentence with a capital.'],
  fragment_fix:()=>['Ask yourself: Who or what is it about?','Then ask: What did they do?','Add the answer that is missing.']
};
export function stepsFor(power,year){
  const key=power.move?.key;
  return Object.hasOwn(steps,key??'')?steps[key]({task:power.nowYou||'',rule:power.rule||'',line:power.yourLine||'',year}):[];
}

// Points from the example to the step it shows.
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
