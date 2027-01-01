import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildMission} from '../preview-v5/mission.js';
import {fresh} from '../preview-v5/progress.js';
import {challenge} from '../preview-v5/lesson.js';
import {hearPage,hearWord} from '../preview-v5/narration.js';
import {editor,modeLine,beforeSending} from '../preview-v5/intake.js';
import {collectDraft} from '../preview-v5/pages.js';
import {createReader} from '../preview-v5/reader.js';

const lines=['We waited.','The moon rose.'];
const reply={criteria:[{key:'ideas',status:'strength',strength:'You show one big moment.'}],
  powerUps:[{skill:'Idea 1',nowYou:'Task 1',yourLine:lines[0]}],
  spellingStatus:'words',spellingWords:[{wrote:'frend',correct:'friend'},{wrote:'gardin',correct:'garden'}],errorTotals:{full_stops:2}};
const btn=(action,label)=>`<button data-do="${action}">${label}</button>`;
const mission=year=>buildMission(reply,{draft:lines.join(' ')+' frend gardin.',year,genre:'narrative'});
const card=(m,skill,ownTurn=false,state=fresh())=>
  challenge({tasks:m.tasks,skill,ownTurn,state,pet:{id:'fox',name:'Fox'},btn,year:m.year});
const buttons=html=>html.match(/<button[^>]*aria-label="Hear it"/g)?.length||0;

test('a writing job has one Hear it button, above the words it reads',()=>{
  for(const year of [1,2,3,6]) for(const own of [false,true,'stuck']){
    const html=card(mission(year),0,own);
    assert.equal(buttons(html),1);
    assert.match(html,/data-do="hear:power1"/);
    assert.ok(html.indexOf('hear:power1')<html.indexOf('data-read="original"'));
  }
});

test('every spelling card has its own Hear it button, and it says only the word',()=>{
  const m=mission(3),at=m.tasks.findIndex(t=>t.kind==='spelling'),html=card(m,at);
  assert.equal(buttons(html),2);
  assert.match(html,/data-do="hear:spell1".*data-do="hear:spell2"/s);
  assert.deepEqual(hearWord(m.tasks[at]),{id:null,lines:['friend']});
  assert.doesNotMatch(html,/friend/,'the page never shows the word');
});

test('Check the words has one Hear it button for each page, and reads what is typed now',()=>{
  const pages=[{copy:'We waited.',image:'a',verified:true},{copy:'The moon rose.',image:'b',verified:true}];
  const html=editor(pages);
  assert.equal(buttons(html),2);
  assert.match(html,/data-action="hear-0".*id="copy-0".*data-action="hear-1".*id="copy-1"/s);
  pages[0].copy='We [unclear] all night';
  assert.deepEqual(hearPage(pages[0]),{id:null,lines:["We (a word we couldn't read) all night"]});
  assert.deepEqual(hearPage({copy:'  '}).lines,[]);
});

test('with no English voice, Hear it says so and the job can still be done',t=>{
  const utterances=[];
  let voices=[];
  globalThis.localStorage={getItem:()=>null};
  globalThis.window={addEventListener(){},SpeechSynthesisUtterance:class{constructor(words){this.text=words}},
    speechSynthesis:{getVoices:()=>voices,speak:s=>utterances.push(s),cancel(){}}};
  globalThis.document={addEventListener(){}};
  t.after(()=>{delete globalThis.window;delete globalThis.document;delete globalThis.localStorage});
  const far={textContent:''},near={textContent:'',matches:s=>s==='.voice-note'};
  const button={textContent:'▷ Hear it',ariaLabel:'Hear it',dataset:{},nextElementSibling:near,
    closest:()=>({querySelector:s=>s==='.voice-note'?far:null}),removeAttribute(name){if(name==='data-speaking') delete this.dataset.speaking}};
  const reader=createReader();
  reader.play(button,{id:null,lines:['friend']});
  assert.equal(near.textContent,'This iPad has no English voice yet. Ask a friend or your teacher to read it with you.');
  assert.equal(far.textContent,'','the message sits beside the button that was tapped');
  assert.deepEqual([button.textContent,button.ariaLabel,button.dataset.speaking],['▷ Hear it','Hear it',undefined]);
  assert.match(card(mission(3),0,true),/data-do="try"/);

  voices=[{name:'Catherine',lang:'en-AU',localService:true}];
  reader.play(button,{id:null,lines:['friend']});
  assert.equal(near.textContent,'');
  assert.deepEqual(utterances.map(u=>u.text),['friend']);
  assert.equal(button.ariaLabel,'Stop');
  utterances[0].onerror();
  assert.equal(near.textContent,'Audio unavailable. Check the English voices on this device.');
});

test('the check page uses words a Year 1 or 2 child can read, and says when to look harder',()=>{
  const page=verified=>[{image:'data:,',copy:'The fox ran.',verified}];
  for(const year of [1,2]){
    const html=editor(page(true),{year});
    assert.match(html,/Are these the words you wrote\?/);
    assert.doesNotMatch(html,/Compare|original|punctuation/);
  }
  assert.match(editor(page(true),{year:3}),/Compare these words with your page/);
  assert.match(editor(page(false),{year:1}),/We’re less sure about this page\. Check every word\./);
  assert.doesNotMatch(editor(page(true),{year:1}),/less sure/);
});
test('the kind of writing keeps the name the child tapped',()=>{
  assert.equal(modeLine(1,'recount'),'Year 1 · Something that happened');
  assert.equal(modeLine(2,'report'),'Year 2 · Facts');
  assert.equal(modeLine(5,'report'),'Year 5 · Informative');
});
test('the tick box answers the question a Year 1 or 2 child was asked',()=>{
  const page=[{image:'data:,',copy:'The fox ran.',verified:true}];
  for(const year of [1,2]) assert.match(editor(page,{year}),/<span>Yes, these are the words I wrote\.<\/span>/);
  assert.match(editor(page,{year:3}),/I’ve checked the words against my writing\./);
  assert.equal(beforeSending({year:1,checked:false}),'Check the words first. Then tick the box.');
  assert.equal(beforeSending({year:4,checked:false}),'Check the words against your page, then tick the box.');
});
test('an empty box says which page it is and what to do',()=>{
  assert.throws(()=>collectDraft([{copy:' '}]),{message:'The box is empty. Type the words from your page.'});
  assert.throws(()=>collectDraft([{copy:'We ran.'},{copy:''},{copy:'We hid.'}]),{message:'Page 2 is empty. Type the words from that page, or go back to your photos and remove it.'});
  assert.equal(collectDraft([{copy:'We ran.'}]),'We ran.');
});
