import {extraLine,findLine,meaningLine,smallerStep} from './lesson.js';
import {readable} from './mission.js';

// Only fixed instructions have a recording. Personal text never becomes a URL.
const responseClips=new Map([['Say the word slowly. Which sound comes first?','letters-3']]);
const sentence=value=>{
  const s=(value||'').trim().replace(/[“”]/g,'"').replace(/[’]/g,"'");
  return s && !/[.!?]["']?$/.test(s)?s+'.':s;
};

export const readWhole='Read your writing aloud. Which part do you like best?';
// Nobody can hear a gap, so a new paragraph is said aloud.
const aloud=example=>example.replaceAll('\n\n',' New paragraph. ');
// The plain version is ours, so it is never said to be the author's.
const example=(task,cue)=>task.author?[
  ['before','Here is a plain version. '+aloud(task.before)],
  ['after','Now hear what '+task.author+' wrote. '+aloud(task.after)],
  ['yellow',task.yellow],
  ['source','That is from '+task.book+'. '+(task.word||'')]
]:[['before','Another writer wrote '+aloud(task.before)],['after',cue+' '+aloud(task.after)]];
// The how-to line is read wherever it is shown.
const howTo=(task,model)=>['steps',task.how?'How to do it. '+task.how:model&&task.hint?'How to do it. '+task.hint:''];
const sayIt=['how','Say it, then write it.'];
// Each phrase points to an existing section of the card. A change of pace
// never changes which line is active or how far through a sentence we are.
export function narration(item,index,{ownTurn=false,hint=false,completed=false,changed=true,offer='',reply=''}={}) {
  const task=item.tasks[index];
  const recording=(id,...parts)=>{
    const spoken=parts.filter(([,line])=>line?.trim());
    return {
      id,
      lines:spoken.map(([,line])=>sentence(line)),
      targets:spoken.map(([part])=>part)
    };
  };
  if(completed) return recording(changed&&!offer?'complete':null,
    ['finish','Mission complete. '+(changed?'Read your new writing aloud. What sounds better?':readWhole)],
    ['offer',offer&&extraLine+' The next idea is '+offer]);
  if(reply==='word') return recording('word-done',['response','You found another word. Say the sentence both ways. Which word do you prefer, and why?']);
  if(reply==='edit') return recording('edit-done',['response','You did it! Read your change aloud.']);
  if(reply) return recording(responseClips.get(reply)||null,['response',reply]);
  if(task.kind==='review') return recording(null,['prompt',task.prompt],...task.checks.map(c=>
    [c.key,c.plain+'. '+(c.count===null?'':c.count+(c.count===1?' place':' places')+' to check. ')+c.tip]));
  if(task.kind==='power'&&ownTurn==='stuck') return recording(null,['step',task.smaller||smallerStep]);
  if(task.kind==='power'){
    const model=task.before&&task.after;
    const original=['original',task.line?'You wrote '+task.line:''];
    const find=['find',task.line?findLine(task.line):''];
    if(item.year===1){
      if(ownTurn) return hint?recording(null,['hint',task.hint],howTo(task)):recording(null,['prompt',task.prompt],howTo(task),sayIt);
      return model?recording(null,original,find,...example(task,'Now listen.'),howTo(task,true),['why',task.why]):
        recording(null,original,find,['hint',task.hint||task.prompt],howTo(task));
    }
    if(ownTurn) return hint?
      recording(null,['hint',task.hint],howTo(task),['check',task.check]):
      recording(null,original,find,
        ['prompt',task.prompt],howTo(task),...(item.year===2?[sayIt]:[]),['check',task.check]);
    return recording(null,original,find,
      ...(model?example(task,'Now, hear the difference.'):[['hint',task.hint||task.prompt]]),howTo(task,model),['why',task.why]);
  }
  if(task.kind==='word') return recording(null,['original',task.line],
    ['question','Can you find another word for "'+task.word+'"?'],['cue','Say the line with your word. Does it still mean the same thing?']);
  if(task.kind==='spelling'){
    // Hearing the word lets a student spell it. The page still keeps it back.
    return recording(null,['original','The word is '+task.accepted[0]],...(task.soundAlike?[['meaning',meaningLine(task)]]:[]),
      ['cue','Say it slowly, then type it.']);
  }
  return recording(null,['prompt',task.prompt]);
}

// "Hear it" on a spelling card says the word and nothing else.
export const hearWord=task=>({id:null,lines:[task.accepted[0]]});
export const hearPage=page=>({id:null,lines:[readable(page.copy||'').trim()].filter(Boolean)});

export const previewLine={id:'welcome',lines:['Let’s listen together. As you read your sentence aloud, what do you notice?']};
