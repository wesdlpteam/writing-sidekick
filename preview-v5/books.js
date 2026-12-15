import {juniorArt} from './roster.js';

export const partnerArt=(id,role,n)=>`art/partners/${id}-${role}-${n}.webp?v=${id==='kai'?'20261215d':'20261215c'}`;
export const panelArt=(id,n)=>`art/senior/${id}-${n}.webp?v=20261215c`;
export const partnerships = [
  ['Kai','Echo','Mechanical raven','Golden Eclipse'],
  ['Zara','Ink','Ink fox','Living Mural'],
  ['Jett','Nova','Scout drone','Orbital Fleet'],
  ['Amara','Frost','Crystal wolf','Frozen Kingdom'],
  ['Ren','Rune','Shadow dragon','Sky Library'],
  ['Talia','Reef','Manta ray','Tidal City'],
  ['Eli','Tempo','Soundwave tiger','Sonic Skyline'],
  ['Noor','Atlas','Mountain tortoise','Walking World'],
  ['Sora','Flicker','Lantern moth','Forest of Light'],
  ['Luca','Bolt','Lightning cheetah','Thunder Run'],
  ['Imani','Bloom','Forest stag','Evergreen Guardian'],
  ['Ash','Tide','Celestial whale','Ocean of Stars']
].map(([hero,pet,kind,title])=>({id:hero.toLowerCase(),hero,pet,kind,title,name:hero+' & '+pet}));

export const levels=[0,5,15,30,60];
export const levelNames=['Discovery','Awakening','Connection','Ascension','Legend'];
export const starters=partnerships.slice(0,4);
export const getPair=id=>partnerships.find(p=>p.id===id);
export const active=b=>b.year>=4 && getPair(b.current);
export const level=(b,p)=>levels.filter(n=>b.scores[p.id]>=n).length;
export const owned=(b,p)=>starters.includes(p)||b.recruits.includes(p.id);
export const credits=b=>Math.max(0,Math.min(8,partnerships.filter(p=>level(b,p)>=3).length)-b.recruits.length);
export function selectPair(b,p){
  if(!p || b.year<4) return false;
  if(!owned(b,p)){
    if(!credits(b)) return false;
    b.recruits.push(p.id);
  }
  b.current=p.id;
  return true;
}
export function grow(b){
  const p=active(b);
  const before=level(b,p);
  if(before===5) return [];
  b.scores[p.id]++;
  return level(b,p)>before?[p]:[];
}

export const libraryKey='ws_books_v1';
export const calendar=()=>Number(new Intl.DateTimeFormat('en-AU',{year:'numeric',timeZone:'Australia/Sydney'}).format(new Date()));
export const needsYear=b=>!b.year||b.confirmed!==calendar();
export function restoreBooks(data={}){
  const year=Number.isInteger(data?.year)&&data.year>=1&&data.year<=6?data.year:0;
  const b={year,confirmed:data?.confirmed===calendar()?calendar():0,
    junior:data?.junior===true,calm:data?.calm===true,current:null,recruits:[],scores:{}};
  for(const p of partnerships){
    const n=data?.scores?.[p.id];
    b.scores[p.id]=Number.isInteger(n)&&n>=0&&n<=60?n:0;
  }
  if(Array.isArray(data?.recruits)){
    for(const id of data.recruits){
      const p=getPair(id);
      if(p&&!owned(b,p)) b.recruits.push(id);
    }
  }
  const p=getPair(data?.current);
  if(p&&owned(b,p)) b.current=p.id;
  return b;
}
export function loadBooks(juniorKey){
  try{
    const saved=localStorage.getItem(libraryKey);
    return restoreBooks(saved?JSON.parse(saved):{junior:!!localStorage.getItem(juniorKey)});
  }catch{return restoreBooks()}
}
export function saveBooks(b){
  try{localStorage.setItem(libraryKey,JSON.stringify(restoreBooks(b)));return ''}
  catch{return 'Your books are only available until you close or reload this page.'}
}

export const logo='<img src="art/library/Writing-Sidekick-Logo.webp" alt="Writing Sidekick" width="1949" height="812" fetchpriority="high">';

export function yearsFor(book){
  if(book==='junior') return [1,2,3];
  if(book==='senior') return [4,5,6];
  return [1,2,3,4,5,6];
}

export function yearPage(year,canCancel,book){
  const companions=[
    juniorArt('owl',1),juniorArt('fox',1),juniorArt('dragon',1),
    partnerArt('kai','pet',1),partnerArt('amara','pet',1),partnerArt('zara','pet',1)
  ];
  return `<form class="year-page${book?' year-group':''}">
    <div class="shelf-title">
      ${logo}
      <h1>What year are you in?</h1>
    </div>
    <fieldset aria-label="Year level">
      ${yearsFor(book).map(n=>{
        const pet=companions[n-1];
        return `<label>
          <input type="radio" name="year" value="${n}" required${n===year?' checked':''}>
          <span class="year-book">
            <img src="art/library/year-${n}.webp" alt="">
            <strong>Year ${n}</strong>
            <img class="year-pet" src="${pet}" alt="">
            <svg aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="m8 16 5 5 11-11"/></svg>
          </span>
        </label>`;
      }).join('')}
    </fieldset>
    <div class="year-actions">
      ${book?'<button type="button" class="link" data-do="back-books">Back to books</button>':''}
      <button class="primary" type="submit">Continue <span aria-hidden="true">→</span></button>
      ${!book&&canCancel?'<button type="button" class="link" data-do="cancel-year">Cancel</button>':''}
    </div>
    <p>You can change your year in Settings.</p>
  </form>`;
}
export function illustration(p,n){
  return `<img class="panel-art" src="${panelArt(p.id,n)}" alt="${p.hero} and ${p.pet}, ${p.kind} · ${n===5?p.title:levelNames[n-1]}">`;
}
