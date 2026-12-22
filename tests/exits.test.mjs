import {test} from 'node:test';
import assert from 'node:assert/strict';
import {misread,remember,putBack} from '../preview-v5/exits.js';
import {buildMission} from '../preview-v5/mission.js';
import {fresh,claimActivity,settle} from '../preview-v5/progress.js';
import {challenge,jobsDone,progressText,taskTabs} from '../preview-v5/lesson.js';
import {narration} from '../preview-v5/narration.js';

const lines=['We waited.','The moon rose.','I waved.'];
const idea=(line,i)=>({skill:'Idea '+(i+1),nowYou:'Task '+(i+1),yourLine:line});
const misspelt={frend:'friend',gardin:'garden',plae:'play'};
const reply={criteria:[{key:'ideas',status:'strength',strength:'You show one big moment.'}],
  powerUps:[idea(lines[0],0)],morePowerUps:[idea(lines[1],1),idea(lines[2],2)],
  spellingStatus:'words',spellingWords:Object.entries(misspelt).map(([wrote,correct])=>({wrote,correct})),
  errorTotals:{full_stops:2}};
const draft=lines.join(' ')+' '+Object.keys(misspelt).join(' ')+'.';
const mission=()=>buildMission(reply,{draft,year:5,genre:'narrative'});
const btn=(action,label)=>`<button data-do="${action}">${label}</button>`;
const card=(m,skill,state,ownTurn=false)=>challenge({tasks:m.tasks,skill,ownTurn,state,pet:{id:'fox',name:'Fox'},btn,year:m.year});

test('a misread writing job takes the next idea, then goes when there are none left',()=>{
  const m=mission(),state=fresh(),before=m.tasks[0];
  assert.equal(misread(m,'power1',state),'swapped');
  assert.deepEqual([m.tasks[0].name,m.tasks[0].key,m.tasks[0].points],['Idea 2','power1',4]);
  assert.equal(misread(m,'power1',state),'swapped');
  assert.equal(m.tasks[0].name,'Idea 3');
  assert.deepEqual(m.more,[]);
  assert.equal(misread(m,'power1',state),'removed');
  assert.ok(!m.tasks.some(t=>t.key==='power1'));
  assert.equal(before.name,'Idea 1','the old card is replaced, never edited');
});

test('an extra power-up stays extra when its idea is swapped',()=>{
  const m=mission();
  m.tasks=[...m.tasks,{...m.more[0],key:'power2',optional:true,points:2}];
  m.more=m.more.slice(1);
  assert.equal(misread(m,'power2',fresh()),'swapped');
  const extra=m.tasks.at(-1);
  assert.deepEqual([extra.name,extra.key,extra.optional,extra.points],['Idea 3','power2',true,2]);
});

test('every card tapped away still ends at 100 XP, whenever the short check was done',()=>{
  for(const checkFirst of [false,true]){
    const m=mission(),state=fresh(),rewards=[];
    const claim=key=>rewards.push(claimActivity(state,1,key,m.tasks));
    claim('checked');
    if(checkFirst) claim('edit2');
    for(const {key} of m.tasks.filter(t=>t.kind!=='review')){
      while(misread(m,key,state)==='swapped');
      const prize=settle(state,m.tasks);
      if(prize) rewards.push(prize);
    }
    if(!checkFirst) claim('edit2');
    assert.deepEqual(m.tasks.map(t=>t.key),['edit2']);
    assert.ok(state.finished);
    assert.equal(rewards.at(-1).total,100);
    assert.equal(rewards.filter(r=>r.finished).length,1);
    assert.equal(state.points[state.kid],10);
  }
});

test('the short check, a finished job and a card that is gone stay as they are',()=>{
  const m=mission(),state=fresh(),tasks=m.tasks;
  for(const key of ['checked','spell1']) claimActivity(state,1,key,m.tasks);
  for(const key of ['edit2','spell1','word1']) assert.equal(misread(m,key,state),null,key);
  assert.equal(m.tasks,tasks);
});

test('Put it back restores the same cards and ideas in the same order',()=>{
  for(const [key,change] of [['power1','swapped'],['spell2','removed']]){
    const m=mission(),memory=remember(m),before=structuredClone([m.tasks,m.more]);
    assert.equal(misread(m,key,fresh()),change);
    assert.notDeepEqual([m.tasks,m.more],before);
    putBack(m,memory);
    assert.deepEqual([m.tasks,m.more],before);
  }
});

test('a job that was left is not counted as done, and its card says so',()=>{
  const m=mission(),state=fresh();
  claimActivity(state,1,'checked',m.tasks);
  claimActivity(state,1,'power1',m.tasks,{left:true});
  claimActivity(state,1,'spell1',m.tasks);
  const tabs=taskTabs(m.tasks,0,state);
  assert.match(tabs,/Power-up<br><span class="fraction">0\/1/);
  assert.match(tabs,/Spelling<br><span class="fraction">1\/3/);
  assert.deepEqual(jobsDone(m.tasks,state).map(t=>t.key),['spell1']);
  assert.equal(progressText(m.tasks,state),'You checked one edit.');
  for(const own of [false,true]){
    const html=card(m,0,state,own);
    assert.match(html,/You left this one\. You can still try it in your book\./);
    assert.doesNotMatch(html,/You tried this change|data-do="(try|stuck|misread)/);
  }
});

test('a synonym that was left keeps its card without a box to type in',()=>{
  const m=buildMission({...reply,spellingWords:[],spellingStatus:'clear',wordBoost:{challenge:[{word:'waited',sentence:lines[0]}]}},{draft,year:5,genre:'narrative'});
  const state=fresh(),at=m.tasks.findIndex(t=>t.kind==='word');
  assert.match(card(m,at,state),/<form/);
  for(const [key,left] of [['checked',false],['word1',true]]) claimActivity(state,1,key,m.tasks,{left});
  const html=card(m,at,state);
  assert.match(html,/You left this one/);
  assert.doesNotMatch(html,/<form|misread/);
});

test('every unfinished card that quotes the student offers a way out',()=>{
  const m=mission(),state=fresh();
  const power=card(m,0,state);
  assert.ok(power.indexOf('misread:power1')>power.indexOf('You wrote'));
  assert.match(card(m,0,state,true),/data-do="misread:power1".*data-do="stuck"/s);
  const words=card(m,1,state);
  for(const key of ['spell1','spell2','spell3']) assert.match(words,new RegExp('misread:'+key));
  assert.equal(words.match(/I’m stuck/g).length,3);
  assert.doesNotMatch(card(m,m.tasks.length-1,state),/misread|stuck/);
  const m2=buildMission({...reply,powerUps:[{skill:'Add an ending',nowYou:'Write a last sentence.'}],morePowerUps:[]},{draft,year:5,genre:'narrative'});
  assert.doesNotMatch(card(m2,0,state),/misread/,'no quote, nothing to have misread');
});

test('stuck on a writing job offers a smaller step before leaving it',()=>{
  const m=mission(),html=card(m,0,fresh(),'stuck');
  assert.match(html,/Try a smaller step\. Say your new sentence out loud to a partner or your teacher\. Then write just that sentence in your book\./);
  assert.match(html,/data-do="try">I had a go[^<]*\+40 XP.*data-do="leave:power1">Leave this one</s);
  assert.doesNotMatch(html,/data-do="stuck"/);
  const said=narration(m,0,{ownTurn:'stuck'});
  assert.deepEqual([said.id,said.targets],[null,['step']]);
  assert.match(said.lines[0],/^Try a smaller step/);
});

test('with no writing job done, the finish asks about the writing they have',()=>{
  const m=mission();
  const said=narration(m,0,{completed:true,changed:false});
  assert.deepEqual([said.id,said.lines],[null,['Mission complete. Read your writing aloud. Which part do you like best?']]);
  assert.equal(narration(m,0,{completed:true}).id,'complete');
});

test('a word nobody could read is never shown as [unclear]',()=>{
  const blurry='We saw a [unclear] at the beech. It was fun.';
  const m=buildMission({...reply,powerUps:[{...idea('We saw a [unclear] at the beech.',0),nowYou:'Tell us more about the [unclear].'}],morePowerUps:[],
    spellingWords:[{wrote:'beech',correct:'beach',sentence:'We saw a [unclear] at the beech.'}],
    errorTotals:{capital_letters:null,full_stops:null,list_commas:null,apostrophes:null,speech:null}},{draft:blurry,year:5,genre:'narrative'});
  assert.deepEqual(m.tasks.map(t=>t.kind),['power','spelling','review']);
  assert.equal(m.tasks[0].line,"We saw a (a word we couldn't read) at the beech.");
  assert.equal(m.tasks[1].line,m.tasks[0].line);
  assert.deepEqual(m.tasks[2].checks,[],'no numbers');
  assert.doesNotMatch(JSON.stringify(m),/\[unclear\]/i);
});
