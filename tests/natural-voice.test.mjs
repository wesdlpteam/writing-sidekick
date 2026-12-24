import test from 'node:test';
import assert from 'node:assert/strict';
import {chunksOf,naturalVoice,speakURL} from '../preview-v5/natural-voice.js';
import {createReader} from '../preview-v5/reader.js';

const tick=()=>new Promise(resolve=>setTimeout(resolve,5));

test('only the two school addresses and a local copy can ask for the voice',()=>{
  assert.equal(speakURL({origin:'https://wesdlpteam.github.io',hostname:'wesdlpteam.github.io'}),'https://writing-sidekick.vercel.app/api/speak');
  assert.equal(speakURL({origin:'http://localhost:4173',hostname:'localhost'}),'/api/speak');
  assert.equal(speakURL({origin:'https://example.com',hostname:'example.com'}),'');
});

test('sentences from one line are joined, lines stay apart and long pages are split',()=>{
  const parts=[{text:'One.',index:0},{text:'Two.',index:0},{text:'Three.',index:1}];
  assert.deepEqual(chunksOf(parts),[{text:'One. Two.',index:0,from:0},{text:'Three.',index:1,from:2}]);
  assert.equal(chunksOf(Array.from({length:4},()=>({text:'x'.repeat(150),index:0}))).length,2);
});

test('the same words are paid for once, and clearing the writing forgets them',async()=>{
  let calls=0;
  const voice=naturalVoice({url:'/api/speak',fetcher:async()=>{calls++;return new Response('sound')}});
  const {signal}=new AbortController();
  const src=await voice.get('Hello.',signal);
  assert.equal(await voice.get('Hello.',signal),src);
  assert.equal(calls,1);
  voice.clear();
  await voice.get('Hello.',signal);
  assert.equal(calls,2);
  voice.clear();
});

test('words still loading when the writing is cleared are not kept',async()=>{
  let release;
  const voice=naturalVoice({url:'/x',fetcher:()=>new Promise(r=>{release=()=>r(new Response('sound'))})});
  const waiting=voice.get('Mine.',new AbortController().signal);
  voice.clear();release();
  await assert.rejects(waiting);
});

test('a switched-off voice is asked once, a slow one is given up on',async()=>{
  const off=naturalVoice({url:'/x',fetcher:async()=>new Response('{}',{status:410})});
  await assert.rejects(off.get('Hi.',new AbortController().signal));
  assert.equal(off.ready,false);
  const slow=naturalVoice({url:'/x',wait:10,fetcher:(u,{signal})=>new Promise((_,no)=>signal.addEventListener('abort',()=>no(Error('late'))))});
  await assert.rejects(slow.get('Hi.',new AbortController().signal));
  assert.equal(slow.ready,true);
});

function room(t,{voices=[{name:'Catherine',lang:'en-AU',localService:true}],settings='{}'}={}){
  const spoken=[],players=[];
  globalThis.localStorage={getItem:()=>settings,setItem(){}};
  globalThis.window={addEventListener(){},Audio:class{
    constructor(){players.push(this);this.played=[]}
    async play(){this.played.push(this.src)} pause(){} removeAttribute(){} load(){}
  },SpeechSynthesisUtterance:class{constructor(words){this.text=words}},
  speechSynthesis:{getVoices:()=>voices,speak:s=>spoken.push(s),cancel(){}}};
  globalThis.document={addEventListener(){}};
  t.after(()=>{delete globalThis.window;delete globalThis.document;delete globalThis.localStorage});
  const note={textContent:'',matches:()=>true};
  const button={textContent:'Hear it',ariaLabel:'Hear it',dataset:{},nextElementSibling:note,
    closest:()=>({querySelector:()=>null}),removeAttribute(){}};
  return {note,button,players,aloud:()=>spoken.filter(s=>s.volume!==0).map(s=>s.text)};
}
const script={id:null,lines:['First line.','Second line.','Third line.']};

test('Hear it plays each line in the natural voice and never speaks over it',async t=>{
  const {note,button,players,aloud}=room(t),asked=[];
  const reader=createReader({ready:true,get:async text=>{asked.push(text);return 'blob:'+text},clear(){}});
  reader.play(button,script);
  assert.match(note.textContent,/Getting the voice ready/);
  await tick();
  const [player]=players;
  for(const line of script.lines){
    assert.equal(player.src,'blob:'+line);
    player.onplaying();
    assert.equal(note.textContent,'');
    player.onended?.();
    await tick();
  }
  assert.equal(button.ariaLabel,'Hear it','finished');
  assert.deepEqual([...new Set(asked)],script.lines);
  assert.deepEqual(aloud(),[]);
});

test('if the natural voice stops part way, the iPad carries on from that line',async t=>{
  const {button,players,aloud}=room(t);
  const reader=createReader({ready:true,get:async text=>{if(text.startsWith('Second')) throw Error('down');return 'blob:'+text},clear(){}});
  reader.play(button,script);
  await tick();
  players[0].onplaying();players[0].onended();
  await tick();
  assert.deepEqual(aloud(),['Second line.','Third line.']);
  reader.stop();
});

test('Stop while the voice is loading stays stopped',async t=>{
  const {button,players,aloud}=room(t);
  let release;
  const reader=createReader({ready:true,get:()=>new Promise((_,no)=>{release=()=>no(Error('stopped'))}),clear(){}});
  reader.play(button,script);
  reader.play(button,script);
  release();await tick();
  assert.deepEqual(aloud(),[]);
  assert.equal(players[0].played.length,1,'only the silence');
});

test('with no voice at all, the recording still plays',async t=>{
  const {button,players}=room(t,{voices:[]});
  const reader=createReader({ready:true,get:async()=>{throw Error('down')},clear(){}});
  reader.play(button,{...script,fallback:'complete'});
  await tick();
  assert.match(players.at(-1).src,/voice\/complete\.mp3$/);
  reader.stop();
});

test('a line already on its way is not asked for twice',async()=>{
  let calls=0;
  const voice=naturalVoice({url:'/x',fetcher:async()=>{calls++;await tick();return new Response('sound')}});
  const {signal}=new AbortController();
  await Promise.all([voice.get('Hi.',signal),voice.get('Hi.',signal)]);
  assert.equal(calls,1);
  voice.clear();
});

test('a phone number in a long page is blanked before the page is split',async t=>{
  const {button,players}=room(t),asked=[];
  for(const pad of [185,190,195,385,390,395]){
    const reader=createReader({ready:true,get:async text=>{asked.push(text);return 'blob:'+asked.length},clear(){}});
    reader.play(button,{id:null,lines:['x'.repeat(pad-20)+' and then it was 0412 345 678 so we rang']});
    await tick();
    for(let i=0;i<4&&players.at(-1).onended;i++){players.at(-1).onplaying?.();players.at(-1).onended?.();await tick()}
    reader.stop();
  }
  assert.doesNotMatch(asked.join('|'),/0412|345|678/);
});

test('stopping while it loads clears the loading message',t=>{
  const {button,note}=room(t);
  const reader=createReader({ready:true,get:()=>new Promise(()=>{}),clear(){}});
  reader.play(button,script);
  reader.stop();
  assert.equal(note.textContent,'');
});

test('an old voice choice saved on an iPad does not keep it on the robotic voice',async t=>{
  const {button,players,aloud}=room(t,{settings:'{"device":true}'});
  createReader({ready:true,get:async text=>'blob:'+text,clear(){}}).play(button,script);
  await tick();
  assert.equal(players[0].src,'blob:First line.');
  assert.deepEqual(aloud(),[]);
});

test('characters can be listened to with either voice, and not with neither',t=>{
  room(t,{voices:[]});
  assert.equal(createReader({ready:true,clear(){}}).options().canListen,true);
  assert.equal(createReader({ready:false,clear(){}}).options().canListen,false);
  room(t);
  assert.equal(createReader({ready:false,clear(){}}).options().canListen,true);
});
