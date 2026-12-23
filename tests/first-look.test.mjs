import test from 'node:test';
import assert from 'node:assert/strict';
import {pickLabel,picksFor,firstLook,firstLookScript,pickBefore,pickAfter,markLine,beforeScript,afterScript} from '../preview-v5/first-look.js';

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

test('every pick shows how to find a spot and how to try a change, without an answer for their sentence',()=>{
  for(const year of [1,2,3,4,5,6]) for(const [id,label,find,how,before,after] of picksFor(year)){
    assert.ok(markLine(year,id).startsWith(find),id);
    const html=pickAfter(year,id);
    for(const part of [label,before,after]) assert.ok(html.includes(part),id+': '+part);
    assert.ok(html.includes(how.replaceAll("'",'&#39;')));
    assert.notEqual(before,after);
    assert.doesNotMatch(html,/Is it better now/);
  }
  assert.match(markLine(4,''),/^Pick one/);
});

test('Listen reads the help where it sits on the page, before the bonus offer',()=>{
  const script={id:'complete',lines:['Mission complete.','Want another power-up?'],targets:['finish','offer']};
  assert.equal(afterScript(4,'',script),script);
  const read=afterScript(4,'words',script),html=pickAfter(4,'words');
  assert.equal(read.id,null);
  assert.equal(read.lines.length,read.targets.length);
  assert.equal(read.targets[0],'finish');
  assert.equal(read.targets.at(-1),'offer');
  for(const t of read.targets.slice(1,-1)) assert.ok(html.includes('data-read="'+t+'"'),t);
  assert.deepEqual(beforeScript(4,'words',{id:null,lines:['a'],targets:['strength0']}).targets,['pick','strength0']);
  assert.match(firstLookScript(4,'words').lines.at(-1),/^Find a plain word/);
});
