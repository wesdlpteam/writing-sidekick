import {fresh,restore} from './progress.js';
export const key='ws_crew_preview_v1';
export function load(){
  try{
    const raw=localStorage.getItem(key);
    if(!raw) return {state:fresh()};
    const state=restore(JSON.parse(raw));
    if(state) return {state};
  }catch{}
  return {state:fresh(), warning:'Couldn’t open saved progress. Starting a fresh team.'};
}
export function save(state){
  try{
    localStorage.setItem(key,JSON.stringify(restore(state)));
    return '';
  }catch{
    return 'Progress is only available until you close or reload this page.';
  }
}
