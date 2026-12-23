import test from 'node:test';
import assert from 'node:assert/strict';
import {statSync,readFileSync} from 'node:fs';
import {roster} from '../preview-v5/roster.js';
import {moves} from '../preview-v5/ink.js';
import {fresh,stageMeter,team,paths,claimActivity,settle,sharePoints,character,restore,XP,stage,nextPiece} from '../preview-v5/progress.js';
import {restoreBooks} from '../preview-v5/books.js';
import {taskTabs,wordInLine,progressText,challenge,phraseIndex} from '../preview-v5/lesson.js';
import {narration,previewLine} from '../preview-v5/narration.js';
import {pickVoice} from '../js/speech.js';
import {preferences,createReader} from '../preview-v5/reader.js';

test('every hero and sidekick has a distinct named move and an accessible action',()=>{
  assert.deepEqual(Object.keys(moves).sort(),roster.map(c=>c.id).sort());
  assert.equal(new Set(Object.values(moves).map(([type])=>type)).size,15);
  for(const [type,colour,verb,label] of Object.values(moves)){
    assert.match(colour,/^#[\da-f]{6}$/i);
    assert.ok(type&&verb&&label);
  }
});

test('XP displayed inside a stage agrees with the progress bar including the reveal',()=>{
  const state=fresh();
  for(const member of team(state)){
    const levels=paths[member.kind];
    for(let step=1;step<levels.length;step++){
      const limit=(levels[step]-levels[step-1])*XP;
      state.points[member.id]=levels[step]-1;
      assert.equal(stageMeter(state,member).value,limit-XP);
      state.points[member.id]++;
      assert.deepEqual(stageMeter(state,member,step),{max:false,value:limit,limit,percent:100});
      const after=stageMeter(state,member);
      if(step===4) assert.deepEqual(after,{max:true,percent:100});
      else assert.equal(after.value,0);
    }
  }
});

const jobs=(...kinds)=>sharePoints(kinds.map((kind,i)=>({kind,key:kind+i})));
const play=(state,tasks,left=[])=>['checked',...tasks.map(t=>t.key)]
  .map(key=>claimActivity(state,1,key,tasks,{left:left.includes(key)}));

test('a sidekick evolves on the award that crosses its level, and only once',()=>{
  const state=fresh(),tasks=jobs('power','review');
  state.points[state.pet]=paths.pet[1]-3;
  assert.equal(claimActivity(state,1,'power0',tasks),null,'nothing counts before the writing is checked');
  assert.equal(claimActivity(state,1,'word1',tasks),null,'a job outside this mission never counts');
  assert.deepEqual(claimActivity(state,1,'checked',tasks).evolved,[]);
  assert.equal(claimActivity(state,1,'checked',tasks),null);
  assert.deepEqual(claimActivity(state,1,'power0',tasks).evolved,[team(state)[1]]);
  assert.equal(claimActivity(state,1,'power0',tasks),null);
});

test('every finished mission pays 100 XP, with or without mistakes to fix',()=>{
  for(const kinds of [['power','spelling','spelling','spelling','review'],['power','review'],
    ['power','spelling','spelling','word','review'],['spelling','review'],['review']]){
    const state=fresh(),tasks=jobs(...kinds),rewards=play(state,tasks);
    assert.equal(state.points[state.kid],10,kinds.join());
    assert.equal(rewards.at(-1).total,100);
    assert.deepEqual(rewards.map(r=>r.finished),rewards.map((_,i)=>i===rewards.length-1));
    assert.equal(rewards.reduce((sum,r)=>sum+r.points,0),10);
    assert.equal(claimActivity(state,1,'checked',tasks),null);
  }
});
test('a second power-up is 20 XP on top, and only once the mission is done',()=>{
  const extra={kind:'power',key:'power2',optional:true};
  const run=left=>{
    const state=fresh(),tasks=sharePoints([...jobs('power','spelling','review'),{...extra}]);
    assert.deepEqual(tasks.map(t=>t.points),[4,1,1,2]);
    claimActivity(state,1,'checked',tasks);
    assert.equal(claimActivity(state,1,'power2',tasks),null);
    claimActivity(state,1,'power0',tasks,{left});
    claimActivity(state,1,'spelling1',tasks);
    const last=claimActivity(state,1,'review2',tasks);
    assert.deepEqual([last.finished,last.total],[true,left?60:100]);
    const prize=claimActivity(state,1,'power2',tasks);
    assert.deepEqual([prize.points,prize.bonus,prize.finished,prize.double],[2,0,false,!left]);
    assert.equal(prize.total,last.total+20);
    assert.equal(claimActivity(state,1,'power2',tasks),null);
    assert.equal(settle(state,tasks),null);
  };
  run(false);run(true);
});
test('a job that is left pays nothing but the mission still finishes',()=>{
  const state=fresh(),tasks=jobs('power','spelling','spelling','spelling','review');
  const rewards=play(state,tasks,['power0']);
  assert.equal(rewards[1].points,0);
  assert.ok(rewards.at(-1).finished);
  assert.equal(state.points[state.kid],6);
});
test('removing the last open card still pays the finishing bonus once',()=>{
  const state=fresh(),tasks=jobs('power','spelling','review');
  for(const key of ['checked','power0','review2']) claimActivity(state,1,key,tasks);
  assert.equal(settle(state,tasks),null,'one job is still open');
  tasks.splice(1,1);
  const prize=settle(state,tasks);
  assert.deepEqual([prize.action,prize.points,prize.bonus,prize.total,prize.finished],['finish',3,3,100,true]);
  assert.equal(settle(state,tasks),null);
  assert.equal(state.points[state.kid],10);
});
test('XP stops at the top and survives a reload',()=>{
  const books=restoreBooks({year:5,current:'kai',scores:{kai:58}}),tasks=jobs('power','review');
  play({...fresh(),books},tasks);
  assert.equal(books.scores.kai,60);
  assert.equal(restoreBooks(books).scores.kai,60);
  const state=fresh();
  state.points.spark=190;state.points.fox=95;
  play(state,tasks);
  assert.deepEqual([state.points.spark,state.points.fox],[192,96]);
  assert.ok(restore(state));
});
test('the old bar reads full when an award lands past the level',()=>{
  const state=fresh();state.points.fox=26;
  assert.deepEqual(stageMeter(state,character('fox'),1),{max:false,value:100,limit:100,percent:100});
});

test('activity proof stays in text and only the intended word is highlighted',()=>{
  assert.equal(wordInLine('We had <u>fun</u>','had'),'We <strong>had</strong> &lt;u&gt;fun&lt;/u&gt;');
  assert.equal(wordInLine('In the shade, we had lunch.','had'),'In the shade, we <strong>had</strong> lunch.');
  assert.equal(wordInLine('bright and sunny','sun'),'bright and sunny');
  assert.equal(phraseIndex('We don’t know.',"don't"),3);
  assert.equal(wordInLine('Where ___','___'),'Where <strong>___</strong>');
  const tasks=[{kind:'power',key:'power1',before:'The bird called.',name:'<script>',line:'<img>',hint:'&',after:'<svg>'}];
  for(const ownTurn of [true,false]){
    const body=challenge({tasks,skill:0,ownTurn,state:fresh(),pet:team(fresh())[1],btn:()=>''});
    assert.doesNotMatch(body,/<(script|svg|img)>/);
    assert.match(body,/&lt;script&gt;/);
  }
  assert.doesNotMatch(taskTabs(tasks,0,fresh()),/Synonyms|Editing/);
});

test('Listen reads the current prompt or hint and reserves audio files for fixed instructions',()=>{
  const item={year:4,praise:'Strong action.',tasks:[{kind:'power',before:'A bird sang.',after:'A bird whistled sweetly.',line:'I saw a fox.',prompt:'Add one sound.',hint:'What do you hear?',check:'Read it back.'}]};
  assert.match(narration(item,0).lines.join(' '),/sang.*whistled/);
  assert.equal(narration(item,0).id,null);
  assert.doesNotMatch(narration(item,0,{ownTurn:true}).lines.join(' '),/bird/);
  assert.match(narration(item,0,{ownTurn:true,hint:true}).lines.join(' '),/hear/);
  assert.equal(narration(item,0,{reply:'My private answer'}).id,null);
  for(const id of ['welcome','complete','edit-done','word-done',...Array.from({length:6},(_,i)=>'letters-'+(i+1))]){
    const path=new URL('../preview-v5/voice/'+id+'.mp3',import.meta.url);
    assert.ok(statSync(path).size>2048,id);
    assert.equal(readFileSync(path).toString('ascii',0,3),'ID3');
  }
});

test('the player keeps only voice preferences and prefers Australian English',()=>{
  assert.deepEqual(preferences({device:true,slow:'yes',draft:'sample'}),{device:true,slow:false});
  const au={lang:'en-AU',name:'Catherine',localService:true};
  assert.equal(pickVoice([{lang:'en-GB',name:'Emma Enhanced'},au]),au);
});

test('with the iPad voice chosen, a personal reading never uses a network voice and fixed clips still work offline',t=>{
  const clips=[],utterances=[];
  const au={name:'Catherine',lang:'en-AU',localService:true};
  let voices=[{...au,localService:false}];
  globalThis.localStorage={getItem:()=>'{"device":true}'};
  globalThis.window={addEventListener(){},Audio:class{
    async play(){clips.push(this.src)}
    pause(){} removeAttribute(){} load(){}
  },SpeechSynthesisUtterance:class{},speechSynthesis:{
    getVoices:()=>voices,speak:s=>utterances.push(s),cancel(){}
  }};
  globalThis.document={addEventListener(){}};
  t.after(()=>{delete globalThis.window;delete globalThis.document;delete globalThis.localStorage});
  const reader=createReader();
  const button={textContent:'Listen',dataset:{},closest:()=>({querySelector:()=>({})}),removeAttribute(){}};
  assert.equal(reader.options().voice,'Unavailable');
  reader.play(button,{id:null,lines:['A private word.']});
  assert.equal(utterances.length,0);
  assert.equal(clips.length,0);
  reader.play(button,previewLine);
  assert.equal(clips.length,1);
  assert.match(clips[0],/voice\/welcome\.mp3$/);
  assert.equal(utterances.length,0);
  reader.stop();
  voices=[au];
  assert.equal(reader.options().voice,'Device · AU');
  reader.play(button,previewLine);
  assert.equal(utterances[0].voice,au);
  reader.stop();
});

test('the youngest writers see a change in their first mission and the full journey stays the same length',()=>{
  const state=fresh(),changes={kid:[],pet:[]};
  for(let mission=1;mission<=20;mission++){
    const tasks=sharePoints([{key:'power1',kind:'power'},{key:'edit2',kind:'review'}]);
    for(const key of ['checked','power1','edit2']){
      for(const c of claimActivity(state,state.piece,key,tasks).evolved) changes[c.kind].push(mission);
    }
    nextPiece(state);
  }
  assert.deepEqual(changes,{pet:[1,3,6,10],kid:[2,6,12,20]});
});

test('a crew saved before the quicker start keeps its XP and never drops a stage',()=>{
  const before={kid:[0,48,96,144,192],pet:[0,24,48,72,96]};
  for(const id of ['spark','fox']){
    const c=character(id);
    for(let points=0;points<=before[c.kind][4];points++){
      const state=restore({...fresh(),points:{...fresh().points,[id]:points}});
      assert.equal(state.points[id],points);
      assert.ok(stage(state,c)>=before[c.kind].filter(n=>points>=n).length);
    }
  }
});

test('the XP count on an evolution starts from what the student really had',()=>{
  const tasks=sharePoints([{key:'power1',kind:'power'},{key:'edit2',kind:'review'}]);
  const state=fresh();state.points.fox=9;state.points.spark=190;
  const {was,evolved}=claimActivity(state,1,'checked',tasks);
  assert.deepEqual(evolved.map(c=>c.id),['spark','fox']);
  assert.equal(stageMeter(state,character('fox'),1,was).from,90);
  assert.equal(stageMeter(state,character('spark'),4,was).from,700,'XP past the top is never paid, so it is not counted back');
  state.piece=2;state.power1=state.edit2=false;state.finished=false;state.points.fox=22;
  state.power1=state.edit2=true;
  const last=settle(state,tasks);
  assert.equal(stageMeter(state,character('fox'),2,last.was).from,120);
});
