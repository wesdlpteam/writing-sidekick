import test from 'node:test';
import assert from 'node:assert/strict';
import { editingTotals, inspectEditing, unavailableTotals } from '../api/_editing.js';
import { pickSpellingWords } from '../api/_spelling.js';
import { handleFeedback, powerUpProblems, hasIndependentPassages } from '../api/feedback.js';

const entry = (quote, correction, category = 'spelling', occurrence = 1) => ({quote, correction, category, occurrence});
// The three older counts, without full_stops (which has its own tests below).
const bare = ({ full_stops, list_commas, apostrophes, speech, ...rest }) => rest;
// The four older counts; the typed punctuation counts have their own tests below.
const four = ({ list_commas, apostrophes, speech, ...rest }) => rest;
const count = (transcript, errors, complete = true) => bare(editingTotals({complete, errors}, transcript));

test('counts evidenced occurrences, not model totals or a five-error limit', () => {
  assert.deepEqual(count(Array(12).fill('becos').join(' '), Array.from({length:12}, (_,i)=>entry('becos','because','spelling',i+1))), {spelling:12,punctuation:0,capital_letters:0});
  assert.deepEqual(count('really hayfever Wednesdays mozzies', []), {spelling:0,punctuation:0,capital_letters:0});
  assert.deepEqual(count('becos', [entry('becos','because'),entry('becos','because')]), {spelling:1,punctuation:0,capital_letters:0});
});

test('separates punctuation, capitals and spacing from spelling', () => {
  assert.deepEqual(count('dont summer any thing', [entry('dont',"don't",'punctuation'),entry('summer','Summer','capital_letters'),entry('any thing','anything','spacing')]), {spelling:0,punctuation:1,capital_letters:1});
  assert.deepEqual(count('dont',[entry('dont',"don't")]),{spelling:0,punctuation:1,capital_letters:0});
  assert.deepEqual(count('summer',[entry('summer','Summer')]),{spelling:0,punctuation:0,capital_letters:1});
  for (const [quote, correction] of [['any thing','anything'],['hayfever','hay fever']]) {
    assert.deepEqual(count(quote,[entry(quote,correction)]), {spelling:0,punctuation:0,capital_letters:0});
  }
  for (const [quote, correction] of [['mozzies','mosquitoes'],['really','realy']]) {
    assert.deepEqual(count(quote,[entry(quote,correction)]), {spelling:null,punctuation:0,capital_letters:0});
  }
});

test('different editing categories can correct the same word independently', () => {
  assert.deepEqual(count('dont', [entry('dont','Dont','capital_letters'),entry('dont',"don't",'punctuation')]),{spelling:0,punctuation:1,capital_letters:1});
  assert.deepEqual(count('becos', [entry('becos','because'),entry('becos','Becos','capital_letters'),entry('becos','becos.','punctuation')]),{spelling:1,punctuation:1,capital_letters:1});
  assert.deepEqual(count('dont',[entry('dont',"don't",'spelling'),entry('dont',"don't",'punctuation')]),{spelling:0,punctuation:1,capital_letters:0});
});

test('occurrence numbering ignores matches embedded in longer words', () => {
  assert.deepEqual(count('We went home. we slept.',[entry('we','We','capital_letters')]),{spelling:0,punctuation:0,capital_letters:1});
  assert.deepEqual(count('the he he',[entry('he','He','capital_letters',2)]),{spelling:0,punctuation:0,capital_letters:1});
  assert.deepEqual(count('cats',[entry('cat','Cat','capital_letters')]),{spelling:0,punctuation:0,capital_letters:null});
});

test('unverifiable evidence keeps its category unknown; a bundled note counts each kind of fix once', () => {
  assert.deepEqual(count('famly dont', [entry('famly','family'),entry('missing','missing.','punctuation')]),{spelling:1,punctuation:null,capital_letters:0});
  assert.deepEqual(count('dont',[entry('dont',"Don't",'punctuation')]),{spelling:0,punctuation:1,capital_letters:1});
  assert.deepEqual(count('becos',[entry('becos','Because.','spelling')]),{spelling:1,punctuation:1,capital_letters:1});
  assert.deepEqual(count('cat',[entry('cat','cats'),entry('cat','cut')]),{spelling:1,punctuation:0,capital_letters:0},'two notes on one word are one error');
  assert.equal(inspectEditing({complete:true,errors:[]},'[unclear]').retryable,false);
});

// Notes like these made a count "not available" in 17 of 45 real audits (2026-10-09).
test('real audit notes are untangled into honest counts', () => {
  assert.deepEqual(count('I bont Lulu sed',[entry('bont Lulu','bont, Lulu','punctuation'),entry('bont',"bon't",'punctuation')]),{spelling:0,punctuation:2,capital_letters:0},'two marks in overlapping notes are two errors');
  assert.deepEqual(count('whats that',[entry('whats',"what's",'punctuation'),entry('whats that',"what's that",'punctuation')]),{spelling:0,punctuation:1,capital_letters:0},'one mark described twice is one error');
  assert.deepEqual(count('said Soor ok the',[entry('Soor ok','Soor. OK','capital_letters')]),{spelling:0,punctuation:1,capital_letters:1});
  assert.deepEqual(count('they saw sum thing',[entry('sum thing','something','spacing')]),{spelling:1,punctuation:0,capital_letters:0},'the gap is spacing, the respelt word is spelling');
  assert.deepEqual(count('they went of',[entry('went of','went off')]),{spelling:1,punctuation:0,capital_letters:0});
  assert.deepEqual(count('your going',[entry('your',"you're",'punctuation')]),{spelling:1,punctuation:1,capital_letters:0});
  assert.deepEqual(count('I couldent see',[entry('couldent',"couldn't",'punctuation')]),{spelling:1,punctuation:1,capital_letters:0});
  assert.deepEqual(count('Lulu Sob no',[entry('Sob','said')]),{spelling:1,punctuation:0,capital_letters:1},'a respelling and a needless capital');
});

test('speech marks: direction counts, quote style does not, and a misplaced mark is a change', () => {
  assert.deepEqual(count('”Hi” said Mum.',[entry('”','“','punctuation')]),{spelling:0,punctuation:1,capital_letters:0});
  assert.deepEqual(count('“Hi” said Mum.',[entry('“Hi”','"Hi"','punctuation')]),{spelling:0,punctuation:0,capital_letters:0});
  assert.deepEqual(count('"Call for help". Then',[entry('help".','help."','punctuation')]),{spelling:0,punctuation:1,capital_letters:0});
  assert.deepEqual(count('"Yes replied" Max',[entry('"Yes replied"','"Yes," replied','punctuation')]),{spelling:0,punctuation:2,capital_letters:0},'a missing comma and a closing mark in the wrong place');
});

test('a note is found despite quote style, line breaks or capitals, and one unverifiable note does not block a count', () => {
  assert.deepEqual(count('Little foot thought hard',[entry('Foot thought','Foot, thought','punctuation')]),{spelling:0,punctuation:1,capital_letters:0},'only the comma the note adds');
  assert.deepEqual(count('it was\nbig',[entry('was big','was big.','punctuation')]),{spelling:0,punctuation:1,capital_letters:0});
  assert.deepEqual(count('famly dog',[entry('famly','family'),entry('absent','absnt')]),{spelling:1,punctuation:0,capital_letters:0},'the verified error still counts');
  assert.deepEqual(count('famly dog',[entry('absent','absnt')]),{spelling:null,punctuation:0,capital_letters:0},'never a fabricated zero');
});

test('a punctuation place is the same however the note quotes around it', () => {
  assert.deepEqual(count('go lets go',[entry('lets','"lets','punctuation'),entry('go lets','go "lets','punctuation')]),{spelling:0,punctuation:1,capital_letters:0},'one opening mark, quoted from either side');
  assert.deepEqual(count('said Jack lets go',[entry('Jack','Jack.','punctuation'),entry('Jack lets','Jack. "Let\'s','punctuation')]),{spelling:0,punctuation:3,capital_letters:1},'a full stop, an opening mark and an apostrophe');
  assert.deepEqual(count('the dog . the end',[entry('dog .','dog.','punctuation')]),{spelling:0,punctuation:0,capital_letters:0},'only a space moved');
});

test('a note that rewrites several words is not passed off as spelling', () => {
  assert.deepEqual(count('me and him goed home',[entry('me and him goed','he and she went')]),{spelling:null,punctuation:0,capital_letters:0});
});

test('unverifiable audits never fabricate a total or zero', () => {
  for (const errors of [[entry('absent','word')],[entry('cat','dog')],[entry('cats','cat','spelling',2)],[entry('cats','Cats','punctuation')],[entry('cats','dogs','capital_letters')],[entry('cats','dogs','spacing')],[entry('cats','cat'),entry('cats','dog')], [entry('[unclear]','word')]]) {
    assert.deepEqual(count('cats [unclear]',errors), bare(unavailableTotals()));
  }
  assert.deepEqual(count('correct',[],false),bare(unavailableTotals()));
  assert.deepEqual(editingTotals(null,'correct'),unavailableTotals());
  assert.deepEqual(count('[unclear]',[]),bare(unavailableTotals()));
});

test('a page with an unread word still finds spelling in the words that were read', () => {
  const page='My famly saw a [unclear] at the beech.';
  const errors=[entry('famly','family'),entry('saw a [unclear]','saw a dog'),entry('[unclear] at the beech','dog at the beach'),entry('beech','beach')];
  const result=inspectEditing({complete:true,errors},page);
  assert.deepEqual(result.totals,unavailableTotals(),'no counts, because they would be guesses');
  assert.deepEqual(result.retryable,false);
  const picked=pickSpellingWords(result.spelling,page,{yearLevel:4,totalSpelling:result.misspelt});
  assert.deepEqual([picked.status,picked.words.map(w=>[w.wrote,w.correct])],['words',[['beech','beach'],['famly','family']]],'shortest first');
  // Nothing found is not the same as nothing wrong when a word was never read.
  const none=inspectEditing({complete:true,errors:[]},page);
  assert.equal(pickSpellingWords(none.spelling,page,{yearLevel:4,totalSpelling:none.misspelt}).status,'unavailable');
  assert.equal(inspectEditing({complete:true,errors:[entry('famly','family')]},'My famly.').misspelt,1);
});

test('transition models must change the transition', () => {
  assert.deepEqual(powerUpProblems({power_ups:[{move:'transition',example_before:'Firstly, dogs are noisy. They bark.',example_after:'Firstly, dogs are noisy. They keep us awake until the next day.'}]}),['transition unchanged']);
  assert.deepEqual(powerUpProblems({power_ups:[{move:'transition',example_before:'Dogs damage gardens. They dig holes.',example_after:'Secondly, dogs damage gardens. They dig holes through flowerbeds.'}]}),[]);
});

const reply = (value) => ({ok:true,status:200,json:async()=>({choices:[{message:{content:JSON.stringify(value)}}]})});
// Provider calls per feedback request: the editing audit beside the draft, then the teaching review. Never a fourth call.
// A system prompt arrives as one string, or (newer models) as cacheable parts; this reads either.
const systemText = (body) => [].concat(body?.messages?.[0]?.content ?? '').map(p => typeof p === 'string' ? p : p.text).join('');
const stageOf = (body) => { const sys = systemText(body); return sys.startsWith('QUALITY_REVIEW:') ? 'review' : sys.startsWith('EDITING_AUDIT:') ? 'audit' : sys.startsWith('EDITING_RECHECK:') ? 'recheck' : 'draft'; };
const env = {OPENAI_API_KEY:'test'};
const image = 'data:image/jpeg;base64,/9j/AAAA';

test('image verification corrects draft reading errors but preserves student mistakes and uncertainty', async () => {
  const bodies=[];
  const r=await handleFeedback({yearLevel:4,image},{env,fetchImpl:async (_url,options)=>{
    bodies.push(JSON.parse(options.body));
    return reply({transcript:bodies.length===1?'realy heyfever becos':'really hayfever becos [unclear]'});
  }});
  assert.equal(r.payload.transcript,'really hayfever becos [unclear]');
  assert.equal(r.payload.verification,'checked');
  assert.equal(bodies.length,2);
  assert.ok(bodies[1].messages[1].content.some(p=>p.type==='image_url'));
  assert.match(bodies[1].messages[1].content[0].text,/Correct only reading errors/);
});

test('unavailable verification returns draft with an explicit warning', async () => {
  let calls=0;
  const r=await handleFeedback({yearLevel:2,image},{env,fetchImpl:async()=>{
    if (++calls===1) return reply({transcript:'My famly'});
    throw new Error('timeout');
  }});
  assert.equal(r.payload.transcript,'My famly');
  assert.equal(r.payload.verification,'unavailable');
});

const draft = {
  headline:'Your reason is clear.',
  areas:Object.fromEntries(['audience','text_structure','ideas','vocabulary','cohesion','paragraphing','sentence_structure','punctuation','spelling'].map(key=>[key,{status:'steady',strength:'A reason.',next_step:'Develop your reason.'}])),
  power_ups:[{area:'ideas',skill:'Develop your reason',why:'Your reason is clear.',your_line:'My famly likes cats.',move:'elaborate',rule:'Add a detail.',example_before:'Birds are noisy.',example_after:'Birds are noisy. Their calls echo through the street before sunrise.',now_you:'Explain why.'}],
  error_totals:{spelling:10,punctuation:10,capital_letters:10},
};

test('reviewed evidence determines totals; corrections stay private', async () => {
  let calls=0;
  const r=await handleFeedback({yearLevel:4,transcript:'My famly likes cats.'},{env,fetchImpl:async(_url,options)=>{const stage=stageOf(JSON.parse(options.body));calls++;return reply(stage==='draft'?draft:stage==='audit'?{editing:{complete:true,errors:[entry('famly','family')]}}:{approved:true,feedback:null});}});
  assert.equal(r.status,200);
  assert.deepEqual(bare(r.payload.errorTotals),{spelling:1,punctuation:0,capital_letters:0});
  // The spelling words are the one place the correct spelling travels (the page hides it until the reveal).
  const { spellingWords, ...rest } = r.payload;
  assert.equal(spellingWords[0].correct,'family');
  assert.equal(JSON.stringify(rest).includes('family'),false);
  assert.equal(r.payload.editing,undefined);
});

test('review failure and a repaired-but-still-invalid transition fail safely', async () => {
  for (const review of [null,{approved:false},{approved:true,feedback:{...draft,power_ups:[{...draft.power_ups[0],move:'transition'}]}}]) {
    const r=await handleFeedback({yearLevel:4,transcript:'My famly likes cats.'},{env,fetchImpl:async(_url,options)=>{const stage=stageOf(JSON.parse(options.body));return reply(stage==='draft'?draft:stage==='audit'?{editing:{complete:true,errors:[]}}:review);}});
    assert.equal(r.status,502);
    assert.match(r.payload.error,/try again/i);
  }
});

test('the final editor can repair malformed generation JSON in its one review pass', async () => {
  let calls=0;
  const r=await handleFeedback({yearLevel:4,transcript:'My famly likes cats.'},{env,fetchImpl:async(_url,options)=>{
    calls++;
    if (stageOf(JSON.parse(options.body))==='draft') return {ok:true,json:async()=>({choices:[{message:{content:'{"headline":"unfinished",'}}]})};
    return reply({approved:true,feedback:draft,editing:{complete:true,errors:[entry('famly','family')]}});
  }});
  assert.equal(r.status,200);
  assert.equal(calls,3);
  assert.equal(r.payload.errorTotals.spelling,1);
});

test('younger writers get one job and two ideas in reserve, and never see a raw strategy key', async () => {
  const extra = {...draft,power_ups:[
    {...draft.power_ups[0],skill:'Use sentence_expansion'},
    {...draft.power_ups[0],area:'vocabulary',your_line:'We go to the park on Sunday.'},
    {...draft.power_ups[0],area:'cohesion',your_line:'The park has a big slide.'},
  ]};
  let calls=0;
  const r=await handleFeedback({yearLevel:2,transcript:'My famly likes cats. We go to the park on Sunday. The park has a big slide.'},{env,fetchImpl:async(_url,options)=>{calls++;const stage=stageOf(JSON.parse(options.body));return reply(stage==='draft'?extra:stage==='audit'?{editing:{complete:true,errors:[]}}:{approved:true,feedback:extra});}});
  assert.equal(r.status,200);
  assert.equal(r.payload.powerUps.length,1);
  assert.equal(r.payload.morePowerUps.length,2);
  assert.equal(r.payload.powerUps[0].skill,'Use Sentence expansion');
});

test('distinct opinion passages are assessed independently, without splitting a continuous narrative', () => {
  const text = 'Buses are useful because they carry people.\n\nLibraries are important because they have books.';
  assert.equal(hasIndependentPassages(text, 'persuasive'), true);
  assert.equal(hasIndependentPassages(text, 'narrative'), false);
  assert.equal(hasIndependentPassages('Trees are useful.\n\nThey are homes for birds.', 'persuasive'), false);
  assert.equal(hasIndependentPassages('Dogs are loud. Secondly, dogs damage gardens.', 'persuasive'), false);
});

test('a bundled editing note is untangled, with no slow extra call', async () => {
  const requests=[];
  const r=await handleFeedback({yearLevel:4,transcript:'dont'},{env,fetchImpl:async(_url,options)=>{
    requests.push(JSON.parse(options.body));
    const stage=stageOf(requests.at(-1));
    if(stage==='draft') return reply(draft);
    if(stage==='review') return reply({approved:true,feedback:draft});
    return reply({editing:{complete:true,errors:[entry('dont',"Don't",'punctuation')]}});
  }});
  assert.equal(r.status,200);
  assert.equal(requests.length,3,'audit, draft and review only');
  assert.ok(!requests.some((body)=>stageOf(body)==='recheck'));
  assert.deepEqual(bare(r.payload.errorTotals),{spelling:0,punctuation:1,capital_letters:1});
  assert.equal('headline' in r.payload,false);
  assert.equal(JSON.stringify(r.payload).includes('mixed changes'),false);
  assert.equal(r.payload.editing,undefined);
});

test('a flagged audit still keeps the categories it verified', async () => {
  let calls=0;
  const r=await handleFeedback({yearLevel:4,transcript:'My famly likes cats.'},{env,fetchImpl:async(_url,options)=>{
    const stage=stageOf(JSON.parse(options.body));
    calls++;
    if(stage==='draft') return reply(draft);
    if(stage==='review') return reply({approved:true,feedback:draft});
    if(stage==='audit') return reply({editing:{complete:true,errors:[entry('famly','family'),entry('missing','missing.','punctuation')]}});
    throw new Error('no other call should happen');
  }});
  assert.equal(r.status,200);
  assert.equal(calls,3);
  assert.deepEqual(bare(r.payload.errorTotals),{spelling:1,punctuation:null,capital_letters:0});
});

test('valid shared-word evidence does not make an extra provider call', async () => {
  let calls=0;
  const r=await handleFeedback({yearLevel:4,transcript:'dont'},{env,fetchImpl:async(_url,options)=>{const stage=stageOf(JSON.parse(options.body));calls++;return reply(stage==='draft'?draft:stage==='audit'?{editing:{complete:true,errors:[entry('dont',"don't",'punctuation'),entry('dont','Dont','capital_letters')]}}:{approved:true,feedback:draft});}});
  assert.equal(calls,3);
  assert.deepEqual(bare(r.payload.errorTotals),{spelling:0,punctuation:1,capital_letters:1});
});

test('an incomplete audit leaves every count unavailable without another call', async () => {
  let calls=0;
  const r=await handleFeedback({yearLevel:4,transcript:'dont'},{env,fetchImpl:async(_url,options)=>{
    const stage=stageOf(JSON.parse(options.body));
    calls++;
    if(stage==='draft') return reply(draft);
    return reply(stage==='audit'?{editing:{complete:false,errors:[]}}:{approved:true,feedback:draft});
  }});
  assert.equal(calls,3);
  assert.equal(r.status,200);
  assert.deepEqual(bare(r.payload.errorTotals),bare(unavailableTotals()));
});

test('a stretch keeps genuine strength ratings and private attainment evidence stays private', async () => {
  const strong = structuredClone(draft);
  strong.areas.ideas.status = 'strength';
  const requests = [];
  const result = await handleFeedback({yearLevel:6,genre:'persuasive',transcript:'My famly likes cats.'},{env,fetchImpl:async(_url,options)=>{
    requests.push(JSON.parse(options.body));
    const stage=stageOf(requests.at(-1));
    return reply(stage==='draft'?strong:stage==='audit'?{editing:{complete:true,errors:[]}}:{approved:true,learning_check:{demonstrated_skills:['PRIVATE_ASSESSMENT'],targets:[]},feedback:strong});
  }});
  assert.equal(result.status,200);
  assert.equal(result.payload.powerUps.length,1,'a useful single target is valid for an older writer');
  assert.equal(result.payload.criteria.find(c=>c.key==='ideas').status,'strength');
  assert.equal(JSON.stringify(result.payload).includes('PRIVATE_ASSESSMENT'),false);
  const review=requests.find(b=>stageOf(b)==='review');
  assert.equal(review.reasoning_effort,'medium');
  assert.match(systemText(review),/FEEDBACK OBJECT SCHEMA/);
  assert.match(systemText(review),/ASSESSMENT AREAS/);
});

// full_stops: the part of punctuation that involves an end mark (. ! ?), the one count Years 1 and 2 see.
test('full stops count only the places where an end mark is added, removed or changed', () => {
  const totals = (transcript, errors) => four(editingTotals({complete:true, errors}, transcript));
  assert.deepEqual(totals('we ran home', [entry('home','home.','punctuation')]), {spelling:0,punctuation:1,capital_letters:0,full_stops:1}, 'a full stop added');
  assert.deepEqual(totals('Yes sir', [entry('Yes sir','Yes, sir','punctuation')]), {spelling:0,punctuation:1,capital_letters:0,full_stops:0}, 'only a comma: punctuation, not a full stop');
  assert.deepEqual(totals('what is that', [entry('that','that?','punctuation')]), {spelling:0,punctuation:1,capital_letters:0,full_stops:1}, 'a question mark is an end mark');
  assert.deepEqual(totals('we ran home, We sat', [entry('home, We','home. We','punctuation')]), {spelling:0,punctuation:1,capital_letters:0,full_stops:1}, 'a comma that should be a full stop');
  assert.deepEqual(totals('we ran home we sat down', [entry('home we','home. we','punctuation'),entry('down','down.','punctuation')]), {spelling:0,punctuation:2,capital_letters:0,full_stops:2});
  assert.deepEqual(totals('said Jack lets go', [entry('Jack','Jack.','punctuation'),entry('Jack lets','Jack. "Let\'s','punctuation')]), {spelling:0,punctuation:3,capital_letters:1,full_stops:1}, 'a full stop, an opening mark and an apostrophe');
  assert.deepEqual(totals('dont stop', [entry('dont',"don't",'punctuation')]), {spelling:0,punctuation:1,capital_letters:0,full_stops:0}, 'an apostrophe is not a full stop');
  assert.deepEqual(totals('help".', [entry('help".','help."','punctuation')]), {spelling:0,punctuation:1,capital_letters:0,full_stops:0}, 'moving the stop inside speech marks is not a missing full stop');
  assert.deepEqual(totals('we ran home', [entry('home','home.','punctuation'),entry('home','home.','punctuation')]), {spelling:0,punctuation:1,capital_letters:0,full_stops:1}, 'one place described twice is counted once');
  assert.deepEqual(totals('really', []), {spelling:0,punctuation:0,capital_letters:0,full_stops:0});
});

test('full stops are unknown whenever punctuation is unknown', () => {
  const totals = (transcript, errors) => four(editingTotals({complete:true, errors}, transcript));
  assert.deepEqual(totals('famly dont', [entry('famly','family'),entry('missing','missing.','punctuation')]), {spelling:1,punctuation:null,capital_letters:0,full_stops:null});
  assert.equal(unavailableTotals().full_stops, null);
  assert.equal(editingTotals(null, 'correct').full_stops, null);
  assert.equal(editingTotals({complete:true,errors:[]}, 'it is [unclear]').full_stops, null);
});

test('the feedback payload carries full_stops beside the other counts', async () => {
  const run = async (transcript, errors) => four((await handleFeedback({yearLevel:2,transcript},{env,fetchImpl:async(_url,options)=>{
    const stage=stageOf(JSON.parse(options.body));
    return reply(stage==='draft'?draft:stage==='audit'?{editing:{complete:true,errors}}:{approved:true,feedback:draft});
  }})).payload.errorTotals);
  assert.deepEqual(await run('My famly likes cats', [entry('cats','cats.','punctuation')]), {spelling:0,punctuation:1,capital_letters:0,full_stops:1});
  assert.deepEqual(await run('My famly likes cats, dogs', [entry('cats, dogs','cats dogs','punctuation')]), {spelling:0,punctuation:1,capital_letters:0,full_stops:0});
});

// Each punctuation place has one type: full_stops, speech, apostrophes, then commas (list or speech).
test('punctuation places are typed', () => {
  const typed = (transcript, errors) => { const { full_stops, list_commas, apostrophes, speech } = editingTotals({complete:true, errors}, transcript); return { full_stops, list_commas, apostrophes, speech }; };
  const zero = { full_stops: 0, list_commas: 0, apostrophes: 0, speech: 0 };
  assert.deepEqual(typed('we ran home', [entry('home','home.','punctuation')]), { ...zero, full_stops: 1 });
  assert.deepEqual(typed('dont stop', [entry('dont',"don't",'punctuation')]), { ...zero, apostrophes: 1 });
  assert.deepEqual(typed('eggs milk bread', [entry('eggs milk bread','eggs, milk, bread','punctuation')]), { ...zero, list_commas: 2 });
  assert.deepEqual(typed('Yes said Max', [entry('Yes said','"Yes," said','punctuation')]), { ...zero, speech: 2 }, 'the comma and closing mark after Yes are one place');
  assert.deepEqual(typed('lets go', [entry('lets','Let\'s','capital_letters'),entry('lets',"let's",'punctuation')]), { ...zero, apostrophes: 1 });
});

test('types are unknown whenever punctuation is unknown', () => {
  const t = editingTotals({complete:true, errors:[entry('famly','family'),entry('missing','missing.','punctuation')]}, 'famly dont');
  assert.deepEqual([t.list_commas, t.apostrophes, t.speech], [null, null, null]);
  assert.deepEqual([unavailableTotals().list_commas, unavailableTotals().apostrophes, unavailableTotals().speech], [null, null, null]);
});

test('below Year 4 a capital after a speech mark is not counted', () => {
  const audit = { complete: true, errors: [entry('"yes"', '"Yes"', 'capital_letters')] };
  assert.equal(editingTotals(audit, 'she said "yes"', { yearLevel: 2 }).capital_letters, 0);
  assert.equal(editingTotals(audit, 'she said "yes"', { yearLevel: 4 }).capital_letters, 1);
});

test('a speech mark in the transcript alone is enough to skip the capital below Year 4', () => {
  const audit = { complete: true, errors: [entry('yes', 'Yes', 'capital_letters')] };
  assert.equal(editingTotals(audit, 'she said "yes"', { yearLevel: 2 }).capital_letters, 0);
  assert.equal(editingTotals(audit, 'she said "yes"', { yearLevel: 4 }).capital_letters, 1);
});

test('spelling evidence is returned with offsets', () => {
  assert.deepEqual(inspectEditing({complete:true, errors:[entry('famly','family')]}, 'My famly is big').spelling, [{ quote: 'famly', correction: 'family', start: 3 }]);
});

test('only an ending that is not there counts as a missing full stop', () => {
  const missing=(page,...errors)=>inspectEditing({complete:true,errors},page).missingStops;
  assert.equal(missing('I ran.. We hid.. The dog ran fast.',entry('ran..','ran.','punctuation'),entry('hid..','hid.','punctuation')),0,'a doubled full stop is still an ending');
  assert.equal(missing('Did we win. We ran',entry('win.','win?','punctuation'),entry('ran','ran.','punctuation')),1);
  assert.equal(missing('We ran, we hid.',entry('ran, we','ran. We','punctuation')),1);
  assert.equal(missing('We ran',entry('gone','gone.','punctuation')),null,'unknown when punctuation is unknown');
});
