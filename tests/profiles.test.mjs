import test from 'node:test';
import assert from 'node:assert/strict';
import {levels,partnerArt,partnerships,restoreBooks} from '../preview-v5/books.js';
import {partners} from '../preview-v5/library.js';
import {lineup} from '../preview-v5/lineup.js';
import {juniorProfile,partnerProfile,voices} from '../preview-v5/profiles.js';
import {fresh,paths} from '../preview-v5/progress.js';
import {juniorArt,roster,thumbnail} from '../preview-v5/roster.js';

test('each writer and sidekick has a distinct personality and story starter',()=>{
  const names=[...roster.map(c=>c.name),...partnerships.flatMap(p=>[p.hero,p.pet])];
  assert.deepEqual(Object.keys(voices).sort(),names.sort());
  for(const name of names){
    const [story,question]=voices[name];
    assert.ok(story.includes(name)&&story.length>40,name);
    assert.ok(question.endsWith('?'),name);
  }
  assert.equal(new Set(Object.values(voices).flat()).size,names.length*2);
});

test('profiles show the earned form without changing progress or the current team',()=>{
  const state=fresh();
  for(const c of roster) for(const [i,points] of paths[c.kind].entries()){
    state.points[c.id]=points;
    const before=structuredClone(state);
    const member=juniorProfile(state,c);
    assert.equal(member.name,c.name);
    assert.equal(member.level,i+1);
    assert.equal(member.art,juniorArt(c.id,i+1));
    assert.deepEqual(state,before);
  }
  for(const p of partnerships) for(const [i,score] of levels.entries()){
    const book=restoreBooks({year:5,current:'kai',recruits:[p.id],scores:{[p.id]:score}});
    const before=structuredClone(book);
    const card=lineup(p,i+1,'profiles');
    assert.ok(partners(book,true).includes(card));
    assert.doesNotMatch(card,/data-do=|data-greet=/);
    for(const role of ['hero','pet']){
      const member=partnerProfile(book,p,role);
      assert.equal(member.name,p[role]);
      assert.equal(member.level,i+1);
      assert.equal(member.art,partnerArt(p.id,role,i+1));
      assert.equal(member.scene,`art/worlds/${p.id}-${i+1}.webp`);
      assert.ok(card.includes(thumbnail(member.art)));
      assert.ok(card.includes(`data-member="${p.id}" data-role="${role}"`));
      assert.ok(card.includes(`aria-label="Meet ${member.name}"`));
    }
    assert.deepEqual(book,before);
  }
});

test('prospective recruits can be met at level one before spending a recruitment credit',()=>{
  const book=restoreBooks({year:4,current:'kai',scores:{kai:levels[2]}});
  const html=partners(book,false);
  const ren=partnerships.find(p=>p.id==='ren');
  assert.ok(html.includes(lineup(ren,1,'profiles')));
  assert.ok(html.includes('data-do="duo:ren"'));
  assert.doesNotMatch(lineup(ren,1,'profiles'),/\bair\b/);
  assert.match(lineup(ren,2,'profiles'),/\bair\b/);
  assert.equal(partnerProfile(book,ren,'pet').level,1);
  assert.deepEqual(book.recruits,[]);
});
