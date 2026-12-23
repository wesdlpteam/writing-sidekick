import test from 'node:test';
import assert from 'node:assert/strict';
import {buildMission,changedWords} from '../preview-v5/mission.js';
import {challenge} from '../preview-v5/lesson.js';
import {narration} from '../preview-v5/narration.js';
import {fresh} from '../preview-v5/progress.js';

const before='The tent fell down.  Dad laughed. The next morning we packed up.';
const after='The tent fell down. Dad laughed.\n\nThe next morning we packed up.';
const reply=example=>({criteria:[{key:'ideas',status:'strength',strength:'You show one big moment.'}],
  powerUps:[{skill:'Start a new paragraph',nowYou:'Start a new paragraph when the day changes.',yourLine:'We waited.',why:'Your reader sees time move on.',example}],
  errorTotals:{full_stops:2}});
const mission=(example,year=4)=>buildMission(reply(example),{draft:'We waited. The moon rose.',year,genre:'narrative'});
const btn=()=>'';

test('an example whose only change is a new paragraph is shown, with the gap kept',()=>{
  const m=mission({before,after}),[task]=m.tasks;
  assert.equal(task.before,'The tent fell down. Dad laughed. The next morning we packed up.');
  assert.equal(task.after,after);
  assert.equal(task.highlight,'');
  const html=challenge({tasks:m.tasks,skill:0,ownTurn:false,state:fresh(),pet:{id:'fox',name:'Fox'},btn,year:4});
  assert.match(html,/Dad laughed\.\n\nThe next morning/);
});

test('a line wrap that is not a new paragraph changes nothing',()=>{
  assert.equal(mission({before,after:before.replace('Dad','\nDad')}).tasks[0].after,undefined);
});

test('a changed word is still marked in an example with paragraphs',()=>{
  const m=mission({before,after:after.replace('packed up','packed up slowly')});
  assert.equal(m.tasks[0].highlight,'slowly.');
});

test('Hear it says where the new paragraph starts',()=>{
  for(const year of [1,4]){
    const heard=narration(mission({before,after},year),0).lines.join(' ');
    assert.match(heard,/Dad laughed\. New paragraph\. The next morning/);
  }
});

test('changed words are still marked when they run over a new paragraph',()=>{
  const after='We ran all the way home.\n\nThen Dad said hi.';
  const words=changedWords('We ran home and Dad said hi.',after);
  assert.equal(words,'all the way home.\n\nThen');
  assert.ok(after.includes(words));
});

test('an example that also closes with "The end." is shown',()=>{
  const made=buildMission({criteria:reply().criteria,powerUps:[{skill:'Story ending',why:'It stops here.',yourLine:'The end.',nowYou:'Show what changed.',
    example:{before:'A cat hid. The end.',after:'A cat hid. Mia cheered. The end.'}}]},{draft:'The dog ran off. The end.',year:3,genre:'narrative'});
  assert.equal(made.tasks[0].after,'A cat hid. Mia cheered. The end.');
});
