import {phraseIndex} from './lesson.js';

// Real sentences by authors who died before 1955, so they are out of copyright in
// Australia. Every one was checked word for word against its Project Gutenberg book
// (source is the book's number there). Never edit or add a quote from memory: run
// scripts/check-author-quotes.mjs, then update the fingerprint in the tests.
// The before is our own plain version, never the author's draft. {Braces} hold the
// words the author adds or changes. fits is what a task has to ask for.
const MOVING=['went','go','goes','ran','run','runs','walk','walks','walked','walking','jumped','climbed','moving'];
export const authorQuotes={
  sentence_expansion:[
    {years:[2,4],fits:["how"],author:"Kenneth Grahame",book:"The Wind in the Willows",source:289,
      before:"The Mole had been working.",
      marked:"The Mole had been working {very hard all the morning, spring-cleaning his little home.}"},
    {years:[1,3],fits:["how"],author:"Lewis Carroll",book:"Alice's Adventures in Wonderland",source:11,
      before:"This time Alice waited.",
      marked:"This time Alice waited {patiently until it chose to speak again.}"},
    {years:[1,2],fits:["where"],author:"Beatrix Potter",book:"The Tale of Peter Rabbit",source:14838,
      before:"He slipped underneath the gate, and was safe.",
      marked:"He slipped underneath the gate, and was safe {at last in the wood outside the garden.}"},
    {years:[2,4],fits:["where"],author:"Oscar Wilde",book:"The Happy Prince",source:902,
      before:"In he hopped, and laid the great ruby on the table.",
      marked:"In he hopped, and laid the great ruby on the table {beside the woman’s thimble.}"},
    {years:[1,4],fits:["how"],author:"E. Nesbit",book:"The Railway Children",source:1874,
      before:"He crept out there, and he waited.",
      marked:"He crept out there, and he waited {like a cat by a mousehole.}"},
    {years:[4,6],fits:["how","where"],author:"Zitkala-Sa",book:"American Indian Stories",source:10376,
      before:"I halted.",
      marked:"{Running all the way to the wigwams,} I halted {shyly at the entrances.}"},
  ],
  elaborate:[
    {years:[2,4],fits:["thing look"],author:"Lewis Carroll",book:"Through the Looking-Glass",source:12,
      before:"But how curiously it twists!",
      marked:"But how curiously it twists! {It’s more like a corkscrew than a path!}"},
    {years:[1,2],fits:["animal self"],author:"Ethel C. Pedley",book:"Dot and the Kangaroo",source:18891,
      before:"It was a lovely Joey.",
      marked:"It was a lovely Joey. {It was so strong, and could jump so well for its size.}"},
    {years:[1,3],fits:["person look","animal look"],author:"Beatrix Potter",book:"The Tale of Benjamin Bunny",source:14407,
      before:"Peter was sitting by himself.",
      marked:"Peter was sitting by himself. {He looked poorly, and was dressed in a red cotton pocket-handkerchief.}",
      word:"Poorly means unwell."},
    {years:[4,6],fits:["person self"],author:"Charles A. Eastman",book:"Indian Boyhood",source:337,
      before:"My friend Tatanka was to go.",
      marked:"My friend Tatanka was to go. {He was several years older than I, and a hero in my eyes.}"},
    {years:[2,6],fits:["person look"],author:"E. Nesbit",book:"The Railway Children",source:1874,
      before:"A white shape hopped into the room.",
      marked:"A white shape hopped into the room. {It was Peter, dragging his quilt behind him like the tail of a white peacock.}"},
    {years:[3,5],fits:["person self"],author:"Anna Sewell",book:"Black Beauty",source:271,
      before:"Captain and I were great friends.",
      marked:"Captain and I were great friends. {He was a noble old fellow, and he was very good company.}"},
  ],
  subordinating_conjunction:[
    {years:[1,4],fits:["if"],author:"L. M. Montgomery",book:"Anne of Green Gables",source:45,
      before:"Which one would you pick?",
      marked:"{If you could live in a star,} which one would you pick?"},
    {years:[2,5],fits:["if"],author:"E. Nesbit",book:"Five Children and It",source:778,
      before:"Perhaps I'll answer you, and perhaps I won't.",
      marked:"{If you talk nicely to me,} perhaps I'll answer you, and perhaps I won't."},
    {years:[3,6],fits:["when"],author:"Kenneth Grahame",book:"The Wind in the Willows",source:289,
      before:"The thing had vanished.",
      marked:"{When he turned and confronted it,} the thing had vanished."},
    {years:[3,6],fits:["when"],author:"Rabindranath Tagore",book:"The Crescent Moon",source:6520,
      before:"I love to be afraid in my heart and cling to you.",
      marked:"{When the clouds rumble and it thunders,} I love to be afraid in my heart and cling to you."},
    {years:[4,6],fits:["while"],author:"Yei Theodora Ozaki",book:"Japanese Fairy Tales",source:4018,
      before:"He saw a monstrous shark swimming towards him.",
      marked:"{While he was thus struggling to keep himself afloat,} he saw a monstrous shark swimming towards him."},
    {years:[4,6],fits:["after"],author:"Zitkala-Sa",book:"American Indian Stories",source:10376,
      before:"I listened to his step until it grew faint and was lost in the distance.",
      marked:"{After he turned to go,} I listened to his step until it grew faint and was lost in the distance."},
  ],
  appositive:[
    {years:[4,6],author:"Charles A. Eastman",book:"Indian Boyhood",source:337,
      before:"Here and there the playful Hogan sprang gracefully out of the water, in a shower of falling dew.",
      marked:"Here and there the playful Hogan, {the trout,} sprang gracefully out of the water, in a shower of falling dew."},
    {years:[4,6],author:"Louisa May Alcott",book:"Little Women",source:514,
      before:"Hagar chanted an awful incantation over her kettleful of simmering toads, with weird effect.",
      marked:"Hagar, {the witch,} chanted an awful incantation over her kettleful of simmering toads, with weird effect.",
      word:"An incantation is a magic spell."},
    {years:[4,5],author:"Anna Sewell",book:"Black Beauty",source:271,
      before:"Old Daniel was just as gentle as our master, so we were well off.",
      marked:"Old Daniel, {the man who looked after the horses,} was just as gentle as our master, so we were well off."},
    {years:[4,6],author:"Rudyard Kipling",book:"Just So Stories",source:2781,
      before:"And he had a friend who lived on the banks of the turbid Amazon, eating green lettuces and things.",
      marked:"And he had a friend, {a Slow-Solid Tortoise,} who lived on the banks of the turbid Amazon, eating green lettuces and things.",
      word:"Turbid means muddy."},
    {years:[5,6],author:"Robert Louis Stevenson",book:"Treasure Island",source:120,
      before:"The head of Job Anderson appeared at the middle loophole.",
      marked:"The head of Job Anderson, {the boatswain,} appeared at the middle loophole.",
      word:"A boatswain (say bo-sun) is a ship’s officer."},
    {years:[4,6],fits:["end"],author:"J. M. Barrie",book:"Peter Pan",source:16,
      before:"When they have passed, comes the last figure of all.",
      marked:"When they have passed, comes the last figure of all, {a gigantic crocodile.}"},
  ],
  vary_vocabulary:[
    {years:[2,6],fits:["full of","filled with"],author:"J. M. Barrie",book:"Peter Pan",source:16,
      before:"She looked out, and the night was full of stars.",
      marked:"She looked out, and the night was {peppered with} stars."},
    {years:[4,6],fits:["look like","looks like","looked like","shine","shines","shone"],author:"Henry Lawson",book:"While the Billy Boils",source:7144,
      before:"At every flash of lightning, the cracks between the slabs look like polished silver.",
      marked:"At every flash of lightning, the cracks between the slabs {gleam} like polished silver.",
      word:"The slabs are the timber walls of a hut."},
    {years:[3,5],fits:MOVING,author:"Kenneth Grahame",book:"The Wind in the Willows",source:289,
      before:"Poor Toad got to his feet and ran away again, his heart in his mouth.",
      marked:"Poor Toad {sprang} to his feet and {pelted} away again, his heart in his mouth."},
    {years:[2,3],fits:MOVING,author:"Frances Hodgson Burnett",book:"The Secret Garden",source:113,
      before:"Dickon and Mary got to their feet.",
      marked:"Dickon and Mary {scrambled} to their feet."},
    {years:[2,4],fits:["went","walk","walks","walked","walking","moving"],author:"Yei Theodora Ozaki",book:"Japanese Fairy Tales",source:4018,
      before:"The two Princesses bowed low, rose and walked out of the hall.",
      marked:"The two Princesses bowed low, rose and {glided} out of the hall."},
    {years:[5,6],fits:MOVING,author:"L. M. Montgomery",book:"Anne of Green Gables",source:45,
      before:"From one to another the child’s eyes moved, eager and wistful.",
      marked:"From one to another the child’s eyes {darted,} eager and wistful."},
  ]
};
export const plainQuote=marked=>marked.replace(/[{}]/g,'');

const conjunctions=/\b(After|Before|If|When|Even though|Although|Though|Whenever|Since|While|Unless|Because|Until|As)\b/gi;
const found=(value,pattern)=>[...value.matchAll(pattern)].map(m=>m[1].toLowerCase());
// These use a moving word without anyone moving.
const notMoving=/\b(?:ran|run|runs) (?:an?|the|my|our|out of|late)\b|\b(?:went|go|goes) (?:to sleep|to bed|quiet|silent|red|white|wrong|bad|dark|on|off)\b/i;
// What this task asks the child to do. An example that shows something else would
// teach the wrong thing, so no clear match means no quote.
const asks={
  sentence_expansion(task,rule){
    // "How far" or "how many" asks for an amount, which no quote shows.
    const questions=v=>[...new Set(found(v.replace(/\bhow (?:far|many|much|long|often|old|big|small|tall|high|deep|fast)\b/gi,'what'),/\b(when|where|why|how|who|what)\b/gi))];
    const from=questions(task).length?task:rule,asked=questions(from);
    // "When, where or why" is a choice. "When and where" is the job, so both have to be there.
    const choice=/\bor\b|\bone of\b|\bchoose\b/i.test(from);
    return q=>asked.length>0&&(choice?asked.some(v=>q.fits.includes(v)):asked.every(v=>q.fits.includes(v)));
  },
  elaborate(task){
    if(/\b(?:sound|feel|smell|taste|happen|chang|mov)\w*\b/i.test(task)) return ()=>false;
    const kind=/\b(?:dog|cat|horse|pony|puppy|kitten|bird|rabbit|kangaroo|joey|animal|pet)s?\b/i.test(task)?'animal':
      /\b(?:character|person|friend|brother|sister|mum|dad|teacher|boy|girl|man|woman|he|she|who)\b/i.test(task)?'person':'thing';
    const about=/\b(?:looks?|looked) like\b|\bappearance\b|\b(?:wore|wears|wearing)\b/i.test(task)?'look':
      /\bwhat (?:kind|sort) of\b|\bwho [\p{L}' ]{1,30} (?:is|was)\b|\bspecial about\b/iu.test(task)?'self':'';
    return q=>q.fits.includes(kind+' '+about);
  },
  subordinating_conjunction(task,rule){
    // A conjunction counts when it is quoted, follows "with", "using" or "the word", or has a capital inside a sentence.
    const named=v=>found(v,conjunctions).filter(word=>new RegExp('["“‘\']'+word+'\\b|\\b(?:with|using|use|word) '+word+'\\b','i').test(v)||
      new RegExp('[a-z,(] '+word[0].toUpperCase()+word.slice(1)+'\\b').test(v));
    const asked=named(task).length?named(task):named(rule);
    return q=>asked.some(v=>q.fits.includes(v));
  },
  // An appositive at the end of a sentence has no second comma to show.
  appositive:(task,rule)=>q=>!q.fits||!/comma/i.test(task+' '+rule),
  vary_vocabulary(task,rule,line){
    let target=found(task,/["“‘'](\p{L}+)["”’']/gu)[0];
    if(!target&&/\bmov(?:e|es|ed|ing)\b/i.test(task)) target='moving';
    if(!target||notMoving.test(line)) return ()=>false;
    // "Looked at the sky" is not "looked like silver", so some words need the one after them.
    const next=phraseIndex(line,target)<0?'':line.slice(phraseIndex(line,target)+target.length).match(/^ (\p{L}+)/u)?.[1].toLowerCase();
    return q=>q.fits.includes(target)||q.fits.includes(target+' '+next);
  }
};

// The same line always gets the same quote, so going back never swaps the example.
export function authorExample(power,{year,source,used=[]}){
  const move=power.move?.key;
  if(!Object.hasOwn(authorQuotes,move??'')) return null;
  const fits=asks[move](power.nowYou||'',power.rule||'',power.yourLine||'');
  // A missing full stop does not make it someone else's sentence.
  const bare=v=>v.replace(/[\s.!?…]+$/,''),line=bare(power.yourLine||'');
  const list=authorQuotes[move].filter(q=>year>=q.years[0]&&year<=q.years[1]&&fits(q)&&!used.includes(q.marked)&&
    phraseIndex(source,bare(q.before))<0&&phraseIndex(source,bare(plainQuote(q.marked)))<0&&
    phraseIndex(plainQuote(q.marked),line)<0);
  const seed=[...(power.yourLine||power.nowYou||'')].reduce((n,c)=>(n*31+c.codePointAt(0))>>>0,7);
  return list.length?list[seed%list.length]:null;
}
