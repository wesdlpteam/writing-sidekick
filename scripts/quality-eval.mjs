import fs from 'node:fs';
import {handleFeedback} from '../api/feedback.js';
import {qualitySamples} from '../tests/fixtures/quality-samples.mjs';
import {holdouts} from '../tests/fixtures/quality-holdouts.mjs';
import {section3Samples} from '../tests/fixtures/quality-section3.mjs';
import {messySamples} from '../tests/fixtures/quality-messy.mjs';
import {wholeSamples} from '../tests/fixtures/quality-whole.mjs';
import {HOLD,budget,costOf,firstStepAgrees,secondStretches} from './quality-judge.mjs';
for (const file of ['.env.local','.env']) { try { process.loadEnvFile(file); } catch {} }
const suite = {section3:section3Samples,holdouts,messy:messySamples,whole:wholeSamples}[process.argv[3]] || null;
const jobs = suite ? suite.filter(s=>!process.argv[4] || `${s.yearLevel}-${s.level}`.includes(process.argv[4])) : [1,2,3,4,5,6].flatMap(yearLevel=>qualitySamples.map(s=>({...s,yearLevel}))).filter(s=>!process.argv[3] || `${s.yearLevel}-${s.level}`.includes(process.argv[3]));
const dir = process.argv[2] || `output/quality-eval-${new Date().toISOString().replace(/[:.]/g,'-')}`;
// Compare review settings without changing production defaults. Timings include
// receipt of the complete response body, not just its initial headers.
const reviewEffort = process.env.FEEDBACK_EVAL_REVIEW_EFFORT;
if (reviewEffort && !['low','medium','high'].includes(reviewEffort)) throw new Error('Unsupported review effort');
fs.mkdirSync(dir,{recursive:true});
// Every paid run in this folder shares one spending limit. Nothing starts that could pass it.
fs.mkdirSync('output',{recursive:true});
const max=Number(process.env.QUALITY_MAX_USD||6);
if(!(max>0)) throw new Error('QUALITY_MAX_USD must be a number above 0');
const purse=budget('output/quality-spend.json',max);
let next=0, failures=0, stopped=false;
const times=[], judged=[];
const report=(sample,saved)=>{
  if(saved.status===200&&saved.ms) times.push(saved.ms);
  if(!sample.agreed) return '';
  const agreed=firstStepAgrees(sample,saved.payload), stretch=secondStretches(saved.payload);
  judged.push(agreed);
  return `first step ${agreed?'agreed':'differs'}`+(stretch===null?'':stretch?', second stretches a strength':', SECOND IS NOT A STRETCH');
};
const unusable = result => result.status!==200 || !Array.isArray(result.payload?.powerUps) || (!result.payload.powerUps.length && result.payload.criteria.some(c=>!['spelling','punctuation'].includes(c.key) && c.status!=='not_assessed')) || result.payload.powerUps.some(p=>!p.example || !p.yourLine);
await Promise.all(Array.from({length:3},async()=>{
  while(next<jobs.length){
    const job=jobs[next++], name=`year${job.yearLevel}-${job.level}`;
    if(fs.existsSync(`${dir}/${name}.json`)) {
      const saved=JSON.parse(fs.readFileSync(`${dir}/${name}.json`,'utf8'));
      if(unusable(saved)) failures++;
      console.log(name,'reusing saved result',saved.status,report(job,saved));
      continue;
    }
    if(stopped||!purse.claim()){
      if(!stopped) console.log(`Stopped before ${name}: another piece could pass the US$${max} limit. Spent so far: US$${purse.spent().toFixed(3)}.`);
      stopped=true;failures++;
      continue;
    }
    const started=Date.now();
    const stages=[];
    try {
      let calls=0;
      const result=await handleFeedback(job,{env:process.env,fetchImpl:async(url,options)=>{
        const body=JSON.parse(options.body);
        // Newer models get the system prompt as cacheable parts; join them back into one text.
        const sys=[].concat(body.messages?.[0]?.content ?? '').map(p=>typeof p==='string'?p:p.text).join('');
        const stage=sys.startsWith('QUALITY_REVIEW:') ? 'teaching-review' : sys.startsWith('EDITING_RECHECK:') ? 'editing-recheck' : sys.startsWith('EDITING_AUDIT:') ? 'editing-audit' : 'draft';
        if (reviewEffort && stage==='teaching-review') body.reasoning_effort=reviewEffort;
        const callStarted=Date.now();
        // A call that is cut off may still be charged, so it counts at a worst case until known.
        const record={stage,model:body.model,reasoningEffort:body.reasoning_effort,tier:body.service_tier,cut:true};
        stages.push(record);
        const response=await fetch(url,{...options,body:JSON.stringify(body)});
        const raw=await response.clone().text();
        fs.writeFileSync(`${dir}/${name}-call${++calls}.txt`,raw);
        let usage;
        try { usage=JSON.parse(raw).usage; } catch {}
        delete record.cut;
        Object.assign(record,{status:response.status,ms:Date.now()-callStarted,usage});
        return response;
      }});
      const saved={sample:job,...result,ms:Date.now()-started,stages};
      fs.writeFileSync(`${dir}/${name}.json`,JSON.stringify(saved,null,2));
      if(unusable(result)) failures++;
      console.log(name,result.status,`${saved.ms}ms`,report(job,saved));
    } catch(error) { failures++; console.log(name,'ERROR',error.name); }
    finally {
      const cost=stages.reduce((sum,s)=>sum+(s.cut?HOLD/2:costOf(s.usage)),0);
      purse.settle(`${dir}/${name}`,cost);
      console.log(name,`US$${cost.toFixed(4)}, US$${purse.spent().toFixed(3)} of ${max} so far`);
    }
  }
}));
console.log(`${jobs.length} cases; ${failures} delivery/structure failures. Results: ${dir}. Teaching quality still requires reading the outputs.`);
if(judged.length) console.log(`First step agreed: ${judged.filter(Boolean).length} of ${judged.length}`);
if(times.length) console.log(`Median time: ${(times.sort((a,b)=>a-b)[times.length>>1]/1000).toFixed(1)}s`);
process.exitCode=failures?1:0;
