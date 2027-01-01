import {lineup} from './lineup.js';
import {active,credits,illustration,level,levels,levelNames,logo,owned,partnerships} from './books.js';
import {XP,stage,team} from './progress.js';
import {roster} from './roster.js';

export function pairTrail(b){
  const p=active(b), n=level(b,p), score=b.scores[p.id];
  const remaining=(levels[n]-score)*XP;
  return `<button class="trail duo-track" data-do="partners">
    <strong>${p.name} ↗</strong><small>Level ${n}</small>
    <span class="meter"><span style="width:${n===5?100:100*(score-levels[n-1])/(levels[n]-levels[n-1])}%"></span></span>
    <small>${n===5?'★ '+p.title:remaining+' XP to Level '+(n+1)}${credits(b)?' · New team available':''}</small></button>`;
}

const shelfIcons={
  pages:'<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>',
  transfer:'<path d="M3 8h17l-5-5M21 16H4l5 5"/>',
  arrow:'<path d="M4 12h16m-7-7 7 7-7 7"/>',
  lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>'
};
const shelfIcon=name=>`<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none"
  stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${shelfIcons[name]}</svg>`;

function pagesLink(n,locked=false){
  return `<button class="pages-link" data-do="pages:${n}" ${locked?'disabled':''} aria-labelledby="pages-${n} book-${n}">
    ${shelfIcon('pages')}<span id="pages-${n}">My writing pages <span data-count="${n}"></span></span>
  </button>`;
}

export function shelf(b,state,art,opening=false){
  const junior=b.year<4, pair=active(b);
  const first=opening||b.junior||junior;
  const locked=!opening&&junior;
  const storyAction=opening?'Years 1 to 3':junior?'Open my book':'Revisit my heroes';
  const novelAction=opening?'Years 4 to 6':pair?'Continue with '+pair.name:'Choose my partnership';
  return `<section class="library bookshelf${opening?' opening-shelf':''}">
    <div class="shelf-title">${opening?logo:`<small>Year ${b.year}</small>`}<h1>My books</h1></div>
    <div class="covers${opening||junior?'':' senior-reader'}">
      <div class="volume">
        <button class="cover story" data-do="junior" ${first?'':'disabled'}>
          <small>Book one${opening?'':' · Years 1 to 3'}</small>
          <strong id="book-1">My First Heroes</strong>
          ${first?`<span class="first-heroes">${team(state).map(c=>art(c)).join('')}</span>`:''}
          <span class="cover-action">${first?storyAction+shelfIcon('arrow'):'No heroes saved on this device'}</span>
        </button>
        ${opening?'':pagesLink(1)}
      </div>
      <div class="volume">
        <button class="cover novel" data-do="senior" ${locked?'disabled':''}>
          <small>Book two${opening?'':' · Years 4 to 6'}</small>
          <strong id="book-2">Legends in Ink</strong>
          ${pair?lineup(pair,level(b,pair)):lineup(partnerships[0],1)}
          <span class="cover-action">${locked?shelfIcon('lock')+'Opens in Year 4':novelAction+shelfIcon('arrow')}</span>
        </button>
        ${opening?'':pagesLink(2,junior)}
      </div>
    </div>
    <button class="transfer" data-do="transfer">${shelfIcon('transfer')}Export or restore my books</button>
  </section>`;
}

export function handover(b,state,art){
  const p=active(b);
  return `<section class="library handover"><small>BOOK TWO &nbsp; / &nbsp; LEGENDS IN INK</small>
    <h1>Every great story has a next chapter.</h1>
    <div class="passing"><div class="cover-window">${team(state).map(c=>art(c)).join('')}</div>
    <span aria-hidden="true">✎</span>${illustration(p,1)}</div>
    <p>Your first heroes are safe in Book One. Now it’s your turn to write with ${p.name}.</p>
    <button class="primary" data-do="home">Start my next chapter →</button></section>`;
}

export function archive(state,art){
  const last=team(state);
  const all=[...last,...roster.filter(c=>!last.includes(c)&&state.points[c.id]>0)];
  return `<p>Your last team was ${last[0].name} and ${last[1].name}. Pick a page to see it again.</p>
    <div class="archive">${all.map(c=>`<section><h3>${c.name} · ${state.points[c.id]*XP} XP</h3>
     <div>${c.forms.slice(0,stage(state,c)).map(([title],i)=>`<button data-do="memory:${c.id}:${i+1}">${art(c,i+1)}<small>${title}</small></button>`).join('')}</div>
    </section>`).join('')}</div>`;
}

export function partners(b,busy){
  const pool=credits(b);
  const current=active(b);
  const won=partnerships.filter(p=>level(b,p)===5);
  const card=p=>{
    const n=level(b,p), unlocked=owned(b,p);
    return `<section class="team-card">
      ${lineup(p,n,'profiles')}<h3>${p.name}</h3>
      <small>${p.kind}<br>${unlocked?'Level '+n:'New team'}</small>
      ${busy?'':`<button data-do="duo:${p.id}" class="${p===current?'primary':'secondary'}">${!unlocked?'Recruit':p===current?'Continue':'Choose'}</button>`}
      ${unlocked&&n>1?`<button class="link" data-do="stages:${p.id}">View levels</button>`:''}
    </section>`;
  };
  return `<p>${busy?'Finish and clear this piece to switch teams.':pool?'You can recruit '+pool+' more. Choose now or come back later.':b.recruits.length===8?'All twelve teams are yours.':'Each team that reaches Level 3 lets you recruit another.'}</p>
    <p class="meet-hint">Tap a hero or sidekick to meet them.</p>
    <div class="team-grid">${partnerships.filter(p=>owned(b,p)).map(card).join('')}</div>
    ${pool&&!busy?`<h3>Recruit a new team</h3><div class="team-grid">${partnerships.filter(p=>!owned(b,p)).map(card).join('')}</div>`:''}
    <h3>Hall of Legends · ${won.length}/12</h3>
    ${won.length?`<div class="team-grid">${won.map(p=>`<button data-do="replay:${p.id}:5">${illustration(p,5)}${p.title}</button>`).join('')}</div>`:'<p>Reach Level 5 to collect your first legendary scene.</p>'}`;
}

export function stages(b,p){
  return `<div class="team-grid">${levelNames.slice(0,level(b,p)).map((name,i)=>`
    <button data-do="replay:${p.id}:${i+1}">${lineup(p,i+1)}${i===4?p.title:name}</button>`).join('')}</div>
    <button data-do="partners">Back to teams</button>`;
}
