import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {roster} from '../preview-v5/roster.js';
import {trace,matchOutline,outlineAt,faceInward} from '../preview-v5/silhouette.js';
import {duration,phase,placement,revealAt} from '../preview-v5/evolution.js';

function figure(width){
  const pixels=new Uint8ClampedArray(100*120*4);
  for(let y=5;y<115;y++){
    for(let x=50-width;x<50+width;x++){
      if(x>45 && x<55 && y>12 && y<36) continue;
      pixels[4*(y*100+x)+3]=255;
    }
  }
  pixels[3]=255; // A sparkle separate from the body.
  return trace(100,120,pixels);
}

test('the silhouette keeps enclosed gaps, ignores stray flecks and handles missing ink',()=>{
  const {body,gaps}=figure(25);
  assert.equal(gaps.length,1);
  assert.ok(body.every(p=>p.x>-.22 && p.x<.22 && p.y>0 && p.y<1));
  assert.throws(()=>trace(25,35,new Uint8ClampedArray(25*35*4)),/contour/);
});

test('an actual intermediate outline grows from one shape to the next',()=>{
  const from=figure(18),to=figure(35);
  const path=matchOutline(from,to,'owl',1);
  const width=loop=>Math.max(...loop.map(p=>p.x))-Math.min(...loop.map(p=>p.x));
  const frames=[0,.3,.5,.7,1].map(t=>outlineAt(path,t));
  const widths=frames.map(([body])=>width(body));
  assert.ok(Math.abs(widths[0]-width(from.body))<1e-6);
  assert.ok(Math.abs(widths[4]-width(to.body))<1e-6);
  assert.ok(widths.slice(1).every((x,i)=>x>widths[i]));
  assert.equal(frames[0].length,2);
  assert.equal(frames[4].length,2);
  assert.equal(faceInward('fox',1),true);
  assert.equal(faceInward('spark',2),true);
  assert.equal(faceInward('spark',4),false);
});

test('a distinct silhouette holds at either end of the change, before the names appear',()=>{
  for(const i of [0,1]){
    assert.equal(phase(.2,i).dark,0);
    const old=phase(1.39,i);
    assert.equal(old.dark,1);
    assert.equal(old.change,0);
    const moving=phase(2.5,i);
    assert.ok(moving.change>.4&&moving.change<.6);
    assert.equal(moving.dark,1);
    assert.equal(moving.colour,0);
    const final=phase(revealAt-.1,i);
    assert.equal(final.change,1);
    assert.equal(final.colour,0);
    assert.equal(final.name,0);
    const hold=phase(duration-2,i);
    assert.equal(hold.name,1);
    assert.equal(hold.colour,1);
    assert.equal(hold.intro,0);
  }
});

test('the animation respects a small painting at both ends of an evolution',()=>{
  const actor={from:{ratio:1,art:{height:170}},to:{ratio:1.15,art:{height:262}}};
  for(let t=0;t<duration;t+=.05){
    const {size,p}=placement(actor,998,758,t,0,1);
    if(p.dark===0)assert.ok(size<=170);
    if(p.colour>0)assert.ok(size<=262);
  }
});

test('all 60 changes stay clear of the heading and share a waterline on wide and narrow stages',()=>{
  let count=0;
  for(const {id,forms,kind} of roster){
    const sizes=forms.map((_,i)=>{
      const data=readFileSync(new URL('../preview-v4/art/heroes/'+id+'-stage'+(i+1)+'.png',import.meta.url));
      return {ratio:data.readUInt32BE(16)/data.readUInt32BE(20)};
    });
    for(let i=1;i<sizes.length;i++){
      count++;
      const actor={from:sizes[i-1],to:sizes[i]};
      for(const [w,h] of [[998,758],[991,720],[368,501],[298,411],[761,334]]){
        for(let t=0;t<duration;t+=.08){
          const {x,y,size,ground,p}=placement(actor,w,h,t,kind==='kid'?0:1,2);
          assert.ok(ground>.71*h && ground<.81*h,id+' water');
          assert.ok(Math.abs(ground-.79*h)<.01);
          assert.ok(y>Math.max(.08*h,38) && y+size<.81*h,id+' margin');
          if(p.change===0||p.change===1){
            const half=size*(p.change?actor.to:actor.from).ratio/2;
            assert.ok(x>half && x+half<w && Math.abs(x-w/2)>half,id+' edge');
          }
        }
      }
    }
  }
  assert.equal(count,60);
});
