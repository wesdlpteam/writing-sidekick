// Build a new vector outline for every instant of the change. The coloured
// illustrations only appear at the two ends, at their natural proportions.
const clamp=t=>Math.min(1,Math.max(0,t));
export function smooth(t){
  t=clamp(t);
  return t*t*(3-2*t);
}

// Follow ink boundaries clockwise on a pixel grid. Counterclockwise loops
// are the windows between an arm and its clothing, a staff and a hand, etc.
export function trace(width,height,rgba,form){
  const edge=new Map(), stride=width+1;
  function line(a,b){
    if(edge.has(a)) edge.get(a).push(b);
    else edge.set(a,[b]);
  }
  // A ray from Maya's star touches her hair. Leave the ray for the
  // colour reveal, so the raised staff stays distinct from her head.
  const separate=form==='spark5' && width===328 && height===530;
  const solid=i=>rgba[4*i+3]>=105 && !(separate && i>=67*width && i<83*width && i%width>=91 && i%width<=95);
  for(let y=0,i=0;y<height;y++){
    for(let x=0;x<width;x++,i++){
      if(!solid(i)) continue;
      const p=i+y;
      if(!y || !solid(i-width)) line(p,p+1);
      if(x===width-1 || !solid(i+1)) line(p+1,p+1+stride);
      if(y===height-1 || !solid(i+width)) line(p+stride+1,p+stride);
      if(!x || !solid(i-1)) line(p+stride,p);
    }
  }
  const paths=[];
  for(const start of edge.keys()){
    const loop=[];
    let p=start, area=0;
    do{
      const x=p%stride, y=Math.floor(p/stride);
      loop.push({x:(x-width/2)/height,y:y/height});
      const neighbours=edge.get(p);
      const next=neighbours.pop();
      if(!neighbours.length) edge.delete(p);
      if(Math.abs(next-p)===stride) area+=x*Math.sign(next-p);
      p=next;
    }while(p!==start);
    if(Math.abs(area)>width*height*.0005) paths.push({loop,area});
  }
  paths.sort((a,b)=>b.area-a.area);
  if(!paths.length) throw new Error('No visible contour');
  const body=sample(paths[0].loop,576);
  const gaps=paths.filter(p=>p.area<0).slice(-8).map(p=>sample(p.loop,64));
  return {body,gaps,ratio:width/height};
}

// Remove pixel steps and give every outline a common number of samples.
function sample(loop,n){
  const size=loop.length;
  const weights=[1,2,3,2,1];
  return Array.from({length:n},(_,i)=>{
    let x=0,y=0;
    for(let k=-2;k<=2;k++){
      const p=loop[(Math.round(i*size/n)+k+size)%size];
      x+=p.x*weights[k+2]/9;
      y+=p.y*weights[k+2]/9;
    }
    return {x,y};
  });
}

// Head position within each drawing. Off-centre profiles and wings are
// common, so the uppermost point of the entire outfit is a poor anchor.
const crown={
  spark:[.51,.51,.56,.56,.59], quill:[.5,.51,.48,.52,.5],
  dash:[.49,.55,.55,.57,.53], nova:[.45,.43,.49,.47,.48],
  crane:[.38,.56,.64,.6,.53], koala:[.5,.39,.46,.49,.49],
  corgi:[.6,.35,.34,.34,.44], cat:[.52,.52,.48,.43,.52],
  penguin:[.47,.49,.43,.43,.55], dragon:[.52,.39,.45,.42,.43],
  fox:[.56,.25,.36,.36,.36], axolotl:[.51,.51,.51,.51,.51],
  owl:[.47,.56,.5,.47,.48], platypus:[.58,.5,.44,.5,.46],
  dino:[.57,.57,.48,.5,.49]
};

// Stage the two poses facing the same way, so a tail or raised pencil
// stays on the same side of the silhouette throughout the change.
export const faceInward=(id,tier)=>tier===2 && ['spark','koala'].includes(id)
  || tier===1 && ['cat','corgi','dragon','fox','crane'].includes(id);

function anchored(shape,id,tier){
  const points=shape.body;
  const cx=((crown[id]?.[tier-1]??.5)-.5)*shape.ratio*(shape.turned?-1:1);
  let start=0,best=Infinity;
  points.forEach(({x,y},i)=>{
    const score=(x-cx)**2+y*y*.52;
    if(score<best){best=score;start=i}
  });
  const result=[...points.slice(start),...points.slice(0,start+1)];
  return result.map(({x,y},i)=>{
    const n=points.length;
    const a=result[(i+n-5)%n],b=result[(i+5)%n];
    const length=Math.hypot(b.x-a.x,b.y-a.y)||1;
    return {x,y,dx:(b.x-a.x)/length,dy:(b.y-a.y)/length};
  });
}

// The narrow flying poses tuck one boot behind the other. Guide both
// soles into position instead of letting the nearest hem absorb a foot.
// Coordinates below are hundredths of the figure height from top centre.
const lift={
  spark:[[20,97,8,90],[3,74,6,93],[-11,97,4,97]],
  crane:[[22,94,7,88],[3,72,4,86],[-10,97,4,97]],
  koala:[[17,97,6,92],[3,83,2,79],[-10,95,-1,88]],
  cat:[[9,97,4,97],[-4,75,2,81],[-15,95,-1,93]],
  axolotl:[[9,97,1,84],[-6,77,-3,78],[-16,96,-4,87]]
};

function closest(points,x,y){
  let min=Infinity,idx=0;
  points.forEach((p,i)=>{
    const d=(100*p.x-x)**2+(100*p.y-y)**2;
    if(d<min){idx=i;min=d}
  });
  return idx;
}

// Match nearby points with similar directions in walking order around the
// body. A long new detail (like a wing) can unfold from a short old one.
// Unlike equal-index joins, a new cape won't pull a shoe up to the waist.
export function matchOutline(oldForm,newForm,id,tier){
  const a=anchored(oldForm,id,tier), b=anchored(newForm,id,tier+1);
  const n=a.length, step=new Int8Array(n*n);
  const marks=tier===4 && lift[id] || [];
  const anchors=[];
  for(const [x,y,u,v] of marks){
    const i=closest(a,x,y),j=closest(b,u,v),[lastI,lastJ]=anchors.at(-1)||[0,0];
    if(i>lastI && j>lastJ && i<n-1 && j<n-1) anchors.push([i,j]);
  }
  anchors.push([n-1,n-1]);
  let cost=new Float32Array(n+1).fill(Infinity);
  let row=cost.slice();
  cost[0]=0;
  let begin=0,k=0;
  for(let i=0;i<n;i++){
    const u=a[i],end=anchors[k][1]+1;
    row[begin]=Infinity;
    for(let j=begin;j<end;j++){
      const v=b[j];
      const dist=(u.x-v.x)**2+(u.y-v.y)**2;
      const tangent=1-u.dx*v.dx-u.dy*v.dy;
      const d=dist+.0028*tangent;
      const follow=cost[j]+d, hold=cost[j+1]+.00095, grow=row[j]+.00095;
      const min=Math.min(follow,hold,grow);
      row[j+1]=min+d;
      step[i*n+j]=follow===min?0:hold===min?1:2;
    }
    if(i===anchors[k][0]){
      begin=end-1;
      row[begin]=Infinity;
      k++;
    }
    [row,cost]=[cost,row];
  }
  const pairs=[];
  let i=n-1,j=n-1;
  while(i>=0 && j>=0){
    const u=a[i],v=b[j];
    // Keep the trailing boot at full width as it swings behind the
    // other ankle. Its outline disappears only as their feet cross.
    const boot=tier===4 && (id==='spark'||id==='crane')
      ? smooth((u.y-.74)/.13)*smooth((u.x-.055)/.065)*(u.x-.193):0;
    pairs.push({a:u,b:v,boot});
    const prev=step[i*n+j];
    if(prev!==2)i--;
    if(prev!==1)j--;
  }
  return {pairs:pairs.reverse(),before:oldForm.gaps,after:newForm.gaps};
}

export function outlineAt({pairs,before,after},time){
  const t=clamp(time);
  // Legs gather first. Shoulders rise next, then outer feathers, capes
  // and tails fan out. All tangents settle before colour returns.
  const body=pairs.map(({a,b,boot})=>{
    const y=(a.y+b.y)/2;
    const delay=.2*(1-y)+.17*clamp((Math.abs(b.x)-.1)*5);
    // Keep both heels in motion until they meet, with a slightly
    // quicker tuck than the unfolding cape around them.
    const tuck=clamp((y-.74)*6)*clamp((.16-Math.abs(b.x))*10);
    const p=smooth((t-delay-.065*tuck)/(.63-.15*tuck));
    const arc=p*(1-p);
    return {x:a.x+(b.x-a.x)*p+2.4*arc*boot,y:a.y+(b.y-a.y)*p-Math.abs(b.x-a.x)*arc*.46};
  });
  const gaps=t<.5?before:after;
  const scale=smooth((Math.abs(t-.5)-.14)/.36);
  const windows=scale?gaps.map(loop=>{
    let x=0,y=0;
    for(const p of loop){x+=p.x/loop.length;y+=p.y/loop.length}
    return loop.map(p=>({x:x+(p.x-x)*scale,y:y+(p.y-y)*scale}));
  }):[];
  return [body,...windows];
}
