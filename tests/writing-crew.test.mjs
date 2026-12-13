import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {roster} from '../preview-v5/roster.js';
import {records,reopen,removeRecord,actions,fresh,stage,paths,choose,team,complete,award,claimActivity,XP,restore,nextPiece} from '../preview-v5/progress.js';
import {save,load,key} from '../preview-v5/storage.js';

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
  award(s,1,'power1');
  assert.equal(s.power1,false);
  for(const action of ['checked','checked','power1','power1']){
    award(s,1,action);
    s=restore(JSON.parse(JSON.stringify(s)));
  }
  nextPiece(s);
  award(s,1,'checked');
  assert.equal(s.checked,false);
  for(const c of team(s)) assert.equal(s.points[c.id],2);
});
test('switching either teammate preserves independent progress',()=>{
  const s=fresh();
  award(s,1,'checked');
  choose(s,'crane');
  nextPiece(s);
  award(s,2,'checked');
  choose(s,'dragon');
  award(s,2,'power1');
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
      const evolved=award(s,s.piece,'checked');
      assert.equal(evolved.includes(c),paths[c.kind].includes(before+1));
      nextPiece(s);
    }
  }
  assert.ok(complete(s));
  assert.deepEqual(award(s,s.piece,'checked'),[]);
  assert.ok(restore(s));
});
test('simultaneous final forms',()=>{
  const s=fresh();
  for(const c of team(s)) s.points[c.id]=paths[c.kind][4]-1;
  assert.deepEqual(award(s,1,'checked'),team(s));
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

test('eight credits per piece, first pet reveal at three full pieces and hero at six',()=>{
  const s=fresh();
  for(let i=1;i<=6;i++){
    for(const action of actions){
      award(s,i,action);
      assert.deepEqual(award(s,i,action),[]);
    }
    assert.equal(s.points.fox,8*i);
    assert.equal(stage(s,team(s)[1]),1+Math.floor(i/3));
    assert.equal(stage(s,team(s)[0]),1+Math.floor(i/6));
    nextPiece(s);
  }
});
test('return to an older piece after reload, prevent duplicate credit and delete independently',()=>{
  let s=fresh();
  award(s,1,'checked');
  award(s,1,'power1');
  nextPiece(s);
  award(s,2,'checked');
  s=restore(JSON.parse(JSON.stringify(s)));
  reopen(s,1);
  assert.equal(s.power1,true);
  award(s,1,'power1');
  assert.equal(s.points.fox,3);
  award(s,1,'power2');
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


test("each mission pays 80 XP and completing both powers celebrates once, even across reloads",()=>{
  let s=fresh();
  assert.equal(claimActivity(s,1,'word1'),null);
  actions.forEach((action,i)=>{
    const prize=claimActivity(s,1,action);
    assert.equal(prize.total,(i+1)*10);
    assert.equal(prize.double,action==='power2');
    assert.equal(prize.finished,i===7);
    s=restore(JSON.parse(JSON.stringify(s)));
    assert.equal(claimActivity(s,1,action),null);
    for(const c of team(s)) assert.equal(s.points[c.id]*XP,prize.total);
  });
  nextPiece(s);reopen(s,1);
  assert.equal(claimActivity(s,1,'power2'),null);
});
test("XP and a double celebration can coincide with a real evolution",()=>{
  const s=fresh();
  for(const c of team(s)) s.points[c.id]=paths[c.kind][1]-3;
  claimActivity(s,1,'checked');
  claimActivity(s,1,'power1');
  const result=claimActivity(s,1,'power2');
  assert.ok(result.double);
  assert.deepEqual(result.evolved,team(s));
  assert.equal(result.total,30);
});
