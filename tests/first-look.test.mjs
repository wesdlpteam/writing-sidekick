import test from 'node:test';
import assert from 'node:assert/strict';
import {pickLabel,picksFor,firstLook,firstLookScript,pickBefore,pickAfter,withPick} from '../preview-v5/first-look.js';

test('each year picks one thing from a short list in words it can read',()=>{
  for(const year of [1,2]) assert.equal(picksFor(year).length,4);
  for(const year of [3,4,5,6]) assert.equal(picksFor(year).length,6);
  for(const year of [1,6]) assert.equal(new Set(picksFor(year).map(([id])=>id)).size,picksFor(year).length);
});

test('nothing is picked for the student, and the feedback button waits for the feedback',()=>{
  const waiting=firstLook({year:4});
  assert.doesNotMatch(waiting,/ checked/);
  assert.match(waiting,/data-action="see" hidden/);
  assert.doesNotMatch(waiting,/class="waiting"[^>]* hidden/);
  const ready=firstLook({year:4,pick:'words',ready:true});
  assert.match(ready,/value="words" checked/);
  assert.doesNotMatch(ready,/data-action="see" hidden/);
  assert.match(ready,/class="waiting"[^>]* hidden/);
});

test('Hear it reads the instructions and every choice, and lights up each one',()=>{
  for(const year of [1,5]){
    const {id,lines,targets}=firstLookScript(year),html=firstLook({year});
    assert.equal(id,null);
    assert.equal(lines.length,targets.length);
    for(const [,label] of picksFor(year)) assert.ok(lines.some(line=>line.includes(label)));
    for(const target of targets) assert.ok(html.includes('data-read="'+target+'"'),target);
  }
});

test('the pick comes back with the feedback and at the end, and only when there is one',()=>{
  assert.equal(pickLabel(1,'spelling'),'Fix my spelling');
  assert.equal(pickLabel(1,'order'),'');
  assert.match(pickBefore(4,'words'),/You picked.*Choose stronger words/);
  assert.match(pickAfter(4,'words'),/Choose stronger words/);
  assert.equal(pickBefore(4,''),'');
  assert.equal(pickAfter(4,undefined),'');
});

test('Listen includes the pick, and leaves the recording alone when there is none',()=>{
  const script={id:'complete',lines:['Mission complete.'],targets:['finish']};
  assert.equal(withPick(script,''),script);
  const read=withPick(script,pickAfter(4,'words'));
  assert.equal(read.id,null);
  assert.deepEqual(read.targets,['finish','pick']);
  assert.match(read.lines[1],/^Before your feedback, you picked: Choose stronger words\. Go back/);
  assert.deepEqual(withPick(script,pickBefore(4,'words'),true).targets,['pick','finish']);
});
