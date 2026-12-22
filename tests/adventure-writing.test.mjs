import {yearPage} from '../preview-v5/books.js';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {shortenLine,windowAround} from '../api/feedback.js';
import {teamOnly,load,save} from '../preview-v5/storage.js';
import {buildMission,changedWords,checkRequest,judgement,validSpelling,validSynonym} from '../preview-v5/mission.js';
import {pageReading,collectDraft,addPages,readPages} from '../preview-v5/pages.js';
import {fresh,claimActivity} from '../preview-v5/progress.js';
import {challenge,wordInLine} from '../preview-v5/lesson.js';
import {feedbackURL,welcome} from '../preview-v5/writing.js';
import {narration} from '../preview-v5/narration.js';

const draft='The waves were huge and I got dumped! After that we had fish and chips.';
const details={draft,year:4,genre:'narrative'};
const data={
  criteria:[{key:'ideas',status:'strength',strength:'You show one big moment.'}],
  powerUps:[{skill:'Name a place',yourLine:'The waves were huge and I got dumped!',nowYou:'Tell us where you were.',
    rule:'Name a place.',why:'The reader can picture the setting.',example:{before:'A kite dipped.',after:'A kite dipped over the dunes.'}}],
  wordBoost:{challenge:[{word:'had',sentence:'After that we had fish and chips.'},{word:'after',sentence:'Something else after the show.'}]},
  errorTotals:{full_stops:1},
};
test('V5 maps actual evidence to tasks and leaves missing fields alone',()=>{
  const m=buildMission(data,details);
  assert.equal(m.year,4);
  assert.deepEqual(m.tasks.map(t=>t.key),['power1','word1','edit2']);
  assert.equal(m.tasks[0].highlight,'over the dunes.');
  assert.equal(m.tasks[2].kind,'review');
  assert.equal(changedWords('It was hot.','It was boiling.'),'boiling.');
  assert.equal(buildMission({criteria:data.criteria},details),null);
  assert.equal(buildMission({powerUps:data.powerUps},details),null);
  assert.equal(buildMission({},details),null);
  assert.equal(buildMission(null,details),null);
  assert.equal(buildMission({...data,powerUps:[],errorTotals:{full_stops:'2'}},details).tasks.at(-1).checks[1].count,null);
  assert.equal(buildMission({...data,wordBoost:{challenge:[]},errorTotals:{},powerUps:[]},details),null);
  assert.equal(buildMission(data,{...details,draft:''}),null);
});

test('display ellipses retain the original checked words including curly punctuation',()=>{
  const draft='In the morning we walked slowly along the beach with our friends and played a quiet game of tag beside the beautiful water until we were tired.';
  const line=shortenLine(draft),snippet=windowAround(draft,'quiet');
  assert.ok(line.endsWith('…')&&snippet.startsWith('…')&&snippet.endsWith('…'));
  const m=buildMission({...data,errorTotals:{},powerUps:[{...data.powerUps[0],yourLine:line}],
    wordBoost:{challenge:[{word:'quiet',sentence:snippet},{word:'qui',sentence:snippet}]}},{...details,draft});
  assert.deepEqual(m.tasks.filter(t=>t.line).map(t=>t.line),[line,snippet]);
  assert.match(wordInLine(snippet,'quiet'),/<strong>quiet<\/strong>/);
  assert.equal(buildMission({headline:'Notice this',powerUps:[{...data.powerUps[0],yourLine:'…'}]},details),null);
  const quote=buildMission({headline:'Notice this',powerUps:[{...data.powerUps[0],yourLine:"I can't."}]},{...details,draft:'I can’t.'});
  assert.equal(quote.tasks[0].line,"I can't.");
});

test('no goal fabricated, duplicate task added or personal line offered as a model',()=>{
  const task=data.powerUps[0];
  const powerUps=[{...task,example:{before:task.yourLine,after:'A new line.'}},task,
    {...task,nowYou:'Something else.',yourLine:'A different story.'}];
  const m=buildMission({...data,powerUps,wordBoost:null,errorTotals:null},details);
  assert.equal(m.tasks.filter(t=>t.kind==='power').length,1);
  assert.equal(m.tasks[0].before,undefined);
  assert.equal(narration(m,0).id,null);
  const html=challenge({tasks:m.tasks,skill:0,ownTurn:false,state:fresh(),pet:{id:'fox'},btn:()=>''});
  assert.doesNotMatch(html,/A new line/);
});

test('three distinct valid power-ups survive a long assignment, secondary checks honour age',()=>{
  const pieces=['We waited.','The moon rose.','I waved.'];
  const powerUps=pieces.map((line,i)=>({skill:'Setting',nowYou:'Task '+(i+1),yourLine:line}));
  const response={...data,powerUps,errorTotals:{speech:1},wordBoost:{challenge:[{word:'waved',sentence:pieces[2]}]}};
  const args={...details,draft:pieces.join(' ')};
  assert.deepEqual(buildMission(response,args).tasks.map(t=>t.key),['power1','power2','power3','word1','edit2']);
  assert.deepEqual(buildMission(response,{...args,year:1}).tasks.map(t=>t.key),['power1','power2','power3','edit2']);
});

test('spelling words must appear in the writing, pass service limits and keep the target off screen',()=>{
  const m=buildMission({...data,spellingStatus:'words',spellingWords:[
    {wrote:'there',correct:'their',sentence:'I saw there boat.'},
    {wrote:'beech',correct:'x'.repeat(31),sentence:'At the beech.'},
    {wrote:'beech',correct:'beach',kind:'unknown',sentence:'At the beech.'},
    {wrote:'beech',correct:'beach',sentence:'At the beech.'}
  ]},{...details,draft:'At the beech.'});
  const task=m.tasks[0];
  assert.equal(task.kind,'spelling');
  assert.deepEqual(checkRequest(task,'bech',8,3),{yearLevel:3,spellingCheck:{
    wrote:'beech',correct:'beach',sentence:'At the beech.',kind:'sounds',attempt:'bech',tryNumber:3}});
  const html=challenge({tasks:m.tasks,skill:0,ownTurn:false,state:fresh(),pet:{},btn:()=>''});
  assert.doesNotMatch(html,/beach/i);
  assert.doesNotMatch(narration(m,0).lines.join(' '),/beach/i);
  assert.deepEqual(judgement(task,{verdict:'right'}),{ok:true});
  assert.ok(!judgement(task,{verdict:'try_again'}).ok);
  assert.throws(()=>judgement(task,{verdict:'yes'}));
  assert.equal(validSpelling('isn’t'),true);
  assert.equal(validSpelling('a b'),false);
  assert.equal(validSpelling('a'.repeat(31)),false);
  assert.equal(validSynonym('open-minded'),true);
  assert.equal(validSynonym('big 22'),false);
});

test('a synonym check gets the one sentence only and no unsupported success',()=>{
  const task=buildMission(data,details).tasks[1];
  const request=checkRequest(task,'enjoyed',1,3);
  assert.deepEqual(request,{yearLevel:3,synonymCheck:{word:'had',attempt:'enjoyed',sentence:task.line}});
  assert.deepEqual(judgement(task,{verdict:'yes'}),{ok:true});
  assert.doesNotMatch(judgement(task,{verdict:'close',note:'Type enjoyed.'}).message,/enjoyed/);
  assert.throws(()=>judgement(task,null));
  assert.throws(()=>checkRequest({kind:'review'},'ok',1,1));
});

test('transcript review retains exact edits and rejects unclear words',()=>{
  const result=pageReading({transcript:'We saw a\nkitten.',verification:'checked',pitchYear:3});
  assert.equal(result.copy,'We saw a kitten.');
  assert.equal(result.verified,true);
  assert.equal(collectDraft([{copy:'We saw a\nkitten.'},{copy:'It was soft.'}]),'We saw a\nkitten.\n\nIt was soft.');
  assert.throws(()=>pageReading({transcript:' '}),/No writing/);
  assert.throws(()=>collectDraft([{copy:'Here is [unclear].'}]),/Replace/);
  assert.throws(()=>collectDraft([{copy:'a'.repeat(20001)}]),/20,000/);
  assert.throws(()=>collectDraft([{copy:'First.'},{copy:' '}]),/each page/);
});

test('page limits are atomic and only unread pages are sent on a subsequent pass',async()=>{
  const abort=new AbortController();
  await assert.rejects(addPages([{},{}],1,abort.signal),/two pages/);
  const first={image:'image1',copy:'A corrected line.',manual:true};
  const second={image:'image2',manual:true};
  const calls=[];
  const feedback=async payload=>{calls.push(payload);return {transcript:'Another line.'}};
  const pages=await readPages([first,second],3,feedback,abort.signal,()=>{});
  assert.deepEqual(calls,[{images:['image2'],yearLevel:3}]);
  assert.equal(pages[0].copy,first.copy);
  assert.equal(pages[1].copy,'Another line.');
  abort.abort();
  await assert.rejects(readPages([second],3,feedback,abort.signal,()=>{}));
  assert.equal(calls.length,1);
});

test('V5 storage allowlists character points and settings, isolated from sample records',t=>{
  const map=new Map();
  globalThis.localStorage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
  t.after(()=>{delete globalThis.localStorage});
  const state={...fresh(),checked:true,power1:true,power3:true,draft:'Private note',image:'page bytes'};
  state.points.fox=8;
  state.points.draft='Do not store';
  state.saved[1]=['checked'];
  assert.deepEqual(Object.keys(teamOnly(state)).sort(),['calm','kid','pet','points']);
  assert.equal(save(state),'');
  assert.equal(map.size,1);
  assert.doesNotMatch([...map.values()][0],/draft|Private note|image|power|saved|Do not store/i);
  assert.equal(load().state.checked,false);
  assert.equal(load().state.points.fox,8);
  const raw={...state,points:{...state.points,fox:999}};
  assert.equal(teamOnly(raw),null);
});

test('the public entry offers Year 1–6, three text types and photos without a sample or automatic submission',()=>{
  const html=welcome();
  assert.equal((yearPage(0,false).match(/name="year"/g)||[]).length,6);
  assert.doesNotMatch(html,/name="year"/);
  assert.equal((html.match(/name="genre"/g)||[]).length,3);
  assert.match(html,/Take a photo/);
  assert.match(html,/capture="environment"/);
  assert.match(html,/Choose a photo or PDF/);
  assert.doesNotMatch(html,/sample|multiple choice|checked|8 steps|80 XP/i);
  assert.match(html,/Finish your mission to earn up to <strong>100 XP<\/strong>\./);
  assert.equal(feedbackURL(new URL('https://wesdlpteam.github.io/writing-sidekick/preview-v5/')),'https://writing-sidekick.vercel.app/api/feedback');
  assert.equal(feedbackURL(new URL('https://writing-sidekick.vercel.app/preview-v5/')),'/api/feedback');
  assert.throws(()=>feedbackURL(new URL('https://example.invalid/preview-v5/')));
});

test('previous public saves keep the team and XP without restoring any previous lesson',t=>{
  const previous={...fresh(),kid:'nova',pet:'owl',checked:true,power1:true,calm:true,piece:2,latest:2,saved:{1:['checked']}};
  previous.points.nova=18;
  globalThis.localStorage={getItem:()=>JSON.stringify(previous)};
  t.after(()=>{delete globalThis.localStorage});
  assert.deepEqual(load().state,{...fresh(),kid:'nova',pet:'owl',points:previous.points,calm:true});
});

test('spelling and synonyms show a blank Check field for every independent word, never the targets',()=>{
  const spellingWords=['frend','gardin','plae','sok','littel','katt'].map((wrote,i)=>({wrote,correct:['friend','garden','play','sock','little','cat'][i]}));
  const draft='A tiny fox crept slowly. '+spellingWords.map(s=>s.wrote).join(' ')+'.';
  const response={...data,spellingStatus:'words',spellingWords:[...spellingWords,spellingWords[1]],
    wordBoost:{challenge:['tiny','crept','slowly'].map(word=>({word,sentence:'A tiny fox crept slowly.'})),swaps:[{from:'tiny',to:['small','miniature']}]}};
  for(const year of [1,2,3,4,5,6]){
    const m=buildMission(response,{...details,year,draft});
    for(const kind of ['spelling','word']){
      const section=m.tasks.filter(t=>t.kind===kind);
      const html=challenge({tasks:m.tasks,skill:m.tasks.indexOf(section[0]),state:fresh(),btn:()=>''});
      const number=kind==='word'?(year===1?1:3):year<=2?3:5;
      assert.equal(section.length,number);
      assert.equal((html.match(/<input /g)||[]).length,year===1&&kind==='word'?0:number);
      assert.equal((html.match(/>Check<\/button>/g)||[]).length,year===1&&kind==='word'?0:number);
      assert.doesNotMatch(html,/friend|garden|small|miniature|little|type="radio"|<option|<datalist|\bvalue=/i);
      if(year>1||kind==='spelling')assert.match(html,/autocorrect="off".*spellcheck="false"/);
      if(year===1&&kind==='word')assert.match(html,/Say another word/);
    }
    const activityKeys=['checked',...m.tasks.map(t=>t.key)];
    const state=fresh();
    for(const key of activityKeys){
      assert.ok(claimActivity(state,1,key,m.tasks));
      assert.equal(claimActivity(state,1,key,m.tasks),null);
    }
    assert.ok(state.finished);
  }
});

test('the punctuation hunt keeps year-specific counts separate, including zero and missing counts',()=>{
  for(let year=1;year<=6;year++){
    const m=buildMission({...data,errorTotals:{capital_letters:0,full_stops:2,list_commas:1,apostrophes:null,speech:'3'}},{...details,year});
    const task=m.tasks.at(-1);
    assert.equal(task.kind,'review');
    assert.deepEqual(task.checks.map(c=>c.count),[0,2,1,null,null].slice(0,Math.min(year+1,5)));
    const html=challenge({tasks:m.tasks,skill:m.tasks.length-1,state:fresh(),btn:()=>''});
    assert.match(html,/None found/);
    assert.match(html,/2 to check/);
    assert.doesNotMatch(html,/<input|<option|type="radio"/);
    if(year>=3)assert.match(html,/Not available/);
    assert.equal(narration(m,m.tasks.length-1).lines.length,task.checks.length+1);
  }
});

test('the classroom API need not name a strength to supply a valid activity',()=>{
  const output={...data,criteria:Array.from({length:7},()=>({status:'next_step',nextStep:'Read the sentence aloud.'}))};
  const m=buildMission(output,details);
  assert.deepEqual(m.strengths,[]);
  assert.equal(m.tasks[0].name,'Name a place');
});

test('long clipped sentences keep spelling and synonym words in short windows',()=>{
  const draft='We went '+('up and over '.repeat(33))+'the hill with our dogg by the sunny wooden gate.';
  const m=buildMission({...data,spellingStatus:'words',spellingWords:[{wrote:'dogg',correct:'dog',sentence:draft.slice(0,200)}],
    wordBoost:{swaps:[{from:'sunny',to:['bright']}]},powerUps:[]},{...details,draft});
  assert.equal(m.tasks[0].word,'sunny');
  assert.equal(m.tasks[1].word,'dogg');
  for(const task of m.tasks.slice(0,2)){
    assert.ok(task.line.includes(task.word));
    assert.ok(task.line.length<200);
    assert.doesNotMatch(task.line,/\bdog\b|bright/);
  }
});

test('V5 assets resolve inside the right app on GitHub Pages and either Vercel path',()=>{
  const entry=readFileSync(new URL('../preview-v5/index.html',import.meta.url),'utf8');
  const base=entry.match(/<base href="([^"]+)"/)[1];
  const links=[...entry.matchAll(/(?:href|src)="([^"]+\.(?:css|js)(?:\?[^"]*)?)"/g)].map(m=>m[1]);
  assert.equal(links.length,6);
  const version=links.find(link=>link.startsWith('./app.js?v='))?.split('?v=')[1];
  assert.ok(version);
  for(const file of ['books.css','writing.css','lineup.css']) assert.ok(links.includes(file+'?v='+version));
  for(const origin of ['https://wesdlpteam.github.io/writing-sidekick/','https://writing-sidekick.vercel.app/']){
    const folder=origin+'preview-v5/';
    const paths=[folder,folder+'index.html'];
    if(origin.includes('vercel.app')) paths.push(folder.slice(0,-1));
    for(const path of paths){
      const resolved=new URL(base,path);
      assert.equal(resolved.href,folder);
      for(const asset of links) assert.ok(new URL(asset,resolved).href.startsWith(folder));
      assert.equal(new URL('../preview-v4/art/heroes/fox-stage1.png',resolved).href,origin+'preview-v4/art/heroes/fox-stage1.png');
    }
  }
});
test('praise shows its own evidence, independent of the first practice sentence',()=>{
  const mission=strength=>buildMission({...data,criteria:[{key:'cohesion',status:'strength',strength}]},details);
  for(const line of ["'After that' links your events in order.",'“After that” connects your ideas.']){
    const m=mission(line);
    assert.equal(m.strengths[0].focus,'After that');
    assert.equal(m.tasks[0].line,data.powerUps[0].yourLine);
  }
  assert.equal(mission('Your story is clear.').strengths[0].focus,'');
  assert.equal(mission('You wrote “Next morning”.').strengths[0].focus,'');
});
test('both books show up to three distinct strengths without mixed headlines or next steps',()=>{
  for(const year of [1,3,4,6]){
    const criteria=['cohesion','text_structure','audience','ideas'].map((key,i)=>({key,status:'strength',strength:'You did '+i+'.',nextStep:'Change this.'}));
    const m=buildMission({...data,criteria:[criteria[0],...criteria],headline:'Try another ending.'},{...details,year});
    assert.equal(m.strengths.length,3);
    assert.deepEqual(m.strengths.map(v=>v.message),['You did 0.','You did 1.','You did 2.']);
    assert.equal(m.strengths[0].label,year<4?'Joining ideas':'Linking ideas');
    assert.deepEqual(buildMission({...data,criteria:[],headline:'Try another ending.'},{...details,year}).strengths,[]);
    for(const ownTurn of [true,false]){
      const html=challenge({tasks:m.tasks,skill:0,ownTurn,state:fresh(),pet:{name:'Echo'},btn:()=>''});
      assert.ok(html.includes(m.tasks[0].line));
      assert.equal(html.includes('Another writer’s example'),!ownTurn);
    }
  }
});
