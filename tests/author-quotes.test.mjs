import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {authorQuotes,authorExample,plainQuote} from '../preview-v5/author-quotes.js';
import {buildMission} from '../preview-v5/mission.js';
import {challenge} from '../preview-v5/lesson.js';
import {narration} from '../preview-v5/narration.js';
import {howFor,smallerFor} from '../preview-v5/how-to.js';
import {MOVES} from '../api/_criteria.js';

const all=Object.entries(authorQuotes).flatMap(([move,list])=>list.map(q=>({move,...q})));
const pick=(key,nowYou,year,more={})=>authorExample({move:{key},nowYou,yourLine:'The fox ran.',...more},{year,source:'The fox ran.'});

test('the author quotes are the ones that were checked against their books',()=>{
  assert.equal(all.length,58);
  // Changed a quote? Run scripts/check-author-quotes.mjs first, then update this.
  const print=createHash('sha256').update(all.map(q=>[q.source,q.author,q.book,plainQuote(q.marked)].join('|')).join('\n')).digest('hex');
  assert.equal(print,'9b67c035090b2bc11c923910a43eeaabe8ca1bd3cb2fbc57aceca4dba86e53dd');
});
test('every quote is for a move the child can be taught, with its own plain version',()=>{
  for(const q of all){
    assert.ok(MOVES[q.move].minYear<=q.years[0]&&q.years[0]<=q.years[1]&&q.years[1]<=6,q.before);
    assert.match(q.marked,/\{[^{}]+\}/);
    assert.notEqual(q.before,plainQuote(q.marked));
  }
});
test('a quote only appears when it shows the change the task asks for',()=>{
  assert.match(pick('sentence_expansion','Note where the fox ran, then expand your sentence.',4).marked,/thimble/);
  assert.equal(pick('sentence_expansion','Note why the fox ran, then expand your sentence.',4),null);
  assert.equal(pick('sentence_expansion','Note where and why the fox ran.',4),null);
  assert.equal(pick('subordinating_conjunction','Begin with Although to show the contrast.',5),null);
  assert.match(pick('subordinating_conjunction','Begin with “When” to show when it ran.',4).marked,/^\{When/);
  assert.match(pick('subordinating_conjunction','Start your sentence with If.',2).marked,/^\{If/);
  assert.match(pick('elaborate','Add a sentence showing what Max does because he is scared.',3).marked,/Becky|Fauntleroy/);
  assert.match(pick('elaborate','Show Zac pausing before moving the shelf.',3).marked,/hinges|pin drop/);
  assert.match(pick('elaborate','Explain why the food matters.',6).marked,/Rocket/);
  for(const word of ['because','and']) assert.ok(pick('sentence_combining',`Combine your two sentences using “${word}”.`,3).fits.includes(word));
  assert.match(pick('because_but_so','Add “because” and say what made it fun.',2).marked,/\{because .+\}/);
  assert.match(pick('elaborate','Add a sentence to describe what your friend looked like.',4).marked,/dragging his quilt/);
  assert.equal(pick('elaborate','Describe how the scratching sound changes.',5),null);
  assert.ok(pick('vary_vocabulary','Swap “ran” for a more exact word.',5));
  assert.equal(pick('vary_vocabulary','Replace “things” with something suckers hold.',3),null);
  assert.equal(pick('sentence_combining','Combine your sentences.',4),null);
  assert.equal(pick(undefined,'Try this.',4),null);
  assert.equal(pick('constructor','Try this.',4),null);
});
test('a quote keeps to its years, stays put, and is never the child’s own line or used twice',()=>{
  for(let year=1;year<=6;year++) for(const word of ['ran','looked']){
    const q=pick('vary_vocabulary',`Swap “${word}” for a more exact word.`,year);
    if(q) assert.ok(q.years[0]<=year&&year<=q.years[1]);
  }
  const power={move:{key:'sentence_expansion'},nowYou:'Note where it was.',yourLine:'It sat.'};
  const first=authorExample(power,{year:4,source:'It sat.'});
  assert.equal(authorExample(power,{year:4,source:'It sat.'}),first);
  assert.notEqual(authorExample(power,{year:4,source:'It sat.',used:[first.marked]}),first);
  assert.notEqual(authorExample(power,{year:4,source:'It sat. '+plainQuote(first.marked)}),first);
});

const draft='The fox ran. It hid.';
const power={area:'ideas',skill:'Show where',why:'It helps.',yourLine:'The fox ran.',rule:'Add where.',nowYou:'Note where the fox ran, then expand your sentence.',
  example:{before:'The boat drifted.',after:'The boat drifted across the bay.'},move:{key:'sentence_expansion',name:'Sentence expansion',rule:'Add detail.'}};
const mission=(change={},year=4)=>buildMission({headline:'Good start.',criteria:[],powerUps:[{...power,...change}]},{draft,year,genre:'narrative'});
const card=m=>challenge({tasks:m.tasks,skill:0,ownTurn:false,state:{left:[]},pet:{name:'Echo'},btn:()=>'',year:m.year});

test('the card names the author and book, and never calls the plain version theirs',()=>{
  const m=mission(),html=card(m);
  assert.match(html,/A plain version<\/small><p data-read="before">In he hopped, and laid the great ruby on the table\./);
  assert.match(html,/What Oscar Wilde wrote<\/small><p data-read="after">“.*<mark>beside the woman’s thimble\.<\/mark>”/);
  assert.match(html,/From <cite>The Happy Prince<\/cite>/);
  assert.doesNotMatch(html,/Another writer|[{}]/);
});
test('Hear it says the same words as the card, in the younger and older books',()=>{
  for(const year of [1,2,4]){
    const m=mission({},year),said=narration(m,0),html=card(m);
    assert.ok(m.tasks[0].author);
    for(const target of said.targets) assert.ok(html.includes(`data-read="${target}"`),target);
    assert.ok(said.lines.some(l=>l==='Now hear what '+m.tasks[0].author+' wrote. '+m.tasks[0].after.replace(/[’]/g,"'")));
    assert.doesNotMatch(said.lines.join(' '),/Another writer|[{}]/);
  }
});
test('with no fitting quote the example written for the child stays as it was',()=>{
  const m=mission({nowYou:'Note why the fox ran.'}),html=card(m);
  assert.match(html,/Another writer’s example/);
  assert.match(html,/The boat drifted <mark>across the bay\.<\/mark>/);
  assert.ok(narration(m,0).lines.includes('Another writer wrote The boat drifted.'));
});

test('tasks that only sound like a match keep the example written for the child',()=>{
  const none=(...a)=>assert.equal(pick(...a),null,a[1]);
  none('subordinating_conjunction','Begin with the word although to show contrast.',5);
  none('subordinating_conjunction','Try a new beginning.',5);
  none('sentence_combining','Combine your sentences using who.',6);
  none('sentence_combining','Combine your sentences, and keep both facts.',4);
  none('because_but_so','Say more so that your reader understands.',4);
  none('elaborate','Add “This means” after your example; explain why it matters.',3);
  none('elaborate','Explain how the fan helps.',4);
  none('sentence_expansion','Add when, where and why the fox ran.',4);
  none('sentence_expansion','Add how far the fox ran.',2);
  none('sentence_expansion','Add how many foxes ran.',2);
  assert.ok(pick('sentence_expansion','Add when, where or why the fox ran.',4));
  none('vary_vocabulary','Swap “looked” for a word showing how carefully you watched.',5,{yourLine:'I looked at the sky.'});
  none('vary_vocabulary','Replace “got” with a word meaning received.',5,{yourLine:'I got a present.'});
  none('vary_vocabulary','Swap “ran” for a more exact word.',5,{yourLine:'Mum ran the shop.'});
  none('vary_vocabulary','Swap “went” for a more exact word.',5,{yourLine:'The baby went to sleep.'});
  assert.match(pick('vary_vocabulary','Swap “looked” for a more exact word.',5,{yourLine:'The lake looked like glass.'}).marked,/gleam/);
  assert.match(pick('vary_vocabulary','Swap “full” for a more exact word.',5,{yourLine:'The sky was full of birds.'}).marked,/peppered/);
  for(let year=1;year<=6;year++) for(const who of ['friend','dog']){
    const q=pick('elaborate',`Add a sentence to describe what your ${who} looked like.`,year);
    if(q) assert.match(q.marked,/red cotton|quilt/);
  }
  for(const line of ['Mia smiled.','Mia smiled at me.','Mia sat.','Mia ran home.','Mia won.'])
    assert.doesNotMatch(pick('appositive','Add who Mia is between two commas.',4,{yourLine:line}).marked,/crocodile/);
  assert.equal(authorExample({move:{key:'sentence_expansion'},nowYou:'Add where he laid it.',yourLine:'In he hopped, and laid the great ruby on the table'},{year:6,source:'In he hopped, and laid the great ruby on the table'}),null);
});

test('the card says how to do it in one line that matches the job',()=>{
  const how=(key,nowYou,year=4)=>howFor({move:{key},nowYou,yourLine:'The fox ran.'},year);
  assert.equal(how('sentence_expansion','Note where the fox ran.'),'Add words that tell where. Keep the words you started with.');
  assert.match(how('sentence_expansion','Add when, where or why.'),/tell when, where or why\./);
  assert.doesNotMatch(how('sentence_expansion','Expand your sentence.',1),/how/);
  assert.match(how('because_but_so','Add “so” and say more.'),/Add “so”\. Then write what happened/);
  assert.match(how('elaborate','Show how Mia feels through what she does.'),/face, hands or feet/);
  assert.equal(how('vary_vocabulary','Swap “ran” for a more exact word.'),'Say your sentence with two other words in place of “ran”. Choose the one that gives your reader the clearest picture.');
  assert.match(how('vary_vocabulary','Vary the action word to show how the fox moves.'),/two other words in place of the plain word\./);
  for(const key of ['constructor',undefined]) assert.equal(how(key,'Try this.'),'');
  for(const key of ['elaborate','run_on_fix','appositive']) assert.ok(howFor({move:{key}},1));
});
test('the child finds their own sentence, then sees an example built the same way',()=>{
  for(const year of [1,2,4]) for(const nowYou of [undefined,'Note why the fox ran.']){
    const m=mission(nowYou?{nowYou}:{},year),html=card(m),said=narration(m,0),at=s=>{const n=html.indexOf(s);assert.ok(n>=0,s);return n};
    assert.ok(at('You wrote')<at('Find this sentence in your writing.')&&at('Find this sentence')<at('class="example model"')&&at('class="example model"')<at('How to do it'));
    assert.deepEqual(said.targets.slice(0,2),['original','find']);
    assert.ok(said.targets.includes('steps'));
  }
  assert.match(card(mission({yourLine:'The fox ran. It hid.'})),/Find these sentences in your writing\./);
});
test('an expansion example adds what was asked for and nothing else',()=>{
  for(let year=1;year<=6;year++) assert.deepEqual(pick('sentence_expansion','Note where the fox ran.',year).fits,['where']);
});
test('the how-to line stays out of the way of names, changed order, story questions and the way things work',()=>{
  const join=(yourLine,nowYou='Join these sentences with and.')=>howFor({move:{key:'sentence_combining'},nowYou,yourLine},3);
  assert.doesNotMatch(join('I played with An. An won the game.'),/small letter/);
  assert.doesNotMatch(join('I met My. My ran home.'),/small letter/);
  assert.doesNotMatch(join('It was raining. We stayed inside.','Join these sentences with because. Put the result first.'),/small letter/);
  assert.doesNotMatch(join('I ran… I fell. My knee hurt.','Join the two sentences with and.'),/small letter/);
  assert.match(join('I ran! It was fun.'),/Take out the exclamation mark between them\. Write “it”/);
  assert.match(join('Was it a dog? It ran off.'),/Take out the question mark between them\./);
  const next=nowYou=>howFor({move:{key:'elaborate'},nowYou,yourLine:'Mia looked up.'},3);
  assert.match(next('Add a question that Mia asks her dad.'),/new sentence straight after yours\.$/);
  for(const job of ['how small animals stay warm','how fast cars stop','how Ben calls for help','how we can see in the dark','how people could see in fog'])
    assert.match(next('Add a sentence explaining '+job+'.'),/^How does it happen\?/,job);
});
test('a new sentence starts from a question that fits the job',()=>{
  const line=nowYou=>howFor({move:{key:'elaborate'},nowYou,yourLine:'Gardens give us food.'},3),after=' Write it as a new sentence straight after yours.';
  for(const job of ['After your spine sentence, explain how the spines help echidnas.','Add a sentence: How could garden food help children at school?','Add a sentence explaining how the rack might encourage children to ride.'])
    assert.equal(line(job),'What gets easier or better because of it?'+after,job);
  for(const job of ['Add a sentence showing how to check the benefits and work.','Add a sentence explaining how classes could take fair turns.','After your roster sentence, explain how classes could distribute or rotate garden jobs fairly.'])
    assert.equal(line(job),'What would people do?'+after,job);
  assert.equal(line('Add how much longer lunch could be with your earlier start.'),'How much?'+after);
  assert.equal(line('Add a question asking your reader to help choose the pet.'),'What do you want to ask your reader? Write it as a question straight after yours.');
  // These already had a question that fits.
  assert.equal(line('Add a sentence telling how frogs catch their food.'),'How does it happen?'+after);
  assert.equal(line('Add a sentence showing how the stick helps Leo reach the kite.'),'How does it happen?'+after);
  assert.equal(line('Add a sentence explaining how lava can melt rock.'),'How does it happen?'+after);
  assert.match(line('Add a sentence showing how Mia feels when she helps Dad.'),/^What do the face, hands or feet do\?/);
  assert.match(line('Add a sentence showing what Leo does when he feels relieved.'),/^What do the face/);
});
test('a joining job says to lose the second capital, but never one a name or I needs',()=>{
  const line=(yourLine,nowYou='Combine your two sentences using “and”.')=>howFor({move:{key:'sentence_combining'},nowYou,yourLine},3);
  assert.equal(line('We can grow plants. We can look at bugs.'),'Join them with “and”. Take out the full stop between them. Write “we” with a small letter.');
  assert.match(line('It hid! It was scared.'),/Write “it” with a small letter\.$/);
  for(const kept of ['A seagull took one. I laughed.','We ran. Sam fell.','It hid. it was scared.','It ran. It hid. It slept.','It hid and it was scared.','It hid. I’m glad.','We ran. Then. We hid.'])
    assert.doesNotMatch(line(kept),/small letter/,kept);
  assert.doesNotMatch(line('It hid. It was scared.','Combine them. Start with “Because”.'),/small letter/);
});
test('a Year 1 joining job says how to join, even when the server gives it no move',()=>{
  const line=(nowYou,rule,year=1)=>howFor({nowYou,rule,yourLine:'The dog ran. The dog barked.'},year);
  const join='Sentence combining joins sentences. Use because to tell why.';
  assert.match(line('Combine these sentences with because to show why the fox hid.',join),/^Join them with “because”\. Take out the full stop/);
  assert.match(line('Join your two frog actions with “and”.','Sentence combining means join two sentences with “and”.'),/^Join them with “and”\./);
  // With no joining word to name, or another kind of job, the tip that came with it stays.
  assert.equal(line('Join these sentences.','Sentence combining joins sentences.'),'');
  assert.equal(line('Add what you think before your first reason.','Say what you think before your first reason.'),'');
});
test('a quote and its how-to line follow the job, not a stray word in it',()=>{
  const steps=(key,nowYou,year=4,rule='')=>howFor({move:{key},nowYou,rule,yourLine:'The fox ran.'},year);
  assert.match(pick('sentence_combining','Join the sentences with “so” instead of “and”.',4).marked,/\{so\}/);
  assert.match(steps('sentence_combining','Join the sentences with “so” instead of “and”.'),/Join them with “so”\./);
  assert.match(steps('sentence_combining','Swap “and” for “because”.'),/Join them with “because”\./);
  assert.equal(pick('subordinating_conjunction','Start with “Before” instead of “When”.',4),null);
  assert.match(steps('subordinating_conjunction','Start with “Before” instead of “When”.'),/^Start with “Before”\. Put a comma/);
  assert.equal(pick('elaborate','Add a sentence showing what I said when I was scared.',4),null);
  assert.doesNotMatch(steps('elaborate','Add a sentence showing what I said when I was scared.'),/hands/);
  assert.match(steps('elaborate','Add a sentence to show why I felt nervous.'),/^Why is that\?/);
  const rule='Join two or three short sentences into one using and, but, because or so.';
  assert.equal(pick('sentence_combining','Join the sentences using a pronoun for the second Mia.',4,{rule}),null);
  assert.match(steps('sentence_combining','Join the sentences using a pronoun for the second Mia.',4,rule),/Swap the repeated name/);
  assert.match(steps('sentence_combining','Combine these sentences using who.',6),/starts with “who”/);
  assert.match(steps('sentence_combining','Combine your sentences using Although.',4,rule),/Start with “Although”\. Put a comma/);
  assert.match(steps('sentence_combining','Join them using because or so.'),/“because” or “so”/);
  assert.match(steps('sentence_expansion','Choose details to show when and where the fox ran.'),/tell when and where\./);
  assert.match(steps('sentence_expansion','Add how far the fox ran.',2),/tell how far\./);
  assert.match(steps('appositive','Add a description after the name.',5),/if your sentence keeps going/);
  assert.match(steps('because_but_so','Finish your idea.',1),/Add “because” or “but”\. Then/);
  assert.match(steps('because_but_so','Add “because” or “but” to finish your idea.',3),/Add “because” or “but”\. Then/);
  for(const year of [1,2,4]) assert.ok(narration(mission({},year),0,{ownTurn:true,hint:true}).targets.includes('steps'));
});

test('a child is asked to say an idea aloud, never to jot notes',()=>{
  const shown=(nowYou,rule='')=>{const t=mission({nowYou,rule}).tasks[0];return [t.prompt,t.hint]};
  assert.equal(shown('Note where the fox ran, then expand your sentence.')[0],'Say where the fox ran, then expand your sentence.');
  assert.equal(shown('Jot down why it ran.')[0],'Say why it ran.');
  assert.equal(shown('Add who left the note where the fox ran.')[0],'Add who left the note where the fox ran.');
  assert.equal(shown('Expand it.','For sentence expansion, note where first, then add it.')[1],'For sentence expansion, say where first, then add it.');
  for(const year of [1,3]) assert.doesNotMatch(shown('Expand it.',MOVES.sentence_expansion.ruleFor(year)||MOVES.sentence_expansion.rule).join(' '),/\bjot|notes/i);
  for(const year of [1,2,4]){const m=mission({},year);assert.doesNotMatch(card(m).replace(/<[^>]*>/g,' ')+narration(m,0).lines.join(' '),/\bjot|\bnote\b/i)}
});
test('the example and how-to line keep to words, times, places and sounds the task names',()=>{
  const steps=(key,nowYou,rule='',year=4)=>howFor({move:{key},nowYou,rule,yourLine:'The fox ran.'},year);
  for(const task of ['Join them with “because” without using “and”.','Join them with “because”. Do not use the word “and”.']){
    assert.match(steps('sentence_combining',task),/^Join them with “because”\./);
    assert.match(pick('sentence_combining',task,4).marked,/\{because\}/);
  }
  const expand='Add when, where, why or how.';
  assert.match(steps('sentence_expansion','Add a time phrase at the start.',expand),/tell when at the start\./);
  for(let year=1;year<=6;year++){const q=pick('sentence_expansion','Add a time phrase at the start.',year,{rule:expand});if(q){assert.deepEqual(q.fits,['when']);assert.ok(q.marked.startsWith('{'))}}
  const open='Start with a word such as “When” or “After”.';
  assert.match(steps('subordinating_conjunction','Start with a word that shows contrast.',open),/^Start with “Although” or “Even though”\./);
  assert.equal(pick('subordinating_conjunction','Start with a word that shows contrast.',4,{rule:open}),null);
  assert.match(steps('subordinating_conjunction','Try a new beginning.',open),/“When” or “After”/);
  const heard='Add a sentence to show what Mia heard when she was scared.';
  assert.match(steps('elaborate',heard),/^What can you hear\?/);
  const q=pick('elaborate',heard,4);if(q) assert.ok(q.fits.includes('sound'));
  const first='Join these sentences using “because” at the start.';
  for(const key of ['sentence_combining','because_but_so']){assert.equal(pick(key,first,4),null);assert.match(steps(key,first),/^Start with “Because”\. Put a comma/)}
  assert.ok(pick('sentence_combining','Join the sentences at the start of your story with “because”.',4));
});
test('every way of asking for notes becomes talking',()=>{
  const shown=nowYou=>mission({nowYou}).tasks[0].prompt;
  assert.equal(shown('Jot down a few notes about where the fox ran. Then add that detail.'),'Talk about where the fox ran. Then add that detail.');
  assert.equal(shown('Jot quick notes about where the fox ran.'),'Talk about where the fox ran.');
  assert.equal(shown('Jot quick notes, then expand it.'),'Say your answers aloud, then expand it.');
  assert.equal(shown('First, jot down three words.'),'First, say three words.');
  assert.equal(shown('Think of a place and jot it down.'),'Think of a place and say it aloud.');
  assert.equal(shown('Write a note to Mum in your story.'),'Write a note to Mum in your story.');
});
test('a job with two parts keeps both parts, and quotes that show only one stay away',()=>{
  const steps=(key,nowYou,rule='',year=4)=>howFor({move:{key},nowYou,rule,yourLine:'She ran.'},year);
  assert.equal(steps('sentence_expansion','Expand your sentence with when, where and why, with when at the front.'),'Add words that tell when, where and why. Put the “when” part first. Keep the words you started with.');
  const swap='Replace “She” with her name and add where.';
  assert.equal(steps('sentence_expansion',swap),'Make the swap first. Then add words that tell where.');
  assert.equal(pick('sentence_expansion',swap,4),null);
  const both='Combine these three sentences using “although” and “because”.';
  assert.match(steps('sentence_combining',both),/^Use “because” and “although” to join them\./);
  assert.equal(pick('sentence_combining',both,4),null);
  assert.match(steps('sentence_combining','Join them using “because” or “so”.'),/^Join them with “because” or “so”\./);
  assert.match(steps('because_but_so','Finish your sentence with a reason.','Use because to join your idea and the reason.'),/^Take off the full stop\. Add “because”\. Then write the reason/);
  assert.match(steps('elaborate','Add a sentence showing what Mia did when she heard the noise.'),/^What happens next\?/);
  const how=pick('sentence_expansion','Say how the fox ran.',4);assert.ok(how&&how.fits.length===1);
  const shown=nowYou=>mission({nowYou}).tasks[0].prompt;
  assert.equal(shown('In brief notes, answer where the fox ran. Then expand your sentence.'),'Answer where the fox ran. Then expand your sentence.');
  assert.equal(shown('Jot where it hid in notes, then expand your sentence.'),'Say where it hid, then expand your sentence.');
  assert.equal(shown('Jot brief notes for when and where.'),'Talk about when and where.');
});

test('a new paragraph job says how to mark the place in a finished page',()=>{
  const line=(yourLine,nowYou='Start a new paragraph at this sentence.')=>howFor({nowYou,yourLine,rule:'Start a new paragraph when the topic changes.'},4);
  assert.equal(line('They can change colour.'),'Draw two small slanting lines just before “They can change”. If you write it out again, start a new line there.');
  assert.match(line('Leo ran.'),/just before “Leo ran”/);
  for(const job of ['Start a new paragraph where Mr Pike appears.','Start a new paragraph here and another at your next reason.','Begin a new paragraph with this sentence.','Start a new paragraph at your line about changing colour.'])
    assert.match(line('They can change colour.',job),/^Draw two small slanting lines/,job);
  // Moving a sentence needs its own mark.
  assert.match(line('There are three types.','Start a paragraph here and move the sentence naming the types beside it.'),/start a new line there\. Draw an arrow from the sentence you are moving to its new place\.$/);
  // The place is not the start of this line, or nothing says where it is.
  for(const job of ['Start a new paragraph after this sentence.','Start a new paragraph before this line.','Write a new paragraph about the beach.','Start your second paragraph with a topic sentence.','Start a new paragraph and explain why.'])
    assert.equal(line('They can change colour.',job),'',job);
  assert.equal(line('We hid. Then Tom ran.','Start a new paragraph at “Then Tom ran”.'),'');
  assert.equal(line('We hid and then Tom ran.','Start a new paragraph at “then Tom ran”.'),'');
  assert.equal(line('‘Run’ she said.'),'');
  // “Where the rain starts” can be partway through the line.
  assert.equal(line('We ate lunch and then the rain started.','Start a new paragraph where the rain starts.'),'');
  assert.match(line('Then the rain started.','Start a new paragraph where the rain starts.'),/just before “Then the rain”/);
  assert.doesNotMatch(line('They can change colour.','Start a paragraph here about how crabs move.'),/arrow/);
  assert.equal(line(''),'');
  assert.equal(line('(a word we couldn’t read) ran off.'),'');
});

test('the smaller step fits jobs that have no new sentence to say',()=>{
  const step=(key,nowYou,yourLine='They can change colour.')=>smallerFor({...(key?{move:{key}}:{}),nowYou,yourLine});
  assert.equal(step('','Start a new paragraph at this sentence.'),'Try a smaller step. Put your finger just before “They can change” in your book. Draw two small slanting lines there.');
  assert.equal(step('vary_vocabulary','Swap “ran” for a more exact word.'),'Try a smaller step. Picture it, or act it out with a partner. Say one word for what you see. Try that word in your sentence.');
  assert.equal(step('run_on_fix','Split your long sentence.'),'Try a smaller step. Read your sentence aloud slowly. Stop when the first whole idea ends. Put one full stop there.');
  // The rest keep the step that was there.
  for(const [key,job] of [['elaborate','Add a sentence.'],['','Start a new paragraph after this line.'],['constructor','Try this.'],['','Add what you think.']]) assert.equal(step(key,job),'',job);
});
