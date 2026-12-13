import {fresh,restore} from './progress.js';
export const key='ws_crew_preview_v1';
// A returning V5 student keeps their crew and XP. Activity flags describe
// a single piece of writing and must never carry over to a new session.
export function teamOnly(state){
  const {kid,pet,points,calm}=state;
  const clean=restore({...fresh(),kid,pet,points,calm});
  return clean?{kid:clean.kid,pet:clean.pet,points:clean.points,calm:clean.calm}:null;
}
export function load(){
  try{
    const raw=localStorage.getItem(key);
    if(!raw) return {state:fresh()};
    const team=teamOnly(JSON.parse(raw));
    if(team) return {state:{...fresh(),...team}};
  }catch{}
  return {state:fresh(), warning:'Couldn’t open saved progress. Starting a fresh team.'};
}
export function save(state){
  try{
    const team=teamOnly(state);
    if(!team) throw Error();
    localStorage.setItem(key,JSON.stringify(team));
    return '';
  }catch{
    return 'Progress is only available until you close or reload this page.';
  }
}
