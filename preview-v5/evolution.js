import {partnerArt} from './lineup.js';
import {juniorArt} from './roster.js';
import {faceInward,trace,matchOutline,outlineAt,smooth} from './silhouette.js';
import {glow,star} from './ink.js';

const TAU=2*Math.PI;
const clamp=t=>Math.max(0,Math.min(1,t));
const mix=(a,b,t)=>a+(b-a)*t;
const noise=i=>(Math.sin(i*73.581+17)*491.83%1+1)%1;
export const duration=7.15;
export const revealAt=3.95;

// All timing uses one clock, including the light, shapes and names. The
// old and new paintings never overlap or distort during the change.
export function phase(t,index=0){
  const lag=index*.13;
  return {
    dark:smooth((t-.44-lag)/.8),
    change:clamp((t-1.4-lag)/2.18),
    colour:smooth((t-revealAt-lag*.6)/.77),
    lift:smooth((t-.38-lag)/2.9),
    impact:Math.exp(-(((t-revealAt-.23)/.32)**2)),
    name:smooth((t-revealAt-.44)/.55),
    intro:1-smooth((t-3.3)/.52)
  };
}

function surface(w,h){
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  const c=canvas.getContext('2d');
  if(!c) throw new Error('Drawing unavailable');
  return c;
}

async function form(id,tier,role,turn=false){
  const image=new Image();
  image.src=role?partnerArt(id,role,tier):juniorArt(id,tier);
  await image.decode();
  const w=image.naturalWidth,h=image.naturalHeight;
  const c=surface(w,h);
  c.drawImage(image,0,0);
  if(turn){
    const turned=surface(w,h);
    turned.setTransform(-1,0,0,1,w,0);
    turned.drawImage(c.canvas,0,0);
    return {art:turned.canvas,turned:true,...trace(w,h,turned.getImageData(0,0,w,h).data,id+tier)};
  }
  return {art:c.canvas,...trace(w,h,c.getImageData(0,0,w,h).data,id+tier)};
}

export async function prepareFigure({id,tier,role}){
  const [from,to]=await Promise.all([form(id,tier,role,!role&&faceInward(id,tier)),form(id,tier+1,role)]);
  return {from,to,path:matchOutline(from,to,id,tier)};
}

function band(c,y0,y1,stops){
  const gradient=c.createLinearGradient(0,y0,0,y1);
  for(const [pos,colour] of stops) gradient.addColorStop(pos,colour);
  return gradient;
}

function pool(c,x,y,w,h,colour){
  c.save();
  c.translate(x,y);
  c.scale(1,h/w);
  glow(c,0,0,w,colour);
  c.restore();
}

// Cache the still landscape once at the current device resolution. The
// light on the water and the particles move independently above it.
function night(c,w,h){
  c.fillStyle=band(c,0,h,[[0,'#060b22'],[.29,'#101c45'],[.57,'#233e68'],[.7,'#7292aa'],[.76,'#374c73'],[1,'#050b20']]);
  c.fillRect(0,0,w,h);
  const d=Math.min(w,h);
  glow(c,w*.3,h*.55,d*.66,'#3c548f92');
  glow(c,w*.72,h*.49,d*.54,'#38728e82');
  for(let i=0;i<660;i++){
    const x=noise(i)*w,y=noise(i+700)*h*.68,r=noise(i+1400)**3*d*.00165+.22;
    c.fillStyle=i%4?'#c6ecff':'#ffe5b0';
    c.globalAlpha=noise(i+2100)*.67+.1;
    c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
  }
  c.globalAlpha=1;
  // Successive darker ridges frame the lake under the pair.
  for(let layer=0;layer<3;layer++){
    c.fillStyle=['#394e75','#25355b','#122243'][layer];
    c.beginPath();c.moveTo(0,h*.715);
    for(let x=0;x<=w+2;x+=2){
      const u=x/w,edge=Math.abs(2*u-1);
      let ridge=0;
      for(let k=0;k<6;k++)ridge+=Math.abs(Math.sin(u*17*(1<<k)+k+layer*9))/(1<<k);
      c.lineTo(x,h*(.704-edge*(.205-layer*.039)+(.019*layer)-ridge*.031));
    }
    c.lineTo(w,h*.715);c.closePath();c.fill();
  }
  c.fillStyle=band(c,h*.71,h,[[0,'#586d8f'],[.13,'#23385d'],[.5,'#0f1937'],[1,'#050a1c']]);
  c.fillRect(0,h*.71,w,h*.29);
  for(let i=0;i<480;i++){
    const u=noise(i+710);
    c.fillStyle=i%3?'#98beec26':'#07132b4a';
    c.fillRect(w*noise(i),h*(.71+u**2*.18),(.006+noise(i+512)*.062)*w,.4+u);
  }
  const vignette=c.createRadialGradient(w/2,.48*h,.24*d,w/2,.48*h,Math.hypot(w,h)*.54);
  vignette.addColorStop(0,'#04081a00');vignette.addColorStop(1,'#030518da');
  c.fillStyle=vignette;c.fillRect(0,0,w,h);
}

// Thin, counter-rotating circles with a single fixed horizon. The ring
// contracts on the intake and expands through the scene on the beat.
function astrolabe(c,w,h,t){
  const d=Math.min(w,h);
  const charge=smooth((t-.1)/1.38),out=smooth((t-revealAt)/1.4);
  const r=d*(.269+.066*charge-.061*smooth((t-3.32)/.54)+.22*out);
  c.save();
  c.translate(w/2,h*.46);
  c.globalAlpha=(.16+.6*charge)*(1-out*.89);
  c.strokeStyle='#f7dca0';c.lineWidth=1;
  c.beginPath();c.arc(0,0,r,0,TAU);c.stroke();
  c.rotate(.10*t+.64*out);
  c.lineWidth=.65;c.strokeStyle='#ffe4aab0';
  for(let i=0;i<8;i++){
    c.beginPath();c.arc(0,0,r*1.055,.038,TAU/8-.038);c.stroke();
    star(c,r*1.055,0,i%2?r*.016:r*.028,'#fff1c6');
    c.rotate(TAU/8);
  }
  c.rotate(-t*.25-1.1*out);
  c.beginPath();
  for(let i=0;i<120;i++){
    const a=i*TAU/120,x=Math.cos(a)*r,y=Math.sin(a)*r,k=i%5?.985:.951;
    c.moveTo(x*.997,y*.997);c.lineTo(x*k,y*k);
  }
  c.stroke();
  c.restore();
}

function sky(c,w,h,t,p){
  const d=Math.min(w,h);
  const rise=smooth((t-.3)/1.34),release=smooth((t-revealAt)/.62);
  c.save();
  c.globalAlpha=.16+.4*rise-.28*release;
  glow(c,w*.5,h*.46,.64*d,'#7fbbf0');
  c.globalAlpha=.15+p.impact*.66+.16*release;
  glow(c,w*.5,h*.5,.76*d,'#ffce88');
  c.restore();
  astrolabe(c,w,h,t);
  // Briefly pull in the light. Keep the profile lit, and leave both
  // the heading and focus ring clear when the glow spreads out again.
  const intake=smooth((t-3.28)/.53)*(1-smooth((t-3.81)/.28));
  c.fillStyle='rgba(3,6,29,'+(.51*intake)+')';c.fillRect(0,0,w,h);
  const sun=smooth((t-3.83)/.39)*(1-smooth((t-4.21)/1.42)*.89);
  if(sun){
    c.save();
    c.translate(w*.5,h*.49);c.rotate(t*.06);
    const g=band(c,0,-d*.75,[[0,'#fff3c7ab'],[.35,'#ffdc9260'],[1,'#fff0c100']]);
    c.fillStyle=g;
    for(let i=0;i<52;i++){
      const length=d*.76,size=length*(.003+noise(i+21)**2*.052);
      c.globalAlpha=sun*(.2+noise(i+59)*.8);
      c.beginPath();c.moveTo(0,0);c.lineTo(-size,-length);c.lineTo(size,-length);c.closePath();c.fill();
      c.rotate(TAU/52);
    }
    c.restore();
  }
  const focus=intake*.78+p.impact;
  if(focus>.01){
    const x=w*.5,y=h*.49;
    c.save();c.globalAlpha=clamp(focus);
    glow(c,x,y,d*(.12+sun*.4),'#ffbd64');
    glow(c,x,y,d*.11,'#ffffde');
    pool(c,x,y,d*(.21+sun*.48),d*.011,'#fffcae');
    star(c,x,y,d*(.037+sun*.058),'#fffff4');
    c.restore();
  }
  for(let i=0;i<38;i++){
    const x=noise(13+i)*w,y=h*(.15+.55*noise(153+i)-t*.005);
    const light=.5+.5*Math.sin(t*2.3+i*2);
    star(c,x,y,d*(.001+light*.005),'#ffefca');
  }
}

function floorLight(c,x,y,size,t,p){
  const energy=.26+.5*p.dark+ .24*p.impact;
  c.save();
  c.globalAlpha=energy;
  pool(c,x,y,size*.45,size*.076,'#71dfffba');
  pool(c,x,y,size*.29,size*.032,'#fff0ba');
  for(let i=0;i<3;i++){
    const u=(t*.54+i/3)%1;
    const r=(.14+.32*u)*size;
    c.globalAlpha=energy*(1-u)**2;
    c.lineWidth=1.3;c.strokeStyle='#ffe5a5';
    c.beginPath();c.ellipse(x,y,r,.112*r,0,0,TAU);c.stroke();
  }
  c.restore();
}

function backlight(c,x,y,size,t,p){
  c.save();
  c.translate(x,y);
  const hot=p.impact;
  const glowStrength=.44+p.dark*.44-.31*p.colour;
  c.globalAlpha=glowStrength;
  pool(c,0,size*.5,size*.57,size*.84,'#81bdffbf');
  pool(c,0,size*.51,size*.43,size*.61,'#fff0be');
  c.globalAlpha=.08+p.dark*.25+hot*.33-p.colour*.19;
  const ray=band(c,-size*.3,size*1.15,[[0,'#88cfff00'],[.84,'#fff1b472'],[1,'#bce6ff00']]);
  c.fillStyle=ray;
  for(let i=0;i<21;i++){
    const u=noise(i+7)*.68-.34;
    const x=u*size+size*.018*Math.sin(i*2+t*.7);
    const w=(.002+.046*noise(i+37)**3)*size;
    c.fillRect(x,-size*.3,w,size*1.45);
  }
  c.globalAlpha=hot*.87;
  pool(c,0,.43*size,size*.67,size*.7,'#fff4c7');
  c.restore();
}

// A trail running once around each body. Depth decides which pieces
// pass behind the outline, and which pieces catch light in front of it.
function spiral(c,x,y,size,r,t,side,front){
  const head=(t-.37)/3.36;
  if(head<0||head>1.27) return;
  const tail=.255;
  c.save();
  c.translate(x,y);c.lineCap='round';
  let last;
  for(let i=0;i<=60;i++){
    const u=i/60, progress=head-tail*(1-u);
    const angle=progress*TAU*2.15*side;
    const z=Math.sin(angle);
    const radius=r*(.82+.22*Math.sin(progress*Math.PI));
    const a=radius*Math.cos(angle)*(1+z*.09);
    const b=size*(1.02-progress+.055*z);
    if(last && progress>=0 && progress<=1 && (z>0)===front){
      c.globalAlpha=u*smooth((1-progress)*8)*smooth(progress*15)*(.69+z*.22);
      c.beginPath();c.moveTo(...last);c.lineTo(a,b);
      c.lineWidth=Math.max(.6,.013*size*u);c.strokeStyle='#ffba5166';c.stroke();
      c.lineWidth=Math.max(.42,.004*size*u);c.strokeStyle='#fff0b9';c.stroke();
      if(i===60){
        glow(c,a,b,size*.047,'#ffb844');star(c,a,b,size*.023,'#fff7d6',angle);
      }
    }
    last=[a,b];
  }
  c.restore();
}

function silhouette(c,paths,size,t){
  const shape=new Path2D();
  for(const loop of paths){
    const start=loop.at(-1);
    shape.moveTo((start.x+loop[0].x)*size/2,(start.y+loop[0].y)*size/2);
    for(let i=0;i<loop.length;i++){
      const a=loop[i],b=loop[(i+1)%loop.length];
      shape.quadraticCurveTo(a.x*size,a.y*size,(a.x+b.x)*size/2,(a.y+b.y)*size/2);
    }
    shape.closePath();
  }
  c.save();
  c.lineJoin='round';
  c.strokeStyle='#ffdf8466';c.lineWidth=size*.018;c.stroke(shape);
  c.strokeStyle='#ffe8a7be';c.lineWidth=size*.009;c.stroke(shape);
  c.fillStyle=band(c,0,size,[[0,'#0e1234'],[.33,'#040819'],[.8,'#0a1133'],[1,'#1c2b58']]);
  c.fill(shape);
  c.strokeStyle='#fff4c3';c.lineWidth=Math.max(.9,size*.0029);c.stroke(shape);
  // Edge light travels up the changing profile.
  const y=(1-(t*.54)%1)*size;
  c.strokeStyle=band(c,y-size*.27,y+size*.27,[[0,'#fff4c300'],[.5,'#fffbdd'],[1,'#fff4c300']]);
  c.lineWidth=size*.007;c.stroke(shape);
  c.clip(shape);
  c.globalAlpha=.48;
  for(let i=0;i<88;i++){
    const x=(noise(i+120)-.5)*size*.66;
    const y=((10+noise(i)-t*.05)%1)*size;
    const r=size*(.0005+.0015*noise(i));
    c.fillStyle='#e7f6ff';
    c.fillRect(x,y,r*1.5,r);
  }
  c.restore();
}

function paintFigure(c,figure,size,t,p){
  const pic=p.colour>0?figure.to:figure.from;
  const width=size*pic.ratio;
  const picture=()=>c.drawImage(pic.texture??pic.art,-width/2,0,width,size);
  if(p.dark===0 || p.colour===1) return picture();
  const sweep=p.colour>0?p.colour:1-p.dark;
  const y=(sweep*1.24-.12)*size;
  const angle=.18;
  if(sweep>0){
    c.save();
    // A diagonal front of light exposes the new painting from the top.
    c.beginPath();c.moveTo(-size,-size);c.lineTo(size,-size);
    c.lineTo(size,y-angle*size);c.lineTo(-size,y+angle*size);c.closePath();c.clip();
    picture();
    c.restore();
  }
  const paths=outlineAt(figure.path,p.change);
  c.save();
  c.beginPath();c.moveTo(-size,2*size);c.lineTo(size,2*size);
  c.lineTo(size,y-angle*size-.5);c.lineTo(-size,y+angle*size-.5);c.closePath();c.clip();
  silhouette(c,paths,size,t);
  c.restore();
  if(sweep>0){
    c.save();
    c.translate(0,y);c.rotate(-Math.atan(angle));
    c.globalAlpha=Math.sin(sweep*Math.PI);
    pool(c,0,0,size*.55,size*.095,'#ffbf55');
    pool(c,0,0,size*.55,size*.018,'#ffffec');
    for(let i=0;i<18;i++){
      const x=(noise(i*52)-.5)*size*.78;
      star(c,x,size*.03*Math.cos(t*13+i),size*(.004+noise(i)*.009),'#fff2c4',i);
    }
    c.restore();
  }else{
    // Glints follow actual tips and edges as the silhouette grows.
    const body=paths[0];
    for(let i=0;i<6;i++){
      const a=body[Math.floor(body.length*((t*.23+i/6)%1))];
      const r=size*.014*(.6+.4*Math.sin(i+7*t));
      glow(c,a.x*size,a.y*size,r*3,'#ffac36');
      star(c,a.x*size,a.y*size,r,'#fffad8',i*.1);
    }
  }
}

function sparks(c,x,y,size,t){
  const age=t-revealAt;
  if(age<=0 || age>=2.38) return;
  c.save();
  for(let i=0;i<79;i++){
    const a=i*2.4,r=(.24+noise(i)*.65)*(1-Math.exp(-age*3.4));
    const px=x+Math.cos(a)*size*r,py=y+size*(Math.sin(a)*r+.125*age*age);
    c.globalAlpha=clamp(age*7)*clamp(1-age*(.42+noise(i+90)*.56));
    const d=size*(.003+.011*noise(i+84));
    star(c,px,py,d,i%4?'#ffe097':'#fffdf5',age*2+i);
  }
  c.restore();
}

export function placement(figure,w,h,t,index,count){
  const p=phase(t,index), progress=smooth(p.change);
  const slot=w/count;
  // Wide early forms (especially Mochi) need extra room at the centre
  // even when a landscape screen limits the stage by height.
  const span=Math.min(slot*.89,h*(count===1?.65:.56));
  const room=h*.79-Math.max(h*.117,50);
  // A small original shouldn't be stretched to the height of a full hero.
  // Leave room for the brief overshoot on landing, including in single replays.
  const start=Math.min(room*.726,span*.82/figure.from.ratio,(figure.from.art?.height??Infinity)*.99);
  const finish=Math.min(room*.91,span/figure.to.ratio,(figure.to.art?.height??Infinity)*.96);
  // A short anticipation before lift-off and a controlled landing.
  const breathe=Math.sin(t*3.3+index)*.004;
  const size=mix(start,finish,progress)*(1-.049*Math.sin(Math.PI*p.dark)+.027*p.impact+breathe);
  const separation=Math.min(w*.238,h*.302);
  const x=w/2+(count===1?0:index?1:-1)*separation;
  const ground=h*.79;
  const foot=ground-finish*(.097*p.lift-.079*p.colour);
  const y=foot-size;
  const radius=Math.min(span*.48,size*(.09+Math.max(figure.from.ratio,figure.to.ratio)/2));
  return {x,y,size,ground,radius,p};
}

export function drawScene(c,skyLayer,figures,w,h,t){
  c.drawImage(skyLayer,0,0,w,h);
  const actors=figures.map((f,i)=>placement(f,w,h,t,i,figures.length));
  sky(c,w,h,t,actors[0].p);
  actors.forEach(({x,y,size,ground,p})=>{
    backlight(c,x,y,size,t,p);
    floorLight(c,x,ground,size,t,p);
  });
  actors.forEach(({x,y,size,radius,p},i)=>{
    const side=i?-1:1;
    spiral(c,x,y,size,radius,t,side,false);
    c.save();c.translate(x,y);paintFigure(c,figures[i],size,t,p);c.restore();
    spiral(c,x,y,size,radius,t,side,true);
    sparks(c,x,y+size*.52,size,t);
  });
}

// Prepare just the two paintings for the current display once. Always use
// the original alpha mask and size for outline tracing and placement.
function texture(pic,height){
  if(height<=pic.art.height*1.1 || !('filter' in pic.art.getContext('2d'))) return pic.art;
  const ctx=surface(Math.ceil(height*pic.ratio),Math.ceil(height));
  ctx.imageSmoothingQuality='high';
  ctx.filter='url(#print-detail)';
  ctx.drawImage(pic.art,0,0,ctx.canvas.width,ctx.canvas.height);
  return ctx.canvas;
}

export function stagePainter(canvas,figures){
  const c=canvas.getContext('2d');
  if(!c) throw new Error('Drawing unavailable');
  let w,h,ratio,skyLayer;
  return t=>{
    // The stage is at most 1000 x 760 CSS pixels. Give high-density screens
    // a full 2x backing store, including when moving between displays.
    const density=Math.min(window.devicePixelRatio||1,2);
    if(w!==canvas.clientWidth || h!==canvas.clientHeight || ratio!==density){
      w=canvas.clientWidth;h=canvas.clientHeight;
      if(!w || !h) throw new Error('Stage hidden');
      ratio=density;
      const width=canvas.width=Math.round(w*ratio),height=canvas.height=Math.round(h*ratio);
      c.setTransform(width/w,0,0,height/h,0,0);
      c.imageSmoothingQuality='high';
      figures.forEach((figure,i)=>{
        for(const [pic,time] of [[figure.from,0],[figure.to,duration]]){
          const {size}=placement(figure,w,h,time,i,figures.length);
          pic.texture=texture(pic,size*ratio);
        }
      });
      const backdrop=surface(width,height);
      backdrop.setTransform(width/w,0,0,height/h,0,0);
      night(backdrop,w,h);
      skyLayer=backdrop.canvas;
    }
    drawScene(c,skyLayer,figures,w,h,t);
  };
}
