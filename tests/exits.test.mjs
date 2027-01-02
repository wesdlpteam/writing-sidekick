import {test} from 'node:test';
import assert from 'node:assert/strict';
import {misread,remember,putBack} from '../preview-v5/exits.js';
import {buildMission,takeExtra} from '../preview-v5/mission.js';
import {fresh,claimActivity,settle} from '../preview-v5/progress.js';
import {challenge,extraOffer,jobsDone,progressText,taskTabs} from '../preview-v5/lesson.js';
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

// Does every main job, so the mission is finished.
function finishedMission(m=mission(),options={}){
  const state=fresh();
  for(const key of ['checked',...m.tasks.map(t=>t.key)]) claimActivity(state,1,key,m.tasks,key==='power1'?options:{});
  assert.ok(state.finished);
  return {m,state};
}

test('a second power-up is taken from the ideas in reserve, once',()=>{
  const m=mission(),extra=takeExtra(m);
  assert.deepEqual([extra.name,extra.key,extra.optional,extra.points],['Idea 2','power2',true,2]);
  assert.equal(takeExtra(m),extra);
  assert.equal(m.tasks.at(-1),extra);
  assert.deepEqual(m.more.map(t=>t.name),['Idea 3']);
  const none={...mission(),more:[]},tasks=none.tasks;
  assert.equal(takeExtra(none),null);
  assert.equal(none.tasks,tasks);
});

test('the offer comes only after the mission, and only while there is an idea to offer',()=>{
  assert.equal(extraOffer(mission(),fresh(),btn),'');
  const {m,state}=finishedMission(),html=extraOffer(m,state,btn);
  assert.match(html,/Want another power-up\?.*Your mission is done, so this one is up to you\..*Idea 2.*data-do="extra">Show me · \+20 XP</s);
  assert.equal(extraOffer({...m,more:[]},state,btn),'');
  takeExtra(m);
  claimActivity(state,1,'power2',m.tasks);
  assert.equal(m.more.length,1);
  assert.equal(extraOffer(m,state,btn),'','one extra is enough, even with an idea to spare');
});

test('looking at the extra and saying Not now loses nothing',()=>{
  const {m,state}=finishedMission();
  const extra=takeExtra(m);
  assert.ok(state.finished);
  assert.equal(state.points[state.kid],10);
  assert.match(extraOffer(m,state,btn),/Idea 2/);
  assert.equal(takeExtra(m),extra);
  assert.equal(progressText(m.tasks,state),'You tried 1 writing change and checked 4 edits.');
  claimActivity(state,1,'power2',m.tasks);
  assert.equal(progressText(m.tasks,state),'You tried 2 writing changes and checked 4 edits.');
  assert.equal(state.points[state.kid],12);
});

test('a misread extra swaps for the spare idea, then goes, and nothing is paid twice',()=>{
  const {m,state}=finishedMission();
  takeExtra(m);
  assert.equal(misread(m,'power2',state),'swapped');
  assert.deepEqual([m.tasks.at(-1).name,m.tasks.at(-1).optional],['Idea 3',true]);
  assert.equal(misread(m,'power2',state),'removed');
  assert.equal(settle(state,m.tasks),null);
  assert.equal(extraOffer(m,state,btn),'');
  assert.equal(state.points[state.kid],10);
});

test('the extra card can be put off but never left',()=>{
  const {m,state}=finishedMission();
  takeExtra(m);
  const at=m.tasks.length-1;
  for(const own of [false,true,'stuck']){
    const html=card(m,at,state,own);
    assert.match(html,/<small>Bonus power-up/);
    assert.match(html,/data-do="notnow">Not now</);
    assert.doesNotMatch(html,/leave:|Leave this one/);
  }
  assert.doesNotMatch(card(mission(),0,fresh()),/Not now|Bonus/);
  // While it is open, Listen reads the card.
  assert.match(narration(m,at,{ownTurn:true}).lines.join(' '),/Task 2/);
});

test('Listen names the next idea on the finish screen, in the device voice',()=>{
  const m=mission();
  const said=narration(m,0,{completed:true,offer:'Add a sound'});
  assert.equal(said.id,null);
  assert.deepEqual(said.targets,['finish','offer']);
  assert.equal(said.lines[1],'Want another power-up? Your mission is done, so this one is up to you. The next idea is Add a sound.');
  assert.equal(narration(m,0,{completed:true}).id,'complete');
});

test('the Power-up tab can open either writing job once both are done',()=>{
  const tasks=[{key:'power1',kind:'power'},{key:'power2',kind:'power'},{key:'edit2',kind:'review'}];
  const opens=(skill,done)=>taskTabs(tasks,skill,{...fresh(),...done}).match(/data-do="task-(\d)"/)[1];
  const both={power1:true,power2:true};
  assert.equal(opens(0,{power1:true}),'1','an unfinished job comes first');
  assert.equal(opens(2,both),'0');
  assert.equal(opens(0,both),'1');
  assert.equal(opens(1,both),'0');
});

test('a job with its own smaller step shows it and reads it aloud',()=>{
  const m=mission();
  m.tasks[0]={...m.tasks[0],smaller:'Try a smaller step. Put one full stop there.'};
  const html=card(m,0,fresh(),'stuck'),said=narration(m,0,{ownTurn:'stuck'});
  assert.match(html,/Put one full stop there\./);
  assert.doesNotMatch(html,/Say your new sentence/);
  // Years 1 and 2 are not told to say and write a sentence as well.
  assert.doesNotMatch(card({...m,year:2},0,fresh(),'stuck'),/Say it, then write it/);
  assert.match(card({...m,year:2},0,fresh(),true),/Say it, then write it/);
  assert.deepEqual(said.lines,['Try a smaller step. Put one full stop there.']);
});
