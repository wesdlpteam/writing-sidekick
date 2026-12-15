import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {partnerships,illustration,levels,restoreBooks,panelArt} from '../preview-v5/books.js';
import {lineup} from '../preview-v5/lineup.js';
import {partners,stages} from '../preview-v5/library.js';

function checkPanel(file){
  const data=readFileSync(new URL('../preview-v5/'+file,import.meta.url));
  assert.equal(data.toString('ascii',8,12),'WEBP');
  const extended=data.toString('ascii',12,16)==='VP8X';
  const width=extended?data.readUIntLE(24,3)+1:data.readUInt16LE(26)&0x3fff;
  const height=extended?data.readUIntLE(27,3)+1:data.readUInt16LE(28)&0x3fff;
  assert.ok(width>=750&&height>=500,file+' is too small for the spread');
  return createHash('sha256').update(data).digest('hex');
}

test('each senior pair gets its own setting and full-size illustration at every level',()=>{
  const worlds=new Set();
  for(const p of partnerships) for(let n=1;n<=levels.length;n++){
    const art='art/worlds/'+p.id+'-'+n+'.webp';
    for(const interactive of [true,false]) assert.ok(lineup(p,n,interactive).includes(art));
    worlds.add(checkPanel(art));
    worlds.add(checkPanel(panelArt(p.id,n)));
  }
  assert.equal(worlds.size,2*partnerships.length*levels.length);
});

test('Each senior team has two independent figures, five growth steps and separate cinematic replays',()=>{
  const seen=new Set();
  for(const p of partnerships){
    let previous=0;
    for(const [i,score] of levels.entries()){
      const n=i+1, html=lineup(p,n,true);
      assert.ok(html.includes(`data-level="${n}"`));
      assert.equal((html.match(/data-greet=/g)||[]).length,2);
      for(const role of ['hero','pet']){
        const src='art/partners/'+p.id+'-'+role+'-'+n+'.webp';
        assert.ok(html.includes(src),src);
        const data=readFileSync(new URL('../preview-v5/'+src,import.meta.url));
        const hash=createHash('sha256').update(data).digest('hex');
        assert.equal(seen.has(hash),false,'Repeated artwork at '+src);
        seen.add(hash);
      }
      const size=Number(html.match(/--size:([.\d]+)/)[1]);
      assert.ok(size>previous&&size<=1);
      previous=size;
      const b=restoreBooks({year:5,current:p.id,recruits:[p.id],scores:{[p.id]:score}});
      assert.ok(partners(b,false).includes(lineup(p,n)));
      assert.ok(!lineup(p,n).includes('<button'));
      assert.ok(stages(b,p).includes(lineup(p,n)));
      assert.ok(illustration(p,n).includes('art/senior/'));
      assert.equal(stages(b,p).match(/data-do="replay:/g).length,n);
    }
  }
});
