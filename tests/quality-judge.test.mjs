import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {MOVES,CRITERIA} from '../api/_criteria.js';
import {messySamples} from './fixtures/quality-messy.mjs';
import {budget,costOf,firstStepAgrees,secondStretches} from '../scripts/quality-judge.mjs';
import {comparePage} from '../scripts/blind-compare.mjs';

test('cost counts cached and written tokens once',()=>{
  const usage={prompt_tokens:20000,completion_tokens:4000,prompt_tokens_details:{cached_tokens:5000,cache_write_tokens:14000}};
  assert.equal(costOf(usage).toFixed(5),'0.03875');
  assert.equal(costOf(undefined),0);
});
test('the first step is judged by its move or its area',()=>{
  const sample={agreed:['run_on_fix','ideas'],never:['spelling']};
  const first=(area,key)=>({powerUps:[{area,move:key?{key}:null}]});
  assert.ok(firstStepAgrees(sample,first('sentence_structure','run_on_fix')));
  assert.ok(firstStepAgrees(sample,first('ideas')));
  assert.ok(!firstStepAgrees(sample,first('cohesion','transition')));
  assert.ok(!firstStepAgrees(sample,{powerUps:[]}));
});
test('a step on the never list is wrong even in an agreed area',()=>{
  const sample={agreed:['sentence_structure'],never:['run_on_fix']};
  assert.ok(!firstStepAgrees(sample,{powerUps:[{area:'sentence_structure',move:{key:'run_on_fix'}}]}));
});
test('after a repair, the second idea must stretch a craft strength',()=>{
  const reply=(second,status='strength',move='run_on_fix')=>({
    criteria:[{key:'ideas',status},{key:'spelling',status:'strength'}],
    powerUps:[{area:'sentence_structure',move:{key:move}}],morePowerUps:second?[{area:second}]:[]});
  assert.equal(secondStretches(reply('ideas')),true);
  assert.equal(secondStretches(reply('cohesion')),false);
  assert.equal(secondStretches(reply(null)),false);
  assert.equal(secondStretches(reply('ideas','steady')),null);
  assert.equal(secondStretches(reply('ideas','strength','elaborate')),null);
  // The version before this one put every idea in powerUps.
  const old=reply(null);old.powerUps.push({area:'ideas'});delete old.morePowerUps;
  assert.equal(secondStretches(old),true);
});
test('the messy set is complete and every agreed key is real',()=>{
  assert.equal(messySamples.length,15);
  assert.equal(new Set(messySamples.map(s=>s.yearLevel+s.level)).size,15);
  assert.deepEqual([...new Set(messySamples.map(s=>s.yearLevel))].sort(),[1,2,3,4,5,6]);
  for(const s of messySamples) for(const k of [...s.agreed,...(s.never||[])]) assert.ok(MOVES[k]||CRITERIA[k],k);
});
test('the budget holds money for jobs in flight and remembers earlier runs',t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'spend-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const file=path.join(dir,'spend.json');
  const first=budget(file,.25);
  assert.ok(first.claim());
  assert.ok(first.claim());
  assert.ok(!first.claim(),'a third job could pass the limit');
  first.settle('a',.04);
  assert.ok(first.claim());
  first.settle('b',.05);first.settle('c',.03);
  assert.equal(first.spent().toFixed(2),'0.12');
  const later=budget(file,.25);
  assert.equal(later.spent().toFixed(2),'0.12');
  assert.ok(later.claim());
  assert.ok(!later.claim());
});
test('the comparison page never says which version is which, and hides the spare',()=>{
  const idea=skill=>({skill,nowYou:'Do '+skill,yourLine:'I <b>ran</b>'});
  const praise=[{key:'ideas',status:'steady',strength:'Lively start'},{key:'vocabulary',status:'strength',strength:'Strong words'}];
  const old={payload:{criteria:praise,powerUps:[idea('One'),idea('Two')],spellingWords:[{wrote:'wen'}]}};
  const now={payload:{criteria:praise,powerUps:[idea('Three')],morePowerUps:[idea('Four'),idea('Five')],spellingWords:[]}};
  const samples=[{name:'year1-x',transcript:'I <b>ran</b> wen we hid.',yearLevel:1,genre:'recount'},{name:'year2-y',transcript:'I <b>ran</b> wen we hid.',yearLevel:2,genre:'report'}];
  const {html,key}=comparePage(samples.map(sample=>({sample,old,now})));
  assert.match(html,/If the student wants more/);
  assert.match(html,/Four/);
  assert.doesNotMatch(html,/Five|<b>ran/);
  assert.doesNotMatch(html.replace(/<style>[\s\S]*?<\/style>/,''),/\b(old|new|before|after)\b/i);
  assert.match(html,/Lively start/,'praise for a steady area is praise the student sees');
  assert.doesNotMatch(html,/Strong words|Nothing shown/,'Years 1 and 2 hear one good thing');
  assert.deepEqual(Object.keys(key),['year1-x','year2-y']);
  assert.deepEqual(comparePage(samples.map(sample=>({sample,old,now}))).key,key,'the order is stable');
});

test('a piece the old app had no button for is still compared fairly, and a blank piece stops the page',()=>{
  const mission={strengths:[{message:'Clear order'}],tasks:[{kind:'power',name:'Stop each thought',line:'',prompt:'Add a stop.'}]};
  const noRecount=(payload,{genre})=>genre==='recount'?null:mission;
  const rows=[{old:{payload:{}},now:{payload:{}},sample:{name:'year1-r',transcript:'We ran.',yearLevel:1,genre:'recount'}}];
  const {html}=comparePage(rows,{oldBuild:noRecount,newBuild:()=>mission});
  assert.equal(html.match(/Clear order/g).length,2,'both versions show their feedback');
  assert.throws(()=>comparePage(rows,{oldBuild:()=>null,newBuild:()=>mission}),/year1-r/);
});
