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
      before:"The Mole had been working all the morning, spring-cleaning his little home.",
      marked:"The Mole had been working {very hard} all the morning, spring-cleaning his little home."},
    {years:[1,3],fits:["how"],author:"Lewis Carroll",book:"Alice's Adventures in Wonderland",source:11,
      before:"This time Alice waited.",
      marked:"This time Alice waited {patiently until it chose to speak again.}"},
    {years:[1,2],fits:["where"],author:"Beatrix Potter",book:"The Tale of Peter Rabbit",source:14838,
      before:"He slipped underneath the gate, and was safe.",
      marked:"He slipped underneath the gate, and was safe {at last in the wood outside the garden.}"},
    {years:[2,6],fits:["where"],author:"Oscar Wilde",book:"The Happy Prince",source:902,
      before:"In he hopped, and laid the great ruby on the table.",
      marked:"In he hopped, and laid the great ruby on the table {beside the woman’s thimble.}"},
    {years:[1,6],fits:["how"],author:"E. Nesbit",book:"The Railway Children",source:1874,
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
    {years:[3,6],fits:["feeling"],author:"Frances Hodgson Burnett",book:"Little Lord Fauntleroy",source:479,
      before:"Little Lord Fauntleroy was delighted.",
      marked:"Little Lord Fauntleroy was delighted. {He stood and smiled, and made bows, and flushed rosy red with pleasure up to the roots of his bright hair.}"},
    {years:[2,6],fits:["feeling"],author:"Frances Hodgson Burnett",book:"A Little Princess",source:146,
      before:"Becky was too frightened to speak.",
      marked:"Becky was too frightened to speak. {She simply got up and followed her, with her mouth and eyes open, and without a word.}"},
    {years:[3,6],fits:["suspense"],author:"Zitkala-Sa",book:"American Indian Stories",source:10376,
      before:"I waited behind the stove.",
      marked:"I waited behind the stove. {The hinges squeaked as the door was slowly, very slowly pushed inward.}"},
    {years:[2,6],fits:["suspense"],author:"Mark Twain",book:"The Adventures of Tom Sawyer",source:74,
      before:"There was not a sound.",
      marked:"There was not a sound. {One could have heard a pin drop.}"},
    {years:[4,6],fits:["suspense"],author:"Henry Lawson",book:"While the Billy Boils",source:7144,
      before:"The dog lies still, and the woman sits as one fascinated.",
      marked:"The dog lies still, and the woman sits as one fascinated. {The snake comes out a foot farther.}"},
    {years:[3,5],fits:["next"],author:"Frances Hodgson Burnett",book:"A Little Princess",source:146,
      before:"They made not the least noise until they reached the door.",
      marked:"They made not the least noise until they reached the door. {Then Sara suddenly turned the handle, and threw it wide open.}"},
    {years:[4,6],fits:["next"],author:"Mark Twain",book:"The Adventures of Tom Sawyer",source:74,
      before:"Huck waited for no particulars.",
      marked:"Huck waited for no particulars. {He sprang away and sped down the hill as fast as his legs could carry him.}",
      word:"Particulars are details."},
    {years:[1,4],fits:["sound"],author:"Ethel C. Pedley",book:"Dot and the Kangaroo",source:18891,
      before:"But the bush was not altogether quiet.",
      marked:"But the bush was not altogether quiet. {She could hear an owl hooting at the moon.}"},
    {years:[2,5],fits:["why"],author:"E. Nesbit",book:"The Railway Children",source:1874,
      before:"But nobody heard her.",
      marked:"But nobody heard her. {You see the train was shouting, too, and its voice was bigger than hers.}"},
    {years:[3,6],fits:["why"],author:"Oscar Wilde",book:"The Happy Prince",source:902,
      before:"Every one was a great success except the Remarkable Rocket.",
      marked:"Every one was a great success except the Remarkable Rocket. {He was so damp with crying that he could not go off at all.}"},
    {years:[2,5],fits:["place"],author:"E. Nesbit",book:"Five Children and It",source:778,
      before:"The room was very dim and dark.",
      marked:"The room was very dim and dark. {The floor was strewn with dry things like sticks, and they did not smell nice.}",
      word:"Strewn means scattered."},
    {years:[4,6],fits:["thought"],author:"E. Nesbit",book:"The Railway Children",source:1874,
      before:"Bobbie said nothing.",
      marked:"Bobbie said nothing. {She was thinking of the horrible mound, and the trustful train rushing towards it.}"},
  ],
  sentence_combining:[
    {years:[3,6],fits:["because"],author:"Rudyard Kipling",book:"The Jungle Book",source:236,
      before:"Mowgli was uneasy. He had never been under a roof before.",
      marked:"Mowgli was uneasy, {because} he had never been under a roof before.",
      word:"Uneasy means a bit worried."},
    {years:[2,5],fits:["because"],author:"Zitkala-Sa",book:"American Indian Stories",source:10376,
      before:"I was very fond of my aunt. She was not so quiet as my mother.",
      marked:"I was very fond of my aunt, {because} she was not so quiet as my mother."},
    {years:[2,4],fits:["because"],author:"L. M. Montgomery",book:"Anne of Green Gables",source:45,
      before:"I called it Snow Queen. It was so white.",
      marked:"I called it Snow Queen {because} it was so white."},
    {years:[2,5],fits:["because"],author:"Frances Hodgson Burnett",book:"A Little Princess",source:146,
      before:"She suddenly turned her head. She heard a sound a few yards away from her.",
      marked:"She suddenly turned her head {because} she heard a sound a few yards away from her."},
    {years:[2,5],fits:["and"],author:"Rabindranath Tagore",book:"The Crescent Moon",source:6520,
      before:"They build their houses with sand. They play with empty shells.",
      marked:"They build their houses with sand, {and} they play with empty shells."},
    {years:[3,6],fits:["and"],author:"Anna Sewell",book:"Black Beauty",source:271,
      before:"The moon had not yet risen. It was very dark.",
      marked:"The moon had not yet risen, {and} it was very dark."},
    {years:[2,6],fits:["so"],author:"Oscar Wilde",book:"The Happy Prince",source:902,
      before:"The Rocket was very damp. He took a long time to burn.",
      marked:"The Rocket was very damp, {so} he took a long time to burn."},
    {years:[2,3],fits:["but"],author:"Beatrix Potter",book:"The Tale of Benjamin Bunny",source:14407,
      before:"Benjamin tried on the tam-o'-shanter. It was too big for him.",
      marked:"Benjamin tried on the tam-o'-shanter, {but} it was too big for him.",
      word:"A tam-o'-shanter is a round woollen cap."},
    {years:[2,5],fits:["but"],author:"L. Frank Baum",book:"The Wonderful Wizard of Oz",source:55,
      before:"She offered a piece to the Scarecrow. He refused.",
      marked:"She offered a piece to the Scarecrow, {but} he refused."},
  ],
  because_but_so:[
    {years:[3,6],fits:["because"],author:"Rudyard Kipling",book:"The Jungle Book",source:236,
      before:"Mowgli was uneasy.",
      marked:"Mowgli was uneasy, {because he had never been under a roof before.}",
      word:"Uneasy means a bit worried."},
    {years:[2,5],fits:["because"],author:"Zitkala-Sa",book:"American Indian Stories",source:10376,
      before:"I was very fond of my aunt.",
      marked:"I was very fond of my aunt, {because she was not so quiet as my mother.}"},
    {years:[1,4],fits:["because"],author:"L. M. Montgomery",book:"Anne of Green Gables",source:45,
      before:"I called it Snow Queen.",
      marked:"I called it Snow Queen {because it was so white.}"},
    {years:[1,5],fits:["because"],author:"Frances Hodgson Burnett",book:"A Little Princess",source:146,
      before:"She suddenly turned her head.",
      marked:"She suddenly turned her head {because she heard a sound a few yards away from her.}"},
    {years:[2,6],fits:["so"],author:"Oscar Wilde",book:"The Happy Prince",source:902,
      before:"The Rocket was very damp.",
      marked:"The Rocket was very damp, {so he took a long time to burn.}"},
    {years:[1,3],fits:["but"],author:"Beatrix Potter",book:"The Tale of Benjamin Bunny",source:14407,
      before:"Benjamin tried on the tam-o'-shanter.",
      marked:"Benjamin tried on the tam-o'-shanter, {but it was too big for him.}",
      word:"A tam-o'-shanter is a round woollen cap."},
    {years:[1,5],fits:["but"],author:"L. Frank Baum",book:"The Wonderful Wizard of Oz",source:55,
      before:"She offered a piece to the Scarecrow.",
      marked:"She offered a piece to the Scarecrow, {but he refused.}"},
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
// The joining words a task names. "And" and "so" are everywhere, so they only
// count when they are quoted or the task says to use them.
// A word the task says to move away from ("so" instead of "and") is not the one to use.
const Q='["“‘\']?',E='["”’\']?';
const kept=v=>v.replace(new RegExp('\\b(?:(?:instead of|rather than|not|don[\'’]t|without|avoid)(?: us(?:e|ing))?(?: the word)?|(?:swap|replace|change)(?= '+Q+'\\w+'+E+' (?:for|with|to)\\b)) '+Q+'\\w+'+E,'gi'),'');
export function joins(task,rule=''){
  const quoted=v=>found(v,/["“‘'](because|but|so|and)["”’']/gi);
  const told=v=>found(v,/\b(?:using|use|with|add|word|try) ((?:because|but|so|and)\b(?:(?:, or|,| or) (?:because|but|so|and)\b)*)(?! that\b)/gi)
    .flatMap(list=>found(list,/\b(because|but|so|and)\b/gi));
  const own=kept(task),words=[quoted(own),told(own)].find(v=>v.length);
  if(words) return [...new Set(words)];
  // Another way to join is the job itself, so the general rule cannot choose the word.
  if(openers(own).length||/\b(?:pronouns?|who|which|clause|phrase|describing)\b/i.test(own)) return [];
  const general=[...new Set([...quoted(kept(rule)),...told(kept(rule))])];
  return general.length===1?general:[];
}
// Whether the new words have to come first. The start of a story is a different place.
export const goesFirst=task=>/\bat the (?:start|beginning|front)\b(?! of (?:your|the|a) (?:story|writing|piece|recount|report|text|paragraph|page))|\b(?:start|begin) (?:it |your sentence |the sentence )?with\b/i.test(task);
const amount=/\bhow (?:far|many|much|long|often|old|big|small|tall|high|deep|fast)\b/gi;
export const amounts=task=>[...new Set((task.match(amount)||[]).map(v=>v.toLowerCase()))];
// Every joining word a combining task names, and whether it wants all of them.
export function links(task,rule=''){
  const words=joins(task,rule),named=[...new Set([...words,...openers(task)])];
  return {words,named,all:named.length>1&&words.length>0&&/["”’'] and ["“‘']/.test(kept(task))};
}
// Swapping a name in for "she" is a second job that no quote shows.
export const swaps=task=>/\b(?:replace|swap|change)\b/i.test(task);
// The questions an expansion has to answer, and whether the child can choose between them.
export function questions(task,rule=''){
  // "How far" or "how many" asks for an amount, which no quote shows.
  const plain=v=>v.replace(amount,'what').replace(/\b(time|place|reason) (?:phrases?|details?|words?|clues?)\b/gi,(all,kind)=>({time:'when',place:'where',reason:'why'})[kind.toLowerCase()]);
  const list=v=>[...new Set(found(plain(v),/\b(when|where|why|how|who|what)\b/gi))];
  const from=list(task).length?task:rule;
  return {asked:list(from),choice:/\bone of\b|\b(?:when|where|why|how),? or\b|\bor (?:when|where|why|how)\b|\bchoose (?:one|when|where|why|how)\b/i.test(from)};
}
// A conjunction counts when it is quoted, follows "with", "using" or "the word", or has a capital inside a sentence.
export function openers(task,rule=''){
  task=kept(task);
  const named=v=>found(v,conjunctions).filter(word=>new RegExp('["“‘\']'+word+'\\b|\\b(?:with|using|use|word) '+word+'\\b','i').test(v)||
    new RegExp('[a-z,(] '+word[0].toUpperCase()+word.slice(1)+'\\b').test(v));
  return [...new Set(named(task).length?named(task):named(rule))];
}
// A task can ask for a meaning without naming the word, and the general rule would then name the wrong ones.
const meanings=[[/\b(?:contrast\w*|opposite|surpris\w*)\b/i,['although','even though']],[/\b(?:reasons?|cause)\b/i,['because','since']],
  [/\bcondition\b/i,['if','unless']],[/\b(?:time (?:word|phrase|clause)|(?:shows?|tells?) (?:the )?time)\b/i,['when','after','before']]];
export function starters(task,rule=''){
  const named=openers(task);
  return named.length?named:meanings.find(([pattern])=>pattern.test(task))?.[1]??openers('',rule);
}
export const plainWord=task=>found(task,/["“‘'](\p{L}+)["”’']/gu)[0]||'';

// What kind of new sentence an elaborate task wants.
export function newSentence(task){
  const has=pattern=>pattern.test(task);
  const kind=has(/\b(?:dog|cat|horse|pony|puppy|kitten|bird|rabbit|kangaroo|joey|animal|pet)s?\b/i)?'animal':
    has(/\b(?:character|person|friend|brother|sister|mum|dad|teacher|boy|girl|man|woman|he|she|who)\b/i)?'person':'thing';
  const place=has(/\b(?:place|room|scene|setting|house|cave|forest|beach|street|town)\b/i);
  // A sentence starter to copy is a different job from the ones the quotes show.
  if(has(/["“‘][\p{L}]+ [\p{L} ]+["”’]/u)) return '';
  // What someone says is its own job, and so is more than one question at once.
  if(has(/\bdialogue\b|\bspeech\b|\bwhat [\p{L}'’ ]{1,30} (?:say|says|said|shouts?|shouted|asks?|asked)\b/iu)) return '';
  if(has(/\bwhy\b/i)&&has(/\bhow\b/i)) return '';
  if(has(/\bwhy\b|\bwhat (?:made|caused)\b/i)) return 'why';
  if(has(/\b(?:where|chang\w*|question|ask\w*|smell\w*|taste\w*)\b/i)) return '';
  // "What she heard when she was scared" asks for the sound, not the feeling.
  const sensed=/\bwhat (?:(?!did\b|does\b|do\b|when\b|happen)[\p{L}'’]+ ){1,4}(hears?|heard|sees?|saw|noticed?|thinks?|thought|wondered)\b/iu.exec(task)?.[1].toLowerCase();
  if(sensed) return /^hear/.test(sensed)?'sound':/^(?:th|w)/.test(sensed)?'thought':'';
  if(has(/\b(?:feelings?|feels?|felt|scared|afraid|frightened|happy|sad|angry|excited|nervous|worried|relieved|proud)\b/i))
    return has(/\b(?:does|did|do|action|through|show\w*|hints?)\b/i)?'feeling':'';
  if(has(/\b(?:wonder\w*|think\w*|thought)\b/i)) return 'thought';
  const acts=has(/\bwhat [\p{L}'’ ]{1,30} (?:does|did|do)\b/iu);
  if(has(/\b(?:sounds?|hear|heard|noises?)\b/i)) return acts?'next':'sound';
  if(has(/\b(?:suspense|wait\w*|paus\w*|silence|stillness|quiet)\b/i)) return acts?'':'suspense';
  if(acts||has(/\bwhat happen(?:s|ed) (?:next|after)\b/i)) return 'next';
  if(has(/\bhow\b/i)) return '';
  if(place&&has(/\b(?:describ\w*|details?|looks?|looked)\b/i)) return 'place';
  if(has(/\b(?:looks?|looked) like\b|\bappearance\b|\b(?:wore|wears|wearing)\b/i)) return kind+' look';
  if(has(/\bwhat (?:kind|sort) of\b|\bwho [\p{L}' ]{1,30} (?:is|was)\b|\bspecial about\b/iu)) return kind+' self';
  return '';
}

// What this task asks the child to do. An example that shows something else would
// teach the wrong thing, so no clear match means no quote.
const asks={
  sentence_expansion(task,rule){
    // The quote is built the same way, so it adds what was asked for and nothing else.
    // "When, where or why" is a choice. "When and where" is the job, so both have to be there.
    const {asked,choice}=questions(task,rule);
    return q=>asked.length>0&&!swaps(task)&&(!goesFirst(task)||q.marked.startsWith('{'))&&(choice?q.fits.length===1&&asked.includes(q.fits[0]):q.fits.length===asked.length&&asked.every(v=>q.fits.includes(v)));
  },
  elaborate(task){
    const wanted=newSentence(task);
    return q=>q.fits.includes(wanted);
  },
  // Every joining quote has its word in the middle.
  sentence_combining:(task,rule)=>q=>!goesFirst(task)&&!links(task,rule).all&&joins(task,rule).includes(q.fits[0]),
  because_but_so:(task,rule)=>q=>!goesFirst(task)&&joins(task,rule).includes(q.fits[0]),
  subordinating_conjunction:(task,rule)=>q=>starters(task,rule).some(v=>q.fits.includes(v)),
  // An appositive at the end of a sentence has no second comma to show.
  appositive:(task,rule)=>q=>!q.fits||!/comma/i.test(task+' '+rule),
  vary_vocabulary(task,rule,line){
    let target=plainWord(task);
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
