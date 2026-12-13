import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {partnerships,illustration,levels,restoreBooks} from '../preview-v5/books.js';
import {lineup} from '../preview-v5/lineup.js';
import {partners,stages} from '../preview-v5/library.js';

test('Each senior team has two independent figures, five growth steps and separate cinematic replays',()=>{
  for(const p of partnerships){
    let previous=0;
    for(const [i,score] of levels.entries()){
      const n=i+1, html=lineup(p,n,true);
      assert.equal((html.match(/data-greet=/g)||[]).length,2);
      for(const role of ['hero','pet']){
        const src='art/partners/'+p.id+'-'+role+'.webp';
        assert.ok(html.includes(src));
        assert.ok(existsSync(new URL('../preview-v5/'+src,import.meta.url)));
      }
      const size=Number(html.match(/--size:([.\d]+)/)[1]);
      assert.ok(size>previous&&size<=1);
      previous=size;
      const b=restoreBooks({year:5,current:p.id,recruits:[p.id],scores:{[p.id]:score}});
      assert.ok(partners(b,false).includes(lineup(p,n)));
      assert.ok(!lineup(p,n).includes('<button'));
      assert.ok(stages(b,p).includes(illustration(p,n)));
      assert.equal(stages(b,p).match(/data-do="replay:/g).length,n);
    }
  }
});
