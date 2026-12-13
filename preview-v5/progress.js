import {grow,active} from './books.js';
import {roster} from './roster.js';

export const paths = {kid:[0,48,96,144,192], pet:[0,24,48,72,96]};
export const actions=['checked','power1','power2','word1','word2','word3','edit1','edit2'];
export const character = id => roster.find(c => c.id === id);
export const fresh = () => ({
  version:1, kid:'spark', pet:'fox', points:Object.fromEntries(roster.map(c=>[c.id,0])),
  piece:1, latest:1, saved:{}, ...Object.fromEntries(actions.map(k=>[k,false])), calm:false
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
export function award(state,piece,action,available=actions) {
  if(piece!==state.piece || !available.includes(action) ||
    (!actions.includes(action) && action!=='power3' && !/^spell[1-5]$/.test(action)) ||
    state[action] || (action!=='checked' && !state.checked)) return [];
  state[action]=true;
  if(state.books && active(state.books)) return grow(state.books);
  const evolved=[];
  for(const c of team(state)){
    const before=stage(state,c);
    if(before===5) continue;
    state.points[c.id]++;
    if(stage(state,c)>before) evolved.push(c);
  }
  return evolved;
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
export function stageMeter(state, character, tier=stage(state,character)) {
  const milestones=paths[character.kind];
  if(tier===milestones.length) return {max:true,percent:100};
  const base=milestones[tier-1];
  const value=(state.points[character.id]-base)*XP;
  const limit=(milestones[tier]-base)*XP;
  return {max:false,value,limit,percent:100*value/limit};
}

export function claimActivity(state, piece, action, available=actions) {
  const count=()=>available.filter(k=>state[k]).length;
  const before=count();
  const evolved=award(state,piece,action,available);
  const after=count();
  if(before===after) return null;
  return {
    action, evolved, total:after*XP,
    double:action.startsWith('power') && state.power1 && state.power2 && !available.includes('power3'),
    finished:after===available.length
  };
}
