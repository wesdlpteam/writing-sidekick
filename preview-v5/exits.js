// "That's not what I wrote". The reader can get a page wrong, so any card that
// quotes the student can go. Cards are replaced and never edited in place, so
// the list from just before the tap can always be put back.
export const remember=({tasks,more})=>({tasks,more});
export const putBack=(mission,{tasks,more})=>Object.assign(mission,{tasks,more});

export function misread(mission,key,state){
  const task=mission.tasks.find(t=>t.key===key);
  // The short check has no quote. A finished job has already been paid.
  if(!task||task.kind==='review'||state[key]) return null;
  const [next,...more]=task.kind==='power'?mission.more:[];
  if(!next){
    mission.tasks=mission.tasks.filter(t=>t!==task);
    return 'removed';
  }
  const {points,optional}=task;
  const card={...next,key,points,...(optional?{optional}:{})};
  mission.tasks=mission.tasks.map(t=>t===task?card:t);
  mission.more=more;
  return 'swapped';
}
