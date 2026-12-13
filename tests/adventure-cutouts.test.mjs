import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {roster} from '../preview-v5/roster.js';
import {openings,cutoutMask} from '../preview-v5/cutouts.js';

test('each transparency guide fits its original illustration and stage',()=>{
  const forms=new Set(roster.flatMap(c=>c.forms.map((_,i)=>c.id+(i+1))));
  for(const [id,[width,height,...points]] of Object.entries(openings)){
    if(id.startsWith('hero-')) continue; // Alternate poses are only in the local workshop library.
    assert.ok(forms.has(id),id);
    const file=id.replace(/([1-5])$/,'-stage$1')+'.png';
    const data=readFileSync(new URL('../preview-v4/art/heroes/'+file,import.meta.url));
    assert.deepEqual([data.readUInt32BE(16),data.readUInt32BE(20)],[width,height],id);
    assert.ok(points.length>0&&points.length%2===0,id);
    for(let i=0;i<points.length;i++){
      assert.ok(Number.isInteger(points[i])&&points[i]>0&&points[i]<(i%2?height:width),id);
    }
  }
});

test('local gaps show the scene through both arms and preserve white details beyond the outline',()=>{
  const [w,h]=openings.fox5;
  const rgba=new Uint8ClampedArray(w*h*4);
  for(let i=3;i<rgba.length;i+=4) rgba[i]=255;
  const at=(x,y)=>y*w+x;
  const paint=(x,y,b=255)=>rgba.set([255,255,b,255],at(x,y)*4);
  paint(57,288);
  paint(163,245);
  paint(164,245);
  paint(165,245,215);
  paint(166,245,74);
  paint(167,245); // disconnected white fur
  const original=rgba.slice();
  const mask=cutoutMask('fox5',w,h,rgba);
  for(const index of [at(57,288),at(163,245),at(164,245)]) assert.equal(mask[index],255);
  assert.ok(mask[at(165,245)]>0 && mask[at(165,245)]<255);
  assert.equal(mask[at(166,245)],0);
  assert.equal(mask[at(167,245)],0);
  assert.deepEqual(rgba,original);
  assert.equal(cutoutMask('fox5',h,w,rgba)[at(163,245)],0,'ignore stale coordinates');
});

test('edge cleanup softens white fringe beside ink and leaves enclosed highlights alone',()=>{
  const rgba=new Uint8ClampedArray(7*7*4);
  for(let i=3;i<rgba.length;i+=4) rgba[i]=255;
  rgba.set([0,0,0,0],4*21);
  rgba.set([200,192,184,255],4*22);
  rgba.set([255,255,255,255],4*24);
  const mask=cutoutMask('penguin1',7,7,rgba);
  assert.ok(mask[22]>180);
  assert.equal(mask[23],0);
  assert.equal(mask[24],0);
});
