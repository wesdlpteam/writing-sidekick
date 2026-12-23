import {grow,active} from './books.js';
import {roster} from './roster.js';

// Early stages are close together, so a new crew changes in its first missions.
// Moving a number up could take a stage away from a saved crew.
export const paths = {kid:[0,20,60,120,192], pet:[0,10,30,60,96]};
export const actions=['checked','power1','power2','word1','word2','word3','edit1','edit2'];
export const character = id => roster.find(c => c.id === id);
export const fresh = () => ({
  version:1, kid:'spark', pet:'fox', points:Object.fromEntries(roster.map(c=>[c.id,0])),
  piece:1, latest:1, saved:{}, ...Object.fromEntries(actions.map(k=>[k,false])), calm:false,
  // About the open piece only. Neither is ever saved.
  left:[], finished:false
});
export const stage = (state,c) => paths[c.kind].filter(n=>state.points[c.id]>=n).length;
export const team = state => [character(state.kid),character(state.pet)];
export const complete = state => roster.every(c=>stage(state,c)===5);
export function choose(state,id) {
  const c=character(id);
  if(c) state[c.kind]=id;
}
export function nextPiece(state){
  if(!state.checked) return;
  archive(state);
  state.piece=++state.latest;
  for(const k of actions) state[k]=false;
  state.left=[];state.finished=false;
}
// Sample number identifies fixed feedback and activities. No draft or image fields.
function archive(state){
  if(state.checked) state.saved[state.piece]=actions.filter(k=>state[k]);
}
export function records(state){
  const all={...state.saved};
  if(state.checked) all[state.piece]=actions.filter(k=>state[k]);
  return all;
}
export function reopen(state,id){
  const claimed=records(state)[id];
  if(!claimed) return;
  archive(state);
  state.piece=id;
  delete state.saved[id];
  for(const k of actions) state[k]=claimed.includes(k);
}
export function removeRecord(state,id){
  delete state.saved[id];
  if(state.piece===id && state.checked){
    state.piece=++state.latest;
    for(const k of actions) state[k]=false;
  }
}
// Pays the whole award at once and returns whoever evolved. Never past the top.
function pay(state,points){
  if(state.books && active(state.books)) return grow(state.books,points);
  const evolved=[];
  for(const c of team(state)){
    const before=stage(state,c);
    state.points[c.id]=Math.min(paths[c.kind].at(-1),state.points[c.id]+points);
    if(stage(state,c)>before) evolved.push(c);
  }
  return evolved;
}
export function award(state,piece,key,tasks,points=1) {
  if(piece!==state.piece || state[key] ||
    (key!=='checked' && (!state.checked || !tasks.some(t=>t.key===key)))) return [];
  state[key]=true;
  return pay(state,points);
}
export function restore(data){
  if(data?.version!==1 || character(data.kid)?.kind!=='kid' || character(data.pet)?.kind!=='pet' ||
     !Number.isSafeInteger(data.piece) || data.piece<1 || (!data.checked && actions.some(k=>data[k])) ||
     ![...actions,'calm'].every(k=>typeof data[k]==='boolean')) return null;
  const clean=fresh();
  if(!Number.isSafeInteger(data.latest)||data.latest<data.piece||!data.saved||typeof data.saved!=='object'||Array.isArray(data.saved)) return null;
  clean.latest=data.latest;
  for(const [id,claimed] of Object.entries(data.saved)){
    if(!/^[1-9][0-9]*$/.test(id)||Number(id)>data.latest||Number(id)===data.piece||
      !Array.isArray(claimed)||!claimed.includes('checked')||claimed.some(k=>!actions.includes(k))) return null;
    clean.saved[id]=actions.filter(k=>claimed.includes(k));
  }
  for(const c of roster){
    const n=data.points?.[c.id];
    if(!Number.isInteger(n)||n<0||n>paths[c.kind][4]) return null;
    clean.points[c.id]=n;
  }
  for(const key of ['kid','pet','piece',...actions,'calm']) clean[key]=data[key];
  return clean;
}

// Saved points are activity counts, including saves made before XP was shown.
export const XP = 10;
// Both the text and the fill describe the current stage. During an evolution
// the celebrate screen first shows the completed stage at 100%.
export function stageMeter(state, character, tier=stage(state,character), was) {
  const milestones=paths[character.kind];
  if(tier===milestones.length) return {max:true,percent:100};
  const base=milestones[tier-1];
  const limit=(milestones[tier]-base)*XP;
  const xp=points=>Math.max(0,Math.min(limit,(points[character.id]-base)*XP));
  const value=xp(state.points);
  return {max:false,value,limit,percent:100*value/limit,...(was&&{from:xp(was)})};
}

// Every finished mission is worth the same, however many mistakes were in it.
// The jobs share out some of the points and finishing pays the rest.
export const MISSION=10, CHECKED=2, BONUS=2;
export function sharePoints(tasks){
  // The first writing job is the big one. A second pays the same, asked for or not.
  for(const t of tasks) t.points=t.optional||t.key==='power2'?BONUS:t.kind==='power'?4:1;
  return tasks;
}
const main=tasks=>tasks.filter(t=>!t.optional);
const total=tasks=>tasks.reduce((sum,t)=>sum+t.points,0);
export const finishPoints=tasks=>Math.max(0,MISSION-CHECKED-total(main(tasks)));
export const earnedPoints=(state,tasks)=>(state.checked?CHECKED:0)+
  total(tasks.filter(t=>state[t.key]&&!state.left.includes(t.key)))+(state.finished?finishPoints(tasks):0);

export function claimActivity(state,piece,key,tasks,{left=false}={}) {
  const task=tasks.find(t=>t.key===key), jobs=main(tasks);
  if(state[key] || (task?.optional && !state.finished)) return null;
  const finished=!state.finished && (key==='checked'||state.checked) && jobs.every(t=>t.key===key||state[t.key]);
  const bonus=finished?finishPoints(tasks):0;
  const points=(left?0:key==='checked'?CHECKED:task?.points??0)+bonus, was={...state.points};
  const evolved=award(state,piece,key,tasks,points);
  if(!state[key]) return null;
  if(left) state.left.push(key);
  if(finished) state.finished=true;
  const first=jobs.find(t=>t.kind==='power');
  return {
    action:key, evolved, was, points, bonus, finished, total:earnedPoints(state,tasks)*XP,
    double:!!(task?.optional && !left && first && state[first.key] && !state.left.includes(first.key))
  };
}
// Taking a card away can leave nothing more to do. The finishing points are still owed.
export function settle(state,tasks){
  if(state.finished || !state.checked || !main(tasks).every(t=>state[t.key])) return null;
  state.finished=true;
  const was={...state.points}, bonus=finishPoints(tasks), evolved=pay(state,bonus);
  return {action:'finish', evolved, was, points:bonus, bonus, finished:true, total:earnedPoints(state,tasks)*XP, double:false};
}
