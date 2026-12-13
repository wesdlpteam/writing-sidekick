import test from 'node:test';
import assert from 'node:assert/strict';
import {statSync,readFileSync} from 'node:fs';
import {roster} from '../preview-v5/roster.js';
import {moves} from '../preview-v5/ink.js';
import {fresh,stageMeter,team,paths,claimActivity,actions,XP} from '../preview-v5/progress.js';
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

test('teacher quick trial evolves the sidekick only on the second achievement',()=>{
  const state=fresh();
  state.points[state.pet]=paths.pet[1]-2;
  assert.deepEqual(claimActivity(state,1,'checked').evolved,[]);
  assert.equal(claimActivity(state,1,'checked'),null);
  assert.deepEqual(claimActivity(state,1,'power1').evolved,[team(state)[1]]);
  assert.equal(claimActivity(state,1,'power1'),null);
});

test('one task and long lessons give completion once with the correct total',()=>{
  for(const lesson of [['checked','power1'],['checked','power1','power2','power3','edit2']]){
    const state=fresh();
    assert.equal(claimActivity(state,1,'word1',lesson),null);
    for(const [i,action] of lesson.entries()){
      const reward=claimActivity(state,1,action,lesson);
      assert.equal(reward.total,XP*(i+1));
      assert.equal(reward.finished,i===lesson.length-1);
      assert.equal(reward.double,false);
      assert.equal(claimActivity(state,1,action,lesson),null);
    }
    assert.equal(state.points[state.kid],lesson.length);
  }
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

test('a personal reading never uses a network voice and fixed clips still work offline',t=>{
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
