import test from 'node:test';
import assert from 'node:assert/strict';
import { orderNextSteps, sentenceNeed } from '../api/_focus.js';

const p=(area,key=null)=>({area,move:key?{key}:null});
const order=(list,options)=>orderNextSteps(list,{need:null,strengths:new Set(),...options}).map(x=>x.area);

test('the AI order stands when nothing overrides it, up to three ideas',()=>{
  assert.deepEqual(order([p('ideas'),p('cohesion'),p('vocabulary'),p('text_structure')]),['ideas','cohesion','vocabulary']);
  assert.deepEqual(order([]),[]);
});
test('a sentence need comes first however late the AI put it',()=>{
  assert.deepEqual(order([p('ideas'),p('sentence_structure','run_on_fix')],{need:{kind:'run_on'}}),['sentence_structure','ideas']);
  assert.deepEqual(order([p('ideas'),p('cohesion')],{need:{kind:'endings',count:3}}),['ideas','cohesion']);
  for(const joining of ['sentence_combining','sentence_expansion'])
    assert.deepEqual(order([p('ideas'),p('sentence_structure',joining)],{need:{kind:'endings',count:3}}),['ideas','sentence_structure'],joining);
});
test('after a job on a weaker area, the second idea stretches a real strength',()=>{
  const list=[p('sentence_structure'),p('cohesion'),p('ideas')];
  assert.deepEqual(order(list,{strengths:new Set(['ideas'])}),['sentence_structure','ideas','cohesion']);
  assert.deepEqual(order(list,{strengths:new Set(['sentence_structure','ideas'])}),['sentence_structure','cohesion','ideas']);
});
test('ideas that clash with one before them give way, and the next good ones move up',()=>{
  const clash=(a,b)=>a.line===b.line, on=(area,line)=>({area,line,move:null});
  const list=[on('sentence_structure',1),on('ideas',1),on('cohesion',1),on('vocabulary',2),on('audience',3)];
  assert.deepEqual(order(list,{clash}),['sentence_structure','vocabulary','audience']);
  assert.deepEqual(order(list,{clash,strengths:new Set(['ideas','audience'])}),['sentence_structure','audience','vocabulary'],'the stretch is one that can be used');
});
test('missing full stops need a pattern, not one slip',()=>{
  const text='We ran. It rained. We hid. It stopped.';
  assert.equal(sentenceNeed(text,1),null);
  assert.deepEqual(sentenceNeed(text,2),{kind:'endings',count:2});
  assert.equal(sentenceNeed(text.repeat(5),2),null);
  assert.equal(sentenceNeed(text,null),null);
});
test('a long chained sentence is a need even before the editing check is back',()=>{
  const chained='We went to the beach and we swam in the big waves and then we had fish and chips but a seagull took mine so I cried and Dad got me some more and then we went home.';
  assert.deepEqual(sentenceNeed(chained,null),{kind:'run_on'});
  assert.equal(sentenceNeed('We ran. It rained.',null),null);
});
test('a fourth idea that stretches a strength is not lost to the limit of three',()=>{
  const list=[p('sentence_structure'),p('cohesion'),p('vocabulary'),p('ideas')];
  assert.deepEqual(order(list,{strengths:new Set(['ideas'])}),['sentence_structure','ideas','cohesion']);
});
test('a child missing full stops is never asked to join sentences first',()=>{
  const need={kind:'endings',count:2};
  assert.deepEqual(order([p('sentence_structure','sentence_combining'),p('ideas')],{need}),['ideas','sentence_structure']);
  const joining={area:'sentence_structure',move:null,skill:'Join your ideas',nowYou:'Combine these sentences using and.'};
  assert.deepEqual(order([joining,p('ideas')],{need}),['ideas','sentence_structure'],'even when the move has no name');
  assert.deepEqual(order([joining,p('ideas')]),['sentence_structure','ideas'],'joining is fine for everyone else');
});
