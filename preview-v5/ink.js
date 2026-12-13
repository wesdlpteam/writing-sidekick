// All marks are drawn in CSS pixels. The clock belongs to motion.js, so the
// same drawings can be interrupted, resized or rendered with motion disabled.
const TAU = Math.PI * 2;
const gold = '#ffbf32', mint = '#56decb', cream = '#fff6cc';
const clamp = v => Math.max(0, Math.min(1, v));
const ease = t => 1 - (1 - clamp(t)) ** 3;
const pulse = t => Math.sin(Math.PI * clamp(t));
const noise = n => (Math.sin(n * 42.573 + 1) * 827.13) % 1 * .5 + .5;

export function glow(c, x, y, r, tint) {
  if (r <= 0) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, tint);
  g.addColorStop(1, tint.slice(0,7) + '00');
  c.fillStyle = g;
  c.fillRect(x-r, y-r, 2*r, 2*r);
}

function ring(c,x,y,r,colour,width,from=0,to=TAU) {
  if (r <= 0 || width <= 0) return;
  c.beginPath();
  c.arc(x,y,r,from,to);
  c.strokeStyle = colour;
  c.lineWidth = width;
  c.stroke();
}

export function star(c,x,y,r,colour,angle=0,points=4) {
  c.save();
  c.translate(x,y);
  c.rotate(angle);
  c.beginPath();
  for (let j=0;j<points*2;j++) {
    const a=j*Math.PI/points-Math.PI/2, d=j%2 ? r*(points===4 ? .24 : .48) : r;
    c.lineTo(d*Math.cos(a),d*Math.sin(a));
  }
  c.closePath();
  c.fillStyle=colour;
  c.fill();
  c.restore();
}

// A tapered brush with a narrow white core and a coloured edge. Its head
// moves along a parametric path, with the tail catching up after impact.
function stroke(c, path, t, width, colour, length=.42) {
  const end=clamp(t), start=clamp(t-length);
  if(start>=end) return;
  const points=Array.from({length:26},(_,i)=>path(start+(end-start)*i/25));
  c.save();
  c.lineCap='round';
  for (const [size,ink] of [[1.7,colour+'55'],[1,colour],[.38,'#fffdf2']]) {
    c.strokeStyle=ink;
    for (let i=1;i<points.length;i++) {
      c.lineWidth=Math.max(.1,width*size*(i/25)**.8*clamp((1+length-t)/length));
      c.beginPath();
      c.moveTo(...points[i-1]);
      c.lineTo(...points[i]);
      c.stroke();
    }
  }
  if (t<1) {
    const [x,y]=points.at(-1);
    glow(c,x,y,width*3,colour);
    star(c,x,y,width*1.7,'#fff',t*3);
  }
  c.restore();
}

// A single gold stroke. Vary the width as the angled nib turns and
// taper both ends to a point.
function brush(c,path,t,d){
  const start=clamp(t-.72),end=clamp(t);
  if(start>=end) return;
  const left=[],right=[];
  for(let i=0;i<=48;i++){
    const u=i/48, p=start+(end-start)*u;
    const [x,y]=path(p),[a,b]=path(p+.001);
    const angle=Math.atan2(b-y,a-x);
    const pressure=Math.pow(Math.sin(Math.PI*u),.82)*(.28+.72*Math.abs(Math.sin(angle-.72)));
    const width=d*.012*pressure*clamp((1.72-t)*2);
    const dx=Math.sin(angle)*width,dy=-Math.cos(angle)*width;
    left.push([x+dx,y+dy]);
    right.push([x-dx,y-dy]);
  }
  const [x,y]=path(end);
  const leaf=c.createLinearGradient(x-d*.25,y-d*.15,x+d*.22,y+d*.17);
  leaf.addColorStop(0,'#b76920');
  leaf.addColorStop(.44,'#ffd378');
  leaf.addColorStop(.7,'#fff0bf');
  leaf.addColorStop(1,'#c98127');
  c.save();
  c.beginPath();
  for(const pt of [...left,...right.reverse()]) c.lineTo(...pt);
  c.closePath();
  c.fillStyle=leaf;
  c.strokeStyle='#9a551db8';
  c.lineWidth=Math.max(.6,d*.0016);
  c.stroke();
  c.fill();
  if(t<1){
    glow(c,x,y,d*.055,'#ffca54');
    star(c,x,y,d*.024,'#fffbdf',t*3);
  }
  c.restore();
}

function burst(c,x,y,r,t,colour,count=20) {
  if (t<0 || t>1) return;
  c.save();
  c.globalAlpha*=clamp((1-t)*2);
  for (let i=0;i<count;i++) {
    const a=i*2.4, d=r*ease(t)*(.35+.7*noise(i)), size=r*(.025+.055*noise(i+21))*pulse(t)**.6;
    const px=x+Math.cos(a)*d, py=y+Math.sin(a)*d+t*t*r*.25;
    star(c,px,py,size*1.35,colour,i+t*2);
    star(c,px,py,size*.8,'#ffffff',i+t*2);
  }
  c.restore();
}

function leaf(c,x,y,size,angle,col) {
  c.save();
  c.translate(x,y);
  c.rotate(angle);
  c.scale(size,size);
  c.fillStyle=col;
  c.beginPath();
  c.moveTo(-1,0);
  c.quadraticCurveTo(0,-1.05,1,0);
  c.quadraticCurveTo(0,.77,-1,0);
  c.fill();
  c.beginPath();
  c.moveTo(-1,0);
  c.quadraticCurveTo(0,-.17,.65,-.02);
  c.lineWidth=.09;
  c.strokeStyle='#fffbc3';
  c.stroke();
  c.restore();
}

export function lakeside(c,w,h,t) {
  // The original lake runs from 48 to 62% of the image height.
  const d=Math.min(w,h);
  for(let i=0;i<29;i++){
    const phase=t*.28+noise(i+55)*8;
    const a=clamp(Math.sin(phase*TAU))**4;
    if(!a) continue;
    const x=w*(.23+.5*noise(i+19)+.017*Math.sin(phase)), y=h*(.505+.084*noise(i));
    c.globalAlpha=a*.89;
    c.fillStyle='#fffedf';
    c.fillRect(x,y,d*.036*a,1.4);
    if(i%3===0) star(c,x,y,d*.011*a,'white');
  }
  c.globalAlpha=1;
  for(let i=0;i<8;i++){
    const p=(t*(.075+.046*noise(i))+i*.153)%1;
    const x=w*(noise(i+70)*.44+p*.51+.095*Math.sin(p*10+i));
    const y=h*(p*.86-.04+.03*Math.sin(p*16));
    c.globalAlpha=Math.min(1,(1-p)*4)*.9;
    leaf(c,x,y,d*(.009+noise(i+38)*.012),i+2*Math.sin(p*12+i),['#94ad31','#ffc139','#729a47'][i%3]);
  }
  c.globalAlpha=1;
  // A small distant flock. The wing tips beat independently.
  const progress=(t%19)/10;
  if(progress>1) return;
  for(let i=0;i<4;i++){
    const x=w*(1.15-progress*1.43+i*.055), y=h*(.18+Math.sin(progress*6)*.045+(i%2)*.047+i*.009);
    const span=d*(.013+.009*noise(i)), beat=Math.sin(t*6+i*2);
    c.beginPath();
    c.moveTo(x-span,y+beat*span*.67);
    c.quadraticCurveTo(x-span*.4,y-span*.36,x,y);
    c.quadraticCurveTo(x+span*.4,y-span*.36,x+span,y+beat*span*.67);
    c.strokeStyle='#37436eae'; c.lineWidth=Math.max(1,d*.003); c.stroke();
  }
}

export function portal(c,w,h,t) {
  const d=Math.min(w,h), x=w*.5, y=h*.414;
  const a=clamp((1.7-t)/.56);
  if (!a) return;
  c.save();
  c.globalAlpha=clamp(t*6)*a;
  const r=d*.376*ease(t*2.45)*(1+Math.sin(t*3)*.033);
  if(r<1) { c.restore();return; }
  const sky=c.createRadialGradient(x,y,r*.08,x,y,r*1.55);
  sky.addColorStop(0,'#342064');
  sky.addColorStop(.49,'#292275f8');
  sky.addColorStop(.62,'#1066a1ea');
  sky.addColorStop(.66,'#5afbf6b0');
  sky.addColorStop(1,'#34156a00');
  c.fillStyle=sky;
  c.fillRect(0,0,w,h);
  // Curved whirlpool bands and speed lines converge on the opening.
  c.save();
  c.translate(x,y);
  c.rotate(t*1.72);
  c.lineCap='round';
  for(let i=0;i<22;i++){
    c.rotate(TAU/22);
    const spread=r*(.65+.28*noise(i));
    c.beginPath(); c.moveTo(r*.08,0);
    c.bezierCurveTo(r*.27,-r*.39,spread,-r*.47,spread,r*.32);
    c.lineWidth=r*(.009+noise(i+7)*.044);
    c.strokeStyle=i%2?'#4fcfff30':'#a779ff42';c.stroke();
    c.beginPath();
    c.moveTo(r,0); c.lineTo(r*(1.04+noise(i)*.48),0);c.lineTo(r,.022*r);
    c.fillStyle=i%2?'#fff8aa91':'#d5fffec5';c.fill();
  }
  c.restore();
  for(let i=0;i<48;i++){
    const angle=i*2.4+t*.24, radius=r*(.1+(noise(i)+t*.15)%1*.93);
    star(c,x+Math.cos(angle)*radius,y+Math.sin(angle)*radius,r*(.009+.023*noise(i+1)),i%2?cream:mint,angle);
  }
  c.lineCap='round';
  for(const [i,colour] of [gold,mint].entries()){
    const direction=i?-1:1, offset=i*Math.PI+t*direction*2;
    const start=offset-TAU*ease(t*1.84);
    const radius=r*(1-i*.13);
    ring(c,x,y,radius,colour+'40',d*.04,start,offset);
    ring(c,x,y,radius,colour,d*.013,start,offset);
    ring(c,x,y,radius,cream,d*.004,start,offset);
    for(let k=0;k<6;k++){
      const a=offset+k*TAU/6;
      ring(c,x,y,radius+r*.06,colour,d*.005,a+.11,a+.85);
      star(c,x+Math.cos(a)*radius,y+Math.sin(a)*radius,r*(k%2 ? .055 : .092),i?mint:gold,a);
      star(c,x+Math.cos(a)*radius,y+Math.sin(a)*radius,r*.039,'#fff',a);
    }
    stroke(c,p=>[x+Math.cos(direction*p*7+i*Math.PI)*r*1.04,y+Math.sin(direction*p*7+i*Math.PI)*r*1.04],t*1.6,d*.023,colour);
  }
  glow(c,x,y,r*.69,cream);
  c.restore();
}

export function landing(c,x,y,r,t,colour) {
  if(t<0||t>1) return;
  c.save();
  c.translate(x,y);
  c.globalAlpha=(1-t)**1.4;
  c.scale(1,.22);
  const size=r*(.19+ease(t));
  glow(c,0,0,size,colour);
  ring(c,0,0,size,colour,r*.085);
  ring(c,0,0,size,'#fff',r*.028);
  ring(c,0,0,size*.74,cream,r*.022);
  c.restore();
  burst(c,x,y-r*.15,r*.73,t,colour,13);
}

// The gold stroke crosses into the next page without ever blocking a tap.
export function pageTurn(c,w,h,t) {
  const d=Math.min(w,h), x=(w+h*.38+d*.8)*t-d*.45, skew=h*.36;
  c.save();
  c.globalAlpha=.94;
  for(const [offset,thickness,col] of [[.18,.075,'#502395'],[.08,.105,'#272057'],[.012,.042,gold],[-.023,.018,mint]]){
    const u=x-d*offset;
    c.fillStyle=col;
    c.beginPath();
    c.moveTo(u,0); c.lineTo(u-skew,h); c.lineTo(u-skew-d*thickness,h); c.lineTo(u-d*thickness,0); c.fill();
  }
  for(let i=0;i<24;i++){
    const y=h*noise(i), u=x-y*.36;
    star(c,u-d*.25*noise(i+46),y,d*(.01+.023*noise(i+31)),i%2?'#ffdf71':'#fff',t*2.4);
  }
  const y=h*(.72-.48*t);
  glow(c,x-y*.36,y,d*.13,gold);
  star(c,x-y*.36,y,d*.092,'#fffbea',t*4);
  c.restore();
}

export function charge(c,w,h,t,large) {
  const d=Math.min(w,h);
  for(const dir of [-1,1]){
    const ink=dir<0?gold:mint;
    const toX=w*(.5+dir*(w>h*1.4 ? .145 : .21)), toY=h*.675;
    const path=p=>[w*.5+(toX-w*.5)*p+dir*d*.18*Math.sin(p*Math.PI),h*.27+(toY-h*.27)*p-d*.118*Math.sin(p*Math.PI)];
    stroke(c,path,(t-.13)/.65,d*.024,ink,.55);
    burst(c,toX,toY,d*.32,(t-.704)/.97,ink,large?38:19);
    landing(c,toX,h*.778,d*.197,(t-.8)/.65,ink);
    const deposit=p=>[toX+(w*(.5+dir*.235)-toX)*p+dir*d*.098*Math.sin(p*Math.PI),toY+h*.198*p];
    stroke(c,deposit,(t-.82)/.35,d*.016,ink);
    if(large) burst(c,w*(.5+dir*.35),h*.245,d*.205,(t-1.4)/1.3,ink);
  }
}

// Each entry supplies a silhouette, palette, accessible action and caption.
export const moves = {
  spark: ['star','#ffbd1e','Sketch a constellation','Star sketch'],
  quill: ['feather','#83dcff','Summon a quill storm','Quill storm'],
  dash: ['comet','#ce7047','Launch a comet','Comet dash'],
  nova: ['shield','#4dc6aa','Raise a star shield','Star shield'],
  crane: ['crane','#df9263','Set paper cranes free','Paper flight'],
  koala: ['leaf','#a2be79','Whirl gum leaves','Leaf swirl'],
  corgi: ['paw','#77b5de','Race across the sky','Paw sprint'],
  cat: ['moon','#df9f6c','Paint a crescent moon','Moon magic'],
  penguin: ['snow','#83c9dd','Make it snow','Snow dance'],
  dragon: ['flame','#ea864a','Blow star sparks','Star sparks'],
  fox: ['paint','#d59731','Draw with the brush','Ink flourish'],
  axolotl: ['bubble','#90d6db','Blow magic bubbles','Bubble pop'],
  owl: ['book','#ffa83f','Open a flying book','Book flight'],
  platypus: ['splash','#42b9c2','Call a wave','Tidal splash'],
  dino: ['flower','#8bb87a','Grow a wild garden','Wild blooms']
};

function glyph(c,kind,colour) {
  c.fillStyle=colour;
  c.strokeStyle='#fffde9';
  c.lineWidth=.11;
  c.lineJoin='round';
  c.lineCap='round';
  const shape=(data,fill=colour,outline=true)=>{
    const path=new Path2D(data);
    if(fill){c.fillStyle=fill;c.fill(path);}
    if(outline)c.stroke(path);
  };
  switch(kind) {
    case 'feather':
      shape('M-.62 .77 Q-1 -1 .9 -1 Q1 -.4 .38 -.1 L.71 -.18 Q.45 .56 -.62 .77');
      shape('M-.85 1 L.55 -.65',null);
      break;
    case 'shield':
      shape('M0 -1 Q.44 -.7 .85 -.72 Q.97 .49 0 1 Q-.97 .49 -.85 -.72 Q-.44 -.7 0 -1','#21579c');
      star(c,0,0,.6,colour,0,5);
      break;
    case 'crane':
      shape('M-1.15 -.16 L-.91 -.5 L-.46 -.12 L.38 -1 L.25 -.12 L1.08 -.43 L0 .61 L-.56 .08 L-.9 -.39 Z',cream);
      shape('M-.57 -.1 L.61 -.38 L-.16 .89 Z',colour);
      break;
    case 'paw':
      shape('M-.65 .72 Q-.94 .45 -.42 .02 Q0 -.48 .42 .02 Q.94 .45 .65 .72 Q.51 .95 0 .72 Q-.51 .95 -.65 .72Z');
      for(let k=0;k<4;k++) {
        c.beginPath();
        c.ellipse((k-1.5)*.49,k===0||k===3?-.25:-.65,.19,.26,(k-1.5)*.32,0,TAU);
        c.fill();c.stroke();
      }
      break;
    case 'moon':
      shape('M.36 -.93 A1 1 0 1 0 .89 .45 A.83 .83 0 0 1 .36 -.93','#ffda66');
      star(c,.57,-.36,.53,colour);
      break;
    case 'snow':
      for(let k=0;k<6;k++){
        c.rotate(TAU/6);
        shape('M0 0 V-1 M-.27 -.76 L0 -.52 L.27 -.76',null);
      }
      break;
    case 'flame':
      shape('M0 -1.19 Q-.69 -.72 -.45 0 L-.86 -.27 C-1.05 1.44 .98 1.41 .8 -.13 L.53 .17 Q.49 -.47 0 -1.19');
      shape('M.1 -.23 Q-.74 .62 -.05 .77 Q.45 .81 .1 -.23','#ffec5b',false);
      break;
    case 'bubble': {
      const soap=c.createLinearGradient(-1,-1,1,1);
      soap.addColorStop(0,'#fff8e9');soap.addColorStop(.35,'#1acbee9a');
      soap.addColorStop(.67,'#63acbf55');soap.addColorStop(1,'#fae6af');
      c.beginPath();c.arc(0,0,1,0,TAU);c.fillStyle=soap;c.fill();
      ring(c,0,0,1,'#fff',.07);ring(c,0,0,.74,'#fff',.16,3.52,4.44);
      ring(c,0,0,.85,'#fffadd',.09,.36,1.62);
      break;
    }
    case 'book':
      shape('M0 -.55 Q-.55 -.96 -1 -.7 V.6 Q-.49 .43 0 .82 Q.49 .43 1 .6 V-.7 Q.55 -.96 0 -.55Z');
      shape('M0 -.55 V.75 M-.78 -.36 L-.26 -.18 M-.78 -.06 L-.26 .1 M.78 -.36 L.26 -.18 M.78 -.06 L.26 .1',null);
      break;
    case 'splash':
      shape('M0 -1.1 C-.32 -.57 -.83 -.05 -.7 .4 C-.44 1.24 .65 1.12 .71 .33 C.77 -.05 .29 -.56 0 -1.1Z');
      break;
    case 'flower':
      for(let k=0;k<6;k++){
        c.rotate(TAU/6);c.beginPath();c.ellipse(0,-.58,.28,.46,0,0,TAU);
        c.fillStyle='#f4c756';c.fill();c.stroke();
      }
      ring(c,0,0,.22,'#f37837',.39);
      break;
    case 'leaf': leaf(c,0,0,1,-.6,colour);break;
    default:
      star(c,0,0,1.14,'#fff',0,5);star(c,0,0,.94,colour,0,5);star(c,0,0,.44,cream);
  }
}

// Start and finish outside the face, with the tallest part of the arc over
// the shoulder. All form sizes use the same impact point at ground level.
export function signature(c,w,h,t,id,foot,kid) {
  const [kind,colour]=moves[id]||moves.spark;
  const d=Math.min(w,h);
  const x=foot.x,y=foot.y;
  const startX=x+d*(kid ? .11 : .133), startY=y-d*(kid ? .48 : .22);
  const endX=kid?w*.84:w*.15, endY=h*(kid ? .49 : .37);
  const point=p=>[startX+(endX-startX)*p,startY+(endY-startY)*p-Math.sin(Math.PI*p)*d*(kid ? .19 : .27)];
  c.save();
  c.globalAlpha=clamp((1.76-t)/.38);
  if(kind==='paint'){
    // A calligrapher’s pressure stroke around the brush. The turn is
    // deliberately asymmetric, with a dry edge, a fine nib and a long tail.
    const curve=p=>{
      const a=p*TAU*1.14;
      const rx=(.16+.135*p)*d;
      return [x+Math.cos(a)*rx-.118*d*p,
        y-d*(.20+.125*Math.sin(a)+.055*Math.cos(a)+.18*p*p)];
    };
    const time=t/1.09;
    brush(c,curve,time,d);
    for(let i=0;i<19;i++){
      const f=i/19,age=time-f;
      if(age<0||age>.44) continue;
      const [px,py]=curve(f);
      star(c,px+d*.055*Math.sin(i*3)*age,py+d*.086*(noise(i)-.5-age),
        d*(.004+noise(i+7)*.01)*pulse(age/.44),i%3?cream:gold,f*2);
    }
    const [u,v]=curve(1);
    burst(c,u,v,d*.16,(t-1)/.72,'#deb351',13);
    c.restore();
    return;
  }else if(kind==='star'){
    const stars=Array.from({length:7},(_,i)=>{const [u,v]=point(i/6);return [u,v+d*.12*(i%2)];});
    for(let i=0;i<stars.length;i++){
      const p=clamp((t-i*.11)*6);
      if(!p) continue;
      const [u,v]=stars[i];
      if(i){
        const [a,b]=stars[i-1];
        c.beginPath();c.moveTo(a,b);c.lineTo(a+(u-a)*p,b+(v-b)*p);
        c.lineWidth=d*.006;c.strokeStyle=cream;c.stroke();
      }
      glow(c,u,v,d*.08,gold);star(c,u,v,d*.047*p,cream,i/4,5);star(c,u,v,d*.03*p,gold,i/4,5);
    }
  }else if(kind==='comet'||kind==='flame'){
    for(let i=0;i<3;i++) stroke(c,p=>{const [u,v]=point(p);return [u,v+i*d*.037];},(t-i*.114)/.63,d*.036/(i+1),i?gold:colour);
  }else{
    stroke(c,point,t/.8,d*.014,colour);
  }

  if(kind!=='star'&&kind!=='paint'){
    const count=kind==='bubble'?15:kind==='shield'?3:9;
    for(let i=0;i<count;i++){
      const p=(t-i*.047)/1.24;
      if(p<=0||p>=1) continue;
      const fraction=(i+.32)/count;
      const [ax,ay]=point(fraction);
      const r=d*(.022+noise(i)*.028)*(kind==='shield'?2.1:1)*pulse(p)**.55;
      c.save();
      const px=ax+Math.sin(p*5+i)*d*.038, py=ay+Math.cos(i)*d*.055+(kind==='snow'?p*.29:-p*.11)*d;
      c.translate(px,py);
      c.rotate(Math.sin(i*3+p*5)*.4);
      c.scale(r,r);
      glyph(c,kind,colour);
      c.restore();
    }
  }
  burst(c,endX,endY,d*.22,(t-.65)/1.04,colour,23);
  c.restore();
}
