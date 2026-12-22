import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {active,credits,grow,calendar,needsYear,partnerships,selectPair,level,restoreBooks,saveBooks,loadBooks,yearPage} from '../preview-v5/books.js';
import {award,fresh} from '../preview-v5/progress.js';
import {archive,shelf} from '../preview-v5/library.js';

test('the opening shelf offers both books before asking for a year',()=>{
  const books=restoreBooks();
  const opening=shelf(books,fresh(),c=>c.name,true);
  assert.match(opening,/opening-shelf/);
  assert.match(opening,/<h1>My books<\/h1>/);
  assert.doesNotMatch(opening,/disabled|Year 0|My writing pages|type="radio"/);
  for(const [book,years] of [['junior',[1,2,3]],['senior',[4,5,6]]]){
    assert.ok(opening.includes(`data-do="${book}"`));
    const page=yearPage(0,false,book);
    assert.deepEqual([...page.matchAll(/name="year" value="(\d)"/g)].map(m=>Number(m[1])),years);
    assert.match(page,/data-do="back-books"/);
    assert.doesNotMatch(page,/checked|cancel-year/);
    assert.doesNotMatch(yearPage(book==='junior'?4:3,false,book),/ checked/);
    assert.match(yearPage(years[0],false,book),/required checked/);
  }
});

test('the year picker offers all six illustrated years outside a specific book',()=>{
  const first=yearPage(0,false);
  assert.ok(first.includes('Writing-Sidekick-Logo.webp" alt="Writing Sidekick"'));
  assert.doesNotMatch(first,/checked|cancel-year/);
  const books=[...first.matchAll(/<label>([\s\S]*?)<\/label>/g)];
  assert.equal(books.length,6);
  for(const [i,[book]] of books.entries()){
    const year=i+1;
    assert.ok(book.includes(`type="radio" name="year" value="${year}" required`));
    assert.ok(book.includes(`>Year ${year}<`));
    assert.ok(book.includes(`year-${year}.webp`));
    const change=yearPage(year,true);
    assert.ok(change.includes(`value="${year}" required checked`));
    assert.equal(change.match(/ checked/g).length,1);
    assert.ok(change.includes('data-do="cancel-year"'));
  }
  for(const [,src] of first.matchAll(/<img [^>]*src="([^"]+)"/g)){
    assert.ok(existsSync(new URL('../preview-v5/'+src,import.meta.url)),src);
  }
});

test('annual confirmation, legacy junior history and two independent collections',t=>{
  globalThis.localStorage={getItem:k=>k==='legacy'?'{}':null};
  t.after(()=>delete globalThis.localStorage);
  const b=loadBooks('legacy');
  assert.ok(b.junior&&needsYear(b));
  const s={...fresh(),books:b};
  b.year=3;
  b.confirmed=calendar();
  assert.ok(!needsYear(b));
  award(s,1,'checked',[]);
  assert.equal(s.points.spark,1);
  assert.equal(selectPair(b,partnerships[0]),false);
  b.year=4;
  selectPair(b,partnerships[0]);
  award({...fresh(),books:b},1,'checked',[]);
  b.year=6;
  const copy=structuredClone(s);
  assert.match(archive(s,()=>''),/10 XP/);
  assert.match(shelf(b,s,()=>''),/Kai/);
  assert.deepEqual(s,copy);
  assert.equal(b.scores.kai,1);
  assert.ok(needsYear({...b,confirmed:calendar()-1}));
  assert.ok(needsYear(restoreBooks({year:7,confirmed:calendar()})));
  assert.ok(saveBooks(b));
});

test('each writing pages button identifies its book, including before a partnership is chosen',()=>{
  const start=shelf(restoreBooks({year:4}),fresh(),()=>{throw Error('No past heroes')});
  assert.match(start,/data-do="junior" disabled/);
  assert.doesNotMatch(start,/data-do="(?:senior|pages:1)" disabled/);
  assert.match(start,/Choose my partnership/);
  for(const n of [1,2]){
    assert.ok(start.includes(`aria-labelledby="pages-${n} book-${n}"`));
    assert.ok(start.includes(`id="pages-${n}">My writing pages <span data-count="${n}"`));
    assert.ok(start.includes(`id="book-${n}"`));
  }
  const child=shelf(restoreBooks({year:3}),fresh(),c=>c.name);
  assert.match(child,/data-do="senior" disabled/);
  assert.match(child,/data-do="pages:2" disabled/);
  assert.match(child,/Opens in Year 4/);
});

test('book covers show the saved junior team and both current senior forms',()=>{
  const s={...fresh(),pet:'owl'};
  const b=restoreBooks({year:5,junior:true,current:'zara',scores:{zara:60}});
  const covers=shelf(b,s,c=>`<img alt="${c.id}">`);
  for(const id of ['spark','owl']) assert.ok(covers.includes(`alt="${id}"`));
  for(const role of ['hero','pet']) assert.ok(covers.includes(`zara-${role}-5.webp`));
  assert.match(covers,/Revisit my heroes/);
  assert.match(covers,/Continue with Zara & Ink/);
});

test('a senior award goes to the partnership, never to the junior team',()=>{
  const b=restoreBooks({year:4,current:'kai'}),s={...fresh(),books:b};
  award(s,1,'checked',[],2);
  assert.equal(b.scores.kai,2);
  assert.equal(s.points.fox,0);
});

test('each new level 3 unlocks one recruitment, and every team caps at 600 XP',()=>{
  const b=restoreBooks({year:4});
  assert.equal(selectPair(b,partnerships[5]),false);
  for(const p of partnerships){
    assert.ok(selectPair(b,p));
    for(let i=1;i<=61;i++){
      assert.equal(grow(b).length,[5,15,30,60].includes(i)?1:0);
      if(i===15&&p===partnerships[0]) assert.equal(credits(b),1);
    }
    assert.equal(level(b,p),5);
    assert.equal(b.scores[p.id],60);
    assert.equal(active(restoreBooks(b)),p);
  }
  assert.equal(credits(b),0);
  assert.deepEqual(restoreBooks({...b,writing:'private',draft:'private'}),b);
});

test('all twelve partnerships have five distinct files',()=>{
  assert.equal(new Set(partnerships.map(p=>p.id)).size,12);
  for(const p of partnerships) for(let n=1;n<=5;n++){
    assert.ok(existsSync(new URL('../preview-v5/art/senior/'+p.id+'-'+n+'.webp',import.meta.url)),p.id+' '+n);
  }
});

import {backup,inspectBackup,mergeProgress} from '../preview-v5/transfer.js';
import {reopen} from '../preview-v5/keepsake.js';

test('transfer keeps the current year, both recruits and higher XP without drafts',async()=>{
  const a=partnerships[5].id,b=partnerships[6].id;
  const old=restoreBooks({year:4,junior:true,scores:{kai:60},recruits:[a],current:a});
  const junior=fresh();
  junior.points.spark=4;
  const file=await backup([],old,{...junior,draft:'private'});
  assert.doesNotMatch(await file.text(),/private/);
  const incoming=await inspectBackup(file,[]);
  const current=restoreBooks({year:6,junior:true,recruits:[b],current:b,scores:{[b]:20}});
  const next=mergeProgress(fresh(),current,incoming);
  assert.equal(next.books.year,6);
  assert.equal(next.books.current,b);
  assert.deepEqual(next.books.recruits,[b,a]);
  assert.equal(next.books.scores.kai,60);
  assert.equal(next.books.scores[b],20);
  assert.equal(next.points.spark,4);
  await assert.rejects(inspectBackup(file.slice(0,-1),[]));
  await assert.rejects(inspectBackup(new Blob([file,'extra']),[]));
  await assert.rejects(reopen(file));
});

import {paginate} from '../preview-v5/edition.js';
import {readFileSync} from 'node:fs';

test('both editions keep the last team for each year and preserve sheet order',()=>{
  const entry=(year,date,count=1)=>({year,date,pages:Array(count).fill('scan')});
  const a=entry(3,2,2),b=entry(3,2),c=entry(4,1);
  const pages=paginate([c,a,b]);
  assert.deepEqual(pages.map(p=>p.kind),['cover','contents','chapter','scan','scan','scan','chapter','scan']);
  assert.equal(pages[0].item,c);
  assert.equal(pages[2].item,b);
  assert.deepEqual(pages[1].rows.map(r=>r.leaf),[2,3,5,6,7]);
  assert.equal(pages[4].sheet,1);
  assert.equal(paginate([b]).length,4);
  assert.throws(()=>paginate([]));
  const longer=paginate([...Array.from({length:26},(_,i)=>entry(2,26-i)),c]);
  for(const [i,p] of longer.entries()){
    if(p.kind==='contents'){
      assert.ok(p.rows.length<=9);
      for(const row of p.rows) assert.equal(longer[row.leaf].index,i);
    }
  }
  assert.deepEqual(longer.filter(p=>p.kind==='scan'&&p.item.year===2).map(p=>p.item.date),Array.from({length:26},(_,i)=>i+1));
});

test('school homepage and V5 have matching assets and controls',()=>{
  const html=path=>readFileSync(new URL(path,import.meta.url),'utf8').split('<link rel="manifest"')[1];
  assert.ok(html('../index.html'));
  assert.equal(html('../index.html'),html('../preview-v5/index.html'));
  for(const size of [16,32,48]){
    const icon=`../icons/sidekick-${size}.png`;
    assert.ok(html('../index.html').includes(`rel="icon" type="image/png" sizes="${size}x${size}" href="${icon}"`));
    const png=readFileSync(new URL(icon,import.meta.url));
    assert.equal(png.readUInt32BE(16),size);
    assert.equal(png.readUInt32BE(20),size);
  }
});
