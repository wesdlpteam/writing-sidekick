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

export function yearPage(year,canCancel){
  return `<form class="year-page">
    <div class="book-stamp" aria-hidden="true"><svg viewBox="0 0 120 90" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="3">
<path fill="#fff6dc" d="M60 80Q37 67 7 72V26Q36 21 60 37Q84 21 113 26V72Q83 67 60 80Z"/><path fill="#fffdf6" d="M60 74Q42 60 14 65V19Q39 17 60 33Q81 17 106 19V65Q78 60 60 74Z"/><path d="M60 33V73M23 35Q40 35 51 43M23 45Q40 45 51 53M23 55Q40 55 51 63"/>
<path fill="#fdbd42" d="M68 56Q69 11 108 3L101 21L91 26L98 27Q94 46 68 56Z"/><path d="M65 63L94 21"/></svg></div>
    <small>WRITING SIDEKICK</small><h1>What year are you in?</h1>
    <fieldset aria-label="Year level">${[1,2,3,4,5,6].map(n=>`<label><input type="radio" name="year" value="${n}" required ${n===year?'checked':''}><span>Year ${n}</span></label>`).join('')}</fieldset>
    <button class="primary">Continue →</button>
    ${canCancel?'<button type="button" class="link" data-do="cancel-year">Cancel</button>':''}
    <p>You can change your year in Settings.</p></form>`;
}
export function illustration(p,n){
  return `<img class="panel-art" src="art/senior/${p.id}-${n}.webp" alt="${p.hero} and ${p.pet}, ${p.kind} · ${n===5?p.title:levelNames[n-1]}">`;
}
