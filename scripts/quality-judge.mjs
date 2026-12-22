import fs from 'node:fs';

// Full list price in US dollars per token, so the half-price lane only ever makes a run cheaper
// than recorded. Cached and written tokens are part of prompt_tokens, so each is charged once.
const PRICE={input:1/1e6,cached:.05/1e6,write:1.25/1e6,output:5/1e6};
export function costOf(usage){
  if(!usage) return 0;
  const {cached_tokens:cached=0,cache_write_tokens:write=0}=usage.prompt_tokens_details||{};
  return Math.max(0,(usage.prompt_tokens||0)-cached-write)*PRICE.input+cached*PRICE.cached+write*PRICE.write+
    (usage.completion_tokens||0)*PRICE.output;
}

const repairs=['run_on_fix','fragment_fix'];
const names=idea=>[idea?.move?.key,idea?.area].filter(Boolean);
export function firstStepAgrees({agreed,never=[]},payload){
  const first=names(payload?.powerUps?.[0]);
  return first.some(k=>agreed.includes(k))&&!first.some(k=>never.includes(k));
}

// Null when it does not apply: the first job is not a repair, or no craft area is a strength.
export function secondStretches(payload){
  const [first,second]=[...(payload?.powerUps||[]),...(payload?.morePowerUps||[])];
  const strengths=(payload?.criteria||[]).filter(c=>c.status==='strength'&&!['spelling','punctuation'].includes(c.key)).map(c=>c.key);
  if(!repairs.includes(first?.move?.key)||!strengths.length) return null;
  return strengths.includes(second?.area);
}

// One running total for every paid run. A job in flight holds the most it could cost, so three
// at once can never pass the limit together.
export const HOLD=.10;
export function budget(file,max){
  let jobs={},held=0;
  try{jobs=JSON.parse(fs.readFileSync(file,'utf8'))}catch(error){if(error.code!=='ENOENT') throw error}
  const spent=()=>Object.values(jobs).reduce((sum,cost)=>sum+cost,0);
  return {
    spent,
    claim(){
      if(spent()+(held+1)*HOLD>max+1e-9) return false;
      held++;
      return true;
    },
    settle(name,cost){
      held--;
      jobs[name]=(jobs[name]||0)+cost;
      fs.writeFileSync(file,JSON.stringify(jobs,null,2));
    }
  };
}
