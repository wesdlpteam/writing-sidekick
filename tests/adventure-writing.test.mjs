import {yearPage} from '../preview-v5/books.js';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {shortenLine,windowAround} from '../api/feedback.js';
import {teamOnly,load,save} from '../preview-v5/storage.js';
import {buildMission,changedWords,checkRequest,genreChoices,genres,judgement,shortCheck,validSynonym} from '../preview-v5/mission.js';
import {validSpelling} from '../preview-v5/spelling-help.js';
import {pageReading,collectDraft,addPages,readPages} from '../preview-v5/pages.js';
import {fresh,claimActivity,MISSION} from '../preview-v5/progress.js';
import {challenge,nextExtra,taskTabs,wordInLine} from '../preview-v5/lesson.js';
import {feedbackURL,welcome} from '../preview-v5/writing.js';
import {narration} from '../preview-v5/narration.js';
import {validInfo} from '../preview-v5/transfer.js';

const draft='The waves were huge and I got dumped! After that we had fish and chips.';
const details={draft,year:4,genre:'narrative'};
const data={
  criteria:[{key:'ideas',status:'strength',strength:'You show one big moment.'}],
  powerUps:[{skill:'Name a place',yourLine:'The waves were huge and I got dumped!',nowYou:'Tell us where you were.',
    rule:'Name a place.',why:'The reader can picture the setting.',example:{before:'A kite dipped.',after:'A kite dipped over the dunes.'}}],
  wordBoost:{challenge:[{word:'had',sentence:'After that we had fish and chips.'}]},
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
  assert.deepEqual(buildMission({...data,powerUps:[],errorTotals:{full_stops:'2'}},details).tasks.at(-1).checks,[],'a count that is not a number is unknown');
  assert.equal(buildMission({...data,wordBoost:{challenge:[]},errorTotals:{},powerUps:[]},details),null);
  assert.equal(buildMission(data,{...details,draft:''}),null);
});

test('display ellipses retain the original checked words including curly punctuation',()=>{
  const draft='In the morning we walked slowly along the beach with our friends and played a quiet game of tag beside the beautiful water until we were tired.';
  const line=shortenLine(draft),snippet=windowAround(draft,'quiet');
  assert.ok(line.endsWith('…')&&snippet.startsWith('…')&&snippet.endsWith('…'));
  const m=buildMission({...data,errorTotals:{},powerUps:[{...data.powerUps[0],yourLine:line}],
    wordBoost:{challenge:[{word:'qui',sentence:snippet},{word:'quiet',sentence:snippet}]}},{...details,draft});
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

// A long, messy piece: three ideas, five spelling words, three synonyms and every count.
const pieces=['We waited.','The moon rose.','I waved.'];
const idea=(line,i)=>({skill:'Idea '+(i+1),nowYou:'Task '+(i+1),yourLine:line});
const misspelt=['frend','gardin','plae','sok','littel'];
const full={...data,powerUps:[idea(pieces[0],0)],morePowerUps:[idea(pieces[1],1),idea(pieces[2],2)],
  spellingStatus:'words',spellingWords:misspelt.map((wrote,i)=>({wrote,correct:['friend','garden','play','sock','little'][i]})),
  wordBoost:{challenge:['moon','waved','waited'].map(word=>({word,sentence:pieces.find(p=>p.includes(word))}))},
  errorTotals:{capital_letters:1,full_stops:5,list_commas:0,apostrophes:3,speech:0}};
const fullDraft=pieces.join(' ')+' '+misspelt.join(' ')+'.';
const words=n=>({...full,spellingWords:full.spellingWords.slice(0,n)});
const kinds=m=>m.tasks.map(t=>t.kind);

test('every mission is one writing job, up to three quick word jobs and one short check',()=>{
  for(const year of [1,2,3,4,5,6]){
    const m=buildMission(full,{...details,year,draft:fullDraft});
    assert.deepEqual(kinds(m),['power','spelling','spelling','spelling','review'],'Year '+year);
    assert.equal(m.tasks[0].key,'power1');
    assert.deepEqual(m.more.map(t=>[t.kind,t.name]),[['power','Idea 2'],['power','Idea 3']]);
    assert.equal(m.tasks.reduce((sum,t)=>sum+t.points,0),8,'the rest of the 10 points are the page check');
  }
  // An older reply with every idea in one list still gives one job.
  const {morePowerUps,...old}=full;
  const m=buildMission({...old,powerUps:[...old.powerUps,...morePowerUps]},{...details,draft:fullDraft});
  assert.equal(kinds(m).filter(kind=>kind==='power').length,1);
  assert.equal(m.more.length,2);
});

test('when the first idea quotes a line that is not in the writing, the next one is the job',()=>{
  const m=buildMission({...full,powerUps:[idea('I never wrote this.',0)]},{...details,draft:fullDraft});
  assert.deepEqual([m.tasks[0].key,m.tasks[0].name],['power1','Idea 2']);
  assert.deepEqual(m.more.map(t=>t.name),['Idea 3']);
});

test('from Year 3 a plain word the student wrote fills in when no tired word was found',()=>{
  const swaps=words=>({...full,spellingWords:[],wordBoost:{challenge:[],swaps:words.map(from=>({from,to:['another']}))}});
  const word=(data,year)=>buildMission(data,{...details,year,draft:fullDraft}).tasks.find(t=>t.kind==='word');
  for(const year of [3,4,5,6]) assert.equal(word(swaps(['moon']),year)?.word,'moon');
  assert.equal(word(swaps(['moon']),2),undefined,'never in Years 1 and 2');
  assert.equal(word(swaps(['volcano']),5),undefined,'only a word the student wrote');
  assert.equal(word({...full,spellingWords:[],wordBoost:{challenge:[{word:'waved',sentence:pieces.find(p=>p.includes('waved'))}],swaps:[{from:'moon',to:['another']}]}},5).word,'waved','the first choice still wins');
  const misspelt=full.spellingWords[0].wrote;
  assert.equal(word({...swaps([misspelt]),spellingWords:[full.spellingWords[0]]},5),undefined,'not a word that also has a spelling card');
});

test('from Year 4 a mission with nothing else to work on brings its second writing idea forward',()=>{
  const line=pieces[0],idea=n=>({skill:'Idea '+n,nowYou:'Task '+n,yourLine:line});
  const strong={...full,spellingWords:[],wordBoost:null,errorTotals:{},powerUps:[idea(1)],morePowerUps:[idea(2),idea(3)]};
  const build=(data,year)=>buildMission(data,{...details,year,draft:fullDraft});
  for(const year of [4,5,6]){
    const m=build(strong,year);
    assert.deepEqual(m.tasks.map(t=>[t.key,t.kind,t.points]),[['power1','power',4],['power2','power',2],['edit2','review',1]]);
    assert.ok(!m.tasks.some(t=>t.optional));
    assert.deepEqual(m.more.map(t=>t.name),['Idea 3']);
    const state=fresh();
    for(const key of ['checked','power1','power2','edit2']) claimActivity(state,1,key,m.tasks);
    assert.equal(state.finished,true);
    assert.equal(state.points[state.kid],MISSION,'worth the same as any other mission');
    assert.equal(nextExtra(m,state),null,'no third writing job is offered');
  }
  assert.deepEqual(kinds(build(strong,3)),['power','review'],'Years 1 to 3 keep one writing job');
  assert.deepEqual(kinds(build({...strong,morePowerUps:[]},5)),['power','review'],'nothing is made up');
  assert.deepEqual(kinds(build({...strong,wordBoost:{challenge:[],swaps:[{from:'moon',to:['another']}]}},5)),['power','word','review'],'a quick word job comes first');
});

test('a synonym joins only from Year 3, and only when there is room',()=>{
  const quick=(n,year)=>kinds(buildMission(words(n),{...details,year,draft:fullDraft})).slice(1,-1);
  assert.deepEqual(quick(1,3),['spelling','word']);
  assert.deepEqual(quick(1,2),['spelling']);
  assert.deepEqual(quick(2,4),['spelling','spelling','word']);
  assert.deepEqual(quick(3,4),['spelling','spelling','spelling']);
  const swaps={...words(0),wordBoost:{challenge:[],swaps:[{from:'moon',to:['crescent']}]}};
  assert.deepEqual(kinds(buildMission(swaps,{...details,year:1,draft:fullDraft})),['power','review'],'no spoken word job in Year 1');
});

test('praise answers the ideas first: one for Years 1 and 2, up to three after that',()=>{
  const criteria=[['cohesion','strength'],['audience','strength'],['vocabulary','strength'],['ideas','steady']]
    .map(([key,status])=>({key,status,strength:'Good '+key+'.'}));
  const keys=year=>buildMission({...full,criteria},{...details,year,draft:fullDraft}).strengths.map(s=>s.key);
  for(const year of [1,2]) assert.deepEqual(keys(year),['ideas']);
  for(const year of [3,6]) assert.deepEqual(keys(year),['ideas','cohesion','audience']);
  assert.deepEqual(buildMission({...full,criteria:criteria.slice(0,2)},{...details,year:1,draft:fullDraft}).strengths.map(s=>s.key),['cohesion']);
});

test('the short check: no numbers in Years 1 and 2, the one or two biggest kinds after that',()=>{
  const totals={capital_letters:1,full_stops:5,list_commas:0,apostrophes:3,speech:0};
  for(const year of [1,2]){
    for(const counts of [totals,{},null]) assert.deepEqual(shortCheck(year,counts).rows.map(r=>[r.key,r.count]),[['capital_letters',null],['full_stops',null]]);
    const m=buildMission(full,{...details,year,draft:fullDraft});
    const html=challenge({tasks:m.tasks,skill:m.tasks.length-1,state:fresh(),btn:()=>''});
    assert.doesNotMatch(html.replace(/<[^>]*>/g,''),/\d|Not available|None found|numbers/);
    assert.doesNotMatch(narration(m,m.tasks.length-1).lines.join(' '),/\d|unavailable/i);
  }
  assert.deepEqual(shortCheck(4,totals).rows.map(r=>[r.key,r.count]),[['full_stops',5],['apostrophes',3]]);
  const none={capital_letters:0,full_stops:0,list_commas:0,apostrophes:0,speech:0};
  assert.deepEqual(shortCheck(4,none),{rows:[],prompt:'We found nothing to fix. Read your writing aloud once to be sure.'});
  for(const unknown of [{},null,{...none,apostrophes:null}]) assert.deepEqual(shortCheck(4,unknown),{rows:[],prompt:'Read your writing aloud. Check capitals and full stops with a partner.'});
});

test('a recount works from the choice on the first screen to a restored backup',()=>{
  const m=buildMission(full,{...details,year:1,genre:'recount',draft:fullDraft});
  assert.equal(m.genre,'Year 1 · Something that happened');
  assert.equal(buildMission(full,{...details,year:4,genre:'recount',draft:fullDraft}).genre,'Year 4 · Recount');
  const page={id:'0'.repeat(36),year:1,genre:'recount',date:1,team:[['spark',1],['fox',1]]};
  assert.ok(validInfo(page));
  assert.ok(!validInfo({...page,genre:'diary'}));
});

test('Years 1 and 2 say it, then write it, under the name of the writing move',()=>{
  const btn=(action,label)=>`<button data-do="${action}">${label}</button>`;
  const own=year=>{const m=buildMission(full,{...details,year,draft:fullDraft});return challenge({tasks:m.tasks,skill:0,ownTurn:true,state:fresh(),pet:{id:'fox',name:'Ember'},btn,year})};
  for(const year of [1,2]){
    assert.match(own(year),/<h2>Idea 1<\/h2>/,'the heading stays the name of the move');
    assert.match(own(year),/<p data-read="how"><b>Say it, then write it\.<\/b><\/p>/);
    assert.match(own(year),/I said it and wrote it/);
    const m=buildMission(full,{...details,year,draft:fullDraft});
    assert.match(narration(m,0,{ownTurn:true}).lines.join(' '),/Task 1\. Say it, then write it\./);
  }
  assert.match(own(3),/I tried it in my book/);
  assert.doesNotMatch(own(3),/Say it, then write it/);
  const m=buildMission(full,{...details,draft:fullDraft});
  assert.match(taskTabs(m.tasks,0,fresh()),/Power-up<br>/);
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
  assert.throws(()=>checkRequest(task,'bech',3),'a spelling try never leaves the device');
  const html=challenge({tasks:m.tasks,skill:0,ownTurn:false,state:fresh(),pet:{},btn:()=>''});
  assert.doesNotMatch(html,/beach/i);
  // The word is spoken so the student can spell it. Only the page keeps it back.
  assert.equal(narration(m,0).id,null);
  assert.equal(narration(m,0).lines.join(' '),'The word is beach. Say it slowly, then type it.');
  assert.throws(()=>judgement(task,{verdict:'right'}));
  assert.equal(validSpelling('isn’t'),true);
  assert.equal(validSpelling('a b'),false);
  assert.equal(validSpelling('a'.repeat(31)),false);
  assert.equal(validSynonym('open-minded'),true);
  assert.equal(validSynonym('big 22'),false);
});

test('a sound-alike opens with its meaning, on the page and aloud',()=>{
  const draft='We packed there bags.';
  const m=buildMission({...data,spellingStatus:'words',spellingWords:[{wrote:'there',correct:'their',sentence:draft,kind:'sound_alike'}]},{...details,draft});
  const html=challenge({tasks:m.tasks,skill:0,state:fresh(),btn:()=>''});
  assert.match(html,/You need the word that means: belonging to them\./);
  assert.doesNotMatch(html,/their/i);
  assert.equal(narration(m,0).lines.join(' '),'The word is their. You need the word that means: belonging to them. Say it slowly, then type it.');
});

test('a synonym check gets the one sentence only and no unsupported success',()=>{
  const task=buildMission(data,details).tasks.find(t=>t.kind==='word');
  const request=checkRequest(task,'enjoyed',3);
  assert.deepEqual(request,{yearLevel:3,synonymCheck:{word:'had',attempt:'enjoyed',sentence:task.line}});
  assert.deepEqual(judgement(task,{verdict:'yes'}),{ok:true});
  assert.doesNotMatch(judgement(task,{verdict:'close',note:'Type enjoyed.'}).message,/enjoyed/);
  assert.throws(()=>judgement(task,null));
  assert.throws(()=>checkRequest({kind:'review'},'ok',1));
});

test('transcript review retains exact edits and rejects unclear words',()=>{
  const result=pageReading({transcript:'We saw a\nkitten.',verification:'checked',pitchYear:3});
  assert.equal(result.copy,'We saw a kitten.');
  assert.equal(result.verified,true);
  assert.equal(collectDraft([{copy:'We saw a\nkitten.'},{copy:'It was soft.'}]),'We saw a\nkitten.\n\nIt was soft.');
  assert.throws(()=>pageReading({transcript:' '}),/No writing/);
  assert.throws(()=>collectDraft([{copy:'Here is [unclear].'}]),/couldn’t read a word/);
  assert.equal(collectDraft([{copy:'Here is [unclear].'}],{allowUnclear:true}),'Here is [unclear].');
  assert.throws(()=>collectDraft([{copy:'a'.repeat(20001)}]),/20,000/);
  assert.throws(()=>collectDraft([{copy:'First.'},{copy:' '}]),/Page 2 is empty/);
});

test('page limits are atomic and only unread pages are sent on a subsequent pass',async()=>{
  const abort=new AbortController();
  await assert.rejects(addPages([{},{}],1,abort.signal),/four pages/);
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

test('the public entry offers Year 1–6, text types to suit the year and photos without a sample or automatic submission',()=>{
  const html=welcome();
  assert.equal((yearPage(0,false).match(/name="year"/g)||[]).length,6);
  assert.doesNotMatch(html,/name="year"/);
  assert.equal((html.match(/name="genre"/g)||[]).length,3);
  assert.deepEqual(genreChoices(4),[['narrative','Narrative'],['persuasive','Persuasive'],['report','Informative']]);
  for(const year of [1,2]){
    assert.deepEqual(genreChoices(year),[['recount','Something that happened'],['narrative','A story'],['persuasive','My opinion'],['report','Facts']]);
    const young=welcome({year});
    assert.equal((young.match(/name="genre"/g)||[]).length,4);
    for(const [,label] of genreChoices(year)) assert.ok(young.includes(label));
  }
  assert.equal((welcome({year:4}).match(/name="genre"/g)||[]).length,3);
  assert.equal(genres.recount,'Recount');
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
    const short=buildMission({...response,spellingWords:spellingWords.slice(0,2)},{...details,year,draft});
    for(const [mission,kind,number] of [[m,'spelling',3],...(year>=3?[[short,'word',1]]:[])]){
      const section=mission.tasks.filter(t=>t.kind===kind);
      const html=challenge({tasks:mission.tasks,skill:mission.tasks.indexOf(section[0]),state:fresh(),btn:()=>''});
      assert.equal(section.length,number);
      assert.equal((html.match(/<input /g)||[]).length,number);
      assert.equal((html.match(/>Check<\/button>/g)||[]).length,number);
      assert.doesNotMatch(html,/friend|garden|small|miniature|little|type="radio"|<option|<datalist|\bvalue=/i);
      assert.match(html,/autocorrect="off".*spellcheck="false"/);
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

test('the short check shows only the kinds with something to find, and never invents a count',()=>{
  for(let year=3;year<=6;year++){
    const m=buildMission({...data,errorTotals:{capital_letters:0,full_stops:2,list_commas:1,apostrophes:null,speech:'3'}},{...details,year});
    const task=m.tasks.at(-1);
    assert.equal(task.kind,'review');
    assert.deepEqual(task.checks.map(c=>[c.key,c.count]),[['full_stops',2],['list_commas',1]]);
    const html=challenge({tasks:m.tasks,skill:m.tasks.length-1,state:fresh(),btn:()=>''});
    assert.match(html,/2 to check/);
    assert.doesNotMatch(html,/<input|<option|type="radio"/);
    assert.doesNotMatch(html,/Not available|None found/);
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
    wordBoost:{challenge:[{word:'sunny',sentence:draft}]},powerUps:[]},{...details,draft});
  assert.equal(m.tasks[0].word,'dogg');
  assert.equal(m.tasks[1].word,'sunny');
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
test('both books show distinct strengths, ideas first, without mixed headlines or next steps',()=>{
  for(const year of [1,3,4,6]){
    const criteria=['cohesion','text_structure','audience','ideas'].map((key,i)=>({key,status:'strength',strength:'You did '+i+'.',nextStep:'Change this.'}));
    const m=buildMission({...data,criteria:[criteria[0],...criteria],headline:'Try another ending.'},{...details,year});
    assert.deepEqual(m.strengths.map(v=>v.message),['You did 3.','You did 0.','You did 1.'].slice(0,year<=2?1:3));
    if(year>2) assert.equal(m.strengths[1].label,year<4?'Joining ideas':'Linking ideas');
    assert.deepEqual(buildMission({...data,criteria:[],headline:'Try another ending.'},{...details,year}).strengths,[]);
    for(const ownTurn of [true,false]){
      const html=challenge({tasks:m.tasks,skill:0,ownTurn,state:fresh(),pet:{name:'Echo'},btn:()=>''});
      assert.ok(html.includes(m.tasks[0].line));
      assert.equal(html.includes('Another writer’s example'),!ownTurn);
    }
  }
});

test('a spelling card never shows the answer to another card',()=>{
  const draft='My frend is at school. I like my skool. There dog is big.';
  const m=buildMission({...data,powerUps:[],spellingStatus:'words',spellingWords:[
    {wrote:'frend',correct:'friend',sentence:'My frend is at school.',kind:'sounds'},
    {wrote:'skool',correct:'school',sentence:'I like my skool.',kind:'sounds'}]},{draft,year:3,genre:'narrative'});
  assert.deepEqual(m.tasks.filter(t=>t.kind==='spelling').map(t=>[t.word,t.line]),[['frend',''],['skool','I like my skool.']]);
});

test('a synonym that is spelt wrong still counts, and the right spelling is shown',()=>{
  const task={kind:'word',word:'big'};
  const told="'Enormus' works well. It is spelt 'enormous'.";
  assert.deepEqual(judgement(task,{verdict:'yes',note:told},'enormus'),{ok:true,message:told});
  const shown='Great choice! Write it as "enormous".';
  assert.deepEqual(judgement(task,{verdict:'yes',note:shown},'enormus'),{ok:true,message:shown});
  for(const [attempt,note] of [['huje','Yes, huge fits.'],['hgue','Yes, huge fits.'],['inormous','Enormous fits well.']])
    assert.equal(judgement(task,{verdict:'yes',note},attempt).message,note);
  assert.deepEqual(judgement({kind:'word',word:'meal'},{verdict:'yes',note:'Good choice!'},'food'),{ok:true});
  // Nothing extra to read when there is nothing to fix.
  assert.deepEqual(judgement(task,{verdict:'yes',note:"'Enormous' means very big too."},'enormous'),{ok:true});
  assert.deepEqual(judgement(task,{verdict:'yes',note:'It means the same as big.'},'huge'),{ok:true});
});

test('"got" is only offered for a synonym where it means took or received',()=>{
  const pick=(sentence,swaps=[{from:'loud',to:['noisy']}])=>buildMission({...data,errorTotals:{},wordBoost:{challenge:[{word:'got',sentence}],swaps}},
    {...details,draft:draft+' '+sentence+' It was loud.'}).tasks.find(t=>t.kind==='word')?.word;
  assert.equal(pick('The girl got it.'),'got');
  assert.equal(pick('I got a new bike.'),'got');
  assert.equal(pick('The kite got stuck high in a gum tree.'),'loud');
  assert.equal(pick('Then we got up.'),'loud');
  assert.equal(pick('I got a bit scared.'),'loud');
  assert.equal(pick('I got a lot better.'),'loud');
  assert.equal(pick('I got a lot of presents.'),'got');
  assert.equal(pick('I got four stickers.'),'got');
  assert.equal(pick('We got home late.',[]),undefined);
});
