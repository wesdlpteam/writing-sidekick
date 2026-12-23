// The reader and print edition share page numbers, even for a long contents list.
export function paginate(pieces){
  const ordered=[...pieces].sort((a,b)=>a.year-b.year||a.date-b.date);
  if(!ordered.length) throw Error('Choose a piece first');
  const pages=[{kind:'cover',item:ordered.at(-1)}],body=[];
  let toc,chapter;
  for(const item of ordered){
    const opening=chapter?.item.year!==item.year;
    if(!toc||toc.rows.length+(opening?2:1)>9){
      toc={kind:'contents',rows:[]};
      pages.push(toc);
    }
    const add=leaf=>{
      toc.rows.push({leaf:body.length,heading:leaf.kind==='chapter',item});
      body.push({...leaf,index:pages.length-1});
    };
    if(opening){
      add({kind:'chapter',item});
      chapter=body.at(-1);
    }
    chapter.item=item;
    add({kind:'scan',item,sheet:0});
    for(let sheet=1;sheet<item.pages.length;sheet++) body.push({kind:'scan',item,sheet,index:pages.length-1});
  }
  for(const page of pages.slice(1)) for(const row of page.rows) row.leaf+=pages.length;
  return pages.concat(body);
}

// Render title artwork once per year locally. Scans and running text stay separate.
export async function illustrate({pieces,art}){
  const pages=paginate(pieces);
  const first=pages.find(p=>p.kind==='chapter').item.year,last=pages[0].item.year;
  const range=first===last?'Year '+first:'Years '+first+' – '+last;
  const plates={};
  if(last>=4) await document.fonts.load('80px Bangers');
  const canvas=document.createElement('canvas');
  canvas.width=1190;canvas.height=1684;
  const c=canvas.getContext('2d');
  c.scale(2,2);
  c.textAlign='center';
  function text(value,font,y,color){
    c.fillStyle=color;c.font=font;c.fillText(value,297.5,y,535);
  }
  function circle(x,y,r,color){
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  }
  for(const {kind,item} of pages){
    if(kind!=='cover'&&kind!=='chapter')continue;
    const cover=kind==='cover',junior=item.year<4;
    const images=await Promise.all(item.team.map(async([id,n])=>{
      const img=new Image();img.src=art[id+'-'+n];await img.decode();return img;
    }));
    const ink=junior?'#163f40':'#21172e',gold=junior?'#984327':'#ffcd44',paper='#fff6dd';
    c.fillStyle=junior?paper:ink;c.fillRect(0,0,595,842);
    if(junior){
      c.strokeStyle='#bc8647';c.lineWidth=1.5;c.strokeRect(19,19,557,804);c.strokeRect(24,24,547,794);
      circle(298,478,192,'#f6d489');
      for(const [x,y] of [[88,352],[474,296],[505,533],[78,597],[426,680]]){
        c.save();c.translate(x,y);c.rotate(Math.PI/4);c.fillStyle=gold;c.fillRect(-5,-5,10,10);c.restore();
      }
      images.forEach((img,i)=>{
        const scale=Math.min((i?210:260)/img.width,(i?292:410)/img.height);
        const w=img.width*scale,h=img.height*scale;
        c.drawImage(img,(i?405:211)-w/2,668-h,w,h);
      });
      text(cover?'My Writing':'Year '+item.year,'bold 72px Georgia,serif',173,ink);
      text(cover?'Journey':'My First Heroes','italic '+(cover?82:42)+'px Georgia,serif',247,gold);
    }else{
      for(let y=0;y<842;y+=7)for(let x=0;x<595;x+=7)
        circle(x,y,1.75*Math.abs(y-400)/430,'#503456');
      c.save();
      c.beginPath();c.moveTo(0,304);c.lineTo(595,259);c.lineTo(595,666);c.lineTo(0,711);c.closePath();
      c.fillStyle=gold;c.fill();c.clip();
      const img=images[0],s=Math.max(595/img.width,446/img.height);
      c.drawImage(img,(595-img.width*s)/2,485-img.height*s/2,img.width*s,img.height*s);
      c.lineWidth=10;c.strokeStyle=gold;c.stroke();c.restore();
      c.save();c.translate(0,16);c.rotate(-.054);
      c.shadowColor='#96344e';c.shadowOffsetY=8;c.shadowOffsetX=5;
      text(cover?'My Writing':'Year '+item.year,(cover?98:121)+'px Bangers,sans-serif',170,paper);
      text(cover?'Journey':'Legends in Ink',(cover?104:76)+'px Bangers,sans-serif',249,gold);
      c.restore();
    }
    text(cover?'W R I T I N G   S I D E K I C K':junior?'B O O K   O N E':'B O O K   T W O','bold 15px Arial',65,gold);
    text(cover?range:item.label,'bold 29px Georgia,serif',767,junior?ink:paper);
    plates[cover?'cover':item.year]=canvas.toDataURL('image/jpeg',.93);
  }
  canvas.width=0;
  return {...plates,range};
}
