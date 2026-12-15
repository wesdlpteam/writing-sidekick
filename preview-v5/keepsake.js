import {juniorArt} from './roster.js';
import {paginate,illustrate} from './edition.js';
import {character} from './progress.js';
import {getPair} from './books.js';
import {genres} from './mission.js';
import {readPages} from './portfolio.js';
import {fileData,validInfo} from './transfer.js';

export const when=n=>new Date(n).toLocaleDateString('en-AU',{day:'numeric',month:'short',year:'numeric'});
export const caption=r=>r.team.map(([id])=>getPair(id)?.name||character(id)?.name).join(' & ');
const imagePath=(id,n)=>getPair(id)?'art/senior/'+id+'-'+n+'.webp':juniorArt(id,n);

export async function compile(entries){
  const art={},pieces=[];
  for(const {id,year,date,genre,team} of entries){
    const pages=await readPages(id);
    for(const [key,n] of team){
      for(let i=1;i<=n;i++){
        const ref=key+'-'+i;
        if(!art[ref]){
          const response=await fetch(imagePath(key,i));
          if(!response.ok) throw Error('Character image unavailable');
          art[ref]=await fileData(new Blob([await response.blob()],{type:getPair(key)?'image/webp':'image/png'}));
        }
      }
    }
    pieces.push({id,year,date,genre,team,label:caption({team}),type:genres[genre],stamp:when(date),pages:await Promise.all(pages.map(fileData))});
  }
  return {art,pieces,plates:await illustrate({art,pieces})};
}

// Embedded verbatim in the offline edition. No network requests or imported scripts.
function reader(paginate){
  const {pieces,art,plates}=JSON.parse(document.querySelector('#book-data').textContent);
  const pages=paginate(pieces);
  const page=document.querySelector('main'),nav=document.querySelector('nav');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let position=0,timer;
  function put(parent,tag,value='',action){
    const el=document.createElement(tag);
    el.textContent=value;
    if(action)el.onclick=action;
    parent.append(el);
    return el;
  }
  function show(n,replay=false){
    if(!pages[n])return;
    clearInterval(timer);
    const back=n<position;
    position=n;
    const {kind,item,sheet,rows,index}=pages[n];
    nav.replaceChildren();page.replaceChildren();
    page.className=kind;
    const control=(label,fn)=>put(nav,'button',label,fn);
    control('← Previous',()=>show(n-1)).disabled=!n;
    control(kind==='contents'?'Cover':'Contents',()=>show(kind==='contents'?0:index||1));
    control('Next →',()=>show(n+1)).disabled=n===pages.length-1;
    function image(parent,src,alt){
      const img=put(parent,'img');img.src=src;img.alt=alt;return img;
    }
    if(kind==='cover'||kind==='chapter'){
      const cover=kind==='cover';
      const button=put(page,'button','',()=>show(n+1));
      const title=cover?'My Writing Journey · '+plates.range:'Year '+item.year+' · '+item.label;
      image(button,plates[cover?'cover':item.year],title);
      button.setAttribute('aria-label',title+(cover?' · Open contents':' · Start reading'));
    }else if(rows){
      put(page,'small','MY WRITING JOURNEY');
      put(page,'h1','Contents');
      for(const {heading,item:r,leaf} of rows){
        const btn=put(page,'button');
        btn.onclick=()=>show(leaf);
        if(heading)btn.className='year';
        put(btn,'span','Year '+r.year+(heading?'':' · '+r.type));
        if(!heading)put(btn,'span',r.stamp);
        put(btn,'b',String(leaf+1));
      }
      const count=pages.findIndex(p=>p.kind==='chapter')-1;
      if(count>1)put(page,'footer',n+' / '+count);
    }else{
      const head=put(page,'header');
      put(head,'b','Year '+item.year+' · '+item.type);
      put(head,'span',item.stamp);
      const zoom=put(page,'button','',()=>{
        const large=page.classList.toggle('zoom');
        zoom.setAttribute('aria-pressed',large);
        if(!large)window.scrollTo(0,0);
      });
      zoom.setAttribute('aria-label','Zoom handwriting');
      image(zoom,item.pages[sheet],'Handwriting · sheet '+(sheet+1)+' of '+item.pages.length);
      const foot=put(page,'footer');
      put(foot,'span',item.label);
      put(foot,'b',String(n+1));
    }
    if(item&&kind!=='cover'){
      const max=Math.max(...item.team.map(t=>t[1]));
      if(max>1&&!replay)control('Replay evolution',()=>show(n,true));
      if(replay){
        page.className=item.year<4?'replay junior':'replay';
        page.replaceChildren();
        put(page,'h1',item.label);
        const cast=put(page,'section');
        const figures=item.team.map(()=>put(cast,'img'));
        const status=put(page,'p');
        let step=0;
        function advance(){
          step++;
          item.team.forEach(([key,level],i)=>{
            figures[i].src=art[key+'-'+Math.min(level,step)];
            figures[i].alt=item.label.split(' & ')[i]+' · Level '+Math.min(level,step);
            if(!reduced.matches)figures[i].animate([{opacity:.25,transform:'scale(.94)'},{opacity:1,transform:'scale(1)'}],{duration:420});
          });
          status.textContent='Level '+step+' of '+max;
          if(step===max){clearInterval(timer);if(next)next.disabled=true}
        }
        const next=reduced.matches?put(page,'button','Next level',advance):null;
        put(page,'button','Back to book',()=>show(n));
        advance();
        if(!reduced.matches) timer=setInterval(advance,1050);
      }
    }
    if(window===window.top||navigator.userActivation?.isActive)page.focus({preventScroll:true});
    window.scrollTo(0,0);
    if(!reduced.matches&&!replay)page.animate([
      {transform:'perspective(1400px) rotateY('+(back?55:-55)+'deg)',opacity:.25},
      {transform:'perspective(1400px) rotateY(0deg)',opacity:1}
    ],{duration:460,easing:'ease-out'});
  }
  document.onkeydown=e=>{
    if(e.key==='ArrowRight')show(position+1);
    if(e.key==='ArrowLeft')show(position-1);
    if(e.key==='Escape')show(position);
  };
  show(0);
}

export function standalone(data){
  return `<!doctype html><html lang="en-AU"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; script-src 'unsafe-inline'; style-src 'unsafe-inline'">
  <title>My Writing Journey</title><style>
  *{box-sizing:border-box}body{margin:0;background:#202128;color:#252131;font-family:Georgia,serif}
  nav,header,footer,.contents button,.replay section{display:flex;align-items:center;justify-content:space-between}
  nav{justify-content:center;flex-wrap:wrap;position:sticky;top:0;background:#202128;z-index:1;padding:5px 0}
  button{color:inherit;font:inherit;border:none;background:none;cursor:pointer;padding:0}
  nav button,.replay button{color:#fff8df;font:600 clamp(12px,2.7vw,15px) system-ui;min-height:44px;padding:0 1.8vw}
  button:disabled{opacity:.42;cursor:default}button:enabled:hover{text-decoration:underline}
  button:focus-visible{outline:3px solid #4091cc;outline-offset:-3px}
  main{outline:none;container-type:inline-size;position:relative;width:min(95vw,calc(70.665dvh - 49px),840px);margin:0 auto 12px;
    aspect-ratio:595/842;background:#fffbf1;box-shadow:1px 2px #ddd4c3,3px 4px #978b77,0 16px 35px #0007;transform-origin:left}
  img,.cover button,.chapter button{display:block;width:100%;height:100%;object-fit:contain}
  .contents{padding:clamp(14px,4vh,38px) 0}
  .contents>*{margin-inline:7cqw}
  small{color:#844622;font:bold 2.5cqw Arial;letter-spacing:.22em}
  h1{font-size:8cqw;margin-block:3cqw 5cqw}
  .contents button{width:86cqw;height:10cqw;border-bottom:1px solid #dcd5c7;font:max(11px,3.1cqw) Arial;gap:3cqw}
  .contents button span:first-child{margin-right:auto}
  .contents .year{color:#873621;font:bold 4.1cqw Georgia}
  .contents footer{position:absolute;bottom:5cqw;right:0}
  .scan{display:grid;grid-template-rows:10cqw minmax(0,1fr) 9cqw;background:white}
  header,footer{margin:0 5cqw;font:max(11px,3cqw) Arial}
  header{border-bottom:1px solid #999}footer{border-top:1px solid #ccc}
  .scan button{width:94cqw;margin:auto;height:100%;min-height:0;cursor:zoom-in}
  main.zoom{width:145vw;max-width:none;aspect-ratio:auto;display:block}
  .zoom header,.zoom footer{display:none}.zoom button{cursor:zoom-out}
  .replay{background:#251934;color:#ffde78;display:flex;flex-direction:column;align-items:center;justify-content:center}
  .junior{background:#fff7de;color:#173e3c}.junior button{color:inherit}
  .replay section{max-height:75cqw;width:100%}.replay img{min-width:0;max-height:75cqw}
  .replay p{font-size:4cqw}
  @media(max-width:450px){main{margin-top:3vh}nav button{padding-inline:1.3vw}}
  </style><nav aria-label="Book navigation"></nav><main tabindex="-1" aria-live="polite">Open in a browser or in Writing Sidekick.</main>
  <script type="application/json" id="book-data">${JSON.stringify(data).replaceAll('<','\\u003c')}</script>
  <script>(${reader.toString()})(${paginate.toString()})</script></html>`;
}

// Never run imported HTML. Rebuild the reader from known fields and local image data only.
export async function reopen(file){
  const raw=await file.text();
  const marker='<script type="application/json" id="book-data">';
  const start=raw.indexOf(marker),end=raw.indexOf('</script>',start);
  if(start<0||end<0) throw Error('Invalid book');
  const data=JSON.parse(raw.slice(start+marker.length,end));
  if(!data.pieces?.length) throw Error('Empty book');
  const images=[...Object.values(data.art)];
  for(const item of data.pieces){
    if(!validInfo(item)||!Array.isArray(item.pages)||![1,2].includes(item.pages.length)) throw Error('Invalid chapter');
    images.push(...item.pages);
  }
  for(const src of images){
    if(typeof src!=='string'||!/^data:image\/(?:png|jpeg|webp|octet-stream);base64,[A-Za-z0-9+/]+=*$/.test(src)) throw Error('Invalid image');
  }
  for(const item of data.pieces){
    item.label=caption(item);item.type=genres[item.genre];item.stamp=when(item.date);
  }
  return standalone({art:data.art,pieces:data.pieces,plates:await illustrate(data)});
}
