import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {roster} from '../preview-v5/roster.js';
import {records,reopen,removeRecord,actions,fresh,stage,paths,choose,team,complete,award,claimActivity,sharePoints,restore,nextPiece} from '../preview-v5/progress.js';
import {save,load,key} from '../preview-v5/storage.js';

// A plain list of jobs worth one point each keeps the saved-record tests simple.
const jobs=actions.map(key=>({key,kind:'power',points:1}));
const claim=(s,piece,key)=>award(s,piece,key,jobs);

test('five heroes and ten sidekicks with 75 existing images',()=>{
  assert.equal(roster.filter(c=>c.kind==='kid').length,5);
  assert.equal(roster.filter(c=>c.kind==='pet').length,10);
  assert.equal(new Set(roster.map(c=>c.id)).size,15);
  for(const c of roster){
    assert.equal(c.forms.length,5);
    c.forms.forEach((_,i)=>assert.ok(existsSync(new URL('../preview-v4/art/heroes/'+c.id+'-stage'+(i+1)+'.png',import.meta.url))));
  }
});
test('only one check and one reward per activity, even after reload',()=>{
  let s=fresh();
  claim(s,1,'power1');
  assert.equal(s.power1,false);
  for(const action of ['checked','checked','power1','power1']){
    claim(s,1,action);
    s=restore(JSON.parse(JSON.stringify(s)));
  }
  nextPiece(s);
  claim(s,1,'checked');
  assert.equal(s.checked,false);
  for(const c of team(s)) assert.equal(s.points[c.id],2);
});
test('switching either teammate preserves independent progress',()=>{
  const s=fresh();
  claim(s,1,'checked');
  choose(s,'crane');
  nextPiece(s);
  claim(s,2,'checked');
  choose(s,'dragon');
  claim(s,2,'power1');
  choose(s,'spark');
  assert.deepEqual([s.points.spark,s.points.fox,s.points.crane,s.points.dragon],[1,2,2,1]);
  assert.equal(s.kid,'spark');
});
test('each threshold reveals exactly once, then all 15 can finish',()=>{
  const s=fresh();
  for(const c of roster){
    choose(s,c.id);
    while(stage(s,c)<5){
      const before=s.points[c.id];
      const evolved=claim(s,s.piece,'checked');
      assert.equal(evolved.includes(c),paths[c.kind].includes(before+1));
      nextPiece(s);
    }
  }
  assert.ok(complete(s));
  assert.deepEqual(claim(s,s.piece,'checked'),[]);
  assert.ok(restore(s));
});
test('simultaneous final forms',()=>{
  const s=fresh();
  for(const c of team(s)) s.points[c.id]=paths[c.kind][4]-1;
  assert.deepEqual(claim(s,1,'checked'),team(s));
});
test('invalid profiles rejected, extra fields dropped',()=>{
  const s=fresh();
  assert.equal(restore({...s,kid:'fox'}),null);
  assert.equal(restore({...s,points:{}}),null);
  assert.deepEqual(restore({...s,writing:'private'}),s);
});
test('storage isolation and unavailable browser storage',()=>{
  const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const entries=new Map([['ws_hero_v1','prior']]);
  try{
    Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>entries.get(k),setItem:(k,v)=>entries.set(k,v)}});
    const s=fresh();
    choose(s,'crane');
    assert.equal(save(s),'');
    assert.deepEqual(load().state,s);
    assert.equal(entries.get('ws_hero_v1'),'prior');
    entries.set(key,'{');
    assert.ok(load().warning);
    Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw Error()}});
    assert.ok(save(s));
    assert.ok(load().warning);
  }finally{
    if(old) Object.defineProperty(globalThis,'localStorage',old);
    else delete globalThis.localStorage;
  }
});

test('eight credits per piece, the sidekick changes on pieces two and four and the hero on three',()=>{
  const s=fresh();
  for(let i=1;i<=6;i++){
    for(const action of actions){
      claim(s,i,action);
      assert.deepEqual(claim(s,i,action),[]);
    }
    assert.equal(s.points.fox,8*i);
    assert.equal(stage(s,team(s)[1]),[1,2,2,3,3,3][i-1]);
    assert.equal(stage(s,team(s)[0]),[1,1,2,2,2,2][i-1]);
    nextPiece(s);
  }
});
test('return to an older piece after reload, prevent duplicate credit and delete independently',()=>{
  let s=fresh();
  claim(s,1,'checked');
  claim(s,1,'power1');
  nextPiece(s);
  claim(s,2,'checked');
  s=restore(JSON.parse(JSON.stringify(s)));
  reopen(s,1);
  assert.equal(s.power1,true);
  claim(s,1,'power1');
  assert.equal(s.points.fox,3);
  claim(s,1,'power2');
  assert.deepEqual(records(s)[1],['checked','power1','power2']);
  nextPiece(s);
  assert.equal(s.piece,3);
  removeRecord(s,2);
  assert.deepEqual(Object.keys(records(s)),['1']);
  reopen(s,1);
  removeRecord(s,1);
  assert.deepEqual(records(s),{});
  assert.equal(s.points.fox,4);
  assert.equal(restore({...s,saved:{1:['checked','photo']}}),null);
});


test("an award already claimed is never paid again, even across reloads and reopened pieces",()=>{
  let s=fresh();
  actions.forEach((action,i)=>{
    claim(s,1,action);
    s=restore(JSON.parse(JSON.stringify(s)));
    assert.deepEqual(claim(s,1,action),[]);
    for(const c of team(s)) assert.equal(s.points[c.id],i+1);
  });
  nextPiece(s);reopen(s,1);
  claim(s,1,'power2');
  assert.equal(s.points.fox,actions.length);
});
test("XP and a double celebration can coincide with a real evolution",()=>{
  const s=fresh(),tasks=sharePoints([{kind:'power',key:'power1'},{kind:'review',key:'edit2'},{kind:'power',key:'power2',optional:true}]);
  for(const c of team(s)) s.points[c.id]=paths[c.kind][2]-11;
  for(const key of ['checked','power1','edit2']) assert.deepEqual(claimActivity(s,1,key,tasks).evolved,[]);
  const result=claimActivity(s,1,'power2',tasks);
  assert.ok(result.double);
  assert.deepEqual(result.evolved,team(s));
  assert.equal(result.total,120);
});
test("a new piece starts with no jobs left and no finished mission",()=>{
  const s={...fresh(),checked:true,left:['power1'],finished:true};
  nextPiece(s);
  assert.deepEqual([s.left,s.finished],[[],false]);
  assert.deepEqual(restore({...fresh(),left:['power1'],finished:true}),fresh());
});
