import test from 'node:test';
import assert from 'node:assert/strict';
import {copiesLine,handleFeedback} from '../api/feedback.js';
import {orderNextSteps,sentenceNeed} from '../api/_focus.js';
import {describeMove,movesFor} from '../api/_criteria.js';

const STORY='The gate was open. Biscuit ran out into the lane. I called and called. A truck was coming around the bend.';
const area={status:'steady',strength:'You wrote clear words.',next_step:'Keep going.'};
const areas=Object.fromEntries(['audience','text_structure','ideas','character_setting','vocabulary','cohesion','paragraphing','sentence_structure','punctuation','spelling'].map(k=>[k,area]));
const job=(area,move,skill,line,now_you)=>({area,move,skill,why:'Your line is clear.',your_line:line,rule:'One small change.',
  example_before:'The kettle hissed.',example_after:'The kettle hissed, so Nan jumped up.',now_you});
const ending=job('text_structure','story_ending','Finish what the story started','A truck was coming around the bend.','Tell us what happened to Biscuit.');
const expand=job('sentence_structure','sentence_expansion','Say when','I called and called.','Add when to your line.');
const model=(powerUps,seen=[],review={approved:true,feedback:null})=>async(url,options)=>{
  const body=JSON.parse(options.body),system=[].concat(body.messages[0].content).map(p=>p.text??p).join('');
  const kind=system.startsWith('QUALITY_REVIEW')?'review':system.startsWith('EDITING_AUDIT')?'audit':'draft';
  seen.push({kind,system});
  const reply={review,audit:{editing:{complete:false,errors:[]}},draft:{areas,power_ups:powerUps,word_boost:null}}[kind];
  return {ok:true,status:200,json:async()=>({choices:[{message:{content:JSON.stringify(reply)}}]})};
};
async function ask(powerUps,extra={},review){
  const seen=[];
  const {status,payload}=await handleFeedback({transcript:STORY,yearLevel:4,genre:'narrative',...extra},{fetchImpl:model(powerUps,seen,review),env:{OPENAI_API_KEY:'sk-test'}});
  assert.equal(status,200,JSON.stringify(payload));
  return {jobs:[...payload.powerUps,...payload.morePowerUps].map(p=>p.skill),first:payload.powerUps[0],
    prompt:kind=>seen.find(s=>s.kind===kind).system};
}

test('an ending job reaches the child only when all the writing is there',async()=>{
  const whole=await ask([ending,expand],{complete:true});
  assert.equal(whole.jobs[0],ending.skill);
  assert.equal(whole.first.move.name,'Story ending');
  for(const complete of [false,undefined,'yes']){
    assert.deepEqual((await ask([ending,expand],{complete})).jobs,[expand.skill],String(complete));
  }
});

test('an ending job with no strategy name is caught by its words',async()=>{
  const loose=[
    {...ending,move:null,skill:'Give your story an ending'},
    {...ending,move:null,skill:'Solve the problem',now_you:'Add a sentence to finish your story.'},
    {...ending,move:null,skill:'Write a conclusion'},
  ];
  for(const idea of loose) assert.deepEqual((await ask([idea,expand],{complete:false})).jobs,[expand.skill],idea.skill);
  const fine={...expand,skill:'Vary your sentence endings',move:null};
  assert.deepEqual((await ask([fine,ending],{complete:false})).jobs,[fine.skill]);
});

test('the promise about endings holds even when the review keeps nothing else',async()=>{
  // The review replaced every idea with an ending. The first draft still has one that is fine.
  const reviewed={areas,power_ups:[ending],word_boost:null};
  assert.deepEqual((await ask([expand],{complete:false},{approved:true,feedback:reviewed})).jobs,[expand.skill]);
  const none=await handleFeedback({transcript:STORY,yearLevel:4,genre:'narrative',complete:false},{fetchImpl:model([ending]),env:{OPENAI_API_KEY:'sk-test'}});
  assert.equal(none.status,502,'asks them to try again');
});

test('a reason that says the ending is missing goes too, but grammar endings stay',async()=>{
  const sly={...expand,skill:'Add a detail',why:'Your story has no ending.'};
  assert.deepEqual((await ask([sly,{...ending,move:null,skill:'Show the truck',now_you:'Add what it looked like.'}],{complete:false})).jobs,['Show the truck']);
  const verb={...expand,move:null,skill:'Start with an action',now_you:'Try starting with a verb ending in -ing.'};
  assert.ok((await ask([verb],{complete:false})).jobs.includes(verb.skill));
});

test('both writing steps are told whether the piece is whole',async()=>{
  const whole=await ask([expand],{complete:true}),part=await ask([expand],{complete:false}),unsaid=await ask([expand]);
  for(const kind of ['draft','review']){
    assert.match(whole.prompt(kind),/\nWHOLE PIECE: /);
    assert.doesNotMatch(whole.prompt(kind),/\nPART OF A PIECE: /);
    for(const other of [part,unsaid]){
      assert.match(other.prompt(kind),/\nPART OF A PIECE: /);
      assert.doesNotMatch(other.prompt(kind),/\nWHOLE PIECE: /);
    }
  }
});

test('separate practice paragraphs are never treated as one whole piece',async()=>{
  const {prompt}=await ask([expand],{complete:true,genre:'persuasive',transcript:'Dogs are great pets. I called and called.\n\nHomework should be banned. It is boring and takes hours of time.'});
  assert.doesNotMatch(prompt('draft'),/\nWHOLE PIECE: /);
});

test('other ways of asking for an ending are dropped too, but not mid-story ideas',async()=>{
  const loose=(skill,now_you)=>({...ending,move:null,skill,now_you});
  for(const idea of [loose('Close the adventure','Bring the story to a close.'),loose('Solve it','Show how the problem gets solved.')])
    assert.deepEqual((await ask([idea,expand],{complete:false})).jobs,[expand.skill],idea.skill);
  const fine=loose('Describe the finish line','Tell what happens at the end of the race.');
  assert.ok((await ask([fine,expand],{complete:false})).jobs.includes(fine.skill));
});

test('ending advice in other words is caught, and praise that mentions an ending is not',async()=>{
  const loose=(skill,now_you,why='Your line is clear.')=>({...ending,move:null,skill,now_you,why});
  for(const idea of [
    {...ending,move:'concluding_sentence',skill:'Finish with a concluding sentence',now_you:'Add a last sentence that sums up.'},
    loose('Close your paragraph','Write a concluding sentence.'),
    loose('Keep going','Tell us how it all ends.'),
    loose('Keep us reading','Write whether Biscuit got away safely.','Your story stops before we know if he is safe.'),
    loose('Complete your adventure','Say what happened to Biscuit.'),
    loose('Keep going','Write the end of your story.'),
  ]) assert.deepEqual((await ask([idea,expand],{complete:false,genre:idea.move?'persuasive':'narrative'})).jobs,[expand.skill],idea.now_you);
  for(const why of ['Your cliffhanger ending is exciting.','You show the never-ending chase.','You kept the past tense ending on called.','Your story ends on a gripping moment.']){
    assert.deepEqual((await ask([{...expand,why}],{complete:false})).jobs,[expand.skill],why);
  }
});

test('the first draft steps in when the only other reviewed idea is not usable',async()=>{
  const flat=job('cohesion','transition','Link your ideas','Biscuit ran out into the lane.','Add a linking word.');
  const reviewed={areas,power_ups:[ending,{...flat,example_before:'The bell rang.',example_after:'The loud bell rang.'}],word_boost:null};
  assert.deepEqual((await ask([expand],{complete:false},{approved:true,feedback:reviewed})).jobs,[expand.skill]);
});

test('a very short piece gets an idea to add before any sentence work',async()=>{
  const tiny='The dog ran. It was fast. I called.';
  assert.deepEqual(sentenceNeed(tiny,2,{yearLevel:4}),{kind:'short'},'even with full stops missing');
  assert.deepEqual(sentenceNeed(tiny,2,{yearLevel:4,part:true}),{kind:'endings',count:2},'more is still to come');
  assert.equal(sentenceNeed('We ran up the big hill and then we saw the sea.',null,{yearLevel:1}),null,'a fair length for Year 1');
  const p=(area,key=null)=>({area,move:key?{key}:null});
  const order=list=>orderNextSteps(list,{need:{kind:'short'}}).map(x=>x.area);
  assert.deepEqual(order([p('sentence_structure','sentence_combining'),p('vocabulary'),p('ideas')]),['ideas','sentence_structure','vocabulary']);
  assert.deepEqual(order([p('sentence_structure'),p('character_setting','elaborate')]),['character_setting','sentence_structure']);
  assert.deepEqual(order([p('ideas','sentence_combining'),p('character_setting','elaborate')]),['character_setting','ideas'],'joining adds no idea');
  assert.deepEqual(order([p('sentence_structure'),p('vocabulary')]),['sentence_structure','vocabulary'],'nothing better to offer');
  const {prompt}=await ask([expand],{complete:true,transcript:'I called and called. It ran.'});
  for(const kind of ['draft','review']) assert.match(prompt(kind),/\nSHORT PIECE: /);
  assert.doesNotMatch((await ask([expand],{complete:true})).prompt('draft').split('WHOLE PIECE:')[1],/SHORT PIECE:/);
});

test('the two story strategies start in Year 3, for stories and recounts',()=>{
  for(const key of ['story_ending','who_is_talking']){
    assert.equal(describeMove(key,2,'narrative'),null);
    assert.equal(describeMove(key,3,'persuasive'),null);
    assert.ok(describeMove(key,3,'recount').name);
    assert.ok(movesFor(3,'narrative').some(m=>m.key===key));
  }
  assert.equal(describeMove('who_is_talking',4,'narrative').name,'Who is talking?');
});

test('a made-up story that also closes with "The end." is not a copy of the child’s last line',()=>{
  assert.equal(copiesLine('A puppy was stuck behind the gate. The end.','The end.'),false);
  assert.equal(copiesLine('A puppy was stuck. THE END','the end'),false);
  assert.equal(copiesLine('Biscuit slept. The end.','Biscuit slept.'),true,'their own words still count');
});
